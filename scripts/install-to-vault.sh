#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: ./scripts/install-to-vault.sh /absolute/path/to/your/vault"
  exit 1
fi

VAULT_PATH="$1"
PLUGIN_DIR="$VAULT_PATH/.obsidian/plugins/museum-desk"
PAGES_DIR="$VAULT_PATH/Museum Desk/Pages"
ASSETS_DIR="$VAULT_PATH/Museum Desk/Assets"
DATA_DIR="$VAULT_PATH/Museum Desk/Data"

mkdir -p "$PLUGIN_DIR" "$PAGES_DIR" "$ASSETS_DIR" "$DATA_DIR"
mkdir -p "$VAULT_PATH/学习记录/英语学习/单词本" "$VAULT_PATH/工作记录"

cp manifest.json "$PLUGIN_DIR/manifest.json"
cp main.js "$PLUGIN_DIR/main.js"
cp styles.css "$PLUGIN_DIR/styles.css"
cp README.md "$PLUGIN_DIR/README.md"
cp -R templates "$PLUGIN_DIR/templates"
cp defaults/data.json "$PLUGIN_DIR/data.json"
cp defaults/assets/* "$ASSETS_DIR/"
cp templates/*.md "$PAGES_DIR/"

if [ ! -f "$VAULT_PATH/学习记录/学习记录主页.md" ]; then
  printf '# 学习记录主页\n\n' > "$VAULT_PATH/学习记录/学习记录主页.md"
fi

if [ ! -f "$VAULT_PATH/学习记录/英语学习/英语学习主页.md" ]; then
  printf '# 英语学习主页\n\n' > "$VAULT_PATH/学习记录/英语学习/英语学习主页.md"
fi

if [ ! -f "$VAULT_PATH/工作记录/工作记录主页.md" ]; then
  printf '# 工作记录主页\n\n' > "$VAULT_PATH/工作记录/工作记录主页.md"
fi

if [ ! -f "$VAULT_PATH/Museum Desk/Inbox.md" ]; then
  printf '# Inbox\n\n' > "$VAULT_PATH/Museum Desk/Inbox.md"
fi

if [ ! -f "$VAULT_PATH/Museum Desk/Mood Log.md" ]; then
  printf '# Mood Log\n\n' > "$VAULT_PATH/Museum Desk/Mood Log.md"
fi

echo "Museum Desk 1.0.1 installed to: $VAULT_PATH"
