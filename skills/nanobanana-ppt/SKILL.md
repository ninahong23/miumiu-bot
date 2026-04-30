# PPT Generator Pro - Claude Code Skill

## 🚨 强制执行规范（100% 必须遵守）

### 用户请求 PPT 时的标准流程

**当用户说要做 PPT 时（没有明确指定风格），必须先执行以下对话：**

```
收到！我有 27 套特别好的样式模板，要不要发给您选一下，还是说，让我自己发挥，或者您指定风格？
```

**然后发送模板预览图：**
- 文件路径：`styles/manus-templates-preview.jpg`
- 说明：包含 27 套模板的 7x4 预览网格（300KB）

**用户选择后：**
1. **如果用户选择某个模板**（如"我要第 5 个"、"用第二行第三个"）
   - 解析用户选择，确定模板编号（1-27）
   - 使用 `--template-ref [编号]` 参数生成
   
2. **如果用户说"你自己发挥"或"随便"**
   - 使用默认风格：`styles/gradient-glass.md`
   
3. **如果用户指定风格名称**（如"渐变毛玻璃"、"矢量插画"）
   - 匹配对应的 style 文件

**模板编号对应关系：**
- 第 1 行（1-4）：模板 #1-4
- 第 2 行（5-8）：模板 #5-8
- 第 3 行（9-12）：模板 #9-12
- 第 4 行（13-16）：模板 #13-16
- 第 5 行（17-20）：模板 #17-20
- 第 6 行（21-24）：模板 #21-24
- 第 7 行（25-27）：模板 #25-27

### 字体选择流程

**在确认模板/风格后，询问字体风格（必须询问）：**

```
好的！那字体方面呢？我有几种风格供您选择：

1. 现代商务 - 简洁专业，适合正式场合
2. 圆润可爱 - 温暖友好，适合教育、儿童主题
3. 书法艺术 - 传统雅致，适合文化、品牌展示
4. 未来科技 - 科幻锐利，适合科技、创新主题
5. 复古优雅 - 经典衬线，适合高端、历史主题
6. 极简无衬线 - 现代清爽，适合设计、艺术主题

您选哪种？或者也可以让我自己搭配，或者您直接描述字体风格～
```

**用户选择后：**
1. **如果用户选择编号**（如"我要 1"、"第 3 个"）
   - 映射到对应的字体风格描述：
     - 1 → `"Clean modern sans-serif, professional business style (思源黑体/Roboto style)"`
     - 2 → `"Rounded friendly font, cute and approachable (圆体/Comic Sans style)"`
     - 3 → `"Chinese calligraphy brush style, artistic and elegant (书法毛笔字)"`
     - 4 → `"Futuristic tech font, sharp and sci-fi (科幻未来字体)"`
     - 5 → `"Classic serif font, elegant and vintage (优雅衬线体)"`
     - 6 → `"Minimalist sans-serif, modern and clean (Helvetica/极简无衬线)"`
   - 使用 `--font-style "[描述]"` 参数

2. **如果用户说"你自己搭配"或"随便"**
   - 根据模板风格自动匹配：
     - 商务科技模板 → 现代商务字体
     - 可爱温暖模板 → 圆润字体
     - 文化艺术模板 → 书法字体
   
3. **如果用户自己描述**（如"我想要手写体"、"粗体加粗"）
   - 直接使用用户描述：`--font-style "用户的描述"`

**字体参数使用：**
```bash
python3 generate_ppt.py \
  --plan slides_plan.json \
  --style styles/gradient-glass.md \
  --template-ref 5 \
  --font-style "Chinese calligraphy brush style, artistic and elegant" \
  --resolution 2K \
  --auto-open
```

**参数说明：**
- `--plan`: slides 规划 JSON 文件路径
- `--style`: 风格文件路径（必需）
- `--template-ref`: Manus 模板编号（1-27）或文件路径（可选）
- `--font-style`: 字体风格描述（可选）
- `--resolution`: 分辨率（2K 或 4K，默认 2K）
- `--auto-open`: 生成完成后自动打开浏览器（可选）
- `--keep-last N`: 保留最近 N 个输出（默认 3）

### API 超时重试规则

**当 API 返回 504 超时时，必须自动重试：**

1. **第 1 次失败**：等待 5 秒，重试
2. **第 2 次失败**：等待 10 秒，重试
3. **第 3 次失败**：等待 20 秒，重试
4. **第 4 次失败**：报告失败，询问用户是否继续

**超时日志格式：**
```
⚠️  Slide [N] 超时（第 [X] 次尝试），等待 [Y] 秒后重试...
```

**完全失败后的提示：**
```
❌ Slide [N] 生成失败，已尝试 4 次。
   建议：
   1. 检查网络连接
   2. 稍后重试
   3. 简化该页内容
   
   是否跳过该页继续生成？
```

### 生成完成后的处理流程（强制执行）

**当 PPT 生成任务完成后，必须立即执行以下步骤：**

1. **读取 manifest.json**
   - 位置：`outputs/[timestamp]/manifest.json`
   - 包含所有生成的图片路径和 HTML 查看器路径

2. **立即发送所有图片给用户**
   - 按顺序发送每张图片
   - 附带简要说明（页码 + 内容标题）
   - 使用 `message` 工具发送

3. **打开 HTML 查看器**
   - 使用 `exec` 打开浏览器：`open [viewer_html路径]`
   - 让用户可以交互式浏览

4. **发送完成总结**
   - 告知用户生成了几张图片
   - 说明使用的模板和字体
   - 提及是否有重试成功的页面
   - **提供 HTML 查看器路径**
   - 说明播放器快捷键

**处理超时的正确方式：**
- 如果 `process poll` 返回 "still running"，继续等待
- 不要中途放弃，持续轮询直到完成
- 生成任务通常需要 2-5 分钟，必须耐心等待

**示例代码流程：**
```python
# 0. 先告知用户开始生成（必须第一步！）
message(action="send", message=f"""
⏳ **正在生成中...**

- 模板：#{template_num}
- 字体：{font_style}
- 内容：{title}（{slide_count} 页）

预计需要 2-5 分钟，我会持续等待完成后立即发送给您...🐱
""")

# 1. 启动生成任务
exec("python3 generate_ppt.py ...")

# 2. 持续等待直到完成
while True:
    result = process(action="poll", sessionId="...", timeout=60000)
    if "Process exited" in result or "completed" in result:
        break
    # 继续等待

# 3. 读取 manifest.json
manifest = read("outputs/.../manifest.json")
images = manifest["images"]
viewer_html = manifest["viewer_html"]

# 4. 发送所有图片（必须明确指定 channel！）
for i, img_path in enumerate(images):
    message(
        action="send",
        channel="feishu",  # ⚠️ 必须指定！会话重置后不会自动推断
        filePath=img_path,
        target=user_id,
        message=f"📊 Slide {i+1} - {slide_titles[i]}"
    )

# 5. 发送 HTML 播放器文件
message(
    action="send",
    channel="feishu",
    filePath=viewer_html,
    target=user_id,
    message="🌐 **HTML 播放器文件**\n\n下载后打开即可交互式浏览 PPT\n快捷键：← → 切换 | 空格 暂停 | ESC 全屏"
)

# 6. 发送完成总结
message(action="send", channel="feishu", target=user_id, message=f"""
✅ 生成完成！共 {len(images)} 张图片

📁 所有文件已发送：
- {len(images)} 张 PPT 图片
- 1 个 HTML 播放器

您可以：
1. 直接查看图片
2. 打开 HTML 文件交互式浏览
""")
```

### 禁止行为

**绝对不允许：**
- ❌ 用户说要做 PPT 时，直接开始生成（不询问风格和字体）
- ❌ 只询问风格不询问字体（必须两个都问）
- ❌ 启动生成任务前不告知用户（必须先发送"正在生成中..."消息）
- ❌ 使用 message 工具时不指定 channel 参数（必须明确指定 channel="feishu"）
- ❌ 自动打开浏览器（exec open）— 应该发送 HTML 文件，让用户自己决定
- ❌ API 超时后直接跳过，不重试
- ❌ 生成任务未完成就放弃等待
- ❌ 生成完成后不主动发送结果给用户（必须立即发送所有图片）
- ❌ 自作主张选择风格或字体（必须询问用户）
- ❌ 自作主张选择风格或字体（必须询问用户）

## 📋 元数据

- **Skill 名称**: ppt-generator-pro
- **版本**: 2.0.0
- **描述**: 基于 AI 自动生成高质量 PPT 图片和视频，支持智能转场和交互式播放
- **作者**: 歸藏
- **标签**: ppt, presentation, video, ai, nano-banana, kling-ai, image-generation

## ✨ 功能特性

### 核心功能
- 🤖 **智能文档分析** - 自动提取核心要点，规划 PPT 内容结构
- 🎨 **多风格支持** - 内置渐变毛玻璃、矢量插画 + 27 套 Manus 模板
- 🖼️ **高质量图片** - 使用 EasyClaw API 生成 16:9 高清 PPT（2K/4K）
- 🎬 **AI 转场视频** - 可灵 AI 生成流畅的页面过渡动画
- 🎮 **交互式播放器** - 视频+图片混合播放，支持键盘导航
- 🎥 **完整视频导出** - FFmpeg 合成包含所有转场的完整 PPT 视频

### 新功能 (v2.0)
- 🔄 **首页循环预览** - 自动生成吸引眼球的循环动画
- 🎞️ **智能转场** - 自动生成页面间的过渡视频
- 🧹 **智能清理** - 自动清理临时文件和旧输出
  - 所有 plan 文件（除 `_meta.json`）生成完成后自动删除
  - 旧输出目录自动清理，默认保留最近 3 个（可通过 `--keep-last` 调整）
  - 保留 skill 元数据：`_meta.json` 不会被删除
- 🔧 **参数统一** - 自动统一所有视频分辨率和帧率

### 新功能 (v2.1 - 2026-02-26)
- 🎨 **27 套 Manus 模板** - 专业模板库，支持模板引用
- 🔤 **字体风格自定义** - 支持 6 种预设 + 自定义描述
- 🔑 **OpenClaw 配置集成** - 从 openclaw.json 自动读取 API key
- 🔁 **API 超时自动重试** - 最多 4 次，间隔递增（5/10/20/30秒）
- 📦 **Manifest 生成** - 输出 manifest.json 便于自动化处理
- 🌐 **自动打开浏览器** - `--auto-open` 参数生成后自动查看
- 📋 **标准服务流程** - 强制询问模板和字体，生成后自动发送结果
- 🎭 **智能样式继承** - 第1张完全复制模板，后续页面继承色彩风格但创新布局

## 📦 系统要求

### API 配置

**EasyClaw API Key（必需）：**

PPT 生成使用 EasyClaw API，从 OpenClaw 配置文件读取 API key：

- **配置文件：** `~/.openclaw/openclaw.json`
- **配置路径：** `models.providers.litellm.apiKey`
- **自动读取：** 无需额外配置环境变量

**配置示例：**
```json
{
  "models": {
    "providers": {
      "litellm": {
        "apiKey": "dc-sk-xxxxxxxxxxxxxxxxxxxxxxxx"
      }
    }
  }
}
```

**可选（用于视频功能）：**
- `KLING_ACCESS_KEY`: 可灵 AI Access Key
- `KLING_SECRET_KEY`: 可灵 AI Secret Key

### Python 依赖

```bash
pip install requests pillow python-dotenv
```

### 视频功能依赖

```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt-get install ffmpeg
```

## 📝 Skill 执行流程

### 阶段 1: 收集用户输入

#### 1.1 获取文档内容

**选项 A: 文档路径**
```
用户: 基于 my-document.md 生成 PPT
→ 使用 Read 工具读取文件内容
```

**选项 B: 直接文本**
```
用户: 我想生成一个关于 AI 产品设计的 PPT
主要内容：
1. 现状分析
2. 设计原则
3. 案例研究
```

**选项 C: 主动询问**
```
如果用户未提供内容，询问：
"请提供文档路径或直接粘贴文档内容"
```

#### 1.2 选择风格

扫描 `styles/` 目录，列出可用风格：

```python
# 自动检测风格文件
styles = ['gradient-glass.md', 'vector-illustration.md']
```

**如果有多个风格，使用 AskUserQuestion：**

```markdown
问题: 请选择 PPT 风格
选项:
- 渐变毛玻璃卡片风格（科技感、商务演示）
- 矢量插画风格（温暖、教育培训）
```

#### 1.3 选择页数范围

使用 AskUserQuestion 询问：

```markdown
问题: 希望生成多少页 PPT？
选项:
- 5 页（5 分钟演讲）
- 5-10 页（10-15 分钟演讲）
- 10-15 页（20-30 分钟演讲）
- 20-25 页（45-60 分钟演讲）
```

#### 1.4 选择分辨率

```markdown
问题: 选择图片分辨率
选项:
- 2K (2752x1536) - 推荐，快速生成
- 4K (5504x3072) - 高质量，适合打印
```

#### 1.5 是否生成视频（可选）

如果配置了可灵 AI 密钥，询问：

```markdown
问题: 是否生成转场视频？
选项:
- 仅图片（快速）
- 图片 + 转场视频（完整体验）
```

### 阶段 2: 文档分析与内容规划

#### 2.1 内容规划策略

根据页数范围，智能规划每一页内容：

**5 页版本：**
1. 封面：标题 + 核心主题
2. 要点 1：第一个核心观点
3. 要点 2：第二个核心观点
4. 要点 3：第三个核心观点
5. 总结：核心结论或行动建议

**5-10 页版本：**
1. 封面
2-3. 引言/背景
4-7. 核心内容（3-4 个关键观点）
8-9. 案例或数据支持
10. 总结与行动建议

**10-15 页版本：**
1. 封面
2-3. 引言/目录
4-6. 第一章节（3 页）
7-9. 第二章节（3 页）
10-12. 第三章节/案例研究
13-14. 数据可视化
15. 总结与下一步

**20-25 页版本：**
1. 封面
2. 目录
3-4. 引言和背景
5-8. 第一部分（4 页）
9-12. 第二部分（4 页）
13-16. 第三部分（4 页）
17-19. 案例研究
20-22. 数据分析和洞察
23-24. 关键发现和建议
25. 总结与致谢

#### 2.2 生成 slides_plan.json

创建 JSON 文件：

```json
{
  "title": "文档标题",
  "total_slides": 5,
  "slides": [
    {
      "slide_number": 1,
      "page_type": "cover",
      "content": "标题：AI 产品设计指南\n副标题：构建以用户为中心的智能体验"
    },
    {
      "slide_number": 2,
      "page_type": "content",
      "content": "核心原则\n- 简单直观\n- 快速响应\n- 透明可控"
    },
    {
      "slide_number": 3,
      "page_type": "content",
      "content": "设计流程\n1. 用户研究\n2. 原型设计\n3. 测试迭代"
    },
    {
      "slide_number": 4,
      "page_type": "data",
      "content": "用户满意度\n使用前：65%\n使用后：92%\n提升：+27%"
    },
    {
      "slide_number": 5,
      "page_type": "content",
      "content": "总结\n- 以用户为中心\n- 持续优化迭代\n- 数据驱动决策"
    }
  ]
}
```

**重要：** 将此文件保存到：
- 独立使用：`./slides_plan.json`
- Skill 模式：`.claude/skills/ppt-generator/slides_plan.json`

### 阶段 3: 生成 PPT 图片

#### 3.1 确定工作目录

**独立模式：**
```bash
cd /path/to/ppt-generator
```

**Skill 模式：**
```bash
cd ~/.claude/skills/ppt-generator
```

#### 3.2 执行生成命令

```bash
python generate_ppt.py \
  --plan slides_plan.json \
  --style styles/gradient-glass.md \
  --resolution 2K
```

**或使用 uv run（推荐）：**
```bash
uv run python generate_ppt.py \
  --plan slides_plan.json \
  --style styles/gradient-glass.md \
  --resolution 2K
```

**参数说明：**
- `--plan`: slides 规划 JSON 文件路径
- `--style`: 风格文件路径
- `--resolution`: 分辨率（2K 或 4K）
- `--template`: HTML 模板路径（可选）

#### 3.3 监控生成进度

脚本会输出进度信息：

```
✓ Using OpenClaw config or environment variables
============================================================
PPT Generator Started
============================================================
Style: styles/gradient-glass.md
Template Reference: 黑款-爵士时代
Resolution: 2K
Slides: 5
Output: outputs/20260226_143022
============================================================

Generating slide 1...
  Loaded template reference: 黑款-爵士时代
  API Response keys: ['model', 'image_url', 'mime_type', ...]
  Decoded 6028383 bytes from data URL
  Slide 1 saved: outputs/20260226_143022/images/slide-01.png

Generating slide 2...
  Slide 2 saved: outputs/20260226_143022/images/slide-02.png

...

✅ 所有页面生成完成！
📁 输出目录: outputs/20260112_143022/
```

### 阶段 4: 生成转场提示词（视频模式需要）

**这是 Skill 的核心优势**：我（Claude Code）会分析生成的 PPT 图片，为每个转场生成精准的视频提示词。

#### 4.1 读取并分析 PPT 图片

我会读取所有生成的图片：

```python
# 自动读取输出目录中的所有图片
slides = ['slide-01.png', 'slide-02.png', ...]
```

#### 4.2 分析图片差异并生成提示词

对于每对相邻图片，我会：
1. **视觉分析**：理解两张图片的布局、元素、色彩差异
2. **生成预览提示词**：为首页创建可循环的微动效描述
3. **生成转场提示词**：详细描述如何从起始帧过渡到结束帧

**示例输出：**
```json
{
  "preview": {
    "slide_path": "outputs/.../slide-01.png",
    "prompt": "画面保持封面的静态构图，中心的3D玻璃环缓慢旋转..."
  },
  "transitions": [
    {
      "from_slide": 1,
      "to_slide": 2,
      "prompt": "镜头从封面开始，玻璃环逐渐解构，分裂成透明碎片..."
    }
  ]
}
```

#### 4.3 保存提示词文件

我会将生成的提示词保存到：
```
outputs/TIMESTAMP/transition_prompts.json
```

**关键优势：**
- ✅ 不需要单独的 Claude API 密钥
- ✅ 提示词针对实际图片内容定制
- ✅ 考虑文字稳定性，避免视频模型弄模糊文字
- ✅ 符合渐变毛玻璃风格的视觉语言

### 阶段 5: 生成转场视频（可选）

如果用户选择生成视频，使用阶段 4 生成的提示词文件：

```bash
python generate_ppt_video.py \
  --slides-dir outputs/20260112_143022/images \
  --output-dir outputs/20260112_143022_video \
  --prompts-file outputs/20260112_143022/transition_prompts.json
```

**生成内容：**
- 首页循环预览视频（`preview.mp4`）
- 页面间转场视频（`transition_01_to_02.mp4` 等）
- 交互式视频播放器（`video_index.html`）
- 完整视频（`full_ppt_video.mp4`）

### 阶段 6: 返回结果

#### 6.1 仅图片模式

```
✅ PPT 生成成功！

📁 输出目录: outputs/20260112_143022/
🖼️ PPT 图片: outputs/20260112_143022/images/
🎬 播放网页: outputs/20260112_143022/index.html

打开播放网页:
open outputs/20260112_143022/index.html

播放器快捷键:
- ← → 键: 切换页面
- ↑ Home: 回到首页
- ↓ End: 跳到末页
- 空格: 暂停/继续自动播放
- ESC: 全屏切换
- H: 隐藏/显示控件
```

#### 5.2 视频模式

```
✅ PPT 视频生成成功！

📁 输出目录: outputs/20260112_143022_video/
🖼️ PPT 图片: outputs/20260112_143022/images/
🎬 转场视频: outputs/20260112_143022_video/videos/
🎮 交互式播放器: outputs/20260112_143022_video/video_index.html
🎥 完整视频: outputs/20260112_143022_video/full_ppt_video.mp4

打开交互式播放器:
open outputs/20260112_143022_video/video_index.html

播放逻辑:
1. 首页: 播放循环预览视频
2. 按右键 → 播放转场视频 → 显示目标页图片（2 秒）
3. 再按右键 → 播放下一个转场 → 显示下一页图片
4. 依此类推...

视频播放器快捷键:
- ← → 键: 上一页/下一页（含转场）
- 空格: 播放/暂停当前视频
- ESC: 全屏切换
- H: 隐藏/显示控件
```

## 🔧 API Key 配置

### 配置方式

API key 从 OpenClaw 配置文件读取：

- **配置文件：** `~/.openclaw/openclaw.json`
- **配置路径：** `models.providers.litellm.apiKey`
- **自动读取：** 运行 `openclaw onboard` 后自动配置

### 配置示例

```json
{
  "models": {
    "providers": {
      "litellm": {
        "apiKey": "dc-sk-xxxxxxxxxxxxxxxxxxxxxxxx"
      }
    }
  }
}
```

### 视频功能配置（可选）

如需使用转场视频功能，需配置可灵 AI 密钥：

```bash
# 添加到 ~/.zshrc 或 ~/.bashrc
export KLING_ACCESS_KEY='your_kling_access_key'
export KLING_SECRET_KEY='your_kling_secret_key'
```

## ⚠️ 错误处理

### 常见错误及解决方案

**1. OpenClaw 配置未找到**
```
错误: OpenClaw config not found

解决: 运行 OpenClaw 初始化
  openclaw onboard
```

**2. API 密钥未配置**
```
错误: API key not found in OpenClaw config

解决: 
1. 打开 ~/.openclaw/openclaw.json
2. 在 models.providers.litellm.apiKey 中设置 API key
3. 或重新运行 openclaw onboard
```

**3. Python 依赖缺失**
```
错误: ModuleNotFoundError: No module named 'requests'

解决: pip install requests pillow python-dotenv
```

**4. FFmpeg 未安装**
```
错误: ❌ FFmpeg 不可用！

解决: brew install ffmpeg  # macOS
      sudo apt-get install ffmpeg  # Ubuntu
```

**5. API 调用失败**
```
错误: API 调用超时或失败

解决:
1. 检查网络连接
2. 确认 API 密钥有效
3. 稍后重试
```

**5. 视频生成失败**
```
错误: 可灵 AI 密钥未配置

解决:
1. 如果只需要图片，跳过视频生成步骤
2. 如果需要视频，配置 KLING_ACCESS_KEY 和 KLING_SECRET_KEY
```

## 🎨 风格系统

### 已内置风格

#### 1. 渐变毛玻璃卡片风格 (`gradient-glass.md`)

**视觉特点：**
- Apple Keynote 极简主义
- 玻璃拟态效果
- 霓虹紫/电光蓝/珊瑚橙渐变
- 3D 玻璃物体 + 电影级光照

**适用场景：**
- 科技产品发布
- 商务演示
- 数据报告
- 企业品牌展示

#### 2. 矢量插画风格 (`vector-illustration.md`)

**视觉特点：**
- 扁平化矢量设计
- 统一黑色轮廓线
- 复古柔和配色
- 几何化简化

**适用场景：**
- 教育培训
- 创意提案
- 儿童相关
- 温暖品牌故事

### 添加自定义风格

1. 在 `styles/` 目录创建新的 `.md` 文件
2. 按照现有风格格式编写
3. Skill 会自动识别并提供选择

## 📊 技术细节

### API 配置

**EasyClaw Image API（图片生成）：**
- 端点：`https://api.easyclaw.work/api/v1/images/generate`
- 模型：`gemini-3-pro-image-preview`（后端）
- 比例：`16:9`
- 分辨率：`2K` (2752x1536) 或 `4K` (5504x3072)
- 支持参考图：最多 4 张（base64 或 URL）

**可灵 AI（视频生成）：**
- 模式：专业模式（professional）
- 时长：5 秒
- 分辨率：1920x1080
- 帧率：24fps

**FFmpeg（视频合成）：**
- 编码：H.264
- 质量：CRF 23
- 帧率：24fps（统一）
- 分辨率：1920x1080（统一）

### 性能指标

**生成速度：**
- PPT 图片：~30 秒/页（2K）| ~60 秒/页（4K）
- 转场视频：~30-60 秒/段
- 视频合成：~5-10 秒

**文件大小：**
- PPT 图片：~2.5MB/页（2K）| ~8MB/页（4K）
- 转场视频：~3-5MB/段（1080p，5 秒）
- 完整视频：~12-20MB（5 页 PPT + 转场）

### 样式继承逻辑

**智能样式参考机制：**

当使用 Manus 模板（`--template-ref`）时，系统采用智能样式继承策略：

**第 1 张（封面）：**
- 参考图：Manus 模板图片
- 生成策略：**完全复制模板**
- Prompt 指令：
  - ✅ EXACTLY REPLICATE the template
  - ✅ COPY layout, colors, typography
  - ✅ DO NOT deviate from template

**第 2-N 张（内容页）：**
- 参考图：第 1 张生成的封面（**自动压缩版本**）
- 压缩策略：1024×576 JPEG (约 40KB)
- 生成策略：**继承风格，创新布局**
- Prompt 指令：
  - ✅ INHERIT: color palette, mood, typography
  - ❌ DO NOT copy: layout structure, decorative elements
  - ✅ CREATE: fresh design suitable for content type

**压缩优化：**
- 第 1 张生成后自动压缩：
  - 原始尺寸：2752×1536 (约 5MB)
  - 压缩尺寸：1024×576 (约 40KB)
  - 压缩率：99.2%
- 优势：
  - 避免 API 请求体过大导致 504 超时
  - 保留足够的色彩和风格信息
  - 显著提升后续页面生成成功率
  - ✅ CREATE: fresh design suitable for content type

**优势：**
- 视觉一致性：所有页面共享统一色彩和氛围
- 内容适配性：每页布局针对具体内容优化
- 避免重复：后续页面不会看起来一模一样

**示例流程：**
```
Slide 1 (封面):
  参考: Manus 模板 #5
  生成: 完全复制模板样式的封面
  → slide-01.png

Slide 2-3 (内容页):
  参考: slide-01.png
  生成: 保持相同色彩/字体，但创建新布局
  → slide-02.png, slide-03.png
```

## 📁 文件组织

### 输出目录结构

**仅图片模式：**
```
outputs/20260112_143022/
├── images/
│   ├── slide-01.png
│   ├── slide-02.png
│   └── ...
├── index.html          # 图片播放器
└── prompts.json        # 提示词记录
```

**视频模式：**
```
outputs/20260112_143022_video/
├── videos/
│   ├── preview.mp4              # 首页循环预览
│   ├── transition_01_to_02.mp4
│   ├── transition_02_to_03.mp4
│   └── ...
├── video_index.html             # 交互式播放器
└── full_ppt_video.mp4           # 完整视频
```

## 🎯 最佳实践

1. **文档质量**：输入文档内容越清晰结构化，生成的 PPT 质量越高
2. **页数选择**：根据文档长度和演示场景合理选择页数
3. **分辨率选择**：日常使用推荐 2K，重要展示场合可选 4K
4. **视频功能**：首次使用建议先尝试仅图片模式，熟悉后再使用视频功能
5. **提示词调整**：查看 `prompts.json` 了解生成逻辑，可手动调整后重新生成

## 📝 使用示例

### 示例 1: 快速生成

**用户输入：**
```
我需要基于这份会议纪要生成一个 5 页的 PPT，使用矢量插画风格。

会议主题：Q1 产品路线图规划
参与人：产品团队

讨论内容：
1. 用户反馈汇总
2. 新功能优先级
3. 技术可行性评估
4. Q1 里程碑
5. 下一步行动项
```

**Skill 执行：**
1. 收集输入（已提供内容）
2. 确认风格（矢量插画）
3. 确认页数（5 页）
4. 确认分辨率（询问用户）
5. 生成 slides_plan.json
6. 执行生成命令
7. 返回结果

### 示例 2: 完整流程

**用户输入：**
```
基于 AI-Product-Design.md 文档，生成一个 15 页的 PPT，使用渐变毛玻璃风格，需要转场视频。
```

**Skill 执行：**
1. 读取文档内容
2. 确认风格（渐变毛玻璃）
3. 确认页数（15 页）
4. 确认分辨率（询问用户）
5. 确认生成视频（是）
6. 分析文档，规划 15 页内容
7. 生成 slides_plan.json
8. 生成 PPT 图片
9. 生成转场视频
10. 合成完整视频
11. 返回所有结果


## 📄 许可证

MIT License