---
name: new-skill
description: 在 hidontknow/skills 仓库里新建或修改 skill（plugins/hidontknow-skills/skills/<name>/SKILL.md）。当用户在这个仓库中想加一个 skill、把某个流程做成 skill，或调整已有 skill 的触发描述时使用。
---

# 新建 Skill

本仓库的每个 skill 是 `plugins/hidontknow-skills/skills/<name>/` 下的一个文件夹，入口是 `SKILL.md`。所有智能体（Claude Code、Codex、Copilot、Cursor、Grok、Antigravity、Gemini CLI、npx skills）都从这个目录发现 skill，所以只放一层，不建分类子目录，也不用符号链接。

## 步骤

0. 确认当前仓库根目录有 `scripts/new-skill.mjs`。没有的话说明这不是 hidontknow/skills 仓库，停下并告诉用户，不要照下面的步骤操作。
1. 和用户确认 skill 解决什么问题、什么时候该触发。触发时机决定 `description` 怎么写。
2. 在仓库根目录运行脚手架：

   ```bash
   node scripts/new-skill.mjs <name> "<description>"
   ```

   `<name>` 只用小写字母、数字和连字符，不超过 64 个字符，并且与文件夹同名。
3. 编辑生成的 `plugins/hidontknow-skills/skills/<name>/SKILL.md` 正文（见下方写法）。较长的参考资料放进同目录的 `references/*.md`，脚本放进 `scripts/`，在正文里用相对路径引用。
4. 在 `README.md` 的「Skills」表格里加一行，名字链接到该 `SKILL.md`。
5. 运行 `node scripts/check.mjs`，全部通过再继续。
6. 发布前用 `node scripts/version.mjs patch`（或 `minor`）提升版本号。插件安装渠道只在版本号变化时才会推送更新。

## description 怎么写

`description` 是智能体决定是否加载这个 skill 的唯一依据，正文只有被加载后才会被读到。

- 第一句说 skill 做什么，第二句以「当……时使用」列出触发场景和用户可能说的原话。
- 不超过 1024 个字符。
- 值里如果含有英文冒号加空格（`: `），或以 `[`、`{`、`*`、`&`、`!`、`|`、`>`、`'`、`"`、`%`、`@`、`` ` `` 开头，必须整体加引号，否则 YAML 解析失败，安装器会直接跳过这个 skill。

## 正文怎么写

- 写给智能体看：直接给步骤、命令和判断标准，不写背景铺垫。
- 只写智能体自己不知道的东西：本仓库或用户的约定、容易踩的坑、验证方法。
- 正文控制在 500 行以内，超出部分拆进 `references/`。
- 只想让用户手动触发（例如有副作用的流程）时，在 frontmatter 里加 `disable-model-invocation: true`。
