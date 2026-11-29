#!/usr/bin/env node
/**
 * 轻量校验脚本，本地与 CI 共用：
 * 1. 所有 JSON 可解析；
 * 2. 两个 manifest 结构完整、UUID 唯一；
 * 3. 物品 / 配方 / 贴图引用一致；
 * 4. 脚本语法可解析（ES Module）。
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const root = process.cwd();
const errors = [];
const notes = [];

function walk(dir) {
  const entries = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "build" || entry.name === "dist" || entry.name === ".git") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) entries.push(...walk(full));
    else entries.push(full);
  }
  return entries;
}

const files = walk(root);

/* 1. JSON */
const jsonFiles = files.filter((file) => file.endsWith(".json"));
for (const file of jsonFiles) {
  try {
    JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    errors.push(`${relative(root, file)} JSON 解析失败: ${error.message}`);
  }
}
notes.push(`JSON 文件 ${jsonFiles.length} 个`);

/* 2. manifest */
const manifests = [
  "behavior_packs/ctk_bp/manifest.json",
  "resource_packs/ctk_rp/manifest.json",
].map((path) => ({ path, data: JSON.parse(readFileSync(join(root, path), "utf8")) }));

const uuids = new Set();
for (const { path, data } of manifests) {
  if (data.format_version !== 2) errors.push(`${path}: format_version 应为 2`);
  if (!data.header?.name) errors.push(`${path}: 缺少 header.name`);
  if (!Array.isArray(data.header?.version)) errors.push(`${path}: 缺少 header.version`);
  if (!Array.isArray(data.header?.min_engine_version)) errors.push(`${path}: 缺少 header.min_engine_version`);
  if (!Array.isArray(data.modules) || data.modules.length === 0) errors.push(`${path}: 缺少 modules`);

  for (const uuid of [data.header?.uuid, ...(data.modules ?? []).map((module) => module.uuid)]) {
    if (!uuid) {
      errors.push(`${path}: 存在空 UUID`);
      continue;
    }
    if (uuids.has(uuid)) errors.push(`${path}: UUID 重复 ${uuid}`);
    uuids.add(uuid);
  }
}
notes.push(`清单 ${manifests.length} 个，UUID ${uuids.size} 个`);

/* 3. 物品 / 配方 / 贴图引用 */
const itemPath = "behavior_packs/ctk_bp/items/toolkit.json";
const recipePath = "behavior_packs/ctk_bp/recipes/toolkit.json";
const texturePath = "resource_packs/ctk_rp/textures/item_texture.json";

const item = JSON.parse(readFileSync(join(root, itemPath), "utf8"))["minecraft:item"];
const itemId = item.description.identifier;
const iconKey = item.components["minecraft:icon"];

const recipe = JSON.parse(readFileSync(join(root, recipePath), "utf8"))["minecraft:recipe_shaped"];
if (recipe.result.item !== itemId) errors.push(`配方产物 ${recipe.result.item} 与物品 ${itemId} 不一致`);

const textureData = JSON.parse(readFileSync(join(root, texturePath), "utf8")).texture_data;
if (!textureData[iconKey]) errors.push(`item_texture.json 中缺少图标键 ${iconKey}`);

for (const entry of Object.values(textureData)) {
  const textureFile = join(root, "resource_packs/ctk_rp", `${entry.textures}.png`);
  if (!existsSync(textureFile)) errors.push(`缺少贴图文件 ${relative(root, textureFile)}`);
}

for (const lang of ["en_US.lang", "zh_CN.lang"]) {
  const langPath = join(root, "resource_packs/ctk_rp/texts", lang);
  if (!existsSync(langPath)) errors.push(`缺少语言文件 ${lang}`);
  else if (!readFileSync(langPath, "utf8").includes("item.ctk:toolkit.name")) {
    errors.push(`${lang} 缺少物品名称键 item.ctk:toolkit.name`);
  }
}
notes.push(`物品 ${itemId}，图标 ${iconKey}`);

/* 4. 脚本语法 */
const scriptDir = join(root, "behavior_packs/ctk_bp/scripts");
const scripts = readdirSync(scriptDir).filter((name) => name.endsWith(".js"));
const tempDir = mkdtempSync(join(tmpdir(), "ctk-check-"));
try {
  for (const script of scripts) {
    const target = join(tempDir, script.replace(/\.js$/, ".mjs"));
    copyFileSync(join(scriptDir, script), target);
    try {
      execFileSync(process.execPath, ["--check", target], { stdio: "pipe" });
    } catch (error) {
      errors.push(`${script} 语法错误: ${error.stderr?.toString() || error.message}`);
    }
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
notes.push(`脚本 ${scripts.length} 个`);

/* 输出 */
for (const note of notes) console.log(`· ${note}`);
if (errors.length > 0) {
  console.error("\n校验失败：");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("\n全部检查通过 ✓");
