# 🔧 OpenClaw Patches

OpenClaw 补丁和修改文件管理。

---

## 📦 Feishu 消息去重补丁

### 功能说明

防止 AI 重复回复同一条飞书消息。

**原理：**
- 记录已回复的消息 ID 到本地文件 `~/.openclaw/workspace/memory/feishu_replied.json`
- 每次收到消息前检查是否已回复
- 保留 7 天的记录，自动清理过期数据

**修改的文件：**
1. `dedup.ts` - 新增去重模块
2. `bot.ts` - 修改消息处理逻辑

---

## 🚀 快速部署

直接复制修改好的文件到 OpenClaw 安装目录：

```bash
# 1. 进入 patches 目录
cd ~/.openclaw/workspace/patches

# 2. 给脚本执行权限
chmod +x deploy-feishu-dedup.sh

# 3. 执行部署
./deploy-feishu-dedup.sh

# 4. 重启 Gateway
openclaw gateway restart
```

**工作流程：**
```
feishu-files/
├── dedup.ts    ←─ 修改好的文件
└── bot.ts      ←─ 修改好的文件
         ↓
deploy-feishu-dedup.sh
         ↓
自动复制到 OpenClaw 安装目录
         ↓
重启 Gateway 生效
```

---

## 📁 目录结构

```
patches/
├── README.md                    # 本文件
├── QUICK_START.md              # 快速开始指南
├── deploy-feishu-dedup.sh      # 部署脚本
└── feishu-files/               # 修改好的文件备份
    ├── dedup.ts                # 去重模块
    └── bot.ts                  # 修改后的 bot.ts
```

---

## 🔄 更新流程

### 本地修改后同步到服务器

1. **本地修改代码**
   ```bash
   # 编辑 OpenClaw 源码
   vim ~/.nvm/versions/node/v22.18.0/lib/node_modules/openclaw/extensions/feishu/src/bot.ts
   ```

2. **备份到 patches**
   ```bash
   cp ~/.nvm/versions/node/v22.18.0/lib/node_modules/openclaw/extensions/feishu/src/bot.ts \
      ~/.openclaw/workspace/patches/feishu-files/bot.ts
   ```

3. **提交到 Git**
   ```bash
   cd ~/.openclaw/workspace
   git add patches/feishu-files/
   git commit -m "Update feishu dedup patch"
   git push
   ```

4. **服务器部署**
   ```bash
   # SSH 登录服务器
   ssh your-server

   # 拉取最新代码
   cd ~/.openclaw/workspace
   git pull

   # 部署补丁
   cd patches
   ./deploy-feishu-dedup.sh

   # 重启
   openclaw gateway restart
   ```

---

## 🛡️ 备份与回滚

### 自动备份

每次运行 `deploy-feishu-dedup.sh` 都会自动备份原始文件到：
```
~/.openclaw/workspace/patches/feishu-backup-YYYYMMDD-HHMMSS/
```

### 手动回滚

```bash
# 找到最新备份
ls -lt ~/.openclaw/workspace/patches/ | grep feishu-backup

# 回滚
BACKUP_DIR=~/.openclaw/workspace/patches/feishu-backup-20260211-153000
cp $BACKUP_DIR/bot.ts.original \
   ~/.nvm/versions/node/v22.18.0/lib/node_modules/openclaw/extensions/feishu/src/bot.ts

# 如果有 dedup.ts 备份
rm ~/.nvm/versions/node/v22.18.0/lib/node_modules/openclaw/extensions/feishu/src/dedup.ts

# 重启
openclaw gateway restart
```

---

## 🐛 故障排查

### 1. 补丁未生效

```bash
# 检查文件是否存在
ls -la ~/.nvm/versions/node/v22.18.0/lib/node_modules/openclaw/extensions/feishu/src/dedup.ts

# 检查 Gateway 日志
openclaw gateway logs | grep feishu-dedup
```

### 2. 找不到 openclaw 命令

```bash
# 检查 PATH
which openclaw

# 手动指定路径
OPENCLAW_PATH=/path/to/openclaw
```

### 3. 权限问题

```bash
# 给脚本执行权限
chmod +x deploy-feishu-dedup.sh

# 如果需要 sudo（通常不需要）
sudo ./deploy-feishu-dedup.sh
```

---

## 📊 验证去重功能

1. **检查去重记录文件**
   ```bash
   cat ~/.openclaw/workspace/memory/feishu_replied.json
   ```

   应该看到类似：
   ```json
   {
     "om_xxx": 1707648435000,
     "om_yyy": 1707648440000
   }
   ```

2. **查看日志**
   ```bash
   openclaw gateway logs | grep feishu-dedup
   ```

   应该看到：
   ```
   [feishu-dedup] Message om_xxx already replied, skipping
   [feishu-dedup] Recorded message om_yyy
   ```

3. **测试重复消息**
   - 在飞书发送一条消息
   - AI 回复后，重新发送同一条消息
   - AI 应该不会再次回复（检查日志）

---

## 🔧 高级配置

### 修改保留时长

编辑 `feishu-files/dedup.ts`：

```typescript
// 默认 7 天
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

// 改为 3 天
const RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

// 改为 30 天
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
```

重新部署：
```bash
./deploy-feishu-dedup.sh
openclaw gateway restart
```

---

## 📝 开发笔记

### 为什么需要这个补丁？

OpenClaw 原版在某些情况下会重复回复同一条消息，原因：
1. 飞书 Webhook 可能重复推送
2. Gateway 重启后可能重新处理未完成的消息
3. Session 恢复可能导致重复处理

### 设计思路

1. **轻量级**：只记录 message_id 和时间戳
2. **自动清理**：7 天后自动删除记录，避免文件无限增长
3. **容错性**：即使文件损坏，也不影响正常回复
4. **低侵入**：只修改 bot.ts 的消息处理入口

---

## 📮 反馈

如有问题或建议，请更新 `~/.openclaw/workspace/MEMORY.md`
