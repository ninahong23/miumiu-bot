# 🔄 Miumiu 重生指南 — OpenClaw 主机迁移手册

> **源主机:** myclaw-59d0495b (Ubuntu 24.04 LTS)  
> **OpenClaw 版本:** 2026.3.1  
> **迁移日期:** 2026-04-30  
> **仓库:** `git@github.com:ninahong23/miumiu-bot.git`  
> **目标:** 在新主机上完整复活 Miumiu

---

## 🚀 重生步骤（5 步完成）

### Step 1: 安装基础环境

#### Ubuntu 24.04

```bash
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Chrome（浏览器工具需要）
wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | sudo gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" | sudo tee /etc/apt/sources.list.d/google-chrome.list
sudo apt-get update && sudo apt-get install -y google-chrome-stable

# 其他
sudo apt-get install -y git python3
```

#### macOS

```bash
brew install node@22 git python3
brew install --cask google-chrome   # 可选
```

### Step 2: 安装 OpenClaw 和全局依赖

```bash
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH="$HOME/.npm-global/bin:$PATH"

# 加到 ~/.bashrc 或 ~/.zshrc
echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc

npm i -g openclaw@2026.3.1
npm i -g @m1heng-clawd/feishu@0.1.14
npm i -g puppeteer@24.40.0
npm i -g markdown-pdf@11.0.0
npm i -g markdown-it@14.1.1
```

### Step 3: 克隆仓库

```bash
# 配置 SSH（如果新主机还没有 key）
ssh-keygen -t ed25519 -C "openclaw@new-host"
cat ~/.ssh/id_ed25519.pub   # → 加到 GitHub Deploy Keys

# 克隆
mkdir -p ~/.openclaw
git clone git@github.com:ninahong23/miumiu-bot.git ~/.openclaw/workspace
```

### Step 4: 恢复配置

```bash
# 创建必要目录
mkdir -p ~/.openclaw/cron
mkdir -p ~/.config/systemd/user

# 复制配置文件
cp ~/.openclaw/workspace/config/openclaw.json ~/.openclaw/
cp ~/.openclaw/workspace/config/jobs.json ~/.openclaw/cron/
cp ~/.openclaw/workspace/config/openclaw-gateway.service ~/.config/systemd/user/

# 安装 workspace 依赖
cd ~/.openclaw/workspace && npm install
```

**⚠️ 如果新主机用户名与旧主机（`ecs-user`）不同：**

```bash
# 替换 openclaw.json 中的路径
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.openclaw/openclaw.json
sed -i 's|/home/ecs-user/|/home/新用户名/|g' ~/.config/systemd/user/openclaw-gateway.service
```

### Step 5: 手动迁移（从旧主机 scp/rsync）

以下文件**不在 Git 仓库中**，必须从旧主机复制：

```bash
# 在新主机上执行：
rsync -avz ecs-user@旧主机IP:~/.openclaw/identity/ ~/.openclaw/identity/
rsync -avz ecs-user@旧主机IP:~/.openclaw/devices/ ~/.openclaw/devices/
rsync -avz ecs-user@旧主机IP:~/.openclaw/memory/main.sqlite ~/.openclaw/memory/
rsync -avz ecs-user@旧主机IP:~/.openclaw/media/ ~/.openclaw/media/
```

> ⚠️ **`identity/` 是设备身份证**，丢失后飞书渠道需要重新配置应用凭证。

### Step 6: 启动

#### Ubuntu (systemd)

```bash
systemctl --user daemon-reload
systemctl --user enable --now openclaw-gateway
systemctl --user status openclaw-gateway
```

#### macOS

```bash
openclaw gateway start
```

### Step 7: 验证

- [ ] `openclaw gateway status` 显示运行中
- [ ] 飞书发消息能正常回复
- [ ] 模型调用正常
- [ ] `memory/` 目录可写
- [ ] 第二天 9:00 定时任务正常触发

---

## 📋 环境速查表

| 项目 | 值 |
|---|---|
| **OpenClaw** | 2026.3.1 |
| **Node.js** | v22.x |
| **默认模型** | bailian/qwen3.5-plus |
| **Fallback 模型** | deepv-easyclaw/claude-sonnet-4-6 → gemini-3-pro-preview → gpt-5.2 |
| **Channel** | 飞书（WebSocket） |
| **Gateway** | 端口 18789，LAN 绑定 |
| **时区** | Asia/Shanghai |
| **定时任务** | 每天 9:00 更新飞书群成员缓存 |
| **全局 npm** | openclaw, @m1heng-clawd/feishu, puppeteer, markdown-pdf, markdown-it |
| **Chrome** | /usr/bin/google-chrome-stable |

---

## 🔑 凭证来源

所有 API 密钥和飞书凭证都在 `config/openclaw.json` 中，克隆仓库后自动恢复。

| 服务 | 配置位置 |
|---|---|
| EasyClaw API（Claude/GPT/Gemini） | `models.providers.deepv-easyclaw.apiKey` |
| 阿里云百炼（Qwen/GLM） | `models.providers.bailian.apiKey` |
| 飞书应用 | `channels.feishu.appId` + `appSecret` |
| Perplexity 搜索 | `tools.web.search.perplexity.apiKey` |
| Gateway Token | `gateway.auth.token` |

---

## ⚠️ 注意事项

1. **device.json 私钥**：如果丢失，运行 `openclaw wizard onboard` 重新初始化，飞书应用需更新 webhook
2. **仓库必须 Private**：`openclaw.json` 包含所有密钥
3. **飞书 WebSocket**：新主机需能出站连接飞书 API
4. **浏览器工具**：不需要的话在 `openclaw.json` 设 `"browser.enabled": false`

---

*文档生成：2026-04-30 | 源主机：myclaw-59d0495b*
