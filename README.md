# 便捷工具箱 · Convenient Toolkit

> Minecraft 基岩版（Bedrock Edition）便捷工具模组 · **Alpha 0.1.0**

一个开箱即用的「随身终端」：合成或领取一个**便捷工具箱**，手持使用即可打开原生面板，完成家园传送、死亡点回溯、坐标 HUD、状态加成、时间天气等日常操作。界面基于基岩版原生表单，**手机触屏、电脑键鼠、手柄操作方式完全一致**。

---

## 功能一览

| 功能 | 说明 |
| --- | --- |
| 家园传送 | 最多保存 5 个家园，支持命名、跨维度传送、单独删除 |
| 死亡点回溯 | 死亡时自动记录位置（维度 + 坐标），重生后一键返回 |
| 返回上一位置 | 每次传送前自动记录出发点，可随时「撤销」本次传送 |
| 坐标 HUD | 在物品栏上方常驻显示 X / Y / Z、所在维度与朝向，可随时开关 |
| 状态加成 | 夜视、速度 II、急迫 II、生命恢复 II、水下呼吸、抗性提升 II，一键开关／清除 |
| 时间与天气 | 清晨／正午／黄昏／深夜一键切换；晴／雨／雷暴一键切换 |
| 传送到玩家 | 列出在线玩家、维度、坐标与距离，确认后传送 |
| 潜行一键回家 | 潜行 + 使用工具箱，直接回到第一个家园 |

所有数据保存在玩家动态属性中，随世界存档持久化；多人游戏中每位玩家的家园、死亡点、开关互不影响。

## 安装

### 手机（Android / iOS）

1. 下载 Release 中的 `ConvenientToolkit-v0.1.0-alpha.mcaddon`。
2. 用「文件」/ 文件管理器点击该文件，选择 **Minecraft** 打开（iOS 也可用分享菜单选择 Minecraft）。
3. 游戏会自动导入行为包与资源包。

### 电脑（Windows / macOS）

1. 下载 `ConvenientToolkit-v0.1.0-alpha.mcaddon`，双击即可导入。
2. 或在「设置 → 存储 → 行为包 / 资源包」中手动导入。

### 服务器

将压缩包内的 `ctk_bp`、`ctk_rp` 分别解压到服务器的 `behavior_packs/`、`resource_packs/`，并在 `world_behavior_packs.json`、`world_resource_packs.json` 中引用。

### 启用

创建或编辑世界时，在「行为包」中启用 **便捷工具箱 · Convenient Toolkit**，并同时启用对应资源包（用于物品贴图与名称）。脚本功能不依赖「允许作弊」开关，但建议先备份存档。

## 使用

| 操作 | 效果 |
| --- | --- |
| 手持工具箱 + 右键（手机：点击屏幕） | 打开主面板 |
| 手持工具箱 + 潜行 + 使用 | 直接回到第一个家园 |
| 首次进入世界 | 自动获得 1 个工具箱 |
| 面板「设置与关于」→「获取一个便捷工具箱」 | 补领工具箱 |

### 合成配方

工作台按下列图案摆放（铁锭 ×8 + 红石 ×4 + 指南针 ×1）：

| | | |
| --- | --- | --- |
| 铁锭 | 红石 | 铁锭 |
| 红石 | 指南针 | 红石 |
| 铁锭 | 红石 | 铁锭 |

## 兼容性

| 项目 | 说明 |
| --- | --- |
| 游戏版本 | Minecraft 基岩版 **1.21.90 及以上**（含最新正式版） |
| 脚本 API | `@minecraft/server` 2.0.0、`@minecraft/server-ui` 2.0.0（正式版模块，无需开启实验性玩法） |
| 平台 | Android、iOS / iPadOS、Windows、macOS、主机（同一份包） |
| 多人 | 支持，数据按玩家独立保存 |

## 目录结构

```
.
├── behavior_packs/ctk_bp/      # 行为包：清单、物品、配方、脚本
│   ├── items/toolkit.json
│   ├── recipes/toolkit.json
│   └── scripts/                # main / menus / storage / util / config
├── resource_packs/ctk_rp/      # 资源包：贴图、物品名本地化
│   ├── textures/items/
│   └── texts/
├── tools/validate.mjs          # 本地 / CI 校验脚本
├── build.sh                    # 一键打包 .mcaddon
└── dist/                       # 打包产物（不入库）
```

## 开发与构建

```bash
node tools/validate.mjs   # 校验 JSON、清单结构与脚本语法
bash build.sh             # 生成 dist/ConvenientToolkit-v0.1.0-alpha.mcaddon
```

脚本为纯 ES Module，入口 `behavior_packs/ctk_bp/scripts/main.js`。修改数值（家园上限、增益时长、HUD 刷新频率等）只需编辑 `scripts/config.js`，同时记得同步两个 `manifest.json` 与 `package.json` 中的版本号。

## 已知限制（Alpha）

- Alpha 阶段，功能与数值仍可能调整；跨版本升级前建议备份存档。
- 传送为「原坐标落点」，若目标位置被方块占据，可能被卡住或掉落，请谨慎在岩浆、虚空附近设置家园。
- 时间与天气对全部玩家生效；本模组定位为私人世界 / 好友服的便捷工具，不建议用于公共竞技服。
- 尚未覆盖全部平台逐一实测，欢迎在 [Issues](https://github.com/TuBo0617/mcbe-convenient-toolkit/issues) 反馈。

## 许可证

[MIT](LICENSE) © 2026 TuBo0617

本项目与 Mojang Studios、Microsoft 无关联。「Minecraft」为其各自权利人的商标。
