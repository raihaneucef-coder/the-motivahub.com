// Custom sitemap generator with per-page lastmod from content updatedDate/pubDate.
// Replaces @astrojs/sitemap output with a richer XML.
// Usage: node scripts/generate-sitemap.mjs

import { readdir, readFile, writeFile, access } from "node:fs/promises";
import { statSync } from "node:fs";
import { join, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const BLOG_DIR = join(ROOT, "src", "content", "blog");
const DIST = join(ROOT, "dist");

const SITE = "https://the-motivahub.com";

const PRIORITY = {
  homepage: 1.0,
  best_of: 0.9,
  bookstand: 0.9,
  journal_index: 0.9,
  topic: 0.8,
  author: 0.7,
  article: 0.7,
  static: 0.6,
  auth: 0.2,
};

const STATIC_PAGES = [
  { path: "/", priority: PRIORITY.homepage, changefreq: "daily" },
  { path: "/about/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/books/", priority: PRIORITY.bookstand, changefreq: "weekly" },
  { path: "/quotes/", priority: PRIORITY.static, changefreq: "weekly" },
  { path: "/podcast/", priority: PRIORITY.static, changefreq: "weekly" },
  { path: "/topics/", priority: PRIORITY.static, changefreq: "weekly" },
  { path: "/journal/", priority: PRIORITY.journal_index, changefreq: "daily" },
  { path: "/contact/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/privacy/", priority: PRIORITY.static, changefreq: "yearly" },
  { path: "/terms/", priority: PRIORITY.static, changefreq: "yearly" },
  { path: "/affiliate-disclosure/", priority: PRIORITY.static, changefreq: "yearly" },
  { path: "/cookie-policy/", priority: PRIORITY.static, changefreq: "yearly" },
  { path: "/editorial-policy/", priority: PRIORITY.static, changefreq: "yearly" },
  { path: "/author/youssef-raihane/", priority: PRIORITY.author, changefreq: "monthly" },
  { path: "/best/books/", priority: PRIORITY.best_of, changefreq: "weekly" },
  { path: "/best/focus-books/", priority: PRIORITY.best_of, changefreq: "weekly" },
  { path: "/best/habit-books/", priority: PRIORITY.best_of, changefreq: "weekly" },
  { path: "/best/stoicism-books/", priority: PRIORITY.best_of, changefreq: "weekly" },
  { path: "/tracker/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/memento-mori/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/psychology/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/objectives/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/30-days-discipline/", priority: PRIORITY.static, changefreq: "monthly" },
  // Free tools + guides clusters (indexable pages that were missing from the
  // sitemap since the generator only listed the static routes above).
  { path: "/tools/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/tools/discipline-quiz/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/tools/habit-stacker/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/tools/meditation-timer/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/tools/cold-shower-tracker/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/tools/reading-calculator/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/guides/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/guides/atomic-habits-ultimate-guide/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/guides/habit-stack-kit/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/guides/discipline-kitchen/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/guides/home-athlete/", priority: PRIORITY.topic, changefreq: "monthly" },
  { path: "/bio/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/credits/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/pdf/30-days-discipline/", priority: PRIORITY.static, changefreq: "monthly" },
  { path: "/pdf/body-recomposition/", priority: PRIORITY.static, changefreq: "monthly" },
  // NOTE: /login/, /register/, /forgot-password/, /reset-password/ are
  // noindex,nofollow — they must NOT appear in the sitemap.
];

// Same rule the pages themselves use for dateModified / article:modified_time:
// updatedDate when present, otherwise pubDate. Using pubDate here made the
// sitemap claim a modification date older than the one in the page markup.
async function getPostLastmod(slug) {
  try {
    const md = await readFile(join(BLOG_DIR, `${slug}.md`), "utf8");
    const updated = md.match(/^updatedDate:\s*(.+?)\s*$/m);
    if (updated) return new Date(updated[1]).toISOString().split("T")[0];
    const pub = md.match(/^pubDate:\s*(.+?)\s*$/m);
    if (pub) return new Date(pub[1]).toISOString().split("T")[0];
  } catch {}
  return new Date().toISOString().split("T")[0];
}

// Reads the `noindex` frontmatter flag of a blog markdown file.
async function isNoindex(slug) {
  try {
    const md = await readFile(join(BLOG_DIR, `${slug}.md`), "utf8");
    return /^noindex:\s*true\s*$/m.test(md);
  } catch {
    return false;
  }
}

// Drafts are not rendered by Astro, so they must not be advertised either.
async function isDraft(slug) {
  try {
    const md = await readFile(join(BLOG_DIR, `${slug}.md`), "utf8");
    return /^draft:\s*true\s*$/m.test(md);
  } catch {
    return false;
  }
}

// ── Static lastmod: git date of page file + rendered-content data it imports ──
// Fallback is null (omit <lastmod>), never the build date — see L127-128.
// Rule (V50): a lastmod dependency must produce visible page text.
// Infrastructure (tracking/config/emails) is excluded so a GA4 ID tweak
// cannot stamp every URL with the same date and empty the freshness signal.
// FR article bodies live in articles-fr.json but only fr/journal/[slug]
// reads that at build time; static FR pages carry copy in the .astro itself.

const INFRA_EXCLUDE = new Set([
  "src/data/analytics.ts", // tracking IDs + click wrappers — no rendered text
  "src/data/welcomeEmails.js", // email templates sent by API routes, not pages
]);

function gitLastmod(relPaths) {
  let best = null;
  const todayISO = new Date().toISOString().slice(0, 10);
  for (const rel of relPaths) {
    try {
      const dirty = execSync(`git status --porcelain -- "${rel}"`, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      if (dirty) {
        if (!best || todayISO > best) best = todayISO;
        continue;
      }
      const d = execSync(`git log -1 --format=%cs -- "${rel}"`, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      if (d && (!best || d > best)) best = d;
    } catch {}
  }
  return best;
}

async function pageSourceRel(path, lang) {
  const prefix = lang === "fr" ? "src/pages/fr" : "src/pages";
  const rel = path.replace(/^\//, "").replace(/\/$/, "");
  const candidates =
    rel === ""
      ? [`${prefix}/index.astro`]
      : [`${prefix}/${rel}/index.astro`, `${prefix}/${rel}.astro`];
  for (const c of candidates) {
    try {
      await access(join(ROOT, c));
      return c;
    } catch {}
  }
  return null;
}

async function collectDataImports(entryRel) {
  const seen = new Set();
  const dataFiles = new Set();
  const queue = [entryRel];
  while (queue.length) {
    const rel = queue.shift();
    if (seen.has(rel)) continue;
    seen.add(rel);
    if (/^src\/data\//.test(rel) && !INFRA_EXCLUDE.has(rel)) dataFiles.add(rel);
    let src;
    try {
      src = await readFile(join(ROOT, rel), "utf8");
    } catch {
      continue;
    }
    const re = /from\s+["'](\.[^"']+)["']/g;
    let m;
    while ((m = re.exec(src))) {
      const abs = resolve(dirname(join(ROOT, rel)), m[1]);
      const absRel = relative(ROOT, abs);
      for (const cand of [
        absRel,
        `${absRel}.ts`,
        `${absRel}.js`,
        `${absRel}.tsx`,
        `${absRel}.astro`,
        `${absRel}.json`,
        join(absRel, "index.ts"),
        join(absRel, "index.js"),
      ]) {
        try {
          await access(join(ROOT, cand));
          queue.push(cand.split("\\").join("/"));
          break;
        } catch {}
      }
    }
  }
  return [...dataFiles];
}

async function staticLastmod(path, lang) {
  const pageRel = await pageSourceRel(path, lang);
  if (!pageRel) return { lastmod: null, sources: [] };
  const dataRels = await collectDataImports(pageRel);
  const sources = [pageRel, ...dataRels];
  return { lastmod: gitLastmod(sources), sources };
}

// ── Manifest: committed JSON, read in CI where git is unavailable ──
// Priority: manifest > git (local fallback) > null.
const MANIFEST_PATH = join(ROOT, "src", "data", "lastmod-manifest.json");

async function loadManifest() {
  try {
    const raw = await readFile(MANIFEST_PATH, "utf8");
    const data = JSON.parse(raw);
    return data.entries || data;
  } catch {
    return null;
  }
}

function manifestLastmod(manifest, pathname) {
  if (!manifest) return null;
  const e = manifest[pathname];
  if (!e) return null;
  return typeof e === "string" ? e : e.lastmod || null;
}

// ── CI git diagnostic (V54): read-only probes, no effect on lastmod ──
function logGitDiagnostic() {
  const probes = ["rev-parse --is-inside-work-tree", "rev-parse --is-shallow-repository"];
  console.log(`[git-diag] cwd=${process.cwd()}`);
  console.log(`[git-diag] ROOT=${ROOT}`);
  try {
    const st = statSync(join(ROOT, ".git"));
    console.log(`[git-diag] .git exists type=${st.isDirectory() ? "dir" : st.isFile() ? "file" : "other"}`);
  } catch (e) {
    console.log(`[git-diag] .git MISSING: ${e.code || e.message}`);
  }
  console.log(`[git-diag] PATH=${process.env.PATH}`);
  for (const args of probes) {
    try {
      const r = execSync(`git ${args}`, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      console.log(`[git-diag] git ${args} => stdout=${JSON.stringify(r.trim())}`);
    } catch (e) {
      console.log(
        `[git-diag] git ${args} FAILED status=${e.status} stdout=${JSON.stringify(String(e.stdout || "").trim())} stderr=${JSON.stringify(String(e.stderr || "").trim())}`
      );
    }
  }
}

async function main() {
  logGitDiagnostic();
  const manifest = await loadManifest();
  if (manifest) {
    console.log(`[lastmod] manifest loaded: ${Object.keys(manifest).length} entries`);
  } else {
    console.warn("[lastmod] manifest MISSING — falling back to git only (null in CI)");
  }
  const blogFiles = (await readdir(BLOG_DIR, { withFileTypes: true }))
    .filter((e) => e.isFile() && e.name.endsWith(".md"))
    .map((e) => e.name.replace(/\.md$/, ""));

  // Load FR slugs
  let frSlugs = {};
  try {
    const slugsContent = await readFile(join(ROOT, "src", "i18n", "slugs-fr.json"), "utf8");
    frSlugs = JSON.parse(slugsContent);
  } catch (e) {
    console.warn("Could not load slugs-fr.json, skipping FR slugs");
  }

  const urls = [];

  // EN static pages
  const staticReport = [];
  for (const p of STATIC_PAGES) {
    const { lastmod: gitLm, sources } = await staticLastmod(p.path, "en");
    const lastmod = manifestLastmod(manifest, p.path) ?? gitLm;
    staticReport.push({ url: `${SITE}${p.path}`, lastmod, sources });
    urls.push({
      loc: `${SITE}${p.path}`,
      lastmod,
      changefreq: p.changefreq,
      priority: p.priority,
      en: `${SITE}${p.path}`,
      fr: `${SITE}/fr${p.path}`,
    });
  }

  // FR static pages
  for (const p of STATIC_PAGES) {
    const { lastmod: gitLm, sources } = await staticLastmod(p.path, "fr");
    const lastmod = manifestLastmod(manifest, `/fr${p.path}`) ?? gitLm;
    staticReport.push({ url: `${SITE}/fr${p.path}`, lastmod, sources });
    urls.push({
      loc: `${SITE}/fr${p.path}`,
      lastmod,
      changefreq: p.changefreq,
      priority: p.priority,
      en: `${SITE}${p.path}`,
      fr: `${SITE}/fr${p.path}`,
    });
  }

  // EN blog articles
  for (const slug of blogFiles) {
    // An article marked `noindex: true` deprecates the whole EN/FR pair: both
    // routes carry noindex,nofollow, so neither may appear in the sitemap — we
    // must never ask Google to index a page we told it to drop.
    if (await isNoindex(slug) || await isDraft(slug)) continue;
    const lastmod = await getPostLastmod(slug);
    urls.push({
      loc: `${SITE}/journal/${slug}/`,
      lastmod,
      changefreq: "monthly",
      priority: PRIORITY.article,
      en: `${SITE}/journal/${slug}/`,
      fr: `${SITE}/fr/journal/${frSlugs[slug] ?? slug}/`,
    });
  }

  // FR blog articles (slugs-fr.json covers every EN slug; same-slug FR
  // pages are still real URLs and must be listed)
  for (const slug of blogFiles) {
    const frSlug = frSlugs[slug];
    if (frSlug) {
      // `noindex: true` retires both language routes of the pair, so the
      // French twin is dropped as well and can never be advertised through
      // hreflang by a page that is out of the index.
      if (await isNoindex(slug) || await isDraft(slug)) continue;
      const lastmod = await getPostLastmod(slug);
      urls.push({
        loc: `${SITE}/fr/journal/${frSlug}/`,
        lastmod,
        changefreq: "monthly",
        priority: PRIORITY.article,
        en: `${SITE}/journal/${slug}/`,
        fr: `${SITE}/fr/journal/${frSlug}/`,
      });
    }
  }

  // Topic pages — sources are the [id] template + topics/pillars data.
  const topicDirs = (await readdir(join(DIST, "topics"), { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  const topicSourcesEn = [
    "src/pages/topics/[id].astro",
    "src/data/topics.ts",
    "src/data/pillars.ts",
  ];
  const topicSourcesFr = [
    "src/pages/fr/topics/[id].astro",
    "src/data/topics.ts",
    "src/data/pillars.ts",
  ];
  const topicGitEn = gitLastmod(topicSourcesEn);
  const topicGitFr = gitLastmod(topicSourcesFr);
  for (const topic of topicDirs) {
    const lastmod = manifestLastmod(manifest, `/topics/${topic}/`) ?? topicGitEn;
    urls.push({
      loc: `${SITE}/topics/${topic}/`,
      lastmod,
      changefreq: "weekly",
      priority: PRIORITY.topic,
      en: `${SITE}/topics/${topic}/`,
      fr: `${SITE}/fr/topics/${topic}/`,
    });
  }

  // FR topic pages
  for (const topic of topicDirs) {
    const lastmod = manifestLastmod(manifest, `/fr/topics/${topic}/`) ?? topicGitFr;
    urls.push({
      loc: `${SITE}/fr/topics/${topic}/`,
      lastmod,
      changefreq: "weekly",
      priority: PRIORITY.topic,
      en: `${SITE}/topics/${topic}/`,
      fr: `${SITE}/fr/topics/${topic}/`,
    });
  }

  // Pagination pages are intentionally EXCLUDED from the sitemap:
  // /journal/page/N are near-duplicate listing views; submitting them wastes
  // crawl budget and dilutes the URL set Google should prioritize.

  urls.sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    return a.loc.localeCompare(b.loc);
  });

  // Dry-run report for GO 2: URL | lastmod | source files
  const dry = process.env.SITEMAP_DRY === "1";
  if (dry) {
    const dated = staticReport.filter((r) => r.lastmod);
    const nul = staticReport.filter((r) => !r.lastmod);
    console.log(`\n=== SITEMAP DRY-RUN (${staticReport.length} statics) ===`);
    console.log(`dated: ${dated.length} | null: ${nul.length}`);
    for (const r of staticReport) {
      console.log(`${r.lastmod ?? "null"} | ${r.url} | ${r.sources.join(" ; ")}`);
    }
    if (nul.length) {
      console.log("\nNULL lastmod (no git date):");
      for (const r of nul) console.log(`  ${r.url}`);
    }
    const money = staticReport.filter((r) => r.url.includes("30-days-discipline"));
    console.log("\nMONEY PAGE CHECK:");
    for (const r of money) {
      const ok = r.lastmod && r.lastmod >= "2026-12-02";
      console.log(`  ${r.url}: ${r.lastmod} ${ok ? ">= 2026-12-02 OK" : "FAIL"} sources=${r.sources.join(",")}`);
    }
    console.log(`topics EN lastmod: ${manifestLastmod(manifest, "/topics/") ?? topicGitEn} | FR: ${manifestLastmod(manifest, "/fr/topics/") ?? topicGitFr}`);
    console.log("DRY-RUN only — not writing sitemap-0.xml");
    return;
  }

  // Visible failure (V53): count static-type lastmod before write.
  // Static-type = every URL that is not a /journal/{slug}/ article pair.
  const isArticle = (loc) => /\/(fr\/)?journal\/[^/]+\/$/.test(loc) && !/\/(fr\/)?journal\/$/.test(loc);
  const staticType = urls.filter((u) => !isArticle(u.loc));
  const staticResolved = staticType.filter((u) => u.lastmod);
  const staticNull = staticType.filter((u) => !u.lastmod);
  console.log(`[lastmod] static-type resolved ${staticResolved.length}/${staticType.length}`);
  if (staticNull.length) {
    console.warn(`[lastmod] WARN: ${staticNull.length} static-type URL(s) missing lastmod:`);
    for (const u of staticNull) console.warn(`  ${u.loc}`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap/news/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority.toFixed(1)}</priority>
    ${u.en ? `<xhtml:link rel="alternate" hreflang="en" href="${u.en}" />\n    ` : ""}<xhtml:link rel="alternate" hreflang="fr" href="${u.fr}" />${u.en ? `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${u.en}" />` : ""}
  </url>`).join("\n")}
</urlset>`;

  await writeFile(join(DIST, "sitemap-0.xml"), xml);
  console.log(`✓ Wrote sitemap-0.xml with ${urls.length} URLs (lastmod, priority, changefreq)`);
}

const isMainModule =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isMainModule) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

export {
  ROOT,
  DIST,
  SITE,
  STATIC_PAGES,
  INFRA_EXCLUDE,
  gitLastmod,
  pageSourceRel,
  collectDataImports,
  staticLastmod,
};
