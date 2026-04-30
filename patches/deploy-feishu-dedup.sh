#!/bin/bash
# Feishu 消息去重补丁 - 简化部署版
# 用途：直接复制修改好的文件到 OpenClaw 安装目录

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔧 部署 Feishu 消息去重补丁..."
echo ""

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FILES_DIR="$SCRIPT_DIR/feishu-files"

# 检查文件目录是否存在
if [ ! -d "$FILES_DIR" ]; then
  echo -e "${RED}❌ Error: 找不到补丁文件目录: $FILES_DIR${NC}"
  echo "请确保 feishu-files/ 目录存在并包含以下文件："
  echo "  - dedup.ts"
  echo "  - bot.ts"
  exit 1
fi

# 检查必需文件
REQUIRED_FILES=("dedup.ts" "bot.ts")
for file in "${REQUIRED_FILES[@]}"; do
  if [ ! -f "$FILES_DIR/$file" ]; then
    echo -e "${RED}❌ Error: 缺少文件: $FILES_DIR/$file${NC}"
    exit 1
  fi
done

echo -e "${GREEN}✅ 找到所有必需文件${NC}"
echo ""

# 自动检测 OpenClaw 安装路径
OPENCLAW_PATH=$(which openclaw 2>/dev/null || echo "")
if [ -z "$OPENCLAW_PATH" ]; then
  echo -e "${RED}❌ Error: 找不到 openclaw 命令${NC}"
  echo "请确保 OpenClaw 已安装并在 PATH 中"
  exit 1
fi

# 获取 Node.js 模块路径
NODE_MODULES=$(dirname $(dirname "$OPENCLAW_PATH"))/lib/node_modules
FEISHU_DIR="$NODE_MODULES/openclaw/extensions/feishu"

echo -e "${YELLOW}📦 OpenClaw 路径: $OPENCLAW_PATH${NC}"
echo -e "${YELLOW}📁 Feishu 扩展: $FEISHU_DIR${NC}"
echo ""

# 检查 feishu 扩展是否存在
if [ ! -d "$FEISHU_DIR" ]; then
  echo -e "${RED}❌ Error: Feishu 扩展目录不存在${NC}"
  echo "路径: $FEISHU_DIR"
  exit 1
fi

if [ ! -d "$FEISHU_DIR/src" ]; then
  echo -e "${RED}❌ Error: Feishu src 目录不存在${NC}"
  echo "路径: $FEISHU_DIR/src"
  exit 1
fi

# 创建备份目录
BACKUP_DIR="$HOME/.openclaw/workspace/patches/feishu-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo -e "${YELLOW}💾 备份目录: $BACKUP_DIR${NC}"
echo ""

# 备份原始文件（如果存在）
echo "📦 备份原始文件..."
if [ -f "$FEISHU_DIR/src/bot.ts" ]; then
  cp "$FEISHU_DIR/src/bot.ts" "$BACKUP_DIR/bot.ts.original"
  echo "  ✓ bot.ts → $BACKUP_DIR/bot.ts.original"
fi

if [ -f "$FEISHU_DIR/src/dedup.ts" ]; then
  cp "$FEISHU_DIR/src/dedup.ts" "$BACKUP_DIR/dedup.ts.original"
  echo "  ✓ dedup.ts → $BACKUP_DIR/dedup.ts.original"
fi

echo ""

# 部署新文件
echo "🚀 部署补丁文件..."

cp "$FILES_DIR/dedup.ts" "$FEISHU_DIR/src/dedup.ts"
echo -e "  ${GREEN}✓ dedup.ts${NC}"

cp "$FILES_DIR/bot.ts" "$FEISHU_DIR/src/bot.ts"
echo -e "  ${GREEN}✓ bot.ts${NC}"

echo ""
echo -e "${GREEN}✅ 补丁部署成功！${NC}"
echo ""
echo "📝 接下来："
echo "  1. 重启 Gateway: ${YELLOW}openclaw gateway restart${NC}"
echo "  2. 检查日志: ${YELLOW}openclaw gateway logs${NC}"
echo ""
echo "💡 如需回滚，原始文件已备份到:"
echo "   ${YELLOW}$BACKUP_DIR${NC}"
