import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import {
  DISCIPLINE_PDF_PAGES,
  DISCIPLINE_PROGRAM_DAYS,
  getDisciplineProgram,
} from '../src/data/disciplineProgram.js';
import {
  DISCIPLINE_SEQUENCE_STEPS,
  PDF_CATALOG,
  fill,
  getSequenceSteps,
  getTemplate,
} from '../src/data/welcomeEmails.js';

const locales = [
  {
    locale: 'en',
    programPath: '/30-days-discipline/',
    downloadPath: '/pdf/30-days-discipline/',
    pdfPath: '/30-days-discipline.pdf',
    source: '30-days-discipline',
    title: 'How to Build Discipline',
    thanks: 'Done. Check your inbox for the PDF link.',
    invalid: 'Please enter a valid email address.',
    canonical: 'https://the-motivahub.com/30-days-discipline/',
  },
  {
    locale: 'fr',
    programPath: '/fr/30-days-discipline/',
    downloadPath: '/fr/pdf/30-days-discipline/',
    pdfPath: '/30-days-discipline-fr.pdf',
    source: '30-days-discipline-fr',
    title: 'Comment construire sa discipline',
    thanks: 'C’est fait. Vérifiez votre boîte mail pour le lien PDF.',
    invalid: 'Veuillez entrer une adresse email valide.',
    canonical: 'https://the-motivahub.com/fr/30-days-discipline/',
  },
] as const;

const pageCount = (bytes: Buffer) =>
  bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length || 0;

test.describe('Programme 30 Days — données et emails', () => {
  test('la source unique conserve 30 jours, quatre semaines et les trois bilans', () => {
    for (const item of locales) {
      const program = getDisciplineProgram(item.locale);
      const days = program.weeks.flatMap((week) => week.days);

      expect(program.meta.days).toBe(DISCIPLINE_PROGRAM_DAYS);
      expect(program.meta.weeks).toBe(4);
      expect(program.meta.pdfPages).toBe(DISCIPLINE_PDF_PAGES);
      expect(program.weeks).toHaveLength(4);
      expect(days.map((day) => day.n)).toEqual(
        Array.from({ length: DISCIPLINE_PROGRAM_DAYS }, (_, index) => index + 1),
      );
      expect(new Set(days.map((day) => day.n)).size).toBe(DISCIPLINE_PROGRAM_DAYS);
      expect(days.filter((day) => [7, 14, 21].includes(day.n))).toHaveLength(3);

      for (const day of days) {
        expect(day.title.trim().length, `${item.locale} jour ${day.n}: title`).toBeGreaterThan(5);
        for (const field of ['text', 'action', 'adaptation', 'reflection'] as const) {
          expect(day[field].trim().length, `${item.locale} jour ${day.n}: ${field}`).toBeGreaterThan(20);
        }
      }

      expect(program.sources).toHaveLength(6);
      for (const source of program.sources) {
        expect(source.url).toMatch(/^https:\/\//);
        expect(source.citation.length).toBeGreaterThan(20);
        expect(source.takeaway.length).toBeGreaterThan(40);
      }
    }
  });

  test('le catalogue et les séquences restent propres à chaque guide', () => {
    expect(PDF_CATALOG['30-days-discipline']).toMatchObject({
      title: '30 Days of Discipline',
      pages: 34,
      locale: 'en',
      url: 'https://the-motivahub.com/30-days-discipline.pdf',
    });
    expect(PDF_CATALOG['30-days-discipline-fr']).toMatchObject({
      title: '30 Jours de Discipline',
      pages: 34,
      locale: 'fr',
      url: 'https://the-motivahub.com/30-days-discipline-fr.pdf',
    });
    expect(getSequenceSteps('30-days-discipline')).toEqual(DISCIPLINE_SEQUENCE_STEPS);
    expect(getSequenceSteps('30-days-discipline-fr')).toEqual(DISCIPLINE_SEQUENCE_STEPS);
    expect(getSequenceSteps('discipline-kitchen')).toEqual([]);
    expect(getSequenceSteps('home-athlete')).toEqual([]);
    expect(getSequenceSteps('unknown')).toEqual([]);
  });

  test('chaque modèle dédié existe, se remplit et ne retombe pas sur le Habit Stack Kit', () => {
    for (const item of locales) {
      const pdf = PDF_CATALOG[item.source];
      const steps = ['day0', ...getSequenceSteps(item.source).map((step) => step.key)];

      for (const stepKey of steps) {
        const template = getTemplate(item.source, stepKey);
        expect(template, `${item.source}: ${stepKey}`).not.toBeNull();
        const subject = template!.subject(pdf);
        const html = fill(template!.html(), { firstName: '<Youssef & "Test">', pdf });

        expect(subject.length).toBeGreaterThan(10);
        expect(html).toContain('&lt;Youssef &amp; &quot;Test&quot;&gt;');
        expect(html).not.toContain('<Youssef & "Test">');
        expect(html).not.toContain('{{');
        if (stepKey === 'day0') {
          expect(html).toContain(pdf.url);
          expect(html).toContain(String(pdf.pages));
        }
        expect(html).toContain(item.locale === 'fr' ? 'Se désabonner' : 'Unsubscribe');
      }

      expect(getTemplate(item.source, 'day2')).toBeNull();
      expect(getTemplate(item.source, 'day4')).toBeNull();
      expect(getTemplate(item.source, 'unknown')).toBeNull();
    }

    expect(getTemplate('habit-stack-kit', 'day2')).not.toBeNull();
    expect(getTemplate('discipline-kitchen', 'day2')).toBeNull();
    expect(getTemplate('home-athlete', 'day10')).toBeNull();
  });

  test('tous les CTA anglais vers le programme ont une traduction française active', () => {
    const fr = JSON.parse(readFileSync(new URL('../public/i18n/articles-fr.json', import.meta.url), 'utf8'));
    const blogDirectory = new URL('../src/content/blog/', import.meta.url);
    let checked = 0;

    for (const file of readdirSync(blogDirectory).filter((name) => name.endsWith('.md'))) {
      const source = readFileSync(new URL(file, blogDirectory), 'utf8');
      for (const match of source.matchAll(/<div data-i18n-html="([^"]+)">([\s\S]*?)<\/div>/g)) {
        if (!match[2].includes('href="/30-days-discipline/"')) continue;
        checked += 1;
        expect(fr[match[1]], match[1]).toContain('/fr/30-days-discipline/');
      }
    }

    expect(checked).toBeGreaterThanOrEqual(40);
    expect(fr['article_jeune-intermittent_p17']).toContain('prescription de jeûne');
  });

  test('les PDF publics ont la signature, le nombre de pages et les liens attendus', () => {
    for (const item of locales) {
      const bytes = readFileSync(new URL(`../public/${item.pdfPath}`, import.meta.url));
      expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
      expect(pageCount(bytes)).toBe(34);
      expect(bytes.length).toBeGreaterThan(100_000);
    }
  });
});

test.describe('Programme 30 Days — pages et formulaires', () => {
  for (const item of locales) {
    test(`${item.locale}: programme complet, schémas et liens internes`, async ({ page }) => {
      await page.goto(item.programPath, { waitUntil: 'load' });

      await expect(page.locator('html')).toHaveAttribute('lang', item.locale);
      expect((await page.locator('h1').innerText()).replace(/\s+/g, ' ')).toContain(item.title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', item.canonical);
      await expect(page.locator('.d30-week')).toHaveCount(4);
      await expect(page.locator('.d30-grid-item')).toHaveCount(30);
      await expect(page.locator('.d30-day-card')).toHaveCount(30);
      expect(await page.locator('.d30-day-card').evaluateAll((cards) => cards.map((card) => card.id))).toEqual(
        Array.from({ length: 30 }, (_, index) => `day-${index + 1}`),
      );
      await expect(page.locator('.d30-pdf-form')).toHaveAttribute('data-source', item.source);
      await expect(page.locator('.d30-pdf-actions > a[download]')).toHaveAttribute('href', item.pdfPath);

      const schemas = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
        nodes.map((node) => JSON.parse(node.textContent || '{}')),
      );
      expect(schemas.map((schema) => schema['@type'])).toEqual(
        expect.arrayContaining(['BreadcrumbList', 'FAQPage', 'WebPage']),
      );

      const widths = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(widths.scroll).toBeLessThanOrEqual(widths.client + 1);
    });

    test(`${item.locale}: téléchargement, validation et envoi du formulaire`, async ({ page, request }) => {
      let payload: unknown;
      await page.route('**/api/pdf-subscribe', async (route) => {
        payload = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        });
      });

      await page.goto(item.downloadPath, { waitUntil: 'load' });
      const form = page.locator('#pdf-form');
      const email = form.locator('input[name="email"]');
      const note = page.locator('#pdf-msg');
      const button = form.locator('button[type="submit"]');

      await expect(form).toHaveAttribute('data-source', item.source);
      await expect(page.locator('.pdf-download-actions > a[download]')).toHaveAttribute('href', item.pdfPath);
      await email.fill('adresse-invalide');
      await button.click();
      await expect(note).toHaveText(item.invalid);
      expect(payload).toBeUndefined();

      await form.locator('input[name="name"]').fill('Test local');
      await email.fill('test.local@example.com');
      await button.click();
      await expect(note).toHaveText(item.thanks);
      expect(payload).toEqual({
        name: 'Test local',
        email: 'test.local@example.com',
        source: item.source,
      });
      await expect(email).toHaveValue('');
      await expect(button).toBeEnabled();

      const response = await request.get(item.pdfPath);
      expect(response.ok()).toBeTruthy();
      expect(response.headers()['content-type']).toContain('application/pdf');
      const bytes = await response.body();
      expect(pageCount(bytes)).toBe(34);
    });
  }

  test('le CTA de procrastination est rendu en anglais et en français', async ({ request }) => {
    const en = await request.get('/journal/vaincre-procrastination/');
    const fr = await request.get('/fr/journal/vaincre-procrastination/');
    expect(en.ok()).toBeTruthy();
    expect(fr.ok()).toBeTruthy();

    const enHtml = await en.text();
    const frHtml = await fr.text();
    expect(enHtml).toContain('href="/30-days-discipline/"');
    expect(enHtml).toContain('thirty days to test clearer cues');
    expect(frHtml).toContain('href="/fr/30-days-discipline/"');
    expect(frHtml).toContain('trente jours pour tester des déclencheurs plus clairs');
  });
});
