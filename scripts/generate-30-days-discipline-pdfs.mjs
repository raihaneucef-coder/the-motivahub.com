import puppeteer from 'puppeteer';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import { getDisciplineProgram, DISCIPLINE_PDF_PAGES } from '../src/data/disciplineProgram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDirArg = process.argv.indexOf('--out-dir');
const outDir = outDirArg >= 0
  ? path.resolve(process.cwd(), process.argv[outDirArg + 1])
  : path.join(root, 'public');

const guides = [
  { locale: 'en', output: '30-days-discipline.pdf' },
  { locale: 'fr', output: '30-days-discipline-fr.pdf' },
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function writingLines(count = 3) {
  return Array.from({ length: count }, () => '<div class="write-line"></div>').join('');
}

function footer(program, pageNumber) {
  return `<footer><span>MOTIVA HUB · ${escapeHtml(program.title)}</span><span>${pageNumber} / ${DISCIPLINE_PDF_PAGES}</span></footer>`;
}

function createGuideHtml(program) {
  const isFrench = program.locale === 'fr';
  const pages = [];

  pages.push(`
    <section class="page cover">
      <div class="cover-orbit orbit-one"></div>
      <div class="cover-orbit orbit-two"></div>
      <header class="cover-brand">MOTIVA HUB <span>${isFrench ? 'CAHIER DE PRATIQUE' : 'PRACTICE WORKBOOK'}</span></header>
      <main class="cover-main">
        <p class="eyebrow">${isFrench ? '30 EXPÉRIENCES · 4 SEMAINES' : '30 EXPERIMENTS · 4 WEEKS'}</p>
        <h1>${escapeHtml(program.heroTitle)}<br><em>${escapeHtml(program.heroEmphasis)}</em></h1>
        <p class="cover-deck">${escapeHtml(program.heroDescription)}</p>
        <div class="cover-rule"></div>
        <p class="cover-note">${escapeHtml(program.heroTagline)}</p>
      </main>
      ${footer(program, 1)}
    </section>
  `);

  const howSteps = program.pdf.howSteps.map((step) => `<li>${step}</li>`).join('');
  pages.push(`
    <section class="page guide-page">
      <header class="page-top"><span>MOTIVA HUB</span><span>${isFrench ? 'COMMENT COMMENCER' : 'HOW TO BEGIN'}</span></header>
      <p class="eyebrow">${isFrench ? 'LE PRINCIPE' : 'THE PRINCIPLE'}</p>
      <h2>${isFrench ? 'Tester, observer, ajuster.' : 'Test, notice, adjust.'}</h2>
      <p class="lead">${escapeHtml(program.pdf.evidenceText)}</p>
      <div class="guide-grid">
        <div>
          <h3>${escapeHtml(program.pdf.howTitle)}</h3>
          <ol class="how-list">${howSteps}</ol>
        </div>
        <aside class="guide-note">
          <h3>${isFrench ? 'Trois repères' : 'Three anchors'}</h3>
          <p><strong>${isFrench ? 'Choisissez.' : 'Choose.'}</strong> ${isFrench ? 'Une action utile et réaliste.' : 'One useful, realistic action.'}</p>
          <p><strong>${isFrench ? 'Nommez.' : 'Name.'}</strong> ${isFrench ? 'Le déclencheur et le premier pas.' : 'The cue and the first step.'}</p>
          <p><strong>${isFrench ? 'Récupérez.' : 'Recover.'}</strong> ${isFrench ? 'Un jour manqué ne demande pas une punition.' : 'A missed day does not require a punishment.'}</p>
        </aside>
      </div>
      <p class="disclaimer">${escapeHtml(program.pdf.disclaimer)}</p>
      ${footer(program, 2)}
    </section>
  `);

  let pageNumber = 3;
  for (const week of program.weeks) {
    for (const day of week.days) {
      pages.push(`
        <section class="page day-page">
          <header class="page-top"><span>${escapeHtml(week.label)}</span><span>${escapeHtml(program.dayLabel)} ${day.n} / ${program.meta.days}</span></header>
          <div class="day-heading">
            <span class="day-number">${String(day.n).padStart(2, '0')}</span>
            <div><p class="eyebrow">${escapeHtml(program.quoteFoot)}</p><h2>${escapeHtml(day.title)}</h2></div>
          </div>
          <p class="day-reason">${escapeHtml(day.text)}</p>
          <div class="action-box">
            <p class="box-label">${escapeHtml(program.practiceLabel)}</p>
            <p>${escapeHtml(day.action)}</p>
          </div>
          <div class="adaptation">
            <p class="box-label">${escapeHtml(program.adaptationLabel)}</p>
            <p>${escapeHtml(day.adaptation)}</p>
          </div>
          <div class="reflection">
            <p class="box-label">${escapeHtml(program.reflectionLabel)}</p>
            <p class="reflection-question">${escapeHtml(day.reflection)}</p>
            ${writingLines(3)}
          </div>
          ${footer(program, pageNumber++)}
        </section>
      `);
    }
  }

  const reviewQuestions = program.review.questions.map((question) => `
    <div class="review-question"><p>${escapeHtml(question)}</p>${writingLines(2)}</div>
  `).join('');
  const reviewChoices = program.review.choices.map((choice) => `<li>${escapeHtml(choice)}</li>`).join('');
  pages.push(`
    <section class="page review-page">
      <header class="page-top"><span>MOTIVA HUB</span><span>${escapeHtml(program.review.kicker)}</span></header>
      <p class="eyebrow">${escapeHtml(program.review.kicker)}</p>
      <h2>${escapeHtml(program.review.title)}</h2>
      <p class="lead">${escapeHtml(program.review.intro)}</p>
      <div class="review-questions">${reviewQuestions}</div>
      <h3>${escapeHtml(program.review.choicesTitle)}</h3>
      <ul class="review-choices">${reviewChoices}</ul>
      <p class="closing">${escapeHtml(program.review.closing)}</p>
      ${footer(program, pageNumber++)}
    </section>
  `);

  const sourceItems = program.sources.map((source, index) => `
    <article class="source-item">
      <span class="source-number">${String(index + 1).padStart(2, '0')}</span>
      <div>
        <h3><a href="${escapeHtml(source.url)}">${escapeHtml(source.title)}</a></h3>
        <p class="source-citation">${escapeHtml(source.citation)}</p>
        <p>${escapeHtml(source.takeaway)}</p>
        <a class="source-url" href="${escapeHtml(source.url)}">${escapeHtml(source.url)}</a>
      </div>
    </article>
  `).join('');
  pages.push(`
    <section class="page sources-page">
      <header class="page-top"><span>MOTIVA HUB</span><span>${isFrench ? 'RECHERCHE' : 'RESEARCH'}</span></header>
      <p class="eyebrow">${isFrench ? 'PREUVES ET LIMITES' : 'EVIDENCE AND LIMITS'}</p>
      <h2>${escapeHtml(program.pdf.sourcesTitle)}</h2>
      <p class="source-intro">${isFrench ? 'Les sources sont classées par utilité pour ce programme. Aucune ne transforme 30 jours en garantie.' : 'Sources are listed for their relevance to this program. None turns 30 days into a guarantee.'}</p>
      <div class="source-list">${sourceItems}</div>
      <p class="source-footer">© 2026 Motiva Hub · ${isFrench ? 'Information éducative générale' : 'General educational information'}</p>
      ${footer(program, pageNumber++)}
    </section>
  `);

  const font = (filename, family, style = 'normal') => `
    @font-face {
      font-family: '${family}';
      font-style: ${style};
      font-weight: 100 900;
      src: url('${pathToFileURL(path.join(root, 'public', 'fonts', filename)).href}') format('woff2');
    }
  `;

  return `<!doctype html>
<html lang="${program.locale}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(program.pdfTitle)}</title>
<style>
  ${font('fraunces-normal-latin-63f165.woff2', 'Fraunces')}
  ${font('fraunces-italic-latin-de4b58.woff2', 'Fraunces', 'italic')}
  ${font('inter-normal-latin-1ab1ad.woff2', 'Inter')}
  ${font('inter-normal-latin-ext-749a30.woff2', 'Inter')}
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #f5f0e7; color: #171717; font-family: 'Inter', sans-serif; }
  .page { width: 210mm; height: 297mm; padding: 16mm 18mm 14mm; position: relative; overflow: hidden; break-after: page; background: #f5f0e7; }
  .page:last-child { break-after: auto; }
  h1, h2, h3 { font-family: 'Fraunces', Georgia, serif; font-weight: 500; }
  p { margin: 0; }
  a { color: inherit; }
  .page-top { display: flex; justify-content: space-between; gap: 8mm; border-bottom: 0.35mm solid #bdb3a4; padding-bottom: 4mm; font-size: 7.4pt; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; }
  footer { position: absolute; left: 18mm; right: 18mm; bottom: 8mm; display: flex; justify-content: space-between; border-top: 0.25mm solid #c9c0b3; padding-top: 3mm; font-size: 6.8pt; letter-spacing: 0.8px; text-transform: uppercase; color: #6f675c; }
  .eyebrow { font-size: 8pt; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #7b653d; }
  .lead { font-size: 10.4pt; line-height: 1.55; color: #403c35; }
  .cover { background: #171717; color: #f5f0e7; padding: 18mm 20mm 16mm; }
  .cover footer { left: 20mm; right: 20mm; border-color: #46423b; color: #b8b0a4; }
  .cover-brand { display: flex; justify-content: space-between; font-size: 8pt; font-weight: 700; letter-spacing: 2px; }
  .cover-brand span { color: #b9a47d; }
  .cover-main { position: relative; z-index: 1; margin-top: 47mm; max-width: 158mm; }
  .cover h1 { margin: 8mm 0 9mm; font-size: 46pt; line-height: 0.98; letter-spacing: -1.8px; }
  .cover h1 em { color: #c7ad79; font-weight: 400; }
  .cover-deck { max-width: 143mm; font-size: 12pt; line-height: 1.55; color: #d8d0c3; }
  .cover-rule { width: 28mm; height: 0.7mm; background: #c7ad79; margin: 12mm 0 7mm; }
  .cover-note { font-family: 'Fraunces', Georgia, serif; font-size: 15pt; font-style: italic; color: #c7ad79; }
  .cover-orbit { position: absolute; border: 0.4mm solid rgba(199,173,121,0.22); border-radius: 50%; }
  .orbit-one { width: 142mm; height: 142mm; right: -62mm; top: 48mm; }
  .orbit-two { width: 92mm; height: 92mm; right: -38mm; top: 73mm; }
  .guide-page > .eyebrow { margin-top: 14mm; }
  .guide-page h2, .review-page h2, .sources-page h2 { margin: 3mm 0 5mm; font-size: 30pt; line-height: 1.05; letter-spacing: -0.7px; }
  .guide-grid { display: grid; grid-template-columns: 1.55fr 1fr; gap: 10mm; margin-top: 12mm; }
  .guide-grid h3, .review-page h3 { margin: 0 0 4mm; font-size: 15pt; }
  .how-list { margin: 0; padding-left: 5mm; font-size: 9.2pt; line-height: 1.5; }
  .how-list li { margin-bottom: 3.4mm; padding-left: 1mm; }
  .guide-note { background: #e8dfd1; border-top: 1mm solid #b79a66; padding: 6mm; }
  .guide-note p { font-size: 8.7pt; line-height: 1.5; margin-bottom: 4mm; }
  .disclaimer { margin-top: 10mm; padding-top: 4mm; border-top: 0.3mm solid #c9c0b3; font-size: 7.5pt; line-height: 1.5; color: #665f55; }
  .day-heading { display: grid; grid-template-columns: 25mm 1fr; gap: 6mm; align-items: center; margin: 10mm 0 7mm; }
  .day-number { font-family: 'Fraunces', Georgia, serif; font-size: 43pt; line-height: 1; color: #b79a66; }
  .day-heading h2 { margin: 2mm 0 0; font-size: 25pt; line-height: 1.08; letter-spacing: -0.5px; }
  .day-reason { font-size: 10.2pt; line-height: 1.55; color: #3f3a33; margin-bottom: 6mm; }
  .action-box { background: #171717; color: #f5f0e7; padding: 5mm 6mm; border-radius: 1.5mm; }
  .box-label { font-size: 7.1pt; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; }
  .action-box .box-label { color: #c7ad79; margin-bottom: 2mm; }
  .action-box > p:last-child { font-family: 'Fraunces', Georgia, serif; font-size: 13pt; line-height: 1.35; }
  .adaptation { margin-top: 5mm; border-left: 0.8mm solid #b79a66; padding: 1mm 0 1mm 5mm; }
  .adaptation .box-label { color: #7b653d; margin-bottom: 1.5mm; }
  .adaptation p:last-child { font-size: 8.7pt; line-height: 1.48; color: #4d473f; }
  .reflection { margin-top: 6mm; }
  .reflection .box-label { color: #7b653d; margin-bottom: 2mm; }
  .reflection-question { font-size: 9.6pt; line-height: 1.45; margin-bottom: 2.5mm; }
  .write-line { height: 8mm; border-bottom: 0.25mm solid #c9c0b3; }
  .review-page > .eyebrow, .sources-page > .eyebrow { margin-top: 10mm; }
  .review-questions { margin: 7mm 0; }
  .review-question { margin-bottom: 3mm; }
  .review-question p { font-size: 9pt; line-height: 1.4; margin-bottom: 1mm; }
  .review-question .write-line { height: 6.5mm; }
  .review-choices { margin: 0 0 5mm; padding-left: 5mm; font-size: 8.7pt; line-height: 1.45; }
  .review-choices li { margin-bottom: 1.5mm; }
  .closing { font-family: 'Fraunces', Georgia, serif; font-size: 13pt; font-style: italic; color: #7b653d; }
  .source-intro { font-size: 8.7pt; line-height: 1.45; color: #5b544a; margin-bottom: 5mm; }
  .source-list { display: grid; gap: 3.4mm; }
  .source-item { display: grid; grid-template-columns: 9mm 1fr; gap: 3mm; padding-bottom: 3mm; border-bottom: 0.25mm solid #d2c9bb; }
  .source-number { font-family: 'Fraunces', Georgia, serif; font-size: 15pt; color: #b79a66; }
  .source-item h3 { margin: 0 0 1mm; font-family: 'Inter', sans-serif; font-size: 8.4pt; line-height: 1.3; font-weight: 700; }
  .source-item p { font-size: 7.25pt; line-height: 1.38; color: #4c463e; margin-bottom: 1mm; }
  .source-item .source-citation { font-style: italic; color: #6f665a; }
  .source-url { display: block; font-size: 6.6pt; color: #7b653d; text-decoration: none; overflow-wrap: anywhere; }
  .source-footer { margin-top: 5mm; font-size: 7pt; color: #6f665a; }
</style>
</head>
<body>${pages.join('')}</body>
</html>`;
}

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
      const program = getDisciplineProgram(guide.locale);
      const html = createGuideHtml(program);
      const sectionCount = (html.match(/<section class="page /g) || []).length;
      if (sectionCount !== DISCIPLINE_PDF_PAGES) {
        throw new Error(`${guide.locale}: expected ${DISCIPLINE_PDF_PAGES} sections, found ${sectionCount}`);
      }

      const outputPath = path.join(outDir, guide.output);
      const temporaryPath = `${outputPath}.tmp`;
      const page = await browser.newPage();
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
      await page.setContent(html, { waitUntil: 'networkidle0' });
      await page.evaluate(async () => { await document.fonts.ready; });
      const renderedSections = await page.$$eval('section.page', (sections) => sections.length);
      if (renderedSections !== DISCIPLINE_PDF_PAGES) {
        throw new Error(`${guide.locale}: rendered ${renderedSections} sections`);
      }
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
