import { readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const SITE = "https://the-motivahub.com";
const REPORT = join(ROOT, "docs", "seo-dist-audit-2026-11-30.json");
const ASSET_EXTENSION = /\.(?:css|js|mjs|json|xml|txt|pdf|png|jpe?g|webp|svg|gif|ico|woff2?|mp4|webm|mp3|wav)$/i;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
}

function decodeEntities(value = "") {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&rsquo;/gi, "’")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rdquo;/gi, "”")
    .replace(/&ldquo;/gi, "“");
}

function visibleText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ").trim();
}

function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    result[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return result;
}

function metaContent(html, key, property = false) {
  const attr = property ? "property" : "name";
  const tag = html.match(new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'])[^>]*>`, "i"));
  return tag ? attributes(tag[0]).content || "" : "";
}

function linkHref(html, rel) {
  const tag = html.match(new RegExp(`<link\\b(?=[^>]*\\brel=["']${rel}["'])[^>]*>`, "i"));
  return tag ? attributes(tag[0]).href || "" : "";
}

function routeFromUrl(url) {
  try {
    return new URL(url, SITE).pathname;
  } catch {
    return "";
  }
}

function routeToFile(route) {
  const clean = decodeURIComponent(route).replace(/^\/+|\/+$/g, "");
  if (!clean) return join(DIST, "index.html");
  if (ASSET_EXTENSION.test(clean)) return join(DIST, clean);
  return join(DIST, clean, "index.html");
}

function isInternalHref(href) {
  return href.startsWith("/") && !href.startsWith("//");
}

const sitemapPath = join(DIST, "sitemap-0.xml");
if (!existsSync(sitemapPath)) throw new Error("dist/sitemap-0.xml is missing; run the local build first");

const sitemap = await readFile(sitemapPath, "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decodeEntities(match[1]));
const sitemapSet = new Set(sitemapUrls);
const distFiles = await walk(DIST);
const htmlFiles = distFiles.filter((file) => file.endsWith(".html"));
const pages = [];
const issues = [];
const addIssue = (type, path, message, value = "") => issues.push({ type, path, message, value });

// ── lastmod coverage: static-type URLs must carry <lastmod> ──
const lastmods = new Map(
  [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lm = m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    return [decodeEntities(loc || ""), lm || null];
  }),
);
const isArticleUrl = (loc) =>
  /\/(fr\/)?journal\/[^/]+\/$/.test(loc) && !/\/(fr\/)?journal\/$/.test(loc);
let staticExpected = 0;
let staticMissing = 0;
for (const url of sitemapUrls) {
  if (isArticleUrl(url)) continue;
  staticExpected += 1;
  if (!lastmods.get(url)) {
    staticMissing += 1;
    addIssue("lastmod_missing", routeFromUrl(url), "Static-type sitemap URL has no <lastmod>", url);
  }
}

// ── manifest expiry: when git works (local), flag stale manifest entries ──
const { execSync } = await import("node:child_process");
const manifestPath = join(ROOT, "src", "data", "lastmod-manifest.json");
let gitAvailable = false;
try {
  execSync("git rev-parse --is-inside-work-tree", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] });
  gitAvailable = true;
} catch { /* CI: no git — skip staleness check */ }

if (gitAvailable && existsSync(manifestPath)) {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const entries = manifest.entries || manifest;
  const todayISO = new Date().toISOString().slice(0, 10);
  for (const [pathname, entry] of Object.entries(entries)) {
    const sources = entry.sources || [];
    let newest = null;
    for (const src of sources) {
      try {
        const dirty = execSync(`git status --porcelain -- "${src}"`, {
          cwd: ROOT,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        if (dirty) {
          if (!newest || todayISO > newest) newest = todayISO;
          continue;
        }
        const d = execSync(`git log -1 --format=%cs -- "${src}"`, {
          cwd: ROOT,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        if (d && (!newest || d > newest)) newest = d;
      } catch { /* skip */ }
    }
    if (newest && entry.lastmod && newest > entry.lastmod) {
      addIssue(
        "lastmod_manifest_stale",
        pathname,
        `Manifest lastmod ${entry.lastmod} older than ${newest} — run npm run lastmod`,
        entry.url || pathname,
      );
    }
  }
}

for (const url of sitemapUrls) {
  const route = routeFromUrl(url);
  const file = routeToFile(route);
  if (!existsSync(file)) {
    addIssue("sitemap_missing_file", route, "Sitemap URL has no generated HTML file", url);
    continue;
  }

  const html = await readFile(file, "utf8");
  const title = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/\s+/g, " ").trim();
  const description = metaContent(html, "description");
  const robots = metaContent(html, "robots");
  const canonical = linkHref(html, "canonical");
  const lang = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)?.[1] || "";
  const structuralHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const h1Count = (structuralHtml.match(/<h1\b/gi) || []).length;
  const words = visibleText(html).split(/\s+/).filter(Boolean).length;
  const alternates = [...html.matchAll(/<link\b(?=[^>]*\brel=["']alternate["'])[^>]*>/gi)]
    .map((match) => attributes(match[0]))
    .filter((attrs) => attrs.hreflang)
    .map((attrs) => ({ hreflang: attrs.hreflang, href: attrs.href }));
  const jsonLd = [...html.matchAll(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)];
  let invalidJsonLd = 0;
  for (const block of jsonLd) {
    try { JSON.parse(block[1]); } catch { invalidJsonLd += 1; }
  }

  const brokenInternalLinks = [];
  const missingImageAlt = [];
  const brokenImages = [];
  for (const match of html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
    const href = decodeEntities(match[1]);
    if (!isInternalHref(href) || href.startsWith("/api/") || href.startsWith("#")) continue;
    const routeTarget = routeFromUrl(href);
    if (!routeTarget || ASSET_EXTENSION.test(routeTarget)) {
      if (!existsSync(routeToFile(routeTarget))) brokenInternalLinks.push(href);
    } else if (!existsSync(routeToFile(routeTarget))) {
      brokenInternalLinks.push(href);
    }
  }
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (!Object.hasOwn(attrs, "alt")) missingImageAlt.push(attrs.src || "(unknown)");
    if (attrs.src && isInternalHref(attrs.src) && !existsSync(routeToFile(routeFromUrl(attrs.src)))) {
      brokenImages.push(attrs.src);
    }
  }

  const page = {
    url,
    route,
    file: relative(ROOT, file),
    title,
    description,
    robots,
    canonical,
    lang,
    h1Count,
    words,
    alternates,
    jsonLdCount: jsonLd.length,
    invalidJsonLd,
    brokenInternalLinks: [...new Set(brokenInternalLinks)],
    missingImageAlt: [...new Set(missingImageAlt)],
    brokenImages: [...new Set(brokenImages)],
    ogImage: metaContent(html, "og:image", true),
  };
  pages.push(page);

  const expectedCanonical = url.replace(/\/$/, "") + "/";
  if (!title) addIssue("missing_title", route, "Missing <title>");
  else if (title.length > 65) addIssue("long_title", route, `Title is ${title.length} characters`, title);
  if (!description) addIssue("missing_description", route, "Missing meta description");
  else if (description.length > 170) addIssue("long_description", route, `Description is ${description.length} characters`, description);
  if (/noindex/i.test(robots)) addIssue("sitemap_noindex", route, "Sitemap advertises a noindex page", robots);
  if (canonical !== expectedCanonical) addIssue("canonical_mismatch", route, `Expected ${expectedCanonical}`, canonical);
  if (h1Count !== 1) addIssue("h1_count", route, `Expected exactly one H1, found ${h1Count}`);
  if (invalidJsonLd) addIssue("invalid_json_ld", route, `${invalidJsonLd} invalid JSON-LD block(s)`);
  if (!page.ogImage) addIssue("missing_og_image", route, "Missing og:image");
  if (route.startsWith("/fr/") && lang !== "fr") addIssue("wrong_lang", route, `Expected fr, found ${lang || "missing"}`);
  if (!route.startsWith("/fr/") && lang !== "en") addIssue("wrong_lang", route, `Expected en, found ${lang || "missing"}`);
  if (page.brokenInternalLinks.length) addIssue("broken_internal_link", route, `${page.brokenInternalLinks.length} broken internal link(s)`, page.brokenInternalLinks.join(" | "));
  if (page.missingImageAlt.length) addIssue("missing_image_alt", route, `${page.missingImageAlt.length} image(s) without alt attribute`, page.missingImageAlt.join(" | "));
  if (page.brokenImages.length) addIssue("broken_image", route, `${page.brokenImages.length} broken local image(s)`, page.brokenImages.join(" | "));
  if (words < 200) addIssue("thin_page", route, `${words} visible words`);

  const expectedHreflangs = new Set(["en", "fr", "x-default"]);
  for (const alternate of alternates) {
    if (!expectedHreflangs.has(alternate.hreflang)) continue;
    const alternateRoute = routeFromUrl(alternate.href);
    if (!existsSync(routeToFile(alternateRoute))) addIssue("broken_hreflang", route, `Missing ${alternate.hreflang} alternate`, alternate.href);
  }
}

for (const file of htmlFiles) {
  const route = "/" + relative(DIST, file).replace(/\\/g, "/").replace(/index\.html$/, "").replace(/\.html$/, "/");
  if (route === "/404/" || route.startsWith("/journal/page/")) continue;
  const url = SITE + route;
  if (sitemapSet.has(url)) continue;
  const html = await readFile(file, "utf8");
  const robots = metaContent(html, "robots");
  if (!/noindex/i.test(robots)) addIssue("indexable_not_in_sitemap", route, "Indexable generated page is absent from sitemap", url);
}

const duplicates = (key) => {
  const groups = new Map();
  for (const page of pages) {
    const value = page[key];
    if (!value) continue;
    groups.set(value, [...(groups.get(value) || []), page.route]);
  }
  return [...groups.entries()].filter(([, routes]) => routes.length > 1).map(([value, routes]) => ({ value, routes }));
};

for (const [key, type] of [["title", "duplicate_title"], ["description", "duplicate_description"]]) {
  for (const duplicate of duplicates(key)) addIssue(type, duplicate.routes[0], `${duplicate.routes.length} pages share the same ${key}`, duplicate.value);
}

const counts = issues.reduce((result, issue) => {
  result[issue.type] = (result[issue.type] || 0) + 1;
  return result;
}, {});

const report = {
  generatedAt: new Date().toISOString(),
  site: SITE,
  source: "dist",
  sitemapUrls: sitemapUrls.length,
  htmlFiles: htmlFiles.length,
  auditedPages: pages.length,
  issueCount: issues.length,
  counts,
  issues,
  pages,
};

await writeFile(REPORT, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  report: relative(ROOT, REPORT),
  sitemapUrls: report.sitemapUrls,
  htmlFiles: report.htmlFiles,
  auditedPages: report.auditedPages,
  issueCount: report.issueCount,
  counts,
}, null, 2));
