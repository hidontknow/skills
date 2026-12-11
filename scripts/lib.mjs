// Shared helpers for the repo scripts. Zero dependencies.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const pluginName = "hidontknow-skills";
export const pluginRel = `plugins/${pluginName}`;
export const pluginDir = join(root, pluginRel);
export const skillsRel = `${pluginRel}/skills`;
export const skillsDir = join(root, skillsRel);

// The marketplaces at the repo root. Each lists the plugin folder as its source.
export const marketplaces = [
  { file: ".claude-plugin/marketplace.json", manifest: ".claude-plugin/plugin.json" },
  { file: ".cursor-plugin/marketplace.json", manifest: ".cursor-plugin/plugin.json" },
];

// Every manifest that carries a version, and how to read it.
// package.json is the source of truth; scripts/version.mjs writes all of them.
export const versionFiles = [
  { file: "package.json", read: (j) => j.version },
  { file: ".claude-plugin/marketplace.json", read: (j) => j.plugins[0].version },
  { file: `${pluginRel}/.claude-plugin/plugin.json`, read: (j) => j.version },
  { file: `${pluginRel}/.cursor-plugin/plugin.json`, read: (j) => j.version },
  { file: `${pluginRel}/.antigravity-plugin/plugin.json`, read: (j) => j.version },
];

export const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function readJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), "utf8"));
}

export function listSkills() {
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}
