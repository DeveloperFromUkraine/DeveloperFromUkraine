#!/usr/bin/env node
// Mirrors only the DATES of your work commits into a private personal repo
// as empty commits, so your personal GitHub contribution graph shows the activity.
// Nothing else leaves the work repos: no code, no messages, no file names, no repo names.
//
// Usage:
//   node mirror.mjs --source ~/work --author you@company.com --target ~/work-activity \
//                   --name "Volodymyr Kozlov" --email you@personal.com [--since 2025-12-01] [--push] [--dry-run]

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, appendFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { homedir } from "node:os";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d; };
const flag = k => args.includes(`--${k}`);
const expand = p => resolve(p.replace(/^~(?=$|\/)/, homedir()));

const sources = (opt("source", "") || "").split(",").filter(Boolean).map(expand);
const authors = (opt("author", "") || "").split(",").map(s => s.trim()).filter(Boolean);
const target = opt("target") && expand(opt("target"));
const name = opt("name");
const email = opt("email");
const since = opt("since", new Date(Date.now() - 366 * 864e5).toISOString().slice(0, 10));
const dry = flag("dry-run");

if (!sources.length || !authors.length || !target || !name || !email) {
  console.error("Missing options. Required: --source --author --target --name --email (see README.md)");
  process.exit(1);
}
if (!existsSync(join(target, ".git"))) {
  console.error(`Target is not a git repo: ${target}`);
  process.exit(1);
}

const git = (cwd, a, env) => execFileSync("git", a, { cwd, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 1 << 28 });

// Find git repos under each source folder (the folder itself, or up to 3 levels down).
function findRepos(dir, depth = 0, out = []) {
  if (existsSync(join(dir, ".git"))) { out.push(dir); return out; }
  if (depth >= 3) return out;
  let entries = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const e of entries) {
    if (e.startsWith(".") || e === "node_modules") continue;
    const p = join(dir, e);
    try { if (statSync(p).isDirectory()) findRepos(p, depth + 1, out); } catch {}
  }
  return out;
}

const repos = [...new Set(sources.flatMap(s => findRepos(s)))].filter(r => r !== target);
console.log(`Scanning ${repos.length} repo(s) since ${since} for ${authors.join(", ")}`);

// State file keeps only one-way hashes of already mirrored commits, so re-runs add only new ones.
const stateFile = join(target, ".mirrored");
const done = new Set(existsSync(stateFile) ? readFileSync(stateFile, "utf8").split("\n").filter(Boolean) : []);
const fp = h => createHash("sha256").update(h).digest("hex").slice(0, 32);

const found = new Map(); // fingerprint -> ISO date
for (const repo of repos) {
  const authorArgs = authors.map(a => `--author=${a}`);
  let out = "";
  try {
    out = git(repo, ["log", "--all", "--no-merges", `--since=${since}`, ...authorArgs, "--format=%H %aI"]);
  } catch (e) {
    console.warn(`  skip ${repo}: ${e.message.split("\n")[0]}`);
    continue;
  }
  for (const line of out.split("\n").filter(Boolean)) {
    const [h, date] = line.split(" ");
    const f = fp(h);
    if (!done.has(f)) found.set(f, date);
  }
}

const todo = [...found.entries()].sort((a, b) => a[1].localeCompare(b[1]));
console.log(`New commits to mirror: ${todo.length}`);
if (dry) { todo.slice(0, 10).forEach(([, d]) => console.log("  " + d)); if (todo.length > 10) console.log("  ..."); process.exit(0); }

const env = d => ({ GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d });
for (const [f, d] of todo) {
  git(target, ["commit", "--allow-empty", "--no-verify", "-q", "-m", "Work activity"], env(d));
  appendFileSync(stateFile, f + "\n");
}
if (todo.length) {
  git(target, ["add", ".mirrored"]);
  git(target, ["commit", "--no-verify", "-q", "-m", "Update mirror state"], { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email });
}
if (flag("push") && todo.length) { git(target, ["push", "-q"]); console.log("Pushed."); }
console.log("Done.");
