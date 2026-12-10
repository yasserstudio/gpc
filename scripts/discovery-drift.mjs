#!/usr/bin/env node
// Diffs Google's live discovery docs for the 5 APIs GPC wraps against a saved
// baseline: methods, parameters, schema fields, enums and descriptions. A bare
// revision bump with no content change is not drift (Google bumps revisions
// weekly with nothing in them). Exit 0 no drift, 1 drift, 2 usage or fetch error.
//
//   node scripts/discovery-drift.mjs                       # live vs scripts/discovery-baseline
//   node scripts/discovery-drift.mjs --baseline <dir>      # e.g. a .dev/engineering/discovery set (2026-12-04 on;
//                                                          # older sets use other file names; --apis for a partial set)
//   node scripts/discovery-drift.mjs --against <dir>       # compare two saved sets, no network
//   node scripts/discovery-drift.mjs --update              # write the compared docs as the new baseline
//
// After handling a drift (code, docs or a ROADMAP row), run --update and commit
// the baseline in the same commit. The weekly CI job (discovery-drift.yml) runs this.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const APIS = {
  "androidpublisher-v3": "https://androidpublisher.googleapis.com/$discovery/rest?version=v3",
  "playdeveloperreporting-v1beta1":
    "https://playdeveloperreporting.googleapis.com/$discovery/rest?version=v1beta1",
  "games-v1": "https://games.googleapis.com/$discovery/rest?version=v1",
  "gamesconfiguration-v1configuration":
    "https://gamesconfiguration.googleapis.com/$discovery/rest?version=v1configuration",
  "playcustomapp-v1": "https://playcustomapp.googleapis.com/$discovery/rest?version=v1",
};

const IGNORED_TOP_LEVEL = new Set(["revision", "etag", "resources", "methods", "schemas"]);

function collectMethods(node, out) {
  for (const m of Object.values(node.methods ?? {})) out[m.id] = m;
  for (const r of Object.values(node.resources ?? {})) collectMethods(r, out);
  return out;
}

// Entity name -> subtree. Methods are keyed by their stable id, so a method
// moving between resources reads as the same method.
function entities(doc) {
  const out = {};
  for (const [id, m] of Object.entries(collectMethods(doc, {}))) out[`method ${id}`] = m;
  for (const [name, s] of Object.entries(doc.schemas ?? {})) out[`schema ${name}`] = s;
  for (const [key, value] of Object.entries(doc)) {
    if (!IGNORED_TOP_LEVEL.has(key)) out[`top-level ${key}`] = value;
  }
  return out;
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
// Google reorders object keys between revisions, so compare with keys sorted.
// Array order is kept: enum order pairs with enumDescriptions.
const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : isObject(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canonical(v[k])]),
        )
      : v;
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

// Walks two subtrees. A key present on one side only is one detail (no leaf
// spam); arrays and scalars that differ are one detail with both values.
function diffTree(before, after, path, out) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of [...keys].sort()) {
    const p = path ? `${path}.${key}` : key;
    const b = before[key];
    const a = after[key];
    if (b === undefined) out.push({ path: p, kind: "added", before: undefined, after: undefined });
    else if (a === undefined)
      out.push({ path: p, kind: "removed", before: undefined, after: undefined });
    else if (isObject(b) && isObject(a)) diffTree(b, a, p, out);
    else if (!same(b, a)) out.push({ path: p, kind: "changed", before: b, after: a });
  }
  return out;
}

export function diffDiscovery(baseline, live) {
  const before = entities(baseline);
  const after = entities(live);
  const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const changes = [];
  for (const entity of names) {
    const b = before[entity];
    const a = after[entity];
    if (b === undefined) changes.push({ entity, kind: "added", details: [] });
    else if (a === undefined) changes.push({ entity, kind: "removed", details: [] });
    else if (!same(b, a)) {
      const details =
        isObject(b) && isObject(a)
          ? diffTree(b, a, "", [])
          : [{ path: "value", kind: "changed", before: b, after: a }];
      changes.push({ entity, kind: "changed", details });
    }
  }
  return changes;
}

function clip(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const flat = text.replace(/\s+/g, " ");
  return flat.length > 160 ? `${flat.slice(0, 157)}...` : flat;
}

function describeDetail(d) {
  if (d.kind === "added") return `+ ${d.path}`;
  if (d.kind === "removed") return `- ${d.path}`;
  if (Array.isArray(d.before) && Array.isArray(d.after)) {
    const plus = d.after.filter((v) => !d.before.some((w) => same(v, w)));
    const minus = d.before.filter((v) => !d.after.some((w) => same(v, w)));
    if (plus.length || minus.length) {
      const parts = [...plus.map((v) => `+${clip(v)}`), ...minus.map((v) => `-${clip(v)}`)];
      return `~ ${d.path}: ${parts.join(" ")}`;
    }
    return `~ ${d.path}: reordered`;
  }
  return `~ ${d.path}: ${clip(d.before)} -> ${clip(d.after)}`;
}

const MARK = { added: "+", removed: "-", changed: "~" };

export function formatDrift(changes) {
  const lines = [];
  for (const c of changes) {
    lines.push(`  ${MARK[c.kind]} ${c.entity}`);
    for (const d of c.details) lines.push(`      ${describeDetail(d)}`);
  }
  return lines.join("\n");
}

// ---------- CLI ----------
function parseArgs(argv) {
  const opts = { baseline: join(ROOT, "scripts/discovery-baseline"), apis: Object.keys(APIS) };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${arg} needs a value`);
      return v;
    };
    if (arg === "--baseline") opts.baseline = next();
    else if (arg === "--against") opts.against = next();
    else if (arg === "--update") opts.update = true;
    else if (arg === "--apis") opts.apis = next().split(",");
    else throw new Error(`unknown argument ${arg}`);
  }
  for (const api of opts.apis) if (!APIS[api]) throw new Error(`unknown api ${api}`);
  return opts;
}

async function fetchDoc(url) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (res.ok) return await res.json();
      lastError = new Error(`${url} answered HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

// The docs to compare against the baseline: live, or a saved set (--against).
async function loadCompared(api, against) {
  if (against) return JSON.parse(readFileSync(join(against, `${api}.json`), "utf-8"));
  return fetchDoc(APIS[api]);
}

function loadBaseline(file, update) {
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch (err) {
    if (update && err.code === "ENOENT") return { revision: "none" };
    throw new Error(`cannot read baseline ${file}: ${err.message}`);
  }
}

// One failing API does not stop the others. --update writes only when every
// API loaded, so a transient fetch error never leaves a half-new baseline.
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let drift = false;
  let failed = false;
  const loaded = [];
  for (const api of opts.apis) {
    const file = join(opts.baseline, `${api}.json`);
    let baseline;
    let after;
    try {
      baseline = loadBaseline(file, opts.update);
      after = await loadCompared(api, opts.against);
    } catch (err) {
      failed = true;
      console.error(`${api}: ${err.message}`);
      continue;
    }
    loaded.push({ file, after });
    const changes = diffDiscovery(baseline, after);
    const rev = `rev ${baseline.revision} -> ${after.revision}`;
    if (changes.length === 0) console.log(`${api}: no changes (${rev})`);
    else {
      drift = true;
      console.log(`${api}: ${changes.length} changed (${rev})\n${formatDrift(changes)}`);
    }
  }
  if (failed) return 2;
  if (opts.update) {
    mkdirSync(opts.baseline, { recursive: true });
    for (const { file, after } of loaded)
      writeFileSync(file, `${JSON.stringify(after, null, 2)}\n`);
    console.log(`baseline written to ${opts.baseline}`);
    return 0;
  }
  return drift ? 1 : 0;
}

// exitCode, not exit(): exit() can cut off a long report piped to another program.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => (process.exitCode = code),
    (err) => {
      console.error(`discovery-drift: ${err.message}`);
      process.exitCode = 2;
    },
  );
}
