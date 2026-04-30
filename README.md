# 🫧 miumiu-bot — OpenClaw AI Agent

Miumiu 是一个运行在 [OpenClaw](https://github.com/openclaw/openclaw) 平台上的 AI 助手，通过飞书与用户交互。

本仓库包含 Miumiu 的**完整灵魂与记忆**——把它当作一个 AI 的"大脑备份"。

---

## 🧠 仓库结构

```
├── SOUL.md                    # 人格与行为准则（灵魂）
├── AGENTS.md                  # 启动协议与工作规范
├── IDENTITY.md                # 身份信息（名字、风格、emoji）
├── USER.md                    # 用户画像
├── TOOLS.md                   # 本地工具与技能索引
├── HEARTBEAT.md               # 周期性检查任务
├── HANDOFF.md                 # 🔄 主机迁移/重生指南（必读）
│
├── memory/                    # 记忆系统（日志式）
│   ├── YYYY-MM-DD.md          # 每日对话日志
│   └── cross_session_tasks.json
│
├── skills/                    # 自定义技能
│   ├── draw-image/            # 图片生成
│   ├── feishu-chat-reader/    # 飞书群成员缓存
│   ├── feishu-file-sender/    # 飞书文件发送
│   ├── nanobanana-ppt/        # PPT 生成
│   ├── openclaw-safe-upgrade/ # OpenClaw 安全升级
│   └── thinking-frameworks/   # 思维框架工具箱
│
├── config/                    # 配置文件（私有）
│   ├── openclaw.json          # OpenClaw 核心配置
│   ├── jobs.json              # 定时任务
│   └── openclaw-gateway.service  # systemd 服务文件
│
├── patches/                   # 部署补丁与脚本
│
├── *.md / *.pdf               # 项目文档（商业计划、市场调研等）
├── md2pdf.js                  # Markdown → PDF 转换工具
├── md2pdf-colorful.js         # 彩色 PDF 转换
├── pdf-style.css              # PDF 样式
├── pdf-style-colorful.css     # 彩色 PDF 样式
├── package.json               # Node.js 依赖
└── .gitignore
```

---

## 🚀 快速重生

完整步骤见 **[HANDOFF.md](HANDOFF.md)**，简版：

```bash
# 1. 安装依赖
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs google-chrome-stable git python3
npm i -g openclaw@2026.3.1 @m1heng-clawd/feishu@0.1.14 puppeteer@24.40.0 markdown-pdf markdown-it

# 2. 克隆仓库
git clone git@github.com:ninahong23/miumiu-bot.git ~/.openclaw/workspace

# 3. 恢复配置
mkdir -p ~/.openclaw/cron
cp ~/.openclaw/workspace/config/openclaw.json ~/.openclaw/
cp ~/.openclaw/workspace/config/jobs.json ~/.openclaw/cron/
cp ~/.openclaw/workspace/config/openclaw-gateway.service ~/.config/systemd/user/

# 4. 安装依赖
cd ~/.openclaw/workspace && npm install

# 5. 手动迁移（从旧主机）
rsync -avz old-host:~/.openclaw/identity/ ~/.openclaw/identity/
rsync -avz old-host:~/.openclaw/devices/ ~/.openclaw/devices/
rsync -avz old-host:~/.openclaw/memory/main.sqlite ~/.openclaw/memory/

# 6. 启动
systemctl --user daemon-reload
systemctl --user enable --now openclaw-gateway
```

---

## ⚙️ 环境信息

| 项目 | 值 |
|---|---|
| OpenClaw | v2026.3.1 |
| Node.js | v22.x |
| 默认模型 | bailian/qwen3.5-plus |
| Channel | 飞书 (WebSocket) |
| Gateway | 端口 18789 |
| 时区 | Asia/Shanghai |
| OS | Ubuntu 24.04 LTS |

---

## 🔒 安全提醒

- `config/openclaw.json` 包含 API 密钥，仓库为 **Private**
- `identity/` 和 `devices/` 不在本仓库中（需手动迁移）
- 迁移后如用户名不同，需修改 `openclaw.json` 中的绝对路径

---

*Last updated: 2026-04-30*
