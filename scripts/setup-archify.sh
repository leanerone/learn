#!/usr/bin/env bash
# 安装 Archify 渲染工具到 tools/archify(gitignore,引用不搬运)
# 只取渲染必需目录,约 6.5MB;源仓库 2GB 含视频素材,勿全量 clone
set -e
cd "$(dirname "$0")/.."
if [ -d tools/archify/bin ]; then echo "tools/archify 已存在"; exit 0; fi
TMP=$(mktemp -d)
git clone --depth 1 --filter=blob:none --sparse https://github.com/tt-a1i/archify.git "$TMP/src"
cd "$TMP/src"
git sparse-checkout set archify/bin archify/renderers archify/assets archify/scripts archify/locales archify/schemas archify/recipes archify/references
cd - >/dev/null
mkdir -p tools
cp -r "$TMP/src/archify" tools/archify
rm -rf "$TMP"
echo "✓ tools/archify 就绪,运行: node scripts/gen-visuals.mjs"