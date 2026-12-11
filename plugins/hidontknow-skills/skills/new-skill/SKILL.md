---
name: new-skill
description: 在 hidontknow/skills 仓库里新建或修改 skill。当用户在这个仓库中想加 skill、把某个流程做成 skill，或调整已有 skill 的触发描述时使用。
---

# 新建 Skill

本仓库的每个 skill 是 `plugins/hidontknow-skills/skills/<name>/` 下的一个文件夹，入口是 `SKILL.md`。所有安装渠道都从这个目录发现 skill，所以只放一层，文件夹里只放真实文件。

## 步骤

0. 确认当前仓库根目录有 `scripts/new-skill.mjs`。没有的话说明这不是 hidontknow/skills 仓库，停下并告诉用户。
1. 和用户确认 skill 解决什么问题、什么时候该触发。触发时机决定 `description` 怎么写。
2. 在仓库根目录运行脚手架：

   ```bash
   node scripts/new-skill.mjs <name> "<description>"
   ```

   `<name>` 只用小写字母、数字和连字符，不超过 64 个字符，并且与文件夹同名。
3. 编辑生成的 `SKILL.md` 正文（见下方写法）。较长的参考资料放进同目录的 `references/*.md`，脚本放进 `scripts/`，在正文里用相对路径引用。超过 1MB 的文件（如 JAR）改为首次使用时下载，做法参照 `jenkins` 的启动器。
4. 在 `README.md` 的「Skills」表格里加一行，名字链接到该 `SKILL.md`。
5. 运行 `node scripts/check.mjs`，全部通过再继续。
6. 发布前提升版本号：新增 skill 用 `node scripts/version.mjs minor`，修改已有 skill 用 `patch`。插件安装渠道只在版本号变化时才推送更新。

## description 怎么写

`description` 是智能体决定是否加载这个 skill 的唯一依据，正文只有被加载后才会被读到。

- 开头放最能代表 skill 的词，第一句说 skill 做什么，第二句以「当……时使用」列出触发场景。确实容易误触发时，再加一句「不用于……」。
- 不超过 1024 个字符。
- 脚手架生成的 description 已整体加引号。手改后含 `: ` 或以 YAML 特殊字符开头时，保持整体加引号；`check.mjs` 会报出这类错误。

## 正文怎么写

- 写给智能体看：直接给步骤、命令和判断标准。
- 只写智能体自己不知道的东西：本仓库或用户的约定、容易踩的坑、验证方法。命令选项让智能体运行 `--help` 自己查，正文里只写它查不到的经验。
- 示例命令先实际运行一遍再写进去。
- 正文控制在 500 行以内，超出部分拆进 `references/`。
- 只想让用户手动触发（例如有副作用的流程）时，在 frontmatter 里加 `disable-model-invocation: true`。
