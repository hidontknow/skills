#!/usr/bin/env node
// Checks the repo is installable everywhere:
//   - every plugins/hidontknow-skills/skills/<name>/SKILL.md has frontmatter that YAML installers can parse,
//     with `name` equal to the folder name and a non-empty `description`
//   - no symlinks in the plugin folder (Codex and Gemini drop them on install)
//   - every manifest carries the same version as package.json
//   - README.md links every skill
// Usage: node scripts/check.mjs
import { readFileSync, readdirSync, lstatSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, pluginDir, pluginRel, skillsDir, skillsRel, marketplaces, versionFiles, NAME_RE, readJson, listSkills } from "./lib.mjs";

const failures = [];
const fail = (msg) => failures.push(msg);

// Minimal parser for the flat `key: value` frontmatter skills use. It rejects
// the plain-scalar mistakes that make a real YAML parser (and so the installer)
// throw, instead of trying to be a full YAML implementation.
function parseFrontmatter(text, where) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) {
    fail(`${where}: 文件开头没有 --- 包围的 frontmatter`);
    return null;
  }
  const data = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "" || line.trimStart().startsWith("#")) continue;
    if (/^\s/.test(line)) continue; // continuation of a nested or block value
    const kv = line.match(/^([A-Za-z0-9_-]+):(?:\s+(.*))?$/);
    if (!kv) {
      fail(`${where}: 无法解析的 frontmatter 行: ${line}`);
      continue;
    }
    const [, key, raw = ""] = kv;
    if (key in data) fail(`${where}: 重复的键 \`${key}\``);
    let value = raw.trim();
    if (value === "" || /^[|>][-+]?$/.test(value)) {
      // Block scalar or nested mapping: gather indented lines.
      const block = [];
      while (i + 1 < lines.length && (/^\s/.test(lines[i + 1]) || lines[i + 1] === "")) {
        block.push(lines[++i].trim());
      }
      value = block.join(value.startsWith(">") ? " " : "\n").trim();
    } else if (value.startsWith('"') || value.startsWith("'")) {
      const q = value[0];
      if (value.length < 2 || !value.endsWith(q)) {
        fail(`${where}: \`${key}\` 的引号没有闭合`);
      }
      value = value.slice(1, -1);
    } else {
      if (/^[[\]{}*&!|>%@`,?:-]\s?/.test(value) && !/^-[^\s]/.test(value)) {
        fail(`${where}: \`${key}\` 以 YAML 特殊字符开头，请给整个值加引号`);
      }
      if (value.includes(": ")) {
        fail(`${where}: \`${key}\` 含有 ": "，请给整个值加引号`);
      }
      if (value.includes(" #")) {
        fail(`${where}: \`${key}\` 含有 " #"，YAML 会把后面当注释截断，请给整个值加引号`);
      }
    }
    data[key] = value;
  }
  return data;
}

function findSymlinks(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) fail(`${p.slice(root.length + 1)}: 不允许符号链接，请放真实文件`);
    else if (st.isDirectory()) findSymlinks(p);
  }
}

// Skills
const skills = listSkills();
if (skills.length === 0) fail(`${skillsRel}/ 下没有任何 skill`);
const readme = existsSync(join(root, "README.md")) ? readFileSync(join(root, "README.md"), "utf8") : "";

for (const name of skills) {
  const where = `${skillsRel}/${name}/SKILL.md`;
  const file = join(skillsDir, name, "SKILL.md");
  if (!existsSync(file)) {
    fail(`${skillsRel}/${name}: 缺少 SKILL.md`);
    continue;
  }
  const data = parseFrontmatter(readFileSync(file, "utf8"), where);
  if (!data) continue;
  if (!data.name) fail(`${where}: 缺少 \`name\``);
  else if (data.name !== name) fail(`${where}: name "${data.name}" 必须与文件夹名 "${name}" 一致`);
  if (!NAME_RE.test(name) || name.length > 64) {
    fail(`${where}: 名字只能用小写字母、数字和单个连字符，且不超过 64 个字符`);
  }
  if (!data.description) fail(`${where}: 缺少 \`description\``);
  else if (data.description.length > 1024) fail(`${where}: description 超过 1024 个字符`);
  if (!readme.includes(where)) fail(`README.md: 没有链接到 ${where}`);
}
if (existsSync(pluginDir)) findSymlinks(pluginDir);

// Marketplaces: same checks as cursor/plugins' validate-plugins.mjs.
// Grok rejects a source that resolves to the marketplace root ("./"), so the
// plugin must live in its own folder.
for (const { file, manifest } of marketplaces) {
  let mk;
  try {
    mk = readJson(file);
  } catch (e) {
    fail(`${file}: 无法读取 (${e.message})`);
    continue;
  }
  for (const entry of mk.plugins ?? []) {
    const src = (entry.source ?? "").replace(/^\.\//, "").replace(/\/$/, "");
    if (src === "" || src === ".") {
      fail(`${file}: 插件 "${entry.name}" 的 source 不能指向仓库根目录（Grok 不接受），请放进 plugins/<name>/`);
      continue;
    }
    const manifestPath = join(root, src, manifest);
    if (!existsSync(manifestPath)) {
      fail(`${file}: 插件 "${entry.name}" 的 source "${entry.source}" 下缺少 ${manifest}`);
      continue;
    }
    const pj = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (pj.name !== entry.name) fail(`${file}: 条目名 "${entry.name}" 与 ${src}/${manifest} 的 name "${pj.name}" 不一致`);
  }
}

// Cursor's plugin schema forbids unknown keys and limits author to name/email.
const cursorKeys = new Set([
  "name", "displayName", "description", "version", "minClientVersions", "author", "publisher",
  "homepage", "repository", "license", "logo", "keywords", "category", "tags", "commands",
  "agents", "skills", "rules", "hooks", "variables", "mcpServers",
]);
const cursorManifest = `${pluginRel}/.cursor-plugin/plugin.json`;
try {
  const cj = readJson(cursorManifest);
  for (const k of Object.keys(cj)) if (!cursorKeys.has(k)) fail(`${cursorManifest}: Cursor 不认识的字段 \`${k}\``);
  for (const k of Object.keys(cj.author ?? {})) {
    if (k !== "name" && k !== "email") fail(`${cursorManifest}: author 只能有 name 和 email，去掉 \`${k}\``);
  }
  if (cj.logo && !/^https?:/.test(cj.logo) && !existsSync(join(pluginDir, cj.logo))) {
    fail(`${cursorManifest}: logo 文件 ${cj.logo} 不存在`);
  }
} catch (e) {
  fail(`${cursorManifest}: 无法读取 (${e.message})`);
}

// Versions
const expected = readJson("package.json").version;
for (const { file, read } of versionFiles) {
  let v;
  try {
    v = read(readJson(file));
  } catch (e) {
    fail(`${file}: 无法读取 (${e.message})`);
    continue;
  }
  if (v !== expected) fail(`${file}: version 是 ${v}，package.json 是 ${expected}。运行 node scripts/version.mjs ${expected}`);
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} 个问题。`);
  process.exit(1);
}
console.log(`通过：${skills.length} 个 skill，所有清单版本均为 ${expected}。`);
