#!/usr/bin/env node
// Scaffolds plugins/hidontknow-skills/skills/<name>/SKILL.md.
// Usage: node scripts/new-skill.mjs <name> "<description>"
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { skillsDir, skillsRel, NAME_RE } from "./lib.mjs";

const [name, description] = process.argv.slice(2);
if (!name || !description) {
  console.error('用法: node scripts/new-skill.mjs <name> "<description>"');
  process.exit(1);
}
if (!NAME_RE.test(name) || name.length > 64) {
  console.error("name 只能用小写字母、数字和单个连字符，且不超过 64 个字符");
  process.exit(1);
}
const dir = join(skillsDir, name);
if (existsSync(dir)) {
  console.error(`${skillsRel}/${name} 已存在`);
  process.exit(1);
}

// JSON string escaping is valid YAML double-quoted syntax, so the description
// can contain anything without breaking the frontmatter.
const body = `---
name: ${name}
description: ${JSON.stringify(description)}
---

# ${name}

TODO: 写给智能体的步骤、命令和判断标准。
`;

mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "SKILL.md"), body);
console.log(`已创建 ${skillsRel}/${name}/SKILL.md`);
console.log("下一步：写正文，在 README.md 的 Skills 表格里加一行，然后运行 node scripts/check.mjs");
