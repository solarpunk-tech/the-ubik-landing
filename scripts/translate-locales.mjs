// Keeps src/locales/{es,nl,pt}/common.json in step with src/locales/en/common.json.
// No API key and no network: whoever changes English (a person or a Claude
// session) writes the translations in the same PR, following
// src/locales/TRANSLATING.md, then records them with --lock.
//
//   node scripts/translate-locales.mjs --check   fail (exit 1) if any es/nl/pt string is
//                                                missing or older than its English; runs
//                                                first in `pnpm build`
//   node scripts/translate-locales.mjs --todo    print every stale string with its English,
//                                                as JSON, ready to translate
//   node scripts/translate-locales.mjs --lock    record the current translations as up to date
//                                                (refuses a string whose English changed while
//                                                its translation did not; name it with
//                                                --same=<key>[,<key>] if it really is unchanged)
//
// The lock (src/locales/translation-lock.json) stores, per language and key,
// "<hash of English>:<hash of translation>", 16 hex characters each.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localesDir = path.join(root, "src/locales");
const lockPath = path.join(localesDir, "translation-lock.json");
const LANGUAGES = ["es", "nl", "pt"];

// Leaves whose last non-numeric key segment is one of these hold code values
// (routes, ids, icon names, CSS tones), never display text. They must equal English.
const CODE_KEYS = new Set(["href", "slug", "icon", "kind", "tone", "state", "logo", "risk"]);
const isCodeValue = (key, text) => {
  const last = key.split(".").filter((part) => !/^\d+$/.test(part)).pop();
  return CODE_KEYS.has(last) || text.startsWith("/") || text.startsWith("http");
};

const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);
const placeholders = (text) => (text.match(/\{\{[^}]+\}\}|<[^>]+>/g) ?? []).sort().join("|");

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
}

/** { a: { b: ["x"] } } -> { "a.b.0": "x" }; `code` collects code-value leaves. */
function flatten(value, prefix = "", out = {}, code = {}) {
  if (typeof value === "string") {
    (isCodeValue(prefix, value) ? code : out)[prefix] = value;
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out, code);
  }
  return out;
}
function codeLeaves(value) {
  const code = {};
  flatten(value, "", {}, code);
  return code;
}

const mode = process.argv.find((arg) => ["--check", "--todo", "--lock"].includes(arg)) ?? "--check";
const same = new Set(
  process.argv
    .filter((arg) => arg.startsWith("--same="))
    .flatMap((arg) => arg.slice("--same=".length).split(","))
    .filter(Boolean)
);

const english = await readJson(path.join(localesDir, "en/common.json"));
const englishFlat = flatten(english);
const englishCode = codeLeaves(english);
const lock = await readJson(lockPath, {});

const problems = {}; // language -> [{ key, why, en }]
const files = {};
for (const language of LANGUAGES) {
  const data = await readJson(path.join(localesDir, language, "common.json"), {});
  files[language] = flatten(data);
  const code = codeLeaves(data);
  const entries = lock[language] ?? {};
  const list = (problems[language] = []);
  for (const [key, en] of Object.entries(englishFlat)) {
    const translated = files[language][key];
    if (translated === undefined) list.push({ key, why: "missing", en });
    else if ((entries[key] ?? "").split(":")[0] !== hash(en)) list.push({ key, why: "English changed", en });
    else if (placeholders(translated) !== placeholders(en)) list.push({ key, why: "{{placeholder}} or tag differs from English", en });
  }
  for (const [key, value] of Object.entries(englishCode)) {
    if (code[key] !== value) list.push({ key, why: `code value must equal English (${JSON.stringify(value)})`, en: value });
  }
}
const total = Object.values(problems).reduce((sum, list) => sum + list.length, 0);

if (mode === "--todo") {
  console.log(JSON.stringify(Object.fromEntries(LANGUAGES.map((l) => [l, problems[l].map(({ key, en, why }) => ({ key, en, why }))])), null, 2));
  process.exit(0);
}

if (mode === "--check") {
  if (!total) {
    console.log(`translations: es, nl and pt are up to date (${Object.keys(englishFlat).length} strings each)`);
    process.exit(0);
  }
  console.error(`\ntranslations: ${total} es/nl/pt strings are out of date with src/locales/en/common.json\n`);
  for (const language of LANGUAGES) {
    for (const { key, why } of problems[language].slice(0, 40)) console.error(`  ${language}  ${key}  (${why})`);
    if (problems[language].length > 40) console.error(`  ${language}  ...and ${problems[language].length - 40} more`);
  }
  console.error(`
How to fix, in this same PR:
  1. pnpm i18n:todo                 lists every stale string with its English
  2. Translate each one into src/locales/{es,nl,pt}/common.json, following
     src/locales/TRANSLATING.md (pt-PT, Spanish "tú", ubik lowercase, code values untouched)
  3. pnpm i18n:lock                 records them, then commit the locale files and the lock
`);
  process.exit(1);
}

// --lock: record every present translation whose checks pass, and refuse
// strings whose English moved while the translation stayed the same.
const refused = [];
const unfixable = [];
for (const language of LANGUAGES) {
  const old = lock[language] ?? {};
  const next = {};
  for (const [key, en] of Object.entries(englishFlat)) {
    const translated = files[language][key];
    if (translated === undefined) {
      unfixable.push(`${language}  ${key}  (missing)`);
      continue;
    }
    if (placeholders(translated) !== placeholders(en)) {
      unfixable.push(`${language}  ${key}  ({{placeholder}} or tag differs from English)`);
      continue;
    }
    const [oldEn, oldTr] = (old[key] ?? "").split(":");
    if (oldEn && oldEn !== hash(en) && oldTr === hash(translated) && !same.has(key)) {
      refused.push(`${language}  ${key}`);
      if (old[key]) next[key] = old[key];
      continue;
    }
    next[key] = `${hash(en)}:${hash(translated)}`;
  }
  lock[language] = Object.fromEntries(Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)));
}
await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`);

const codeProblems = LANGUAGES.flatMap((l) => problems[l].filter((p) => p.why.startsWith("code value")).map((p) => `${l}  ${p.key}  (${p.why})`));
const left = [...unfixable, ...codeProblems];
if (refused.length) {
  console.error(`\nNot locked: English changed but the translation did not. Translate these, or if the\ntranslation really stays the same, rerun with --same=<key>[,<key>]:\n${refused.map((r) => `  ${r}`).join("\n")}`);
}
if (left.length) console.error(`\nStill to fix:\n${left.map((r) => `  ${r}`).join("\n")}`);
console.log(`\nLocked ${LANGUAGES.map((l) => `${l} ${Object.keys(lock[l]).length}`).join(", ")} of ${Object.keys(englishFlat).length} strings.`);
process.exit(refused.length || left.length ? 1 : 0);
