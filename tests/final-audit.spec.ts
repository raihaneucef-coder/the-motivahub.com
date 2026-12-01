import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RETIRED_ASINS = [
  'B0CC9LVDQ2', 'B07D3JKZD3', '0143114966', '2251452370',
  '0735213664', '0735211290', '1451663896', '0374159125',
];

const BOOK_ASINS: Record<string, string> = {
  meditations: '0140449337',
  'atomic-habits': '0735211299',
  'deep-work': '1455586692',
  'daily-stoic': '0735211736',
  'cant-hurt-me': '1544512287',
  'mans-search-for-meaning': '080701429X',
  'psychology-of-money': '0857197681',
  'mountain-is-you': '1949759229',
  'subtle-art': '0062457713',
  'let-them-theory': 'B0DVGDL3J8',
  'courage-to-be-disliked': '1501197274',
  '48-laws-of-power': '0140280197',
  'the-alchemist': '2290258067',
  'art-of-war': '208140432X',
  analects: '2757840266',
  'tao-te-ching': '2290162043',
  'i-ching': '1840134747',
  'use-your-head': '1406644277',
  'focus-on-what-matters': '908330180X',
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:astro|ts|js|mjs|md|json|html)$/.test(entry.name) ? [path] : [];
  });
}

async function consentLayer(page: any): Promise<any[][]> {
  return page.evaluate(() => (window as any).dataLayer.map((entry: any) => Array.from(entry)));
}

function latestConsentUpdate(layer: any[][]) {
  return layer.filter((entry) => entry[0] === 'consent' && entry[1] === 'update').at(-1)?.[2];
}

function jsonLdBlocks(html: string): any[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}

function articleMeta(html: string, property: string): string | undefined {
  return html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
}

function frontmatterField(source: string, key: string): string {
  const match = source.match(new RegExp(`^${key}:\\s*"((?:[^"\\\\]|\\\\.)*)"$`, 'm'));
  if (!match) throw new Error(`missing frontmatter field ${key}`);
  return match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

function countArticleWords(source: string): number {
  return source
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|rsquo|lsquo|rdquo|ldquo);/g, ' ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean).length;
}

test.describe('Final EN/FR audit', () => {
  test('all FR pages have correct lang and hreflang', async ({ request }) => {
    const pages = [
      '/fr/',
      '/fr/contact/',
      '/fr/about/',
      '/fr/best/books/',
      '/fr/tools/cold-shower-tracker/',
      '/fr/journal/sommeil-avantage-indefendable/',
      '/fr/journal/2-minute-rule-system/',
      '/fr/journal/beginner-again/',
      '/fr/journal/deep-work-focus/',
    ];
    for (const p of pages) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
      const html = await res.text();
      expect(html).toContain('lang="fr"');
      expect(html).toContain('hreflang="fr"');
      expect(html).toContain('hreflang="en"');
      expect(html).toContain('hreflang="x-default"');
    }
  });

  test('no duplicate /fr/fr/ links', async ({ request }) => {
    const pages = ['/fr/', '/fr/contact/', '/fr/best/books/'];
    for (const p of pages) {
      const res = await request.get(`${p}`);
      const html = await res.text();
      expect(html).not.toContain('/fr/fr/');
    }
  });

  test('all EN pages still work', async ({ request }) => {
    const pages = ['/', '/contact/', '/about/', '/best/books/'];
    for (const p of pages) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
    }
  });

  test('FR routes declare the FR Open Graph locale', async ({ request }) => {
    for (const p of ['/fr/', '/fr/contact/', '/fr/topics/habits/']) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
      const html = await res.text();
      expect(html).toContain('<meta property="og:locale" content="fr_FR"');
      expect(html).toContain('<meta property="og:locale:alternate" content="en_US"');
    }
  });

  test('only explicit book reviews emit Review without an invented rating', async ({ request }) => {
    const reviews = [
      '/journal/atomic-habits-review/',
      '/journal/atomic-habits-revue-complete/',
      '/journal/cant-hurt-me-review/',
    ];
    for (const p of reviews) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
      const html = await res.text();
      expect(html, p).toContain('"@type":"Review"');
      expect(html, p).not.toContain('"reviewRating"');
    }

    const essays = [
      '/journal/i-tested-12-morning-routines/',
      '/journal/morning-routines-12-tested/',
      '/journal/slow-productivity-30-day-test/',
      '/journal/identity-based-habits-90-day-test/',
    ];
    for (const p of essays) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
      expect(await res.text(), p).not.toContain('"@type":"Review"');
    }
  });

  test('journal search honours q, covers the full archive, and works in FR', async ({ page, request }) => {
    const cases = [
      {
        path: '/journal/?q=66%20days',
        query: '66 days',
        result: '/journal/regle-21-jours/',
        status: /results? for/i,
      },
      {
        path: '/fr/journal/?q=66%20jours',
        query: '66 jours',
        result: '/fr/journal/regle-21-jours/',
        status: /résultats?/i,
      },
    ];

    for (const item of cases) {
      await page.goto(item.path, { waitUntil: 'domcontentloaded' });
      const input = page.locator('#journal-search');
      await expect(input, item.path).toHaveValue(item.query);
      await expect(page.locator('#journal-search-results'), item.path).toBeVisible();
      await expect(page.locator('#journal-grid'), item.path).toBeHidden();
      await expect(page.locator('#journal-search-results').locator(`a[href="${item.result}"]`).first(), item.path).toBeVisible();
      await expect(page.locator('#journal-search-status'), item.path).toHaveText(item.status);
    }

    await page.goto('/journal/', { waitUntil: 'domcontentloaded' });
    await page.locator('#journal-search').fill('66 days');
    await expect(page).toHaveURL(/\/journal\/\?q=66\+days$/);
    await expect(page.locator('#journal-search-results').locator('a[href="/journal/regle-21-jours/"]').first()).toBeVisible();
    await page.locator('#journal-search').fill('no-such-article-query');
    await expect(page.locator('#no-results')).toBeVisible();
    await page.locator('#journal-search').fill('');
    await expect(page.locator('#journal-grid')).toBeVisible();
    await expect(page.locator('#journal-search-results')).toBeHidden();
    expect(new URL(page.url()).searchParams.has('q')).toBeFalsy();

    const index = await request.get('/mcp-index.json');
    expect(index.ok()).toBeTruthy();
    const data = await index.json();
    const article = data.articles.find((entry: any) => entry.slug === 'regle-21-jours');
    expect(article.urlFr).toBe('https://the-motivahub.com/fr/journal/regle-21-jours/');
    expect(article.keywords).toContain('66 days habit');
  });

  test('article metadata uses the real section and canonical Person entity', async ({ request }) => {
    const personId = 'https://the-motivahub.com/author/youssef-raihane/#person';
    const cases = [
      { path: '/journal/sleep-is-unfair-advantage/', section: 'Wellness', type: 'Article' },
      { path: '/fr/journal/sommeil-avantage-indefendable/', section: 'Wellness', type: 'Article' },
      { path: '/journal/atomic-habits-review/', section: 'Habits', type: 'Review' },
      { path: '/fr/journal/atomic-habits-revue-complete/', section: 'Habits', type: 'Review' },
      { path: '/guides/atomic-habits-ultimate-guide/', section: 'Habits', type: 'Article' },
      { path: '/fr/guides/atomic-habits-ultimate-guide/', section: 'Habits', type: 'Article' },
    ];

    for (const item of cases) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      expect(articleMeta(html, 'article:section'), item.path).toBe(item.section);
      const schema = jsonLdBlocks(html).find((entry) => entry['@type'] === item.type);
      expect(schema, `${item.path} ${item.type}`).toBeTruthy();
      expect(schema.author?.['@id'] || schema.author?.url, item.path).toBe(personId);
      if (item.type === 'Article') expect(schema.wordCount, item.path).toBeGreaterThan(0);
    }
  });

  test('best-book pages share the canonical author and article metadata', async ({ request }) => {
    const personId = 'https://the-motivahub.com/author/youssef-raihane/#person';
    const paths = [
      '/best/books/',
      '/best/focus-books/',
      '/best/habit-books/',
      '/best/stoicism-books/',
      '/fr/best/books/',
      '/fr/best/focus-books/',
      '/fr/best/habit-books/',
      '/fr/best/stoicism-books/',
    ];

    for (const path of paths) {
      const res = await request.get(path);
      expect(res.ok(), path).toBeTruthy();
      const html = await res.text();
      expect(articleMeta(html, 'article:section'), path).toBe('Books');
      const schema = jsonLdBlocks(html)
        .flatMap((entry) => entry['@graph'] || [entry])
        .find((entry) => entry['@type'] === 'Article');
      expect(schema?.author?.['@id'], path).toBe(personId);
      expect(schema?.publisher?.['@id'], path).toBe('https://the-motivahub.com/#organization');
    }
  });

  test('bookSlug-only affiliate CTAs show a disclosure in EN and FR', async ({ page }) => {
    for (const path of ['/journal/regle-deux-minutes/', '/fr/journal/regle-deux-minutes/']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.aff-cta'), path).toBeVisible();
      await expect(page.locator('.affiliate-callout'), path).toBeVisible();
    }
  });

  test('FR topic ItemList URLs resolve to real FR articles', async ({ request }) => {
    for (const p of ['/fr/topics/habits/', '/fr/topics/mindset/', '/fr/topics/productivity/', '/fr/topics/wellness/']) {
      const res = await request.get(`${p}`);
      expect(res.ok()).toBeTruthy();
      const html = await res.text();
      const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
      const collection = schemas.find((schema) => schema['@type'] === 'CollectionPage');
      expect(collection, p).toBeTruthy();
      for (const item of collection.mainEntity.itemListElement) {
        const path = new URL(item.url).pathname;
        const article = await request.get(`${path}`);
        expect(article.ok(), `${p} -> ${path}`).toBeTruthy();
      }
    }
  });

  test('corrected Amazon article links are rendered in EN and FR', async ({ request }) => {
    const expected: Array<[string, string[]]> = [
      ['/journal/sleep-is-unfair-advantage/', ['1501144324']],
      ['/fr/journal/sommeil-avantage-indefendable/', ['1501144324']],
      ['/journal/nervous-system-reset-focus/', ['0143127748', '0735213615']],
      ['/fr/journal/nervous-system-reset-focus/', ['0143127748', '0735213615']],
      ['/journal/slow-productivity-30-day-test/', ['0593719433', '1455586692', '0374159122']],
      ['/fr/journal/slow-productivity-30-day-test/', ['0593719433', '1455586692', '0374159122']],
      ['/journal/i-tested-12-morning-routines/', ['097901977X']],
      ['/fr/journal/i-tested-12-morning-routines/', ['097901977X']],
      ['/journal/identity-based-habits-90-day-test/', ['1847941834', '0358362776']],
      ['/fr/journal/identity-based-habits-90-day-test/', ['1847941834', '0358362776']],
    ];
    for (const [path, asins] of expected) {
      const res = await request.get(path);
      expect(res.ok(), path).toBeTruthy();
      const html = await res.text();
      for (const asin of asins) expect(html, path).toContain(`/dp/${asin}?`);
      for (const retired of RETIRED_ASINS) expect(html, path).not.toContain(retired);
    }

    const shaolin = await request.get('/journal/focus-on-yourself-stay-silent-shi-heng-yi/');
    expect(shaolin.ok()).toBeTruthy();
    expect(await shaolin.text()).not.toContain('amazon.fr/dp/');
  });

  test('all 19 bookstand purchase CTAs map to the verified book in EN and FR', async ({ page }) => {
    for (const path of ['/books/', '/fr/books/']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      for (const [id, asin] of Object.entries(BOOK_ASINS)) {
        const links = page.locator(`a[data-book-id="${id}"]`);
        expect(await links.count(), `${path} ${id}`).toBeGreaterThan(0);
        for (let i = 0; i < await links.count(); i++) {
          await expect(links.nth(i), `${path} ${id}`).toHaveAttribute(
            'href',
            new RegExp(`^https://www\\.amazon\\.fr/dp/${asin}\\?`),
          );
        }
      }
    }
  });

  test('published PDF purchase links use the verified ASINs', async ({ request }) => {
    const expected: Array<[string, string[]]> = [
      ['/discipline-kitchen.pdf', ['0143114964']],
      ['/habit-stack-kit.pdf', ['1847941834', '0358362776', '081298160X']],
    ];
    for (const [path, asins] of expected) {
      const res = await request.get(path);
      expect(res.ok(), path).toBeTruthy();
      expect(res.headers()['content-type'], path).toContain('application/pdf');
      // Chromium stores PDF link targets as plain URI strings; checking the
      // delivered bytes catches stale generated files as well as bad sources.
      const bytes = Buffer.from(await res.body()).toString('latin1');
      for (const asin of asins) expect(bytes, path).toContain(`/dp/${asin}?`);
      for (const retired of RETIRED_ASINS) expect(bytes, path).not.toContain(retired);
    }
  });

  test('body recomposition sources and landing pages keep evidence limits in EN and FR', async ({ request }) => {
    const sourceCases = [
      {
        path: 'scripts/guides/body-recomposition.en.html',
        required: [
          'Four connected foundations',
          '1.6–2.4 g per kg',
          '12–16 weeks as a review window, not a promise',
          'Only 10 overweight adults',
          '49 studies (1,863 participants)',
          '3–5 g/day',
          'There is no mandatory 8,000–10,000-step target',
        ],
        retired: [/killing cravings/i, /never miss twice/i, /recomposition is happening/i, /Green flag/i, /run it on autopilot/i],
      },
      {
        path: 'scripts/guides/body-recomposition.fr.html',
        required: [
          'Quatre fondations liées',
          '1,6–2,4 g par kg',
          "12 à 16 semaines comme fenêtre d'évaluation, pas comme une promesse",
          '10 adultes en surpoids',
          '49 études (1 863 participants)',
          '3–5 g/jour',
          "Aucun objectif obligatoire de 8 000 à 10 000 pas",
        ],
        retired: [/ne ratez jamais deux fois/i, /la recomposition a lieu/i, /feu vert/i, /force la croissance musculaire/i],
      },
    ];

    for (const item of sourceCases) {
      const source = readFileSync(item.path, 'utf8');
      for (const text of item.required) expect(source, item.path).toContain(text);
      for (const pattern of item.retired) expect(source, item.path).not.toMatch(pattern);
    }

    const pageCases = [
      {
        path: '/pdf/body-recomposition/',
        pdf: '/body-recomposition.pdf',
        required: ['Free PDF · 10 Pages', '12–16 weeks', 'PMC13757920', 'Use 30 days to test the routine'],
      },
      {
        path: '/fr/pdf/body-recomposition/',
        pdf: '/body-recomposition-fr.pdf',
        required: ['PDF Gratuit · 10 Pages', '12 à 16 semaines', 'PMC13757920', 'Utilisez 30 jours pour tester la routine'],
      },
    ];

    for (const item of pageCases) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of item.required) expect(html, item.path).toContain(text);
      expect(html, item.path).toContain(`href="${item.pdf}"`);
      const faq = jsonLdBlocks(html).find((schema) => schema['@type'] === 'FAQPage');
      expect(faq, item.path).toBeTruthy();
      expect(faq.mainEntity, item.path).toHaveLength(5);
    }
  });

  test('published body recomposition PDFs have ten pages and working evidence links', async ({ request }) => {
    const scientificSources = [
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC13757920/',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/',
      'https://pubmed.ncbi.nlm.nih.gov/28698222/',
      'https://doi.org/10.1519/SSC.0000000000000584',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC2951287/',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049/',
    ];
    const expected = [
      {
        path: '/body-recomposition.pdf',
        article: 'https://the-motivahub.com/journal/body-recomposition-guide/',
      },
      {
        path: '/body-recomposition-fr.pdf',
        article: 'https://the-motivahub.com/fr/journal/body-recomposition-guide/',
      },
    ];

    for (const item of expected) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      expect(res.headers()['content-type'], item.path).toContain('application/pdf');
      const bytes = Buffer.from(await res.body()).toString('latin1');
      expect(bytes.match(/\/Type\s*\/Page\b/g)?.length, item.path).toBe(10);
      for (const source of scientificSources) expect(bytes, item.path).toContain(source);
      expect(bytes, item.path).toContain(item.article);
    }
  });

  test('retired Amazon ASINs are absent from site sources', () => {
    const files = ['src', 'public/i18n', 'pdf', 'emails'].flatMap(sourceFiles);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const retired of RETIRED_ASINS) expect(content, file).not.toContain(retired);
    }
  });

  test('reset article keeps evidence limits and direct sources in EN and FR', async ({ request }) => {
    const source = readFileSync('src/content/blog/nervous-system-reset-focus.md', 'utf8');
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_nervous-system-reset-focus_[^"]+)"/g)]
      .map((match) => match[1]);
    const translated = keys.map((key) => fr[key]).join('\n');

    for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
    for (const content of [source, translated]) {
      expect(content).not.toMatch(/prefrontal cortex (?:is )?suppressed|cortex préfrontal.*supprimé/i);
      expect(content).not.toMatch(/14\s*(?:-|to|à)\s*21 days|14\s*(?:-|to|à)\s*21 jours/i);
      expect(content).not.toMatch(/willpower return automatically|volonté revient automatiquement/i);
      expect(content).not.toMatch(/calme le plus rapide|activation vagale rapide/i);
    }

    const cases = [
      {
        path: '/journal/nervous-system-reset-focus/',
        evidence: ['working memory', 'PMC5003767', 'PMC10395759', 'single 30-day self-test'],
      },
      {
        path: '/fr/journal/nervous-system-reset-focus/',
        evidence: ['mémoire de travail', 'PMC5003767', 'PMC10395759', 'auto-test de 30 jours'],
      },
    ];
    for (const item of cases) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of item.evidence) expect(html, item.path).toContain(text);
      expect(html, item.path).not.toMatch(/prefrontal cortex (?:is )?suppressed|cortex préfrontal.*supprimé/i);
      expect(html, item.path).not.toMatch(/14\s*(?:-|to|à)\s*21 days|14\s*(?:-|to|à)\s*21 jours/i);
      expect(html, item.path).not.toMatch(/willpower return automatically|volonté revient automatiquement/i);
    }
  });

  test('hydration and nutrition cluster keeps evidence limits in EN and FR', async ({ request }) => {
    const ids = [
      'hydratation-performance',
      'fuel-before-willpower',
      'water-before-willpower',
      'the-morning-athlete',
    ];
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const forbidden = [
      /reliably costs concentration|coûte.*concentration.*façon fiable/i,
      /most effective performance enhancer|booster de performance le plus efficace/i,
      /reduces performance by up to 25%|réduit la performance jusqu'à 25\s*%/i,
      /500 ml first thing replaces it|500 ml remplacent.*déficit universel/i,
      /Half of what feels like fatigue|la moitié de la fatigue/i,
      /willpower renews itself|la volonté se renouvelle/i,
      /self-control is expensive for the brain|la maîtrise de soi est coûteuse pour le cerveau/i,
      /you wake up dry|vous vous réveillez déshydraté/i,
      /cheapest performance enhancer|dopant le moins cher/i,
      /Most willpower failures are hydration failures|La plupart des échecs de volonté sont des échecs d'hydratation/i,
      /Discipline is expensive when you run it on caffeine|La discipline coûte cher quand tu la fais tourner/i,
    ];
    const evidence: Record<string, { en: string[]; fr: string[] }> = {
      'hydratation-performance': {
        en: ['not a universal performance cliff', 'PMC5634236', '29933347', '500 ml is not a universal replacement'],
        fr: ['seuil universel de performance', 'PMC5634236', '29933347', '500 ml ne remplacent pas un déficit universel'],
      },
      'fuel-before-willpower': {
        en: ['not proof that willpower is a finite fuel tank', '25126083', 'does not explain half of it'],
        fr: ['pas la preuve que la volonté serait un réservoir de carburant limité', '25126083', "elle n'en explique pas la moitié"],
      },
      'water-before-willpower': {
        en: ['not a universal 1–2% cliff', 'PMC4207053', 'Overnight fluid loss varies'],
        fr: ['seuil universel', 'PMC4207053'],
      },
      'the-morning-athlete': {
        en: ['overnight losses vary', '32658039'],
        fr: ['les pertes nocturnes varient', '32658039'],
      },
    };
    for (const id of ids) {
      const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
      const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
        .map((match) => match[1]);
      const translated = keys.map((key) => fr[key]).join('\n');
      const storedWordCount = Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]);

      for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
      expect(storedWordCount, `${id} wordCount`).toBe(countArticleWords(source));
      expect(fr[`article_${id}_title`], `${id} FR title`).toBe(frontmatterField(source, 'titleFr'));
      expect(fr[`article_${id}_description`], `${id} FR description`).toBe(frontmatterField(source, 'descriptionFr'));

      for (const content of [source, translated]) {
        for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
      }
      for (const text of evidence[id].en) expect(source, id).toContain(text);
      for (const text of evidence[id].fr) expect(translated, id).toContain(text);
      if (id === 'water-before-willpower') expect(source, id).toContain('Les pertes nocturnes varient');
    }

    for (const id of ids.slice(0, 3)) {
      const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
      for (const lang of ['en', 'fr'] as const) {
        const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
        expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
        expect(pin.pdesc, `${id}/${lang} Pinterest description`).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
        for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
      }
    }

    const cases = [
      { id: 'hydratation-performance', path: '/journal/hydratation-performance/', lang: 'en' },
      { id: 'hydratation-performance', path: '/fr/journal/hydratation-performance/', lang: 'fr' },
      { id: 'fuel-before-willpower', path: '/journal/fuel-before-willpower/', lang: 'en' },
      { id: 'fuel-before-willpower', path: '/fr/journal/fuel-before-willpower/', lang: 'fr' },
      { id: 'water-before-willpower', path: '/journal/water-before-willpower/', lang: 'en' },
      { id: 'water-before-willpower', path: '/fr/journal/water-before-willpower/', lang: 'fr' },
      { id: 'the-morning-athlete', path: '/journal/the-morning-athlete/', lang: 'en' },
      { id: 'the-morning-athlete', path: '/fr/journal/the-morning-athlete/', lang: 'fr' },
    ] as const;
    for (const item of cases) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      const source = readFileSync(`src/content/blog/${item.id}.md`, 'utf8');
      for (const text of evidence[item.id][item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('two-minute rule guide separates the heuristic from the evidence in EN and FR', async ({ request }) => {
    const id = 'two-minute-rule-guide';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /most underrated idea|idée la plus sous-estimée/i,
      /impossible to refuse|impossible à refuser|impossible de la sauter/i,
      /momentum usually (?:takes over|carries)|l'élan prend généralement le dessus|élan vous porte généralement/i,
      /permanent entry point|rituel d'entrée permanente|garder la porte pour toujours/i,
      /two weeks minimum|deux semaines minimum/i,
      /doorway never gets taller|n’allongez jamais la porte/i,
      /after 66 days.*automatic|après 66 jours.*automatique/i,
      /contract is still two minutes|le contrat dure toujours deux minutes/i,
      /full 30-day protocol|protocole complet de 30 jours/i,
    ];
    const evidence = {
      en: [
        'direct tests of the exact two-minute threshold are limited',
        '82 provided enough data',
        'fitted a curve for 62 participants',
        'good fit for 39',
        '18 to 254 days',
        'median of 66',
        'Automaticity was self-reported',
        'no demonstrated special threshold',
        'not a promise that the habit will form by day 30',
        '2025 meta-analysis of 642 tests',
        '/journal/if-then-planning-implementation-intentions/',
      ],
      fr: [
        'tests directs du seuil exact de deux minutes sont limités',
        '82 ont fourni suffisamment de données',
        'ajusté une courbe pour 62 participants',
        'bon ajustement pour 39',
        '18 à 254 jours',
        'médiane de 66',
        'L’automaticité était auto-déclarée',
        'pas de seuil particulier démontré',
        'pas comme une promesse de formation de l’habitude au trentième jour',
        'méta-analyse de 2025 portant sur 642 tests',
        '/fr/journal/planification-si-alors-intentions/',
      ],
    };

    for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('two-minute threshold separates a small start from continuation and the full dose', async ({ request }) => {
    const id = 'two-minute-threshold';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /impossible to skip|impossible de la sauter/i,
      /nine times out of ten|neuf fois sur dix/i,
      /doorway stays open forever|porte reste ouverte pour toujours/i,
      /permanent entry point|rituel d'entrée permanente|garder la porte pour toujours/i,
      /momentum usually (?:takes over|carries)|l'élan (?:prend généralement|vous porte généralement)/i,
    ];
    const evidence = {
      en: [
        'The exact duration has no demonstrated special threshold.',
        'no general memory advantage for unfinished tasks',
        'Putting on shoes is preparation, not a workout.',
        'Two minutes every day for a year totals just over twelve hours.',
        'There is no evidence that crossing this threshold leads to a workout 90 percent of the time.',
        '/journal/if-then-planning-implementation-intentions/',
        '/journal/two-minute-rule-guide/',
        'https://doi.org/10.1057/s41599-025-05000-w',
      ],
      fr: [
        'Cette durée exacte n’a pas de seuil particulier démontré.',
        'aucun avantage mnésique général pour les tâches inachevées',
        'Mettre des chaussures est une préparation, pas une séance d’entraînement.',
        'un peu plus de douze heures',
        'Aucune donnée ne montre que franchir ce seuil conduit à un entraînement dans 90 % des cas.',
        '/fr/journal/planification-si-alors-intentions/',
        '/fr/journal/two-minute-rule-guide/',
        'https://doi.org/10.1057/s41599-025-05000-w',
      ],
    };

    for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.priority).toBe(lang === 'en' ? 109.23 : 108.73);
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('two-minute intro removes guaranteed momentum and unsupported output claims in EN and FR', async ({ request }) => {
    const id = 'regle-deux-minutes';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /works every single time|fonctionne à tous les coups/i,
      /Once you start, continuing is natural|Une fois que vous avez commencé, continuer est naturel/i,
      /momentum is everything|l’élan est tout/i,
      /doorway is not a phase|porte n’est pas une phase/i,
      /entry point stays two minutes|point d’entrée reste de deux minutes/i,
      /entry point is permanent|point d’entrée est permanent/i,
      /must happen every day|doit se produire tous les jours/i,
      /30,000 words per year|30 000 mots par an/i,
      /15 books per year|15 livres par an/i,
      /You will quit in 3 days|Vous arrêterez dans 3 jours/i,
      /cannot say no|ne pouvez pas dire non/i,
    ];
    const evidence = {
      en: [
        'Research does not establish two minutes as a special neurological threshold.',
        '2006 meta-analysis of 94 tests',
        '2025 meta-analysis of 642 tests',
        'correcting for publication bias',
        '18 to 254 days',
        'median of 66',
        '2024 systematic review of 20 studies',
        '2,601 participants',
        'no general memory advantage for unfinished tasks',
        'A small start may make continuation possible, not automatic.',
        'Seven days is an experiment, not a deadline',
        '12 hours and 10 minutes',
        '/journal/2-minute-rule-system/',
        '/tracker/',
        'https://doi.org/10.1057/s41599-025-05000-w',
      ],
      fr: [
        'La recherche n’établit pas que deux minutes constituent un seuil neurologique particulier.',
        'méta-analyse de 2006 portant sur 94 tests',
        'méta-analyse de 2025 portant sur 642 tests',
        'correction du biais de publication',
        '18 à 254 jours',
        'médiane de 66',
        'revue systématique de 2024 portant sur 20 études',
        '2 601 participants',
        'aucun avantage mnésique général pour les tâches inachevées',
        'Un petit départ peut rendre la continuation possible, pas automatique.',
        'Sept jours sont une expérience, pas une échéance',
        '12 heures et 10 minutes',
        '/fr/journal/2-minute-rule-system/',
        '/fr/tracker/',
        'https://doi.org/10.1057/s41599-025-05000-w',
      ],
    };

    for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.ptitle).toBe(frontmatterField(source, lang === 'en' ? 'seoTitle' : 'seoTitleFr'));
      expect(pin.priority).toBe(lang === 'en' ? 111.25 : 110.75);
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('habit system removes universal timelines and identity guarantees in EN and FR', async ({ request }) => {
    const id = 'comment-creer-des-habitudes';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const rawFr = readFileSync('public/i18n/articles-fr.json', 'utf8');
    const fr = JSON.parse(rawFr);
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /most habits fail after two weeks|la plupart des habitudes échouent après deux semaines/i,
      /backed by neuroscience|soutenu par la neuroscience/i,
      /the brain does not resist change|le cerveau ne résiste pas au changement/i,
      /habit stacking is the strongest|l’empilage d’habitudes est le plus/i,
      /environment beats willpower|l’environnement bat la volonté/i,
      /every day strengthens the (?:neural )?circuit|chaque jour renforce le circuit/i,
      /identities last a lifetime|les identités durent toute la vie/i,
      /Every action is a vote|Chaque action est un vote/i,
      /the most common mistake|l’erreur la plus courante/i,
      /two days is all it takes|deux jours suffisent/i,
    ];
    const evidence = {
      en: [
        'does not promise a fixed number of days',
        '2006 meta-analysis of 94 tests',
        '2025 meta-analysis of 642 tests',
        'correcting for publication bias',
        'not a scientifically established two-day threshold',
        '18 to 254 days',
        'median of 66',
        '2024 systematic review of 20 studies',
        '2,601 participants',
        'Eleven studies had a high risk of bias',
        'r = 0.55, 95% CI [0.49, 0.74]',
        'it does not prove that declaring an identity causes a habit to form',
        'Seven days will not prove that a habit is formed',
        '/tracker/',
        '/journal/2-minute-rule-system/',
        '/journal/if-then-planning-implementation-intentions/',
        '/journal/missed-day-protocol/',
        'https://doi.org/10.1111/aphw.70017',
      ],
      fr: [
        'ne promet ni un nombre fixe de jours',
        'méta-analyse de 2006 portant sur 94 tests',
        'méta-analyse de 2025 portant sur 642 tests',
        'correction du biais de publication',
        'ce n’est pas un seuil scientifique établi de deux jours',
        '18 à 254 jours',
        'médiane de 66',
        'revue systématique de 2024 portant sur 20 études',
        '2 601 participants',
        'Onze études présentaient un risque élevé de biais',
        'r = 0,55, IC 95 % [0,49 ; 0,74]',
        'elle ne prouve pas que déclarer une identité cause la formation d’une habitude',
        'Sept jours ne prouveront pas qu’une habitude est formée',
        '/fr/tracker/',
        '/fr/journal/2-minute-rule-system/',
        '/fr/journal/planification-si-alors-intentions/',
        '/fr/journal/missed-day-protocol/',
        'https://doi.org/10.1111/aphw.70017',
      ],
    };

    expect(keys).toHaveLength(37);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(fr[key], `missing FR key ${key}`).toBeTruthy();
      expect(rawFr.split(`"${key}":`).length - 1, `${key} must occur once`).toBe(1);
    }
    expect(Object.keys(fr).filter((key) => key.startsWith(`article_${id}_`))).toHaveLength(39);
    for (const stale of ['p39', 'p41', 'p43']) {
      expect(fr[`article_${id}_${stale}`], `${id}/${stale} stale FR key`).toBeUndefined();
    }
    expect(source).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(translated).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.ptitle).toBe(frontmatterField(source, lang === 'en' ? 'seoTitle' : 'seoTitleFr'));
      expect(pin.headline).toBe(frontmatterField(source, lang === 'en' ? 'seoTitle' : 'seoTitleFr'));
      expect(pin.priority).toBe(lang === 'en' ? 111.98 : 111.48);
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('21-day myth distinguishes modeled medians from universal habit deadlines in EN and FR', async ({ request }) => {
    const id = 'regle-21-jours';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const rawFr = readFileSync('public/i18n/articles-fr.json', 'utf8');
    const fr = JSON.parse(rawFr);
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /Habit formation takes a median of 66 days, not 21|Une habitude met en médiane 66 jours/i,
      /The real number is 66 days|Le nombre réel est de 66 jours/i,
      /Do Not Count Days|Ne comptez pas les jours/i,
      /The timeline is irrelevant|La chronologie n’a aucune importance/i,
      /most important rule[^.]*never miss twice|règle la plus importante[^.]*ne jamais rater deux fois/i,
      /Two missed days is the start of a new habit|Deux jours manqués sont le début/i,
      /consistency without end|cohérence sans fin/i,
      /You do it forever|Vous le faites pour toujours/i,
      /The habit is not the destination|L’habitude n’est pas la destination/i,
      /Counting days creates a finish-line mindset|Compter les jours crée un état d’esprit/i,
      /2-day rule[^.]*more useful|règle des 2 jours[^.]*plus utile/i,
    ];
    const evidence = {
      en: [
        'not a scientific deadline',
        'median from a small modeling exercise',
        'a minimum of about 21 days for an old mental image to dissolve and a new one to jell',
        'not a controlled study of habit formation',
        'followed 96 volunteers',
        'fit a curve for 62 participants',
        '39 fits were considered good',
        'Modeled estimates ranged from 18 to 254 days',
        'median of 66',
        'some estimates extended beyond the observation window through modeling',
        '2024 systematic review of 20 studies',
        '2,601 participants',
        'Eleven studies had a high risk of bias',
        '2006 meta-analysis of 94 tests',
        '2025 meta-analysis of 642 tests',
        'correcting for publication bias',
        'Run a 28-Day Experiment, Not a Formation Test',
        'At day 28',
        'two days is not an established scientific threshold',
        '/tracker/',
        '/journal/comment-creer-des-habitudes/',
        '/journal/2-minute-rule-system/',
        '/journal/missed-day-protocol/',
        'https://doi.org/10.1002/ejsp.674',
      ],
      fr: [
        'pas une échéance scientifique',
        'médiane issue d’une petite modélisation',
        'un minimum d’environ 21 jours pour qu’une ancienne image mentale se dissolve',
        'pas d’une étude contrôlée de formation des habitudes',
        'ont suivi 96 volontaires',
        'ajuster une courbe pour 62 participants',
        '39 ajustements ont été jugés satisfaisants',
        'Les estimations modélisées allaient de 18 à 254 jours',
        'médiane de 66',
        'certaines estimations dépassaient la période d’observation grâce à la modélisation',
        'revue systématique de 2024 portant sur 20 études',
        '2 601 participants',
        'Onze études présentaient un risque élevé de biais',
        'méta-analyse de 2006 portant sur 94 tests',
        'méta-analyse de 2025 portant sur 642 tests',
        'correction du biais de publication',
        'Faire une expérience de 28 jours, pas un test de formation',
        'Au jour 28',
        'deux jours ne sont pas un seuil scientifique établi',
        '/fr/tracker/',
        '/fr/journal/comment-creer-des-habitudes/',
        '/fr/journal/2-minute-rule-system/',
        '/fr/journal/missed-day-protocol/',
        'https://doi.org/10.1002/ejsp.674',
      ],
    };

    expect(keys).toHaveLength(25);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(fr[key], `missing FR key ${key}`).toBeTruthy();
      expect(rawFr.split(`"${key}":`).length - 1, `${key} must occur once`).toBe(1);
    }
    expect(Object.keys(fr).filter((key) => key.startsWith(`article_${id}_`))).toHaveLength(27);
    expect(fr[`article_${id}_p1`], `${id}/p1 stale affiliate key`).toBeUndefined();
    expect(source).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(translated).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('2-minute rule system separates practical design from scientific claims in EN and FR', async ({ request }) => {
    const id = '2-minute-rule-system';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const fr = JSON.parse(readFileSync('public/i18n/articles-fr.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /most misunderstood idea|idée la plus mal comprise/i,
      /impossible to say no|ne pouvez pas dire non/i,
      /doorway is permanent|entrée est permanente|porte est permanente/i,
      /lasts decades|tient des décennies/i,
      /three weeks to feel automatic|trois semaines pour que cela devienne automatique/i,
      /1,200 words per day for 86|1 200 mots par jour pendant 86/i,
      /system is permanent|système est permanent/i,
      /no graduation|aucune graduation/i,
    ];
    const evidence = {
      en: [
        'self-tracked observations from one person, not a controlled study',
        'The exact two-minute duration has no demonstrated special threshold.',
        '2006 meta-analysis of 94 tests',
        '2025 meta-analysis of 642 tests',
        '18 to 254 days',
        'median of 66',
        '2024 systematic review of 20 studies',
        '2,601 participants',
        'not a scientifically established two-day threshold',
        'r = 0.55, 95% CI [0.49, 0.74]',
        'the relationship might not be unidirectional',
        'Use 7, 30 or 90 days as tests — not deadlines',
        '/journal/if-then-planning-implementation-intentions/',
        '/tools/habit-stacker/',
      ],
      fr: [
        'observations auto-suivies d’une seule personne, pas une étude contrôlée',
        'La durée exacte de deux minutes n’a pas de seuil particulier démontré.',
        'méta-analyse de 2006 portant sur 94 tests',
        'méta-analyse de 2025 portant sur 642 tests',
        '18 à 254 jours',
        'médiane de 66',
        'revue systématique de 2024 portant sur 20 études',
        '2 601 participants',
        'ce n’est pas un seuil scientifique établi de deux jours',
        'r = 0,55, IC 95 % [0,49 ; 0,74]',
        'la relation pourrait ne pas être unidirectionnelle',
        'Utilisez 7, 30 ou 90 jours comme des tests, pas des échéances',
        '/fr/journal/planification-si-alors-intentions/',
        '/fr/tools/habit-stacker/',
      ],
    };

    for (const key of keys) expect(fr[key], `missing FR key ${key}`).toBeTruthy();
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.article === id && item.lang === lang);
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.priority).toBe(lang === 'en' ? 115 : 114.5);
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('habit stacking made simple distinguishes a cue strategy from scientific guarantees in EN and FR', async ({ request }) => {
    const id = 'habit-stacking-made-simple';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const rawFr = readFileSync('public/i18n/articles-fr.json', 'utf8');
    const fr = JSON.parse(rawFr);
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const diagram = readFileSync('public/images/blog/inline/habit-stack-chain.svg', 'utf8');
    const forbidden = [
      /simplest way|façon la plus simple/i,
      /neural pathway (?:is )?already automatic|voie neuronale déjà automatique/i,
      /anchor must happen every single day|signal doit se produire chaque jour sans faute/i,
      /momentum does the rest|l’élan fait le reste/i,
      /Gollwitzer[^.\n]*1999[^.\n]*94\s+(?:studies|tests|études)/i,
      /forms? (?:a|an|the) habit in (?:7|seven|21|twenty-one) days|forme (?:une|son) habitude en (?:7|sept|21|vingt et un) jours/i,
      /scientifically proven two-minute threshold|seuil scientifique de deux minutes/i,
    ];
    const evidence = {
      en: [
        'Two minutes is an option, not a scientific threshold',
        'implementation intentions',
        "Gollwitzer's 1999 article",
        '2006 meta-analysis of 94 tests',
        '2025 meta-analysis of 642 tests',
        'correcting for publication bias',
        'Seven days is a test, not a deadline for habit formation',
        '/journal/habit-stacking-routine/',
        '/tools/habit-stacker/',
        '/journal/missed-day-protocol/',
        'https://doi.org/10.1037/0003-066X.54.7.493',
        'https://doi.org/10.1016/S0065-2601(06)38002-1',
        'https://doi.org/10.1080/10463283.2024.2334563',
      ],
      fr: [
        'Deux minutes sont une option, pas un seuil scientifique',
        "intentions d'implémentation",
        'article de Gollwitzer de 1999',
        'méta-analyse de 2006 portant sur 94 tests',
        'méta-analyse de 2025 portant sur 642 tests',
        'correction du biais de publication',
        "Sept jours constituent un test, pas une échéance de formation d'habitude",
        '/fr/journal/habit-stacking-routine/',
        '/fr/tools/habit-stacker/',
        '/fr/journal/missed-day-protocol/',
        'https://doi.org/10.1037/0003-066X.54.7.493',
        'https://doi.org/10.1016/S0065-2601(06)38002-1',
        'https://doi.org/10.1080/10463283.2024.2334563',
      ],
    };

    expect(keys).toHaveLength(18);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(fr[key], `missing FR key ${key}`).toBeTruthy();
      expect(rawFr.split(`"${key}":`).length - 1, `${key} must occur once`).toBe(1);
    }
    expect(Object.keys(fr).filter((key) => key.startsWith(`article_${id}_`))).toHaveLength(20);
    for (const stale of ['p1', 'p14', 'p15']) {
      expect(fr[`article_${id}_${stale}`], `${id}/${stale} stale FR key`).toBeUndefined();
    }
    expect(source).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(translated).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    expect(diagram).not.toMatch(/[≤<]\s*2|2\s*(?:min|minutes)/i);
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const pin = queue.pins.find((item: any) => item.slug === (lang === 'en' ? id : `${id}__fr`));
      expect(pin, `${id}/${lang} Pinterest pin`).toBeTruthy();
      expect(queue.pins.filter((item: any) => item.article === id && item.lang === lang)).toHaveLength(1);
      expect(pin.ptitle).toBe(frontmatterField(source, lang === 'en' ? 'seoTitle' : 'seoTitleFr'));
      expect(pin.ptitle.length, `${id}/${lang} Pinterest title length`).toBeLessThanOrEqual(60);
      expect(pin.pdesc.length, `${id}/${lang} Pinterest description length`).toBeLessThanOrEqual(500);
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.priority).toBe(lang === 'en' ? 105.1 : 104.6);
      expect(pin.url).toBe(`https://the-motivahub.com/${lang === 'en' ? '' : 'fr/'}journal/${id}/?utm_source=pinterest&utm_medium=pin&utm_campaign=pin-${id}-${lang}`);
      expect(existsSync(`public/images/${pin.bg}`), `${id}/${lang} Pinterest image`).toBeTruthy();
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const, links: ['/journal/habit-stacking-routine/', '/tools/habit-stacker/', '/journal/missed-day-protocol/'] },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const, links: ['/fr/journal/habit-stacking-routine/', '/fr/tools/habit-stacker/', '/fr/journal/missed-day-protocol/'] },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
      for (const link of item.links) {
        expect(html, `${item.path}: missing internal link ${link}`).toContain(`href="${link}"`);
        const target = await request.get(link);
        expect(target.ok(), `${item.path}: broken internal link ${link}`).toBeTruthy();
      }
    }
  });

  test('habit stacking article removes neural guarantees and fixed timelines in EN and FR', async ({ request }) => {
    const id = 'habit-stacking-routine';
    const source = readFileSync(`src/content/blog/${id}.md`, 'utf8');
    const rawFr = readFileSync('public/i18n/articles-fr.json', 'utf8');
    const fr = JSON.parse(rawFr);
    const readyPins = JSON.parse(readFileSync('docs/pins-content-oct2026.json', 'utf8'));
    const queue = JSON.parse(readFileSync('docs/pins-queue-all.json', 'utf8'));
    const keys = [...source.matchAll(/data-i18n-html="(article_[^"]+)"/g)]
      .map((match) => match[1]);
    const faqFr = source.match(/^faqFr:[\s\S]*?(?=^relatedArticles:)/m)?.[0] ?? '';
    const translated = [keys.map((key) => fr[key]).join('\n'), faqFr].join('\n');
    const forbidden = [
      /already-cemented neural pathway|voie neuronale déjà consolidée/i,
      /free momentum|élan gratuit/i,
      /automatic (?:routine|habit) (?:in|after) 30 days|routine automatique (?:en|au bout de) 30 jours/i,
      /protect the chain at all costs|protéger la chaîne à tout prix/i,
      /You have a habit\.|Vous avez une habitude\./i,
      /average of 66 days|moyenne de 66 jours/i,
      /14 to 21 days|14 à 21 jours/i,
    ];
    const evidence = {
      en: [
        'personal observation',
        'implementation intentions',
        '1999 article on implementation intentions',
        '2006 meta-analysis by Gollwitzer and Sheeran',
        '94 independent tests',
        '2025 meta-analysis of 642 tests',
        'correcting for publication bias',
        '18 to 254 days',
        'median of 66',
        'not a scientifically established two-day threshold',
        'A 28-day experiment, not a deadline',
        '/tools/habit-stacker/',
        '/journal/missed-day-protocol/',
        'https://doi.org/10.1037/0003-066X.54.7.493',
        'https://doi.org/10.1016/S0065-2601(06)38002-1',
        'https://doi.org/10.1080/10463283.2024.2334563',
      ],
      fr: [
        'observation personnelle',
        "intentions d'implémentation",
        'article de Gollwitzer de 1999',
        'méta-analyse de 2006 de Gollwitzer et Sheeran',
        '94 tests indépendants',
        'méta-analyse de 2025 portant sur 642 tests',
        'correction du biais de publication',
        '18 à 254 jours',
        'médiane de 66',
        "ce n'est pas un seuil scientifique établi de deux jours",
        'Une expérience de 28 jours, pas une échéance',
        '/fr/tools/habit-stacker/',
        '/fr/journal/missed-day-protocol/',
        'https://doi.org/10.1037/0003-066X.54.7.493',
        'https://doi.org/10.1016/S0065-2601(06)38002-1',
        'https://doi.org/10.1080/10463283.2024.2334563',
      ],
    };

    expect(keys).toHaveLength(31);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(fr[key], `missing FR key ${key}`).toBeTruthy();
      expect(rawFr.split(`"${key}":`).length - 1, `${key} must occur once`).toBe(1);
    }
    expect(Object.keys(fr).filter((key) => key.startsWith(`article_${id}_`))).toHaveLength(33);
    for (const stale of ['p33', 'p34']) {
      expect(fr[`article_${id}_${stale}`], `${id}/${stale} stale FR key`).toBeUndefined();
    }
    expect(source).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(translated).not.toMatch(/[\u00ad\u200b-\u200d\u2060\ufeff]/);
    expect(Number(source.match(/^wordCount:\s*(\d+)$/m)?.[1]), `${id} wordCount`)
      .toBe(countArticleWords(source));
    expect(fr[`article_${id}_title`]).toBe(frontmatterField(source, 'titleFr'));
    expect(fr[`article_${id}_description`]).toBe(frontmatterField(source, 'descriptionFr'));
    for (const content of [source, translated]) {
      for (const pattern of forbidden) expect(content, `${id}: ${pattern}`).not.toMatch(pattern);
    }
    for (const text of evidence.en) expect(source, id).toContain(text);
    for (const text of evidence.fr) expect(translated, id).toContain(text);

    for (const lang of ['en', 'fr'] as const) {
      const slug = lang === 'en' ? id : `${id}__fr`;
      const pin = readyPins.pins.find((item: any) => item.slug === slug);
      expect(pin, `${id}/${lang} ready Pinterest pin`).toBeTruthy();
      expect(pin.ptitle.length, `${id}/${lang} Pinterest title length`).toBeLessThanOrEqual(60);
      expect(pin.pdesc.length, `${id}/${lang} Pinterest description length`).toBeLessThanOrEqual(500);
      expect(pin.pdesc).toContain(frontmatterField(source, lang === 'en' ? 'description' : 'descriptionFr'));
      expect(pin.url).toBe(`https://the-motivahub.com/${lang === 'en' ? '' : 'fr/'}journal/${id}/`);
      expect(existsSync(`public/images/${pin.bg}`), `${id}/${lang} Pinterest image`).toBeTruthy();
      for (const pattern of forbidden) expect(JSON.stringify(pin), `${id}/${lang}: ${pattern}`).not.toMatch(pattern);
    }
    expect(queue.pins.filter((item: any) => item.article === id || item.slug.startsWith(id))).toHaveLength(0);

    for (const item of [
      { path: `/journal/${id}/`, lang: 'en' as const },
      { path: `/fr/journal/${id}/`, lang: 'fr' as const },
    ]) {
      const res = await request.get(item.path);
      expect(res.ok(), item.path).toBeTruthy();
      const html = await res.text();
      for (const text of evidence[item.lang]) expect(html, item.path).toContain(text);
      for (const pattern of forbidden) expect(html, `${item.path}: ${pattern}`).not.toMatch(pattern);
      expect(articleMeta(html, 'og:description'), item.path)
        .toBe(frontmatterField(source, item.lang === 'en' ? 'description' : 'descriptionFr'));
    }
  });

  test('habit stacker builds and resets an if-then plan without promising automaticity', async ({ page, request }) => {
    const dictEn = JSON.parse(readFileSync('public/i18n/dict-en.json', 'utf8'));
    const dictFr = JSON.parse(readFileSync('public/i18n/dict-fr.json', 'utf8'));
    const sources = [
      readFileSync('src/pages/tools/habit-stacker/index.astro', 'utf8'),
      readFileSync('src/pages/fr/tools/habit-stacker/index.astro', 'utf8'),
    ];
    const keySets = sources.map((source) => [...source.matchAll(/data-i18n(?:-html|-placeholder)?="(hs[^"]+)"/g)]
      .map((match) => match[1]));
    expect(keySets[0].sort()).toEqual(keySets[1].sort());
    expect(keySets[0]).toHaveLength(30);
    for (const dict of [dictEn, dictFr]) {
      expect(Object.keys(dict).filter((key) => key.startsWith('hs')).sort()).toEqual([...keySets[0]].sort());
    }

    const routes = [
      {
        path: '/tools/habit-stacker/',
        title: 'Build a Habit Stack You Can Test',
        current: 'Brush my teeth',
        next: 'Meditate for 2 minutes',
        customCurrent: 'After I close my laptop',
        customNext: 'stretch for 30 seconds',
        plan: 'Your 28-Day Experiment',
        week4: 'Review the month. Continue, revise, or stop. Twenty-eight days do not prove automaticity.',
        article: '/journal/habit-stacking-routine/',
      },
      {
        path: '/fr/tools/habit-stacker/',
        title: "Construisez un empilage d'habitudes à tester",
        current: 'Me brosser les dents',
        next: 'Méditer 2 minutes',
        customCurrent: "Après avoir fermé mon ordinateur",
        customNext: "m'étirer 30 secondes",
        plan: 'Votre expérience de 28 jours',
        week4: "Faites le point du mois. Continuez, révisez ou arrêtez. Vingt-huit jours ne prouvent pas l'automaticité.",
        article: '/fr/journal/habit-stacking-routine/',
      },
    ];
    const forbidden = [
      /free momentum|élan gratuit/i,
      /neural pathway|voie neuronale/i,
      /30-Day Protocol|Protocole de 30 Jours/i,
      /You have a habit\.|Vous avez une habitude\./i,
      /average of 66 days|moyenne de 66 jours/i,
      /14 to 21 days|14 à 21 jours/i,
      /No exceptions\.|Pas d'exceptions\./i,
      /Don't break the chain\.|Ne cassez pas la chaîne\./i,
    ];

    for (const route of routes) {
      const res = await request.get(route.path);
      expect(res.ok(), route.path).toBeTruthy();
      const html = await res.text();
      for (const pattern of forbidden) expect(html, `${route.path}: ${pattern}`).not.toMatch(pattern);
      const blocks = jsonLdBlocks(html);
      const faq = blocks.find((block) => block['@type'] === 'FAQPage');
      const app = blocks.find((block) => block['@type'] === 'WebApplication');
      expect(faq?.mainEntity, `${route.path} FAQ schema`).toHaveLength(3);
      expect(app?.applicationCategory, `${route.path} app category`).toBe('LifestyleApplication');
      expect(app?.author?.['@id'], `${route.path} canonical author`).toBe('https://the-motivahub.com/author/youssef-raihane/#person');

      await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toHaveText(route.title);
      const visibleAnswers = await page.locator('.hs-faq-details details p').allTextContents();
      expect(visibleAnswers, `${route.path} visible FAQ answers`).toEqual(
        faq.mainEntity.map((item: any) => item.acceptedAnswer.text),
      );
      await expect(page.locator('.hs-faq-details details')).toHaveCount(3);
      await expect(page.locator('.hs-step-1')).toBeVisible();
      await expect(page.locator('.hs-step-2')).toBeHidden();
      await expect(page.locator('.hs-step-3')).toBeHidden();

      await page.locator('[data-current]').first().click();
      await expect(page.locator('.hs-step-2')).toBeVisible();
      const consentBanner = page.locator('#mh-consent-banner');
      if (await consentBanner.isVisible()) {
        await page.locator('.mh-consent-reject').click();
      }
      await expect(consentBanner).toBeHidden();
      await page.locator('[data-new]').first().click();
      await expect(page.locator('.hs-step-3')).toBeVisible();
      await expect(page.locator('[data-result-current]')).toHaveText(route.current);
      await expect(page.locator('[data-result-new]')).toHaveText(route.next);
      await expect(page.locator('[data-i18n="hsPlanTitle"]')).toHaveText(route.plan);
      await expect(page.locator('[data-i18n="hsPlanText4"]')).toHaveText(route.week4);
      await expect(page.locator('[data-i18n-html="hsFaqP4"] a')).toHaveAttribute('href', route.article);

      await page.locator('#hs-restart').click();
      await expect(page.locator('.hs-step-1')).toBeVisible();
      await expect(page.locator('[data-custom-current]')).toHaveValue('');
      await expect(page.locator('[data-custom-new]')).toHaveValue('');
      await expect(page.locator('[data-result-current]')).toHaveText('');
      await expect(page.locator('[data-result-new]')).toHaveText('');
      await expect(page.locator('.hs-option.selected')).toHaveCount(0);

      await page.locator('[data-custom-current]').fill(route.customCurrent);
      await page.locator('[data-custom-current]').dispatchEvent('change');
      await expect(page.locator('.hs-step-2')).toBeVisible();
      await page.locator('[data-custom-new]').fill(route.customNext);
      await page.locator('[data-custom-new]').dispatchEvent('change');
      await expect(page.locator('.hs-step-3')).toBeVisible();
      await expect(page.locator('[data-result-current]')).toHaveText(route.customCurrent);
      await expect(page.locator('[data-result-new]')).toHaveText(route.customNext);
      await page.locator('#hs-restart').click();
      await expect(page.locator('.hs-step-1')).toBeVisible();

      await page.locator('.hs-faq-details summary').first().click();
      await expect(page.locator('.hs-faq-details details p').first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), route.path).toBeTruthy();
    }
  });

  test('homepage hero copy and CTAs stay visible on EN and FR', async ({ page }) => {
    const routes = [
      { path: '/', title: 'Build discipline you can actually keep.', primary: '/journal/', secondary: '/tools/' },
      { path: '/fr/', title: "Construire une discipline qu'on tient vraiment.", primary: '/fr/journal/', secondary: '/fr/tools/' },
    ];

    for (const viewport of [{ width: 1440, height: 900 }, { width: 412, height: 915 }]) {
      await page.setViewportSize(viewport);
      for (const route of routes) {
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        const hero = page.locator('#hero');
        const title = hero.locator('h1.hero-title');
        const primary = hero.locator('.hero-btns .btn-primary');
        const secondary = hero.locator('.hero-textlink');

        await expect(page.locator('h1')).toHaveCount(1);
        await expect(title).toBeVisible();
        await expect(title).toHaveText(route.title);
        await expect(primary).toBeVisible();
        await expect(primary).toHaveAttribute('href', route.primary);
        await expect(secondary).toBeVisible();
        await expect(secondary).toHaveAttribute('href', route.secondary);

        const layout = await page.evaluate(() => {
          const heroElement = document.querySelector('#hero')!;
          const content = document.querySelector('#hero .hero-content')!;
          const proofLine = document.querySelector('#hero .hero-line')!;
          const firstGroup = document.querySelector('#hero .hero-line-group')!;
          const quizGroup = document.querySelector('#hero .hero-line-quiz')!;
          const heroBox = heroElement.getBoundingClientRect();
          const contentBox = content.getBoundingClientRect();
          const firstGroupBox = firstGroup.getBoundingClientRect();
          const quizGroupBox = quizGroup.getBoundingClientRect();
          return {
            noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
            contentInsideHero: contentBox.bottom <= heroBox.bottom + 1,
            proofAligned: Math.abs(firstGroupBox.left - quizGroupBox.left) < 1,
            separatorsHidden: [...document.querySelectorAll('#hero .hero-line-sep')]
              .every((separator) => getComputedStyle(separator).display === 'none'),
            proofDisplay: getComputedStyle(proofLine).display,
          };
        });
        expect(layout.noOverflow, `${route.path} at ${viewport.width}px`).toBeTruthy();
        expect(layout.contentInsideHero, `${route.path} at ${viewport.width}px`).toBeTruthy();
        if (viewport.width <= 768) {
          expect(layout.proofDisplay, `${route.path} mobile proof line`).toBe('grid');
          expect(layout.proofAligned, `${route.path} mobile proof alignment`).toBeTruthy();
          expect(layout.separatorsHidden, `${route.path} mobile separators`).toBeTruthy();
        }
      }
    }
  });

  test('legal pages describe the actual no-load consent behavior', async ({ request }) => {
    for (const path of ['/cookie-policy/', '/fr/cookie-policy/', '/privacy/', '/fr/privacy/']) {
      const res = await request.get(path);
      expect(res.ok(), path).toBeTruthy();
      const html = await res.text();
      expect(html, path).not.toMatch(/analytics runs in restricted mode|la mesure tourne en mode restreint/i);
      expect(html, path).toMatch(/not loaded|pas chargé/i);
      expect(html, path).toContain('first-party');
    }
  });

  test.describe('Consent and analytics runtime', () => {
    test('Accept enables analytics only, persists, and Reject revokes it', async ({ page }) => {
      const gaRequests: string[] = [];
      await page.route(/https:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//, (route) => {
        gaRequests.push(route.request().url());
        return route.abort();
      });

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const banner = page.locator('#mh-consent-banner');
      await expect(banner).toBeHidden();
      await page.waitForTimeout(1700);
      expect(gaRequests, 'GA4 must not load before consent').toEqual([]);
      expect((await consentLayer(page)).some((entry) => entry[0] === 'config' || entry[0] === 'js')).toBeFalsy();
      await page.evaluate(() => {
        (window as any).trackAffiliateClick('atomic-habits', 'Atomic Habits');
        (window as any).gtag('event', 'pre_consent_test');
      });
      expect((await consentLayer(page)).some((entry) => entry[0] === 'event' || entry[0] === 'book_affiliate_click')).toBeFalsy();

      await page.keyboard.press('Tab');
      await expect(banner).toBeVisible();
      await page.getByRole('button', { name: 'Accept', exact: true }).click();
      await expect(banner).toBeHidden();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mh-consent')!))).toEqual({
        v: 2,
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      await expect.poll(() => gaRequests.length).toBeGreaterThan(0);
      expect(latestConsentUpdate(await consentLayer(page))).toEqual({
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      expect((await consentLayer(page)).some((entry) => entry[0] === 'config')).toBeTruthy();
      await page.evaluate(() => (window as any).trackAffiliateClick('atomic-habits', 'Atomic Habits'));
      expect((await consentLayer(page)).some((entry) => entry[0] === 'event' && entry[1] === 'book_affiliate_click')).toBeTruthy();

      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(banner).toBeHidden();
      await expect.poll(() => gaRequests.length).toBeGreaterThan(1);
      await page.locator('.footer-manage-consent').click();
      await expect(banner).toBeVisible();
      await page.getByRole('button', { name: 'Reject', exact: true }).click();
      await expect(banner).toBeHidden();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mh-consent')!))).toEqual({
        v: 2,
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      expect(latestConsentUpdate(await consentLayer(page))).toEqual({
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });

      const requestsAfterReject = gaRequests.length;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(banner).toBeHidden();
      await page.waitForTimeout(500);
      expect(gaRequests).toHaveLength(requestsAfterReject);
    });

    test('Reject keeps all four signals denied and never loads GA4', async ({ page }) => {
      const gaRequests: string[] = [];
      await page.route(/https:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//, (route) => {
        gaRequests.push(route.request().url());
        return route.abort();
      });

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.keyboard.press('Tab');
      await page.getByRole('button', { name: 'Reject', exact: true }).click();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mh-consent')!))).toEqual({
        v: 2,
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      expect(latestConsentUpdate(await consentLayer(page))).toEqual({
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      await page.waitForTimeout(1700);
      expect(gaRequests).toEqual([]);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#mh-consent-banner')).toBeHidden();
      await page.waitForTimeout(500);
      expect(gaRequests).toEqual([]);
    });

    test('legacy granted value is discarded and an automatic CMP grant cannot opt in', async ({ page }) => {
      const gaRequests: string[] = [];
      await page.route(/https:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//, (route) => {
        gaRequests.push(route.request().url());
        return route.abort();
      });
      await page.addInitScript(() => localStorage.setItem('mh-consent', 'granted'));
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      expect(await page.evaluate(() => localStorage.getItem('mh-consent'))).toBeNull();
      await page.keyboard.press('Tab');
      await expect(page.locator('#mh-consent-banner')).toBeVisible();
      await page.evaluate(() => (window as any).__mhApplyCmp({
        analytics_storage: 'granted',
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
      }, false));
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mh-consent')!))).toEqual({
        v: 2,
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      await page.waitForTimeout(500);
      expect(gaRequests).toEqual([]);
    });
  });
});
