/**
 * 通用工具函数：消息、坐标格式化、安全传送、物品发放等。
 */
import { ItemStack, system, world } from "@minecraft/server";
import { CONFIG } from "./config.js";

/** 等待若干游戏刻（1 秒 = 20 刻） */
export const sleep = (ticks) => new Promise((resolve) => system.runTimeout(resolve, ticks));

/** 向玩家发送带前缀的聊天消息 */
export function chat(player, text) {
  try {
    player.sendMessage(`${CONFIG.chatPrefix} ${text}`);
  } catch {
    /* 玩家已离线时忽略 */
  }
}

/** 成功提示 */
export function success(player, text) {
  chat(player, `§a${text}`);
}

/** 失败 / 警告提示 */
export function fail(player, text) {
  chat(player, `§c${text}`);
}

/** 在物品栏上方显示一行提示 */
export function actionBar(player, text) {
  try {
    player.onScreenDisplay.setActionBar(text);
  } catch {
    /* 忽略界面异常 */
  }
}

/** 维度 ID -> 中文名 */
export function dimensionName(dimensionId) {
  switch (dimensionId) {
    case "minecraft:overworld":
      return "主世界";
    case "minecraft:nether":
      return "下界";
    case "minecraft:the_end":
      return "末地";
    default:
      return dimensionId ? dimensionId.replace("minecraft:", "") : "未知维度";
  }
}

/** 把坐标格式化为「X, Y, Z」 */
export function formatPos(location, withDecimals = false) {
  const fmt = (value) => (withDecimals ? (Math.round(value * 10) / 10).toFixed(1) : String(Math.round(value)));
  return `${fmt(location.x)}, ${fmt(location.y)}, ${fmt(location.z)}`;
}

/** 玩家朝向（中文方位） */
const DIRECTIONS = ["南", "西南", "西", "西北", "北", "东北", "东", "东南"];
export function facingName(player) {
  try {
    const yaw = ((player.getRotation().y % 360) + 360) % 360;
    return DIRECTIONS[Math.round(yaw / 45) % 8];
  } catch {
    return "?";
  }
}

/** 判断实体是否为玩家 */
export function isPlayer(entity) {
  return !!entity && entity.typeId === "minecraft:player";
}

/**
 * 安全传送：自动加载目标维度，失败时返回原因而不是抛错。
 * @param {import("@minecraft/server").Player} player
 * @param {{x:number,y:number,z:number,dim:string}} point
 */
export function safeTeleport(player, point) {
  if (!player?.isValid) return { ok: false, message: "玩家已离线" };
  let dimension;
  try {
    dimension = world.getDimension(point.dim);
  } catch {
    return { ok: false, message: `维度 ${point.dim} 不存在` };
  }
  try {
    player.teleport({ x: point.x, y: point.y, z: point.z }, { dimension });
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error?.message ? String(error.message) : String(error) };
  }
}

/** 读取玩家当前所在位置（可直接存入动态属性） */
export function currentPoint(player) {
  const location = player.location;
  return {
    x: Math.round(location.x * 100) / 100,
    y: Math.round(location.y * 100) / 100,
    z: Math.round(location.z * 100) / 100,
    dim: player.dimension.id,
  };
}

/** 在玩家脚下掉落 / 放入背包一个物品 */
export function giveItem(player, itemId, amount = 1) {
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory?.container;
  if (!container) return false;
  const leftover = container.addItem(new ItemStack(itemId, amount));
  if (leftover) {
    try {
      player.dimension.spawnItem(leftover, player.location);
    } catch {
      /* 掉落实体失败时忽略 */
    }
  }
  return true;
}

/** 检查背包中是否已有指定物品 */
export function hasItem(player, itemId) {
  const container = player.getComponent("minecraft:inventory")?.container;
  if (!container) return false;
  for (let slot = 0; slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item && item.typeId === itemId) return true;
  }
  return false;
}

/** 清理家园名称中的颜色代码与多余空白 */
export function sanitizeName(raw, fallback) {
  let name = String(raw ?? "").replace(/§./g, "").trim();
  if (!name) name = fallback;
  if (name.length > 16) name = name.slice(0, 16);
  return name;
}

/** 当前时间戳（毫秒） */
export function nowMs() {
  return Date.now();
}

/** 人类可读的时间 */
export function formatClock(timestamp) {
  try {
    const date = new Date(timestamp);
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  } catch {
    return "未知时间";
  }
}
