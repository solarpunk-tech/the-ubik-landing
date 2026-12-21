// Regression guard for the crawl problems Search Console reported (trailing
// slashes, soft 404s, redirect chains, missing lastmod). Runs after the
// prerender at the end of `pnpm build`, reads dist/, and exits 1 on any error.
// Node built-ins only.
//
//   node scripts/seo-check.mjs
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ORIGIN = "https://theubik.com";

const errors = [];
const warnings = [];
const fail = (area, message) => errors.push(`[${area}] ${message}`);
const warn = (area, message) => warnings.push(`[${area}] ${message}`);

if (!existsSync(dist)) {
  console.error("seo-check: dist/ not found, run the build first");
  process.exit(1);
}

const decode = (value) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const stripSlash = (p) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);
const read = (file) => readFileSync(file, "utf8");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

// ---------------------------------------------------------------- inputs
const sitemap = read(path.join(root, "public/sitemap.xml"));
const sitemapAlternates = new Map();
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, body]) => ({
  loc: body.match(/<loc>([^<]+)<\/loc>/)?.[1],
  lastmod: body.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]
}));
for (const [, body] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const loc = body.match(/<loc>([^<]+)<\/loc>/)?.[1];
  sitemapAlternates.set(
    loc,
    [...body.matchAll(/<xhtml:link\s+([^>]*)\/?>/g)].map(([, attrs]) => ({
      hreflang: attrs.match(/hreflang="([^"]*)"/)?.[1],
      href: attrs.match(/href="([^"]*)"/)?.[1]
    }))
  );
}
const sitemapPaths = new Set();

// Per-language URLs: English at the root, /es/ /nl/ /pt/ with the same paths.
// Keep in step with src/lib/locale-routing.ts.
const LANGS = ["en", "es", "nl", "pt"];
const OG_LOCALES = { en: "en_US", es: "es_ES", nl: "nl_NL", pt: "pt_PT" };
const TRANSLATED_PATH = /^\/(?:(?:workflows(?:\/[^/]+)?|platform|pricing|compare|demo|download)\/?)?$/;
const splitLocale = (p) => {
  const m = /^\/(es|nl|pt)(?=\/|$)/.exec(p);
  return m ? { lang: m[1], path: p.slice(m[0].length) || "/" } : { lang: "en", path: p };
};
const urlFor = (englishPath, lang) => `${ORIGIN}${lang === "en" ? "" : `/${lang}`}${englishPath}`;
/** Parsed head of every sitemap page, for the cross-page language checks. */
const pages = new Map();

const toml = read(path.join(root, "netlify.toml"));
const redirects = [...toml.matchAll(/\[\[redirects\]\]([\s\S]*?)(?=\[\[|\[[a-z]|$)/g)].map(([, block]) => ({
  from: block.match(/^\s*from\s*=\s*"([^"]*)"/m)?.[1],
  to: block.match(/^\s*to\s*=\s*"([^"]*)"/m)?.[1],
  status: Number(block.match(/^\s*status\s*=\s*(\d+)/m)?.[1] ?? 301)
}));

const distHas = (urlPath) => {
  const rel = decodeURIComponent(urlPath).replace(/^\//, "");
  const file = path.join(dist, rel);
  if (urlPath.endsWith("/") || urlPath === "") return existsSync(path.join(file, "index.html"));
  return existsSync(file) && statSync(file).isFile();
};

// ---------------------------------------------------------------- 1. sitemap pages
const countMatches = (html, re) => (html.match(re) ?? []).length;

for (const { loc, lastmod } of entries) {
  if (!loc) {
    fail("sitemap", "a <url> entry has no <loc>");
    continue;
  }
  let url;
  try {
    url = new URL(loc);
  } catch {
    fail("sitemap", `invalid <loc> ${loc}`);
    continue;
  }
  const route = url.pathname;
  sitemapPaths.add(route);
  if (url.origin !== ORIGIN) fail("sitemap", `${loc} is not on ${ORIGIN}`);
  if (route !== "/" && !route.endsWith("/")) fail("sitemap", `${loc} is not slash-terminated`);
  if (url.search || url.hash) fail("sitemap", `${loc} carries a query string or fragment`);
  if (!lastmod) fail("sitemap", `${loc} has no <lastmod>`);
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod) || Number.isNaN(Date.parse(lastmod))) fail("sitemap", `${loc} has a malformed <lastmod> "${lastmod}"`);

  const file = route === "/" ? path.join(dist, "index.html") : path.join(dist, route, "index.html");
  if (!existsSync(file)) {
    fail("sitemap", `${loc} has no ${path.relative(root, file)}`);
    continue;
  }
  const html = read(file);

  const canonicals = [...html.matchAll(/<link\s+[^>]*rel="canonical"[^>]*>/g)].map(([tag]) => decode(tag.match(/href="([^"]*)"/)?.[1] ?? ""));
  if (canonicals.length !== 1) fail("page", `${loc} has ${canonicals.length} canonical links (want 1)`);
  else if (canonicals[0] !== loc) fail("page", `${loc} canonical is ${canonicals[0]}`);

  if (/<meta\s+[^>]*name="robots"[^>]*noindex/i.test(html)) fail("page", `${loc} is noindex but listed in the sitemap`);

  const titles = countMatches(html, /<title[\s>]/g);
  if (titles !== 1) fail("page", `${loc} has ${titles} <title> tags (want 1)`);
  const descriptions = [...html.matchAll(/<meta\s+name="description"\s+content="([^"]*)"/g)];
  if (descriptions.length !== 1) fail("page", `${loc} has ${descriptions.length} meta descriptions (want 1)`);
  else if (!descriptions[0][1].trim()) fail("page", `${loc} has an empty meta description`);

  // ---- language: <html lang>, og:locale, hreflang
  const { lang, path: englishPath } = splitLocale(route);
  const htmlLang = html.match(/<html[^>]*\slang="([^"]*)"/)?.[1];
  if (htmlLang !== lang) fail("lang", `${loc} has <html lang="${htmlLang}"> (want ${lang})`);
  const ogLocale = html.match(/<meta\s+property="og:locale"\s+content="([^"]*)"/)?.[1];
  if (ogLocale !== OG_LOCALES[lang]) fail("lang", `${loc} has og:locale ${ogLocale} (want ${OG_LOCALES[lang]})`);
  const alternates = [...html.matchAll(/<link\s+[^>]*rel="alternate"[^>]*hreflang="[^"]*"[^>]*>/g)].map(([tag]) => ({
    hreflang: tag.match(/hreflang="([^"]*)"/)[1],
    href: decode(tag.match(/href="([^"]*)"/)?.[1] ?? "")
  }));
  pages.set(route, { loc, lang, englishPath, alternates, title: html.match(/<title>([^<]*)<\/title>/)?.[1] });

  const h1s = countMatches(html, /<h1[\s>]/g);
  if (h1s !== 1) warn("page", `${loc} has ${h1s} <h1> elements (want 1)`);

  for (const [, body] of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(decode(body));
    } catch (error) {
      fail("page", `${loc} has invalid JSON-LD: ${error.message}`);
    }
  }
}

// ---------------------------------------------------------------- 1b. languages
{
  const translated = (p) => TRANSLATED_PATH.test(p);
  for (const [route, page] of pages) {
    const { loc, lang, englishPath, alternates } = page;
    if (!translated(englishPath)) {
      // English-only pages (legal, security, admin guide, blog): root URL only, no alternates.
      if (lang !== "en") fail("lang", `${loc} is a ${lang} URL for a page that is English-only`);
      if (alternates.length) fail("hreflang", `${loc} is English-only but declares hreflang alternates`);
      continue;
    }
    const want = [...LANGS.map((l) => ({ hreflang: l, href: urlFor(englishPath, l) })), { hreflang: "x-default", href: urlFor(englishPath, "en") }];
    if (alternates.length !== want.length) fail("hreflang", `${loc} has ${alternates.length} hreflang links (want ${want.length})`);
    for (const { hreflang, href } of want) {
      const found = alternates.filter((a) => a.hreflang === hreflang);
      if (found.length !== 1) fail("hreflang", `${loc} has ${found.length} hreflang="${hreflang}" links (want 1)`);
      else if (found[0].href !== href) fail("hreflang", `${loc} hreflang="${hreflang}" is ${found[0].href} (want ${href})`);
      // Every alternate must be a real, indexable page that points back.
      const target = pages.get(new URL(href).pathname);
      if (!target) {
        fail("hreflang", `${loc} points hreflang="${hreflang}" at ${href}, which is not a sitemap page`);
        continue;
      }
      const back = target.alternates.find((a) => a.hreflang === page.lang);
      if (!back || back.href !== loc) fail("hreflang", `${href} does not link back to ${loc} (hreflang="${page.lang}")`);
    }
    // Self-reference: the page's own language points at itself.
    if (alternates.find((a) => a.hreflang === lang)?.href !== loc) fail("hreflang", `${loc} lacks a self-referencing hreflang="${lang}"`);
    // A translated page must really be translated, not the English page under another URL.
    if (lang !== "en") {
      const en = pages.get(englishPath);
      if (en && en.title === page.title) fail("lang", `${loc} has the same <title> as its English page (untranslated)`);
    }
    // The sitemap carries the same alternates.
    const entry = sitemapAlternates.get(loc) ?? [];
    for (const { hreflang, href } of want) {
      if (!entry.some((a) => a.hreflang === hreflang && a.href === href)) fail("sitemap", `${loc} lacks xhtml:link hreflang="${hreflang}" -> ${href}`);
    }
  }
  // Every translated English page needs all three variants in the sitemap.
  for (const [route, page] of pages) {
    if (page.lang !== "en" || !translated(page.englishPath)) continue;
    for (const l of LANGS) if (!pages.has(new URL(urlFor(page.englishPath, l)).pathname)) fail("sitemap", `${urlFor(page.englishPath, l)} is missing from the sitemap`);
  }
}

// ---------------------------------------------------------------- 3. redirects
const fromKey = new Map();
for (const rule of redirects) {
  if (!rule.from || !rule.to) {
    fail("redirects", `a rule is missing from/to: ${JSON.stringify(rule)}`);
    continue;
  }
  fromKey.set(stripSlash(rule.from), rule);
}
for (const rule of redirects) {
  if (!rule.from || !rule.to) continue;
  if (rule.from === "/*" || rule.from.endsWith("/*") && rule.status === 200) fail("redirects", `${rule.from} is a catch-all rewrite: it brings back soft 404s`);
  const external = /^https?:\/\//.test(rule.to) && !rule.to.startsWith(ORIGIN);
  if (external) continue;
  const toPath = rule.to.replace(ORIGIN, "").split(/[?#]/)[0];
  if (stripSlash(toPath) === stripSlash(rule.from)) fail("redirects", `${rule.from} -> ${rule.to} differ only by a trailing slash (loop)`);
  const next = fromKey.get(stripSlash(toPath));
  if (next && next !== rule) fail("redirects", `chain: ${rule.from} -> ${rule.to} -> ${next.to}`);
  if (!sitemapPaths.has(toPath) && !distHas(toPath)) fail("redirects", `${rule.from} -> ${rule.to} is not a sitemap URL or a dist file`);
}

// ---------------------------------------------------------------- 2. internal links
const htmlFiles = walk(dist).filter((f) => f.endsWith(".html"));
const bad = new Map();
for (const file of htmlFiles) {
  const html = read(file);
  const page = "/" + path.relative(dist, file);
  for (const [, tag] of html.matchAll(/<a\s+([^>]*)>/g)) {
    const raw = tag.match(/href="([^"]*)"/)?.[1];
    if (raw == null) continue;
    const href = decode(raw).trim();
    if (!href || href.startsWith("#") || /^(mailto|tel|sms|javascript):/i.test(href)) continue;
    if (/^https?:\/\//i.test(href) && !href.startsWith(ORIGIN)) continue;
    if (/^\/\//.test(href)) continue;
    const target = href.replace(ORIGIN, "");
    if (!target.startsWith("/")) {
      (bad.get(`relative link "${href}"`) ?? bad.set(`relative link "${href}"`, new Set()).get(`relative link "${href}"`)).add(page);
      continue;
    }
    const p = target.split(/[?#]/)[0];
    const lastSegment = p.split("/").pop();
    const isFile = lastSegment.includes(".");
    let problem = null;
    if (isFile) {
      if (!distHas(p) && !fromKey.has(p)) problem = `file link ${href} does not exist in dist/ or the redirects`;
    } else if (!p.endsWith("/")) {
      problem = `${href} is not slash-terminated`;
    } else if (!sitemapPaths.has(p) && !distHas(p) && !fromKey.has(stripSlash(p))) {
      problem = `${href} is not a sitemap URL, a dist page or a redirect source`;
    }
    // On a /xx/ page, a link to a translated page must stay under /xx/.
    if (!problem && /^\/(es|nl|pt)\//.test(page.replace(/index\.html$/, "")) && TRANSLATED_PATH.test(p) && !/^\/(es|nl|pt)(\/|$)/.test(p)) {
      problem = `${href} leaves the language of the page it is on`;
    }
    if (problem) (bad.get(problem) ?? bad.set(problem, new Set()).get(problem)).add(page);
  }
}
for (const [problem, pages] of bad) fail("links", `${problem} (on ${[...pages].slice(0, 4).join(", ")}${pages.size > 4 ? `, +${pages.size - 4} more` : ""})`);

// ---------------------------------------------------------------- 4. 404
const notFound = path.join(dist, "404.html");
if (!existsSync(notFound)) fail("404", "dist/404.html is missing");
else {
  const html = read(notFound);
  if (!/<meta\s+[^>]*name="robots"[^>]*noindex/i.test(html)) fail("404", "dist/404.html lacks <meta name=\"robots\" content=\"noindex\">");
  if (/<link\s+[^>]*rel="canonical"/.test(html)) fail("404", "dist/404.html declares a canonical");
}

// ---------------------------------------------------------------- 5. robots.txt
{
  const rules = [];
  let applies = false;
  let inAgents = false;
  for (const line of read(path.join(root, "public/robots.txt")).split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "user-agent") {
      if (!inAgents) applies = false;
      inAgents = true;
      if (m[2] === "*") applies = true;
    } else {
      inAgents = false;
      if (applies && (key === "disallow" || key === "allow") && m[2]) rules.push({ allow: key === "allow", pattern: m[2] });
    }
  }
  const matches = (pattern, p) => {
    const re = new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    return re.test(p);
  };
  for (const route of sitemapPaths) {
    const hit = rules.filter((r) => matches(r.pattern, route)).sort((a, b) => b.pattern.length - a.pattern.length)[0];
    if (hit && !hit.allow) fail("robots", `${route} is disallowed by robots.txt (${hit.pattern})`);
  }
}

// ---------------------------------------------------------------- report
for (const w of warnings) console.warn(`seo-check warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`seo-check FAILED: ${e}`);
  console.error(`seo-check: ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}
console.log(`seo-check ok: ${entries.length} sitemap URLs, ${redirects.length} redirects, ${htmlFiles.length} html files, ${warnings.length} warning(s)`);
