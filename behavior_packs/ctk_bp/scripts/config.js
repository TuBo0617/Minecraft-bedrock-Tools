/**
 * 便捷工具箱 Convenient Toolkit
 * 全局配置常量。修改这里即可调整数值，无需改动其它文件。
 */

export const CONFIG = Object.freeze({
  /** 命名空间，用于动态属性键名前缀 */
  namespace: "ctk",
  /** 便捷工具箱物品的完整标识符 */
  itemId: "ctk:toolkit",
  /** 当前版本号（Alpha 阶段） */
  version: "0.1.0-alpha",
  /** 项目仓库地址 */
  repo: "https://github.com/TuBo0617/Minecraft-bedrock-Tools",
  /** 作者 */
  author: "TuBo0617",
  /** 家园数量上限 */
  maxHomes: 5,
  /** 连续使用物品的冷却（毫秒），防止 itemUse / itemUseOn 双触发 */
  useCooldownMs: 350,
  /** 坐标 HUD 刷新间隔（刻） */
  hudIntervalTicks: 10,
  /** 增益持续时间（刻），默认 10 分钟 */
  effectDurationTicks: 20 * 60 * 10,
  /** 聊天栏提示前缀 */
  chatPrefix: "§b§l[便捷工具箱]§r",
  /** 面板中的分隔线 */
  divider: "§8------------------------",
});

/** 可一键开关的增益效果表 */
export const EFFECT_PRESETS = Object.freeze([
  { id: "night_vision", label: "夜视", amplifier: 0, note: "黑暗中也看得清" },
  { id: "speed", label: "速度 II", amplifier: 1, note: "移动速度提升 40%" },
  { id: "haste", label: "急迫 II", amplifier: 1, note: "挖掘速度提升" },
  { id: "regeneration", label: "生命恢复 II", amplifier: 1, note: "持续恢复生命值" },
  { id: "water_breathing", label: "水下呼吸", amplifier: 0, note: "水下不再窒息" },
  { id: "resistance", label: "抗性提升 II", amplifier: 1, note: "受到的伤害降低" },
]);

/** 时间快捷设置 */
export const TIME_PRESETS = Object.freeze([
  { label: "清晨 06:00", tick: 0 },
  { label: "正午 12:00", tick: 6000 },
  { label: "黄昏 18:00", tick: 12000 },
  { label: "深夜 00:00", tick: 18000 },
]);

/** 默认玩家设置 */
export const DEFAULT_SETTINGS = Object.freeze({
  /** 坐标 HUD */
  hud: true,
  /** 自动记录死亡点 */
  trackDeath: true,
  /** 潜行 + 使用工具箱 = 一键回家 */
  quickHome: true,
  /** 是否已发放过初始工具箱 */
  gifted: false,
});
