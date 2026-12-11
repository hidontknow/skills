#!/usr/bin/env node
// Sets one version in package.json and every plugin manifest.
// Plugin channels (Claude Code, Codex, Copilot, ...) only push an update when
// this version changes, so bump it on every release.
// Usage: node scripts/version.mjs <major|minor|patch|x.y.z>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root, versionFiles, readJson } from "./lib.mjs";

const arg = process.argv[2];
const current = readJson("package.json").version;
const [major, minor, patch] = current.split(".").map(Number);

let next;
if (arg === "major") next = `${major + 1}.0.0`;
else if (arg === "minor") next = `${major}.${minor + 1}.0`;
else if (arg === "patch") next = `${major}.${minor}.${patch + 1}`;
else if (/^\d+\.\d+\.\d+$/.test(arg ?? "")) next = arg;
else {
  console.error("用法: node scripts/version.mjs <major|minor|patch|x.y.z>");
  process.exit(1);
}

for (const { file, read } of versionFiles) {
  const path = join(root, file);
  const source = readFileSync(path, "utf8");
  // Rewrite only the version field, keeping key order and formatting.
  const updated = source.replace(/("version"\s*:\s*")[^"]*(")/, `$1${next}$2`);
  if (read(JSON.parse(updated)) !== next) {
    console.error(`${file}: 找不到可替换的 version 字段`);
    process.exit(1);
  }
  writeFileSync(path, updated);
}
console.log(`版本 ${current} -> ${next}`);
