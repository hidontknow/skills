# hidontknow skills

我的个人 [Agent Skills](https://agentskills.io/specification) 合集。同一份 skill 目录既能作为插件装进各个智能体，也能用 `npx skills` 直接拷贝安装。

插件渠道会自动更新，`npx skills` 拷贝的是可以自己改的文件、需要手动更新。同一个智能体两种方式选一种，都装的话每个 skill 会出现两次。

## 安装

### Claude Code

```bash
claude plugin marketplace add hidontknow/skills
claude plugin install hidontknow-skills@hidontknow
```

会话内也可以用 `/plugin marketplace add hidontknow/skills` 和 `/plugin install hidontknow-skills@hidontknow`。更新：`claude plugin update hidontknow-skills@hidontknow`。

### Codex

```bash
codex plugin marketplace add hidontknow/skills
codex plugin add hidontknow-skills@hidontknow
```

### Grok（Grok Build CLI）

添加为市场后安装。Grok 用仓库名给市场命名，所以市场名是 `skills`。也可以在交互模式里用 `/plugins` 安装，`grok plugin marketplace update` 可刷新：

```bash
grok plugin marketplace add hidontknow/skills
grok plugin install hidontknow-skills@skills
```

或者直接安装插件目录：

```bash
grok plugin install "hidontknow/skills#plugins/hidontknow-skills"
```

### Cursor

Cursor 会自动加载 `~/.cursor/plugins/local/` 下的插件。克隆仓库后运行：

```bash
git clone https://github.com/hidontknow/skills.git
cd skills
node scripts/link-skills.mjs --cursor     # 链接到 ~/.cursor/plugins/local/hidontknow-skills
```

之后 `git pull` 即可更新。也可以用下面的 `npx skills add hidontknow/skills -a cursor`。

### GitHub Copilot（CLI 与 VS Code）

```bash
copilot plugin marketplace add hidontknow/skills
copilot plugin install hidontknow-skills@hidontknow
```

VS Code 中运行 **Chat: Install Plugin From Source**，填入 `https://github.com/hidontknow/skills`。

### Antigravity

```bash
agy plugin install https://github.com/hidontknow/skills
```

### Gemini CLI

```bash
gemini skills install https://github.com/hidontknow/skills.git --path plugins/hidontknow-skills/skills
```

重新运行即可更新。也可以加 `--scope workspace` 装到当前项目，但实测在未信任的目录里 `gemini skills list` 不会列出它，可能要先在 Gemini 里信任该目录。用户级安装（默认）已实测可用。

### OpenCode、Windsurf 及其他智能体（npx skills）

用 [skills](https://github.com/vercel-labs/skills) CLI 安装，它会询问要装进哪些智能体：

```bash
npx skills@latest add hidontknow/skills
```

常用参数：

```bash
npx skills@latest add hidontknow/skills -a cursor           # 指定智能体，可重复
npx skills@latest add hidontknow/skills --skill new-skill   # 只装某个 skill
npx skills@latest add hidontknow/skills -g                  # 装到用户级目录而不是当前项目
npx skills@latest update                                    # 更新已装的 skill
npx skills@latest update --discover                         # 同时装上仓库里新增的 skill
```

### 手动安装

把 `plugins/hidontknow-skills/skills/` 下的文件夹拷贝到智能体的 skills 目录即可，例如 `~/.claude/skills/`、`~/.agents/skills/`、`~/.copilot/skills/`。

## Skills

| Skill | 说明 |
| ----- | ---- |
| [jenkins](plugins/hidontknow-skills/skills/jenkins/SKILL.md) | 用附带的 Jenkins CLI 查任务、构建状态和日志，按授权触发构建、管理任务。需要 Java 17+ 和 `JENKINS_URL`、`JENKINS_USER_ID`、`JENKINS_API_TOKEN` 环境变量；CLI JAR 首次使用时从目标 Jenkins 自动下载 |
| [new-skill](plugins/hidontknow-skills/skills/new-skill/SKILL.md) | 在本仓库里新建或修改一个 skill：脚手架、description 写法、检查与发版流程 |

## 仓库结构

参照 [cursor/plugins](https://github.com/cursor/plugins) 与 [obsidian-skills](https://github.com/obsidianmd/obsidian-skills)：仓库根目录是市场，插件放在 `plugins/<name>/`。Grok 的市场不接受指向仓库根目录的插件，所以插件不能直接放在根目录。

```
.claude-plugin/marketplace.json        市场：Claude Code、Codex、Copilot、Grok 读这个
.cursor-plugin/marketplace.json        市场：Cursor 格式
plugins/hidontknow-skills/             插件本体（安装时只复制这个目录）
  .claude-plugin/plugin.json           Claude Code / Codex / Copilot / Grok 清单
  .cursor-plugin/plugin.json           Cursor 清单
  .antigravity-plugin/plugin.json      Antigravity 清单
  assets/icon.png                      插件图标
  skills/<name>/SKILL.md               每个 skill 一个文件夹，只放一层，不用符号链接
scripts/                               维护脚本（Node，零依赖）
AGENTS.md                              给智能体看的维护约定
```

## 维护

需要 Node 18+。

```bash
node scripts/new-skill.mjs <name> "<description>"   # 新建 skill
node scripts/check.mjs                              # 检查 frontmatter、市场与清单、版本一致性、README 链接
node scripts/version.mjs patch                      # 同步提升所有清单的版本号（major|minor|patch|x.y.z）
node scripts/link-skills.mjs                        # 开发用：把 skill 链接到 ~/.claude/skills 与 ~/.agents/skills
node scripts/link-skills.mjs --cursor               # 把插件链接到 ~/.cursor/plugins/local/
node scripts/link-skills.mjs [--cursor] --unlink    # 移除上面的链接
```

插件渠道只在 `version` 变化时才推送更新，所以每次发布都要运行 `scripts/version.mjs`。推送到 `main` 或提 PR 时 GitHub Actions 会运行同样的检查，并用真正的 YAML 解析器复核 frontmatter。改动清单后在本地再跑一次：

```bash
claude plugin validate . --strict
claude plugin validate plugins/hidontknow-skills --strict
agy plugin validate plugins/hidontknow-skills --strict
grok plugin validate plugins/hidontknow-skills
```

## 许可证

[MIT](LICENSE)
