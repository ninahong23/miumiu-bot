# feishu-file-sender - 飞书文件发送技能

## 技能描述

通过飞书 API 将本地文件发送到飞书群聊或私聊窗口，支持多种文件格式（MD、PDF、PNG、JPG 等）。解决"只发送文件路径而非实际文件"的问题。

---

## 安装步骤

### 步骤 1：创建技能目录

```bash
mkdir -p ~/.openclaw/workspace/skills/feishu-file-sender/scripts
```

### 步骤 2：创建技能配置文件

将本文件保存为 `~/.openclaw/workspace/skills/feishu-file-sender/SKILL.md`

### 步骤 3：创建发送脚本

创建文件 `~/.openclaw/workspace/skills/feishu-file-sender/scripts/send-file.sh`：

```bash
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
```

### 步骤 4：赋予执行权限

```bash
chmod +x ~/.openclaw/workspace/skills/feishu-file-sender/scripts/send-file.sh
```

### 步骤 5：在 AGENTS.md 中注册技能

在 `~/.openclaw/workspace/AGENTS.md` 的"技能索引"部分添加：

```markdown
- `feishu-file-sender` - 飞书文件发送
```

---

## 使用方法

### 方法 1：命令行调用

```bash
cd ~/.openclaw/workspace/skills/feishu-file-sender/scripts
./send-file.sh /path/to/file.md oc_xxxxxxx
```

### 方法 2：在 AI 对话中调用

AI 自动调用 `message` 工具：

```javascript
message(action=send,
        channel=feishu,
        filePath="/绝对路径/文件.md",
        filename="显示的文件名.md")
```

### 方法 3：创建快捷命令

在 `~/.bashrc` 或 `~/.zshrc` 添加：

```bash
alias feishu-send='~/.openclaw/workspace/skills/feishu-file-sender/scripts/send-file.sh'
```

使用：
```bash
feishu-send /path/to/file.md oc_xxxxxxx
```

---

## 支持的文件格式

| 类型 | 扩展名 | 大小限制 |
|------|--------|---------|
| 文档 | .md, .txt, .pdf, .docx | <50MB |
| 图片 | .png, .jpg, .jpeg, .gif | <10MB |
| 表格 | .xlsx, .csv | <50MB |
| 压缩包 | .zip, .tar.gz | <100MB |

---

## 常见问题

### Q1: 发送后显示的是路径而不是文件？

**原因**：飞书机器人缺少文件上传权限

**解决**：
1. 登录飞书开放平台：https://open.feishu.cn
2. 进入应用管理 → 权限管理
3. 开通以下权限：
   - `im:resource`（文件资源上传）
   - `im:message`（消息发送）
4. 重新发布应用

### Q2: 文件大小超限？

**解决**：
- >100MB 的文件建议先压缩
- 或使用飞书云文档链接代替

### Q3: 如何获取聊天 ID？

**方法**：
1. 群聊：飞书群设置 → 群 ID（`oc_xxxxxxx` 格式）
2. 私聊：使用 `feishu_chat` 工具查询

---

## 完整示例

### 示例 1：发送 MD 报告到群聊

```bash
./send-file.sh \
    /home/ecs-user/.openclaw/workspace/reports/AI_E-Ink_Debate_Summary.md \
    oc_e8d59bc4ef54376526200b1a26c60d77
```

### 示例 2：发送 PNG 截图到私聊

```bash
./send-file.sh \
    /home/ecs-user/.openclaw/screenshots/snapshot.png \
    ou_bc1aa026a462a168308c6bbe57fdc4fd
```

---

## 技能测试

安装完成后，运行以下命令测试：

```bash
# 创建测试文件
echo "# 测试文件" > /tmp/test-feishu-send.md

# 发送测试
./send-file.sh /tmp/test-feishu-send.md oc_e8d59bc4ef54376526200b1a26c60d77

# 清理
rm /tmp/test-feishu-send.md
```

如果飞书收到文件，说明安装成功！✅

---

## 依赖项

- OpenClaw CLI（已安装）
- 飞书开放平台应用凭证（已配置）
- bash shell

---

*技能版本：V1.0 | 创建时间：2026-03-19*
