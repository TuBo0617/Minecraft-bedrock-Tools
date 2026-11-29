/**
 * 玩家数据持久化：基于动态属性（Dynamic Property），随世界存档保存。
 * 所有键名均带 ctk: 前缀，避免与其它模组冲突。
 */
import { CONFIG, DEFAULT_SETTINGS } from "./config.js";

const KEYS = Object.freeze({
  homes: "ctk:homes",
  death: "ctk:death",
  back: "ctk:back",
  settings: "ctk:settings",
});

function readJSON(holder, key, fallback) {
  try {
    const raw = holder.getDynamicProperty(key);
    if (typeof raw !== "string" || raw.length === 0) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(holder, key, value) {
  try {
    holder.setDynamicProperty(key, JSON.stringify(value));
  } catch {
    /* 动态属性写入失败（例如超长）时静默忽略 */
  }
}

function isValidPoint(point) {
  return (
    point &&
    typeof point.x === "number" &&
    typeof point.y === "number" &&
    typeof point.z === "number" &&
    typeof point.dim === "string"
  );
}

/* ------------------------------ 家园 ------------------------------ */

export function getHomes(player) {
  const raw = readJSON(player, KEYS.homes, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((home) => home && isValidPoint(home) && typeof home.name === "string")
    .slice(0, CONFIG.maxHomes);
}

export function saveHomes(player, homes) {
  writeJSON(player, KEYS.homes, homes.slice(0, CONFIG.maxHomes));
}

/** 新增家园，返回新的家园对象；已存在同名家园则覆盖 */
export function addHome(player, name, point) {
  const homes = getHomes(player);
  const trimmed = name.trim();
  const existingIndex = homes.findIndex((home) => home.name === trimmed);
  const home = { ...point, name: trimmed, t: Date.now() };
  if (existingIndex >= 0) {
    homes[existingIndex] = home;
    saveHomes(player, homes);
    return { home, replaced: true };
  }
  homes.push(home);
  saveHomes(player, homes);
  return { home, replaced: false };
}

export function removeHome(player, index) {
  const homes = getHomes(player);
  if (index < 0 || index >= homes.length) return false;
  homes.splice(index, 1);
  saveHomes(player, homes);
  return true;
}

/* ------------------------------ 死亡点 ------------------------------ */

export function getDeath(player) {
  const point = readJSON(player, KEYS.death, null);
  return isValidPoint(point) ? point : null;
}

export function setDeath(player, point) {
  writeJSON(player, KEYS.death, { ...point, t: Date.now() });
}

export function clearDeath(player) {
  try {
    player.setDynamicProperty(KEYS.death, undefined);
  } catch {
    /* 忽略 */
  }
}

/* ------------------------------ 返回点 ------------------------------ */

export function getBack(player) {
  const point = readJSON(player, KEYS.back, null);
  return isValidPoint(point) ? point : null;
}

export function setBack(player, point) {
  writeJSON(player, KEYS.back, { ...point, t: Date.now() });
}

export function clearBack(player) {
  try {
    player.setDynamicProperty(KEYS.back, undefined);
  } catch {
    /* 忽略 */
  }
}

/* ------------------------------ 设置 ------------------------------ */

export function getSettings(player) {
  const stored = readJSON(player, KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...(stored && typeof stored === "object" ? stored : {}) };
}

export function setSetting(player, key, value) {
  const settings = getSettings(player);
  settings[key] = value;
  writeJSON(player, KEYS.settings, settings);
  return settings;
}

/** 清除本模组在该玩家身上的全部数据 */
export function resetPlayerData(player) {
  for (const key of Object.values(KEYS)) {
    try {
      player.setDynamicProperty(key, undefined);
    } catch {
      /* 忽略 */
    }
  }
}
