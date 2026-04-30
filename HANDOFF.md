# 🔄 Miumiu 重生指南

> **仓库:** `git@github.com:ninahong23/miumiu-bot.git`  
> **OpenClaw 版本:** 2026.3.1  
> **最后更新:** 2026-04-30

---

## 目标

用以下两样东西，在新主机上完整复活 Miumiu：

1. **GitHub 仓库地址** — 包含灵魂、记忆、技能、配置
2. **本 HANDOFF.md** — 一步步告诉你怎么做

---

## 前置条件

- 新主机：Ubuntu 24.04 或 macOS
- 能访问 GitHub（SSH）
- 能从旧主机 rsync/scp 文件

---

## 第一步：安装基础环境

### Ubuntu 24.04

```bash
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Chrome（浏览器工具依赖）
wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | sudo gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" | sudo tee /etc/apt/sources.list.d/google-chrome.list
sudo apt-get update && sudo apt-get install -y google-chrome-stable

# 其他
sudo apt-get install -y git python3
```

### macOS

```bash
brew install node@22 git python3
brew install --cask google-chrome   # 可选
```

---

## 第二步：安装 OpenClaw 和全局依赖

```bash
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH="$HOME/.npm-global/bin:$PATH"
echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc

npm i -g openclaw@2026.3.1
npm i -g @m1heng-clawd/feishu@0.1.14
npm i -g puppeteer@24.40.0
npm i -g markdown-pdf@11.0.0
npm i -g markdown-it@14.1.1
```

---

## 第三步：克隆仓库

```bash
# 配置 SSH（如果新主机还没有 key）
ssh-keygen -t ed25519 -C "openclaw@new-host"
cat ~/.ssh/id_ed25519.pub   # → 加到 GitHub Deploy Keys

# 创建目录并克隆
mkdir -p ~/.openclaw
git clone git@github.com:ninahong23/miumiu-bot.git ~/.openclaw/workspace
```

---

## 第四步：恢复配置（私有 config 处理）

所有私有配置都在仓库的 `config/` 目录下（因为仓库是 Private，所以安全存放）。

```bash
# 创建必要目录
mkdir -p ~/.openclaw/cron
mkdir -p ~/.config/systemd/user

# 复制配置文件到正确位置
cp ~/.openclaw/workspace/config/openclaw.json ~/.openclaw/
cp ~/.openclaw/workspace/config/jobs.json ~/.openclaw/cron/
cp ~/.openclaw/workspace/config/openclaw-gateway.service ~/.config/systemd/user/

# 安装 workspace 依赖
cd ~/.openclaw/workspace && npm install
```

### ⚠️ 如果新主机用户名不同

旧主机用户名是 `ecs-user`。如果新主机用户名不同（比如 `ubuntu`），需要替换路径：

```bash
# 查看当前用户名
whoami

# 替换 openclaw.json 中的路径
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.openclaw/openclaw.json

# 替换 systemd service 中的路径
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.config/systemd/user/openclaw-gateway.service
```

### config/ 里有什么？

| 文件 | 内容 |
|---|---|
| `config/openclaw.json` | **核心配置** — 所有 API 密钥（EasyClaw、阿里云百炼、Perplexity）、飞书 App ID/Secret、Gateway Token、模型配置、频道配置 |
| `config/jobs.json` | 定时任务 — 每天 9:00 更新飞书群成员缓存 |
| `config/openclaw-gateway.service` | systemd 服务文件 — Gateway 自启动 |

---

## 第五步：手动迁移（从旧主机）

以下文件**不在 Git 仓库中**，必须从旧主机复制：

```bash
# 在新主机上执行（替换旧主机 IP）
rsync -avz ecs-user@旧主机IP:~/.openclaw/identity/ ~/.openclaw/identity/
rsync -avz ecs-user@旧主机IP:~/.openclaw/devices/ ~/.openclaw/devices/
rsync -avz ecs-user@旧主机IP:~/.openclaw/memory/main.sqlite ~/.openclaw/memory/
rsync -avz ecs-user@旧主机IP:~/.openclaw/media/ ~/.openclaw/media/
```

> ⚠️ **`identity/` 是设备身份证**（包含私钥），丢失后飞书渠道需要重新配置应用凭证。如果旧主机已不可用，运行 `openclaw wizard onboard` 重新初始化。

---

## 第六步：启动

### Ubuntu (systemd)

```bash
systemctl --user daemon-reload
systemctl --user enable --now openclaw-gateway
systemctl --user status openclaw-gateway
```

### macOS

```bash
openclaw gateway start
```

---

## 第七步：验证

- [ ] `openclaw gateway status` 显示运行中
- [ ] 飞书发消息能正常回复
- [ ] 模型调用正常（发送任意消息测试）
- [ ] `memory/` 目录可写（新对话会创建新的 memory/YYYY-MM-DD.md）
- [ ] 技能可用（发送 "SWOT分析 XXX" 测试 thinking-frameworks）
- [ ] 第二天 9:00 定时任务正常触发
- [ ] 浏览器工具可用（可选，发送含链接的消息测试）

---

## 环境速查表

| 项目 | 值 |
|---|---|
| **OpenClaw** | 2026.3.1 |
| **Node.js** | v22.x |
| **默认模型** | bailian/qwen3.5-plus |
| **Fallback** | deepv-easyclaw/claude-sonnet-4-6 → gemini-3-pro-preview → gpt-5.2 |
| **Channel** | 飞书（WebSocket） |
| **Gateway** | 端口 18789，LAN 绑定 |
| **时区** | Asia/Shanghai |
| **定时任务** | 每天 9:00 更新飞书群成员缓存 |
| **全局 npm** | openclaw, @m1heng-clawd/feishu, puppeteer, markdown-pdf, markdown-it |
| **Chrome** | /usr/bin/google-chrome-stable |

---

## 文件清单

### 在仓库中（git clone 恢复）

- `SOUL.md` — 人格与行为准则
- `AGENTS.md` — 启动协议与工作规范
- `IDENTITY.md` — 身份信息
- `USER.md` — 用户画像
- `TOOLS.md` — 工具与技能索引
- `HEARTBEAT.md` — 周期性检查
- `memory/` — 12 份记忆日志
- `skills/` — 6 个自定义技能
- `config/openclaw.json` — 核心配置（含所有密钥）
- `config/jobs.json` — 定时任务
- `config/openclaw-gateway.service` — systemd 服务
- `patches/` — 部署脚本
- 项目文档、PDF、工具脚本

### 需手动迁移（rsync）

- `~/.openclaw/identity/` — 设备私钥 + 操作令牌
- `~/.openclaw/devices/` — 已配对设备
- `~/.openclaw/memory/main.sqlite` — 内部记忆数据库
- `~/.openclaw/media/` — 接收的媒体文件

### 需重新安装

- Node.js 22、Chrome、npm 全局包

---

*文档生成：2026-04-30 | 源主机：myclaw-59d0495b | 仓库：github.com/ninahong23/miumiu-bot*
