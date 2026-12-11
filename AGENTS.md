# 仓库约定

这是一个个人 Agent Skills 仓库：根目录是插件市场，插件本体在 `plugins/hidontknow-skills/`，同时也是 `npx skills` 的安装源。

- 每个 skill 放在 `plugins/hidontknow-skills/skills/<name>/SKILL.md`，只放一层，不建分类子目录。Codex、Gemini 等按单一路径发现 skill。
- 插件目录里只放真实文件，不用符号链接。Codex 和 Gemini 安装时会丢掉符号链接。
- 市场里插件的 `source` 必须指向 `plugins/<name>/`，不能是 `./`：Grok 的市场不接受指向仓库根目录的插件。
- frontmatter 的 `name` 必须与文件夹同名。`description` 含有 `: ` 或以 YAML 特殊字符开头时整体加引号。新建 skill 时可加载 [new-skill](plugins/hidontknow-skills/skills/new-skill/SKILL.md)。
- 每个 skill 都要在 `README.md` 的「Skills」表格里有一行，名字链接到它的 `SKILL.md`。
- `.cursor-plugin/plugin.json` 只能用 Cursor schema 允许的字段，`author` 只能有 `name` 和 `email`。
- 版本号以 `package.json` 为准，用 `node scripts/version.mjs <major|minor|patch|x.y.z>` 同步到所有清单，不要手改单个清单。
- 修改任何清单后运行 `node scripts/check.mjs`，以及 README「维护」一节列出的各家 `plugin validate` 命令。
