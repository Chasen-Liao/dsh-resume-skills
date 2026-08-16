# Resume Skills for DeepSeek Harness

> 把 [resume-skills](https://github.com/Chasen-Liao/resume-skills) 的简历工作流技能和本地 Canvas 编辑器 CLI，打包成 DeepSeek Harness（DSH）的 Agent Preset 插件。

安装后，DSH 会话选择器里会出现 **「简历技能」** 预设：Agent 拥有 7 个简历工作流技能，并可直接调用 `resume_editor` 工具启动本地 Canvas 编辑器——不再需要手动拼 `npx resume-skills editor …` 命令。

## 特性

- **7 个简历技能**随预设携带：`resume-builder`、`jd-tailorer`、`job-description-analyzer`、`resume-bullet-writer`、`resume-ats-optimizer`、`resume-version-manager`、`resume-workflow`，在任何工作目录都可用（不依赖仓库作为 cwd）。
- **`resume_editor` 工具**：以 `--json --no-open` 模式启动随预设携带的 CLI（仅监听 `127.0.0.1` 回环地址），解析 `server_started` 消息并返回 `{url, port}`；同一 HTML 重复调用会复用已启动实例，预设卸载时自动回收子进程。
- **自包含**：预设目录 = 技能 + CLI 运行时 + 工具模块，复制即用，不发布 npm 包、不依赖网络。
- **完整编码 Agent**：基于官方 `standard` 预设复制而来，文件编辑、Shell、搜索、子代理、工作流等能力全部保留。

## 安装

要求：本机已安装 DeepSeek Harness 和 Node.js 20+。

### 方式一：一键安装（推荐）

**Windows（PowerShell）：**

```powershell
irm https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.ps1 | iex
```

**macOS / Linux（bash）：**

```bash
curl -fsSL https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.sh | bash
```

脚本会自动下载插件、复制到 `~/.dsh/.agent-presets/resume-skills/` 并运行 `npm install`。安装完成后新建一个 DSH 会话，在会话选择器中选择「简历技能」预设。

更新到最新版（覆盖旧目录）：

```powershell
# Windows
$s = irm https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.ps1; iex "$s -Force"
```

```bash
# macOS / Linux：先删除旧目录再运行安装命令
rm -rf ~/.dsh/.agent-presets/resume-skills
curl -fsSL https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.sh | bash
```

### 方式二：手动安装

```powershell
# 1. 下载插件（任选其一）
git clone https://github.com/Chasen-Liao/dsh-resume-skills.git

# 2. 把整个目录复制到 DSH 用户预设根
#    默认根目录是 ~/.dsh/.agent-presets/（Windows: C:\Users\<你>\.dsh\.agent-presets\）
Copy-Item -Recurse dsh-resume-skills "$env:USERPROFILE\.dsh\.agent-presets\resume-skills"

# 3. 安装 CLI 运行时依赖（parse5）
cd "$env:USERPROFILE\.dsh\.agent-presets\resume-skills"
npm install

# 4. 新建一个 DSH 会话，在会话选择器中选择「简历技能」预设
```

> 目录名必须为 `resume-skills`（预设 id 即目录名）。若已存在同名目录，先删除或改名。

## 使用

### 简历工作流

在会话中直接用中文描述需求即可，Agent 会自动选择合适的技能：

```text
帮我创建一份后端开发实习简历。请先采访我、确认事实，不要编造经历或数据。
```

```text
请分析这份 JD，先说明匹配点和真实缺口，再基于我的简历母版生成定制版。
```

### 打开 Canvas 编辑器

技能生成的视觉版 HTML 需要排版微调时，Agent 会调用 `resume_editor` 工具并返回本地地址；也可以直接要求：

```text
用 resume_editor 打开我生成的 resume_visual.html
```

编辑器在浏览器中打开，支持文字选择、字号/字重/颜色/对齐/行高/段后距/页边距/主题色调整，保存时原子写回 HTML 并使关联 manifest 失效。

### 高级参数

`resume_editor` 工具支持：

| 参数 | 说明 |
|---|---|
| `source_path` | 要编辑的视觉简历 HTML 的绝对路径（必填，须带编辑协议的内置模板） |
| `manifest_path` | 可选：显式关联的 `*.resume-manifest.json` 路径 |
| `port` | 可选：监听端口；省略或 0 时由系统分配随机端口 |

## 目录结构

```text
resume-skills/                  # DSH 用户预设根下的插件目录
├── preset.yml                  # 预设元数据（名称、描述）
├── agent.cordis.yml            # Cordis 组合：standard 全量能力 + 简历增量
├── skills/                     # 7 个简历技能（SKILL.md + references）
├── cli/                        # resume-skills CLI 运行时（bin/lib/public）
│   └── node_modules/           # npm install 生成（parse5 等）
└── tools/
    └── resume-editor.mjs       # 插件工具模块（注册 resume_editor，spawn CLI）
```

## 更新插件

`skills/` 和 `cli/` 是 [resume-skills 仓库](https://github.com/Chasen-Liao/resume-skills) 的快照。上游技能有更新时，重新复制后重启 DSH 会话即可：

```powershell
# 从上游仓库重新生成技能与 CLI 快照
Copy-Item -Recurse <上游仓库>\skills\* "$env:USERPROFILE\.dsh\.agent-presets\resume-skills\skills\"
Copy-Item -Recurse <上游仓库>\bin   "$env:USERPROFILE\.dsh\.agent-presets\resume-skills\cli\bin"
Copy-Item -Recurse <上游仓库>\lib   "$env:USERPROFILE\.dsh\.agent-presets\resume-skills\cli\lib"
Copy-Item -Recurse <上游仓库>\public "$env:USERPROFILE\.dsh\.agent-presets\resume-skills\cli\public"
```

## 重要边界

- 不编造候选人的经历、指标、技能、证书或 JD 匹配结果；JD 关键词是目标要求，不是候选人事实。
- `resume_editor` 只负责已生成视觉简历的最后排版微调，不生成新经历；保存文字修改后必须重新确认事实并验证 PDF。
- Canvas 编辑器仅监听回环地址，不会绑定局域网或公网。

## 相关链接

- [resume-skills 源仓库（技能工作流 + CLI）](https://github.com/Chasen-Liao/resume-skills)
- [DeepSeek Harness](https://github.com/deepseek-ai/dsh)
- [Agent Skills 开放规范](https://agentskills.io/specification)

## License

MIT
