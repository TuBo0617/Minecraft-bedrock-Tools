/**
 * 便捷工具箱 Convenient Toolkit — 入口脚本
 *
 * 玩法：合成 / 获取「便捷工具箱」后，手持并右键（手机：点击屏幕）打开面板；
 *      潜行 + 使用 = 一键回到第一个家园。
 *
 * 兼容：Minecraft 基岩版 1.21.90 及以上（含最新版本），
 *      手机、电脑、主机均使用同一套原生表单界面。
 */
import { system, world } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { openMainMenu } from "./menus.js";
import { getHomes, getSettings, setBack, setDeath, setSetting } from "./storage.js";
import {
  actionBar,
  chat,
  currentPoint,
  dimensionName,
  facingName,
  fail,
  formatPos,
  giveItem,
  hasItem,
  isPlayer,
  nowMs,
  safeTeleport,
  success,
} from "./util.js";

/** 记录每位玩家上次使用物品的时间，避免 itemUse / itemUseOn 重复触发 */
const lastUseAt = new Map();

/* ------------------------------ 使用物品 ------------------------------ */

function handleToolkitUse(player, itemStack) {
  if (!player?.isValid || !itemStack || itemStack.typeId !== CONFIG.itemId) return;

  const timestamp = nowMs();
  if (timestamp - (lastUseAt.get(player.id) ?? 0) < CONFIG.useCooldownMs) return;
  lastUseAt.set(player.id, timestamp);

  try {
    const settings = getSettings(player);
    if (player.isSneaking && settings.quickHome) {
      quickHome(player);
      return;
    }
    openMainMenu(player).catch((error) => {
      console.warn(`[ctk] 打开主菜单失败: ${error}`);
      fail(player, "界面打开失败，请重试。");
    });
  } catch (error) {
    console.warn(`[ctk] 处理物品使用失败: ${error}`);
  }
}

/** 潜行使用：直接回到第一个家园 */
function quickHome(player) {
  const homes = getHomes(player);
  if (homes.length === 0) {
    chat(player, "§7还没有设置家园，先带你打开面板。");
    openMainMenu(player).catch(() => {});
    return;
  }
  const home = homes[0];
  const origin = currentPoint(player);
  const result = safeTeleport(player, home);
  if (!result.ok) {
    fail(player, `传送失败：${result.message}`);
    return;
  }
  setBack(player, origin);
  success(player, `已回到 §f${home.name}§r（${dimensionName(home.dim)} ${formatPos(home)}）`);
}

/* ------------------------------ 首次进入赠送 ------------------------------ */

function ensureToolkit(player) {
  try {
    if (!player?.isValid) return;
    const settings = getSettings(player);
    if (settings.gifted) return;
    setSetting(player, "gifted", true);
    if (hasItem(player, CONFIG.itemId)) return;
    if (!giveItem(player, CONFIG.itemId, 1)) return;
    chat(player, "已发放 §b便捷工具箱§r。手持后 §e右键 / 点击屏幕 §r打开面板。");
    chat(player, "§8提示：潜行 + 使用 = 一键回家；也可以在工作台合成更多。");
  } catch (error) {
    console.warn(`[ctk] 发放工具箱失败: ${error}`);
  }
}

/* ------------------------------ 坐标 HUD ------------------------------ */

function updateHud() {
  for (const player of world.getPlayers()) {
    try {
      if (!getSettings(player).hud) continue;
      const location = player.location;
      actionBar(
        player,
        `§bXYZ §f${Math.round(location.x)} ${Math.round(location.y)} ${Math.round(location.z)}  §8| §b${dimensionName(
          player.dimension.id
        )} §8| §7面向 §f${facingName(player)}`
      );
    } catch {
      /* 玩家切换维度等瞬态错误直接跳过 */
    }
  }
}

/* ------------------------------ 事件注册 ------------------------------ */

/** 容器类方块：对它们使用工具箱时不抢交互，交给原版打开容器 */
function isContainerBlock(block) {
  try {
    return !!block?.getComponent("minecraft:inventory");
  } catch {
    return false;
  }
}

function bootstrap() {
  // 使用工具箱：电脑右键 / 手机点击屏幕（空中）
  world.afterEvents.itemUse.subscribe((event) => handleToolkitUse(event.source, event.itemStack));

  // 备用触发：手机点按方块时 itemUse 不一定触发，用方块交互事件兜底
  world.afterEvents.playerInteractWithBlock.subscribe((event) => {
    if (!event.isFirstEvent) return;
    if (!event.itemStack || event.itemStack.typeId !== CONFIG.itemId) return;
    if (isContainerBlock(event.block)) return;
    handleToolkitUse(event.player, event.itemStack);
  });

  // 进入世界 / 重生：补发工具箱
  world.afterEvents.playerSpawn.subscribe(({ player }) => {
    system.runTimeout(() => ensureToolkit(player), 40);
  });

  // 死亡：记录死亡点
  world.afterEvents.entityDie.subscribe((event) => {
    const entity = event.deadEntity;
    if (!isPlayer(entity)) return;
    try {
      if (!getSettings(entity).trackDeath) return;
      const point = currentPoint(entity);
      setDeath(entity, { ...point, cause: event.damageSource?.cause ?? "unknown" });
      chat(entity, `§c死亡点已记录§7（${dimensionName(point.dim)} ${formatPos(point)}），重生后可一键返回。`);
    } catch (error) {
      console.warn(`[ctk] 记录死亡点失败: ${error}`);
    }
  });

  // 离开：清理内存中的计时
  world.afterEvents.playerLeave.subscribe((event) => lastUseAt.delete(event.playerId));

  // 坐标 HUD
  system.runInterval(updateHud, CONFIG.hudIntervalTicks);

  console.warn(`[ctk] 便捷工具箱 v${CONFIG.version} 已加载`);
}

bootstrap();
