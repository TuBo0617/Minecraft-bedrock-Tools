/**
 * 全部界面（表单）逻辑。
 * 使用 @minecraft/server-ui 的原生表单，手机触屏、电脑键鼠、手柄均可操作。
 */
import { WeatherType, world } from "@minecraft/server";
import { ActionFormData, FormCancelationReason, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { CONFIG, EFFECT_PRESETS, TIME_PRESETS } from "./config.js";
import {
  addHome,
  clearBack,
  clearDeath,
  getBack,
  getDeath,
  getHomes,
  getSettings,
  removeHome,
  resetPlayerData,
  setBack,
  setSetting,
} from "./storage.js";
import {
  actionBar,
  currentPoint,
  dimensionName,
  fail,
  formatClock,
  formatPos,
  giveItem,
  sanitizeName,
  safeTeleport,
  sleep,
  success,
} from "./util.js";

/**
 * 统一的表单打开逻辑：处理「玩家正忙」与偶发的界面异常，避免未捕获的 Promise 报错。
 */
export async function showForm(player, form) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!player?.isValid) return undefined;
    try {
      const response = await form.show(player);
      if (response.cancelationReason === FormCancelationReason.UserBusy && attempt < 2) {
        await sleep(8);
        continue;
      }
      return response;
    } catch (error) {
      if (attempt >= 2) {
        console.warn(`[ctk] 打开表单失败: ${error}`);
        return undefined;
      }
      await sleep(8);
    }
  }
  return undefined;
}

/** 传送并自动记录返回点 */
function goTo(player, point, label) {
  const origin = currentPoint(player);
  const result = safeTeleport(player, point);
  if (!result.ok) {
    fail(player, `传送失败：${result.message}`);
    return false;
  }
  setBack(player, origin);
  success(player, `已传送至 §f${label}§r（${dimensionName(point.dim)} ${formatPos(point)}）`);
  return true;
}

/* ------------------------------ 主菜单 ------------------------------ */

export async function openMainMenu(player) {
  const homes = getHomes(player);
  const death = getDeath(player);
  const back = getBack(player);
  const settings = getSettings(player);
  const online = world.getPlayers().length;

  const body = [
    `§7版本 §f${CONFIG.version} §8| §7在线 §f${online} 人`,
    CONFIG.divider,
    `§7当前位置 §f${dimensionName(player.dimension.id)} §8· §f${formatPos(player.location)}`,
    `§7家园 §f${homes.length}§7/${CONFIG.maxHomes} §8| §7死亡点 §f${death ? "已记录" : "无记录"}`,
    CONFIG.divider,
    "§8手持工具箱 §7潜行 + 使用 §8= 一键回家",
  ].join("\n");

  const form = new ActionFormData().title("§l§b便捷工具箱").body(body);
  const actions = [];

  form.button(homes.length ? `§e家园传送 §8· §7${homes.length} 个位置` : "§e家园传送 §8· §7尚未设置");
  actions.push("homes");

  form.button(death ? `§c回到死亡点 §8· §7${formatPos(death)}` : "§8回到死亡点 §8· §7暂无记录");
  actions.push("death");

  form.button(back ? "§a回到上一位置 §8· §7撤销本次传送" : "§8回到上一位置 §8· §7暂无记录");
  actions.push("back");

  form.button(`${settings.hud ? "§b坐标显示 §a开" : "§b坐标显示 §c关"} §8· §7屏幕常驻`);
  actions.push("hud");

  form.button("§d状态加成 §8· §7夜视 / 速度 / 急迫...");
  actions.push("effects");

  form.button("§6时间与天气 §8· §7一键切换");
  actions.push("world");

  form.button("§f传送到玩家 §8· §7在线玩家列表");
  actions.push("players");

  form.button(`§7设置与关于 §8· §7v${CONFIG.version}`);
  actions.push("settings");

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;

  switch (actions[response.selection]) {
    case "homes":
      return openHomesMenu(player);
    case "death":
      if (!death) {
        fail(player, "还没有记录死亡点。死亡后会自动记录（可在设置中关闭）。");
        return openMainMenu(player);
      }
      if (goTo(player, death, "死亡点")) clearDeath(player);
      return;
    case "back":
      if (!back) {
        fail(player, "没有可以返回的位置。");
        return openMainMenu(player);
      }
      return goTo(player, back, "上一位置") && clearBack(player);
    case "hud": {
      const next = !settings.hud;
      setSetting(player, "hud", next);
      if (next) {
        actionBar(player, "§b坐标 HUD §a已开启");
      } else {
        actionBar(player, " ");
      }
      return openMainMenu(player);
    }
    case "effects":
      return openEffectsMenu(player);
    case "world":
      return openWorldMenu(player);
    case "players":
      return openPlayersMenu(player);
    case "settings":
      return openSettingsMenu(player);
    default:
      return;
  }
}

/* ------------------------------ 家园 ------------------------------ */

export async function openHomesMenu(player) {
  const homes = getHomes(player);
  const form = new ActionFormData().title("§l§a家园传送");

  if (homes.length === 0) {
    form.body("§7还没有设置家园。\n§7站在原地点击下方「设置新家园」，之后就能随时回来。");
  } else {
    const lines = [`§7共 §f${homes.length}§7/${CONFIG.maxHomes} 个家园，点击名称即可传送。`, CONFIG.divider];
    homes.forEach((home, index) => {
      lines.push(`§b${index + 1}. §f${home.name}`);
      lines.push(`§8   ${dimensionName(home.dim)} · ${formatPos(home)} · ${formatClock(home.t)}`);
    });
    form.body(lines.join("\n"));
  }

  const actions = [];
  homes.forEach((home, index) => {
    form.button(`§a${home.name}\n§8${dimensionName(home.dim)} · ${formatPos(home)}`);
    actions.push({ type: "tp", index });
  });

  form.button("§e+ 在当前位置设置家园");
  actions.push({ type: "add" });
  if (homes.length > 0) {
    form.button("§c删除家园");
    actions.push({ type: "delete" });
  }
  form.button("§8返回");
  actions.push({ type: "back" });

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;
  const action = actions[response.selection];
  if (!action) return;

  if (action.type === "tp") {
    const home = homes[action.index];
    if (home) goTo(player, home, home.name);
    return;
  }
  if (action.type === "add") return createHome(player, homes.length);
  if (action.type === "delete") return openDeleteHomeMenu(player);
  return openMainMenu(player);
}

async function createHome(player, count) {
  const modal = new ModalFormData()
    .title("设置家园")
    .textField("家园名称", "例如：主基地", { defaultValue: `家园 ${count + 1}` });

  const response = await showForm(player, modal);
  if (!response || response.canceled || !response.formValues) return;

  const name = sanitizeName(response.formValues[0], `家园 ${count + 1}`);
  const point = currentPoint(player);
  const result = addHome(player, name, point);
  success(
    player,
    `${result.replaced ? "已更新" : "已创建"}家园 §f${name}§r（${dimensionName(point.dim)} ${formatPos(point)}）`
  );
  return openHomesMenu(player);
}

async function openDeleteHomeMenu(player) {
  const homes = getHomes(player);
  const form = new ActionFormData().title("§l§c删除家园").body("§7选择要删除的家园，删除后无法恢复。");
  homes.forEach((home) => form.button(`§c${home.name}\n§8${dimensionName(home.dim)} · ${formatPos(home)}`));
  form.button("§8取消");

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;
  const index = response.selection;
  if (index >= homes.length) return openHomesMenu(player);

  const confirm = new MessageFormData()
    .title("确认删除")
    .body(`确定要删除家园 §e${homes[index].name}§r 吗？`)
    .button1("§c删除")
    .button2("§7取消");

  const confirmed = await showForm(player, confirm);
  if (confirmed?.selection === 0) {
    removeHome(player, index);
    success(player, `已删除家园 §f${homes[index].name}`);
  }
  return openHomesMenu(player);
}

/* ------------------------------ 状态加成 ------------------------------ */

export async function openEffectsMenu(player) {
  const form = new ActionFormData()
    .title("§l§d状态加成")
    .body("§7点击切换，持续 §f10 分钟§7。\n§8再次点击可提前关闭，效果不会在死亡后保留。");
  const actions = [];

  for (const preset of EFFECT_PRESETS) {
    const effect = player.getEffect(preset.id);
    const remain = effect ? ` §8· §7剩 ${Math.ceil(effect.duration / 20)}s` : "";
    form.button(`${effect ? "§a[已开启]" : "§8[已关闭]"} §f${preset.label}${remain}\n§8${preset.note}`);
    actions.push({ type: "toggle", preset });
  }

  form.button("§c清除全部状态效果");
  actions.push({ type: "clear" });
  form.button("§8返回");
  actions.push({ type: "back" });

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;
  const action = actions[response.selection];
  if (!action) return;

  if (action.type === "toggle") {
    const { preset } = action;
    if (player.getEffect(preset.id)) {
      player.removeEffect(preset.id);
      success(player, `已关闭 §f${preset.label}`);
    } else {
      player.addEffect(preset.id, CONFIG.effectDurationTicks, {
        amplifier: preset.amplifier,
        showParticles: false,
      });
      success(player, `已开启 §f${preset.label}§r，持续 10 分钟`);
    }
    return openEffectsMenu(player);
  }

  if (action.type === "clear") {
    for (const effect of player.getEffects()) {
      try {
        player.removeEffect(effect.typeId);
      } catch {
        /* 忽略单个效果移除失败 */
      }
    }
    success(player, "已清除全部状态效果");
    return openEffectsMenu(player);
  }

  return openMainMenu(player);
}

/* ------------------------------ 时间与天气 ------------------------------ */

export async function openWorldMenu(player) {
  const form = new ActionFormData()
    .title("§l§6时间与天气")
    .body(
      `§7当前维度 §f${dimensionName(player.dimension.id)}\n§7时间：点击立即跳到对应时刻\n§7天气：作用于当前维度\n§8以上设置对全部玩家生效，请谨慎使用。`
    );
  const actions = [];

  TIME_PRESETS.forEach((preset) => {
    form.button(`§e时间 §8· §f${preset.label}`);
    actions.push({ type: "time", preset });
  });

  form.button("§b天气：晴朗");
  actions.push({ type: "weather", weather: WeatherType.Clear, label: "晴朗" });
  form.button("§b天气：下雨");
  actions.push({ type: "weather", weather: WeatherType.Rain, label: "下雨" });
  form.button("§b天气：雷暴");
  actions.push({ type: "weather", weather: WeatherType.Thunder, label: "雷暴" });
  form.button("§8返回");
  actions.push({ type: "back" });

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;
  const action = actions[response.selection];
  if (!action) return;

  if (action.type === "time") {
    try {
      world.setTimeOfDay(action.preset.tick);
      success(player, `时间已调整为 §f${action.preset.label}`);
    } catch (error) {
      fail(player, `设置时间失败：${error}`);
    }
    return openWorldMenu(player);
  }

  if (action.type === "weather") {
    try {
      player.dimension.setWeather(action.weather, 6000);
      success(player, `天气已调整为 §f${action.label}`);
    } catch (error) {
      fail(player, `设置天气失败：${error}`);
    }
    return openWorldMenu(player);
  }

  if (action.type === "none") return openWorldMenu(player);
  return openMainMenu(player);
}

/* ------------------------------ 传送到玩家 ------------------------------ */

export async function openPlayersMenu(player) {
  const others = world.getPlayers().filter((other) => other.id !== player.id);
  const form = new ActionFormData().title("§l§f传送到玩家");

  if (others.length === 0) {
    form.body("§7当前没有其他玩家在线。");
    form.button("§8返回");
    await showForm(player, form);
    return openMainMenu(player);
  }

  form.body(`§7在线且可传送的玩家 §f${others.length} 人§7，点击后确认传送。`);
  const points = [];
  for (const other of others) {
    const sameDimension = other.dimension.id === player.dimension.id;
    let distance = "跨维度";
    if (sameDimension) {
      const dx = other.location.x - player.location.x;
      const dz = other.location.z - player.location.z;
      distance = `${Math.round(Math.sqrt(dx * dx + dz * dz))} 格`;
    }
    form.button(`§f${other.name}\n§8${dimensionName(other.dimension.id)} · ${formatPos(other.location)} · ${distance}`);
    points.push(other);
  }
  form.button("§8返回");

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;
  const target = points[response.selection];
  if (!target) return openMainMenu(player);

  const confirm = new MessageFormData()
    .title("确认传送")
    .body(`传送到 §e${target.name}§r 身边？\n§8${dimensionName(target.dimension.id)} · ${formatPos(target.location)}`)
    .button1("§a传送")
    .button2("§7取消");

  const confirmed = await showForm(player, confirm);
  if (confirmed?.selection === 0) {
    const point = currentPoint(target);
    goTo(player, point, target.name);
  }
  return;
}

/* ------------------------------ 设置与关于 ------------------------------ */

export async function openSettingsMenu(player) {
  const settings = getSettings(player);
  const form = new ActionFormData()
    .title("§l§7设置与关于")
    .body(`§7版本 §f${CONFIG.version} §8| §7作者 §f${CONFIG.author}\n§8开关会立即生效并保存在世界中。`);

  form.button(`${settings.hud ? "§a[开] 坐标 HUD" : "§8[关] 坐标 HUD"}\n§8在物品栏上方常驻显示坐标`);
  form.button(`${settings.trackDeath ? "§a[开] 记录死亡点" : "§8[关] 记录死亡点"}\n§8死亡后自动保存位置`);
  form.button(`${settings.quickHome ? "§a[开] 潜行一键回家" : "§8[关] 潜行一键回家"}\n§8潜行 + 使用工具箱直接回家`);
  form.button("§e获取一个便捷工具箱");
  form.button("§c清除本模组的个人数据");
  form.button("§b关于 / 使用说明");
  form.button("§8返回");

  const response = await showForm(player, form);
  if (!response || response.canceled || response.selection === undefined) return;

  switch (response.selection) {
    case 0:
      setSetting(player, "hud", !settings.hud);
      return openSettingsMenu(player);
    case 1:
      setSetting(player, "trackDeath", !settings.trackDeath);
      return openSettingsMenu(player);
    case 2:
      setSetting(player, "quickHome", !settings.quickHome);
      return openSettingsMenu(player);
    case 3: {
      giveItem(player, CONFIG.itemId, 1);
      success(player, "已获得 §b便捷工具箱");
      return openSettingsMenu(player);
    }
    case 4: {
      const confirm = new MessageFormData()
        .title("清除个人数据")
        .body("将删除家园、死亡点、返回点与全部设置。\n§c此操作无法撤销§r，确定继续？")
        .button1("§c确认清除")
        .button2("§7取消");
      const confirmed = await showForm(player, confirm);
      if (confirmed?.selection === 0) {
        resetPlayerData(player);
        success(player, "已清除本模组的个人数据");
      }
      return openSettingsMenu(player);
    }
    case 5:
      return openAbout(player);
    default:
      return openMainMenu(player);
  }
}

export async function openAbout(player) {
  const body = [
    `§l§b便捷工具箱§r §7v${CONFIG.version}`,
    "§7适用于 Minecraft 基岩版，手机 / 电脑 / 主机通用。",
    CONFIG.divider,
    "§7家园传送 §8· §7死亡点回溯 §8· §7返回上一位置",
    "§7坐标 HUD §8· §7状态加成 §8· §7时间天气 §8· §7传送到玩家",
    CONFIG.divider,
    `§7作者 §f${CONFIG.author}`,
    `§7仓库 §f${CONFIG.repo}`,
    "§7合成 §f铁锭 + 红石 + 指南针",
    "",
    "§8Alpha 版本：功能与数值仍可能调整，欢迎反馈。",
  ].join("\n");

  const form = new MessageFormData().title("关于").body(body).button1("§a知道了").button2("§7返回");
  const response = await showForm(player, form);
  if (response?.selection === 1) return openSettingsMenu(player);
}
