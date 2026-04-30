#!/bin/bash
# 飞书文件发送脚本
# 用法：./send-file.sh <文件路径> <目标聊天 ID>

FILE_PATH="$1"
CHAT_ID="$2"

if [ -z "$FILE_PATH" ] || [ -z "$CHAT_ID" ]; then
    echo "用法：./send-file.sh <文件路径> <目标聊天 ID>"
    echo "示例：./send-file.sh /path/to/file.md oc_xxxxxxx"
    exit 1
fi

# 检查文件是否存在
if [ ! -f "$FILE_PATH" ]; then
    echo "错误：文件不存在 - $FILE_PATH"
    exit 1
fi

# 获取文件名
FILENAME=$(basename "$FILE_PATH")

# 使用 openclaw message 工具发送
openclaw message send \
    --channel feishu \
    --target "chat:$CHAT_ID" \
    --file "$FILE_PATH" \
    --filename "$FILENAME"

echo "✅ 文件已发送：$FILENAME"
