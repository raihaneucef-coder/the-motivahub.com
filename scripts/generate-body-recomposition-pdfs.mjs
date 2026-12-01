/**
 * Generate the EN and FR body recomposition guides from their printable HTML.
 *
 * Usage:
 *   node scripts/generate-body-recomposition-pdfs.mjs
 *   node scripts/generate-body-recomposition-pdfs.mjs --out-dir test-results/pdf-recomp
 *
 * Reads:  scripts/guides/body-recomposition.{en,fr}.html
 * Writes: public/body-recomposition.pdf and public/body-recomposition-fr.pdf
 */
import puppeteer from 'puppeteer';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDirArg = process.argv.indexOf('--out-dir');
const outDir = outDirArg >= 0
  ? path.resolve(process.cwd(), process.argv[outDirArg + 1])
  : path.join(root, 'public');

const guides = [
  { source: 'body-recomposition.en.html', output: 'body-recomposition.pdf' },
  { source: 'body-recomposition.fr.html', output: 'body-recomposition-fr.pdf' },
];

async function main() {
  if (outDirArg >= 0 && !process.argv[outDirArg + 1]) {
    throw new Error('--out-dir requires a directory path');
  }
  await fs.mkdir(outDir, { recursive: true });
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--allow-file-access-from-files'],
  });

  try {
    for (const guide of guides) {
      const sourcePath = path.join(root, 'scripts', 'guides', guide.source);
      const outputPath = path.join(outDir, guide.output);
      const temporaryPath = `${outputPath}.tmp`;
      const html = await fs.readFile(sourcePath, 'utf8');
      const page = await browser.newPage();
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
      await page.setContent(html, { waitUntil: 'networkidle0' });
      await page.addStyleTag({
        content: `
          @font-face { font-family: 'Fraunces'; font-style: normal; font-weight: 400 900; src: url('file://${path.join(root, 'public/fonts/fraunces-normal-latin-63f165.woff2')}') format('woff2'); }
          @font-face { font-family: 'Fraunces'; font-style: italic; font-weight: 400 900; src: url('file://${path.join(root, 'public/fonts/fraunces-italic-latin-de4b58.woff2')}') format('woff2'); }
          @font-face { font-family: 'Inter'; font-style: normal; font-weight: 100 900; src: url('file://${path.join(root, 'public/fonts/inter-normal-latin-1ab1ad.woff2')}') format('woff2'); }
        `,
      });
      await page.evaluate(async () => { await document.fonts.ready; });
      const sectionCount = await page.$$eval('section.page', (sections) => sections.length);
      if (sectionCount !== 10) throw new Error(`${guide.source}: expected 10 sections, found ${sectionCount}`);

      await page.pdf({
        path: temporaryPath,
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
        displayHeaderFooter: false,
      });
      await page.close();
      await fs.rename(temporaryPath, outputPath);
      const stat = await fs.stat(outputPath);
      console.log(`Wrote ${outputPath} (${stat.size} bytes)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
