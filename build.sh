#!/usr/bin/env bash
# 一键打包：把行为包与资源包压成一个 .mcaddon
set -euo pipefail
cd "$(dirname "$0")"

VERSION="$(node -p "require('./package.json').version")"
NAME="ConvenientToolkit-v${VERSION}.mcaddon"
OUT_DIR="dist"

rm -rf build
mkdir -p build "${OUT_DIR}"

cp -R behavior_packs/ctk_bp build/ctk_bp
cp -R resource_packs/ctk_rp build/ctk_rp
find build -name '.DS_Store' -delete

rm -f "${OUT_DIR}/${NAME}"
( cd build && zip -rq "../${OUT_DIR}/${NAME}" ctk_bp ctk_rp )

echo "已生成 ${OUT_DIR}/${NAME}"
echo "大小: $(du -h "${OUT_DIR}/${NAME}" | cut -f1)"
