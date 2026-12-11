#!/usr/bin/env node
// Links this repo into local agent folders, so edits here take effect
// without reinstalling.
//
// Default: links every skill into
//   ~/.claude/skills  (Claude Code)
//   ~/.agents/skills  (Codex and other Agent Skills harnesses)
// --cursor: links the whole plugin folder into ~/.cursor/plugins/local/,
//   which Cursor loads as a local plugin with no install step.
// --unlink: removes the links this script made (combine with --cursor).
//
// Uses directory junctions on Windows (no admin rights needed), symlinks elsewhere.
// Don't combine with a plugin install of the same skills, or each shows up twice.
// Usage: node scripts/link-skills.mjs [--cursor] [--unlink]
import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync, readlinkSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { pluginDir, pluginName, skillsDir, listSkills } from "./lib.mjs";

const unlink = process.argv.includes("--unlink");
const cursor = process.argv.includes("--cursor");
const type = process.platform === "win32" ? "junction" : "dir";

const links = cursor
  ? [{ src: pluginDir, target: join(homedir(), ".cursor", "plugins", "local", pluginName) }]
  : [join(homedir(), ".claude", "skills"), join(homedir(), ".agents", "skills")].flatMap((dest) =>
      listSkills().map((name) => ({ src: join(skillsDir, name), target: join(dest, name) })),
    );

for (const { src, target } of links) {
  const linked = isLink(target);
  const ours = linked && resolve(readlinkSync(target)) === resolve(src);
  if (unlink) {
    if (ours) {
      rmSync(target, { force: true });
      console.log(`已移除 ${target}`);
    }
    continue;
  }
  if (ours) {
    console.log(`${target} -> ${src}（已存在）`);
    continue;
  }
  if (linked || existsSync(target)) {
    console.warn(`跳过 ${target}：已有同名内容（不是指向本仓库的链接），请手动处理`);
    continue;
  }
  mkdirSync(join(target, ".."), { recursive: true });
  symlinkSync(src, target, type);
  console.log(`${target} -> ${src}`);
}

function isLink(p) {
  try {
    return lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
}
