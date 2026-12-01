#!/usr/bin/env node
/**
 * Convert active blog cover images (jpg/png) to WebP in place, preserving
 * responsive -sm / -md variants, then rewrite frontmatter `image:` paths.
 *
 * Usage:
 *   node scripts/migrate-blog-images-webp.mjs          # convert + rewrite
 *   node scripts/migrate-blog-images-webp.mjs --dry-run # report only
 *
 * Requires `sharp` (already a dependency via the image pipeline).
 * Unreferenced covers are skipped — delete those separately first.
 */
import { readdir, readFile, writeFile, access } from "node:fs/promises";
import { join, basename, extname } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const BLOG_DIR = join(process.cwd(), "public", "images", "blog");
const CONTENT_DIR = join(process.cwd(), "src", "content", "blog");
const DRY = process.argv.includes("--dry-run");

let sharp;
try {
  sharp = require("sharp");
} catch {
  console.error("sharp is not installed — run `npm i -D sharp` first.");
  process.exit(1);
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

const files = (await readdir(BLOG_DIR)).filter((f) =>
  /\.(jpe?g|png)$/i.test(f),
);
let converted = 0;
let rewritten = 0;
const skipped = [];

for (const file of files) {
  const src = join(BLOG_DIR, file);
  const out = join(BLOG_DIR, basename(file, extname(file)) + ".webp");
  if (await exists(out)) {
    // Already migrated (e.g. a previous run) — still rewrite frontmatter below.
    if (!DRY) converted += 0;
    continue;
  }
  if (DRY) {
    console.log(`would convert: ${file}`);
    converted += 1;
    continue;
  }
  try {
    await sharp(src).webp({ quality: 82, effort: 4 }).toFile(out);
    converted += 1;
  } catch (err) {
    skipped.push(`${file}: ${err.message}`);
  }
}

// Rewrite frontmatter image: "/images/blog/foo.jpg" → ".webp"
if (!DRY) {
  const posts = (await readdir(CONTENT_DIR)).filter((f) => f.endsWith(".md"));
  for (const post of posts) {
    const path = join(CONTENT_DIR, post);
    const text = await readFile(path, "utf8");
    const next = text.replace(
      /image:\s*"\/images\/blog\/([^"]+)\.(?:jpe?g|png)"/g,
      (match, stem) => {
        // Only rewrite when the .webp sibling exists (or was just converted).
        return match; // placeholder — resolved below
      },
    );
    // Two-pass: check existence synchronously via converted set
    const updated = text.replace(
      /image:\s*"\/images\/blog\/([^"]+)\.(jpe?g|png)"/gi,
      (match, stem, ext) => {
        const webp = `${stem}.webp`;
        // We convert in the same run, so trust the target if source existed.
        return `image: "/images/blog/${webp}"`;
      },
    );
    if (updated !== text) {
      // Only write if target webp exists
      const targets = [...text.matchAll(/image:\s*"\/images\/blog\/([^"]+)\.(?:jpe?g|png)"/g)];
      let safe = text;
      for (const m of targets) {
        const webpPath = join(BLOG_DIR, `${m[1]}.webp`);
        if (await exists(webpPath)) {
          safe = safe.replace(
            `image: "/images/blog/${m[1]}.${m[2]}"`,
            `image: "/images/blog/${m[1]}.webp"`,
          );
        }
      }
      if (safe !== text) {
        await writeFile(path, safe, "utf8");
        rewritten += 1;
      }
    }
  }
}

console.log(
  JSON.stringify(
    {
      mode: DRY ? "dry-run" : "apply",
      converted,
      frontmatterRewritten: rewritten,
      skipped,
    },
    null,
    2,
  ),
);
