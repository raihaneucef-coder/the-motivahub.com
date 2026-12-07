// Generate src/data/lastmod-manifest.json from local git dates.
// Run in LOCAL only (git works): npm run lastmod
// CI reads the committed manifest — no git dependency there.
import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname } from "node:path";
import {
  ROOT,
  DIST,
  SITE,
  STATIC_PAGES,
  gitLastmod,
  staticLastmod,
} from "./generate-sitemap.mjs";

const MANIFEST_PATH = join(ROOT, "src", "data", "lastmod-manifest.json");

async function buildManifest() {
  const entries = {};

  for (const p of STATIC_PAGES) {
    for (const lang of ["en", "fr"]) {
      const { lastmod, sources } = await staticLastmod(p.path, lang);
      const pathname = lang === "fr" ? `/fr${p.path}` : p.path;
      const url = lang === "fr" ? `${SITE}/fr${p.path}` : `${SITE}${p.path}`;
      entries[pathname] = { lastmod, sources, url };
    }
  }

  let topicDirs = [];
  try {
    topicDirs = (await readdir(join(DIST, "topics"), { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    topicDirs = [];
  }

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
  const topicLastmodEn = gitLastmod(topicSourcesEn);
  const topicLastmodFr = gitLastmod(topicSourcesFr);

  for (const slug of topicDirs) {
    entries[`/topics/${slug}/`] = {
      lastmod: topicLastmodEn,
      sources: topicSourcesEn,
      url: `${SITE}/topics/${slug}/`,
    };
    entries[`/fr/topics/${slug}/`] = {
      lastmod: topicLastmodFr,
      sources: topicSourcesFr,
      url: `${SITE}/fr/topics/${slug}/`,
    };
  }

  return entries;
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const entries = await buildManifest();
  const keys = Object.keys(entries);
  const dated = keys.filter((k) => entries[k].lastmod);
  const nuls = keys.filter((k) => !entries[k].lastmod);
  const payload = {
    generatedAt: new Date().toISOString().slice(0, 10),
    note: "Regenerate with `npm run lastmod` in local git before committing content changes.",
    entries,
  };
  await writeFile(MANIFEST_PATH, JSON.stringify(payload, null, 2) + "\n");
  console.log(`✓ Wrote ${relativeSafe(MANIFEST_PATH)} — ${keys.length} entries, ${dated.length} dated, ${nuls.length} null`);
  if (nuls.length) {
    console.warn("WARN null lastmod:");
    for (const k of nuls) console.warn(`  ${k}`);
  }
  const money = keys.filter((k) => k.includes("30-days-discipline"));
  console.log("MONEY PAGE:");
  for (const k of money) console.log(`  ${k}: ${entries[k].lastmod}`);
}

function relativeSafe(abs) {
  return abs.split("/the-motivahub.com/").pop() || abs;
}
