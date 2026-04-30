# 🔄 Miumiu 重生指南

> **仓库:** `git@github.com:ninahong23/miumiu-bot.git`  
> **仓库可见性:** Private  
> **OpenClaw 版本:** 2026.3.1  
> **最后更新:** 2026-04-30

---

## 核心原则

**只需要两样东西就能重生：**
1. GitHub 仓库地址（`git@github.com:ninahong23/miumiu-bot.git`）
2. 这份 HANDOFF.md

仓库里包含了 Miumiu 的**全部灵魂、记忆、技能和配置**。
唯一的例外是设备身份文件（私钥），需要从旧主机单独复制。

---

## 文件分类（三种来源）

Miumiu 重生需要的所有文件来自**三个渠道**，搞清楚这个就清楚了：

### 渠道 A：从 GitHub 仓库获取（git clone）

仓库是 **Private**，所以所有敏感配置都安全地存在里面。

| 仓库路径 | 复制到新主机的位置 | 说明 |
|---|---|---|
| `config/openclaw.json` | `~/.openclaw/openclaw.json` | **核心配置** — 所有 API 密钥、飞书凭证、模型配置 |
| `config/jobs.json` | `~/.openclaw/cron/jobs.json` | 定时任务 |
| `config/openclaw-gateway.service` | `~/.config/systemd/user/` | systemd 服务 |
| 其余所有文件 | `~/.openclaw/workspace/` | 灵魂、记忆、技能、文档 |

**为什么 config 能放在仓库里？** 因为仓库是 Private，只有你能访问。API 密钥、飞书 App Secret、Gateway Token 全部存在 `config/openclaw.json` 里，git clone 后就自动恢复了。

### 渠道 B：从旧主机 rsync（不在仓库中）

这些文件包含**设备身份私钥**，不能也不应该放进 Git。

| 旧主机路径 | 新主机路径 | 说明 | 丢失后果 |
|---|---|---|---|
| `~/.openclaw/identity/` | `~/.openclaw/identity/` | 设备私钥 + 操作令牌 | 🔴 飞书渠道需重新配置 |
| `~/.openclaw/devices/` | `~/.openclaw/devices/` | 已配对设备 | 🟡 需重新配对 |
| `~/.openclaw/memory/main.sqlite` | `~/.openclaw/memory/` | 内部记忆数据库 | 🟢 只是"失忆" |
| `~/.openclaw/media/` | `~/.openclaw/media/` | 接收的媒体 | 🟢 可忽略 |

### 渠道 C：在新主机上重新安装

| 项目 | 说明 |
|---|---|
| Node.js 22.x | 运行环境 |
| Google Chrome | 浏览器工具依赖 |
| npm 全局包 | openclaw、飞书插件、puppeteer 等 |

---

## 重生步骤

### 第一步：安装基础环境

#### Ubuntu 24.04

```bash
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Chrome
wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | sudo gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" | sudo tee /etc/apt/sources.list.d/google-chrome.list
sudo apt-get update && sudo apt-get install -y google-chrome-stable

sudo apt-get install -y git python3
```

#### macOS

```bash
brew install node@22 git python3
brew install --cask google-chrome   # 可选
```

### 第二步：安装 OpenClaw 和全局依赖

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

### 第三步：克隆仓库

```bash
# 生成 SSH key（如果新主机还没有）
ssh-keygen -t ed25519 -C "openclaw@new-host"
cat ~/.ssh/id_ed25519.pub   # → 加到 GitHub Deploy Keys

# 克隆
mkdir -p ~/.openclaw
git clone git@github.com:ninahong23/miumiu-bot.git ~/.openclaw/workspace
```

克隆完成后，`~/.openclaw/workspace/` 里就有了一切：灵魂、记忆、技能、**以及配置**。

### 第四步：恢复配置

这一步就是把仓库里的 config 文件复制到正确的位置：

```bash
mkdir -p ~/.openclaw/cron
mkdir -p ~/.config/systemd/user

# 核心配置（包含所有 API 密钥和飞书凭证）
cp ~/.openclaw/workspace/config/openclaw.json ~/.openclaw/

# 定时任务
cp ~/.openclaw/workspace/config/jobs.json ~/.openclaw/cron/

# systemd 服务
cp ~/.openclaw/workspace/config/openclaw-gateway.service ~/.config/systemd/user/

# 安装 workspace 依赖
cd ~/.openclaw/workspace && npm install
```

**就这样，所有 API 密钥、飞书 App ID/Secret、Gateway Token 全部恢复了。**
因为仓库是 Private，所以这些敏感信息存放在仓库里是安全的。

### 第五步：处理用户名差异（如果适用）

旧主机用户名是 `ecs-user`。如果新主机用户名不同：

```bash
whoami   # 查看新主机用户名

# 替换 openclaw.json 中的绝对路径
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.openclaw/openclaw.json

# 替换 systemd service 中的路径
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.config/systemd/user/openclaw-gateway.service
```

### 第六步：从旧主机复制设备身份

```bash
# 在新主机上执行，替换旧主机 IP
rsync -avz ecs-user@旧主机IP:~/.openclaw/identity/ ~/.openclaw/identity/
rsync -avz ecs-user@旧主机IP:~/.openclaw/devices/ ~/.openclaw/devices/
rsync -avz ecs-user@旧主机IP:~/.openclaw/memory/main.sqlite ~/.openclaw/memory/
rsync -avz ecs-user@旧主机IP:~/.openclaw/media/ ~/.openclaw/media/
```

> ⚠️ `identity/` 是设备身份证。如果旧主机已不可用，运行 `openclaw wizard onboard` 重新初始化，飞书应用需更新 webhook URL。

### 第七步：启动

#### Ubuntu

```bash
systemctl --user daemon-reload
systemctl --user enable --now openclaw-gateway
systemctl --user status openclaw-gateway
```

#### macOS

```bash
openclaw gateway start
```

### 第八步：验证

- [ ] `openclaw gateway status` 显示运行中
- [ ] 飞书发消息能正常回复
- [ ] 模型调用正常（发送任意消息测试）
- [ ] `memory/` 目录可写
- [ ] 技能可用（发送 "SWOT分析 XXX" 测试）
- [ ] 第二天 9:00 定时任务正常触发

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

## config/openclaw.json 包含的敏感信息清单

| 信息 | 配置路径 | 用途 |
|---|---|---|
| EasyClaw API Key | `models.providers.deepv-easyclaw.apiKey` | Claude/GPT/Gemini/Kimi 模型推理 |
| 阿里云百炼 API Key | `models.providers.bailian.apiKey` | Qwen/GLM/MiniMax 模型推理 |
| 飞书 App ID | `channels.feishu.appId` | 飞书渠道连接 |
| 飞书 App Secret | `channels.feishu.appSecret` | 飞书渠道认证 |
| Perplexity API Key | `tools.web.search.perplexity.apiKey` | 网络搜索 |
| Gateway Token | `gateway.auth.token` | Gateway 认证 |
| 所有模型别名和配置 | `models.providers.*` | 模型路由 |
| 会话重置策略 | `session.*` | 每日 4:00 重置群聊 |

**存放位置：** `config/openclaw.json`（仓库 Private，安全）  
**恢复方式：** `cp config/openclaw.json ~/.openclaw/`（一步到位）

---

*文档生成：2026-04-30 | 源主机：myclaw-59d0495b | 仓库：github.com/ninahong23/miumiu-bot*
