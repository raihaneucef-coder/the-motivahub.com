/**
 * Welcome-sequence email templates (single source of truth).
 * Used by:
 *   - api/pdf-subscribe.js  → sends Day 0 immediately on signup
 *   - api/welcome-sequence.js (cron) → sends Day 2/4/7/10 over time
 *
 * Placeholders: {{first_name}} {{pdf_title}} {{pdf_pages}} {{pdf_url}} {{unsubscribe_url}}
 */

const UNSUB = 'https://the-motivahub.com/unsubscribe';

function shell(title, headerTag, headerTitle, bodyRows, locale = 'en') {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${title}</title></head>
<body style="margin:0; padding:0; background:#f2f2f2; font-family:Georgia,serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f2; padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,0.06);">
<tr><td style="background:#111111; padding:28px 36px;">
  <p style="color:#f2f2f2; font-size:11px; letter-spacing:3px; text-transform:uppercase; margin:0; font-family:Arial,sans-serif;">${headerTag}</p>
  <h1 style="color:#f2f2f2; font-size:22px; margin:8px 0 0; font-weight:normal;">${headerTitle}</h1>
</td></tr>
<tr><td style="padding:36px;">
${bodyRows}
</td></tr>
<tr><td style="padding:20px 36px; border-top:1px solid #eee;">
  <p style="font-size:12px; color:#767676; margin:0; font-family:Arial,sans-serif;">
    <a href="${UNSUB}" style="color:#767676;">${locale === 'fr' ? 'Se désabonner' : 'Unsubscribe'}</a> · the-motivahub.com
  </p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

const P = 'font-size:15px; line-height:1.7; color:#333; margin:0 0 16px;';
const SIG = '<p style="font-size:15px; color:#333; margin:0;">— Youssef</p>';
const SIG_FR = '<p style="font-size:15px; color:#333; margin:0;">— Youssef</p>';

export const TEMPLATES = {
  day0: {
    // Catalog titles carry their own article ("The Habit Stack Kit"), which reads
    // wrong inside the subject ("Your The Habit Stack Kit is here"). Body keeps the
    // full title via {{pdf_title}}; only the subject drops the leading article.
    subject: (pdf) => `Your ${String(pdf.title).replace(/^The\s+/i, '')} is here`,
    html: () => shell('Welcome — Your PDF is Here', 'Motiva Hub · Field Guide', 'Your PDF is ready',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Here's your copy of <strong>{{pdf_title}}</strong>. It's a {{pdf_pages}}-page PDF — printable, no fluff, just the protocols that work.</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td align="center" style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:24px;">
    <p style="font-size:13px; color:#555555; margin:0 0 12px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:2px;">Download</p>
    <a href="{{pdf_url}}" style="display:inline-block; background:#111111; color:#ffffff; text-decoration:none; padding:14px 32px; border-radius:6px; font-size:15px; font-weight:bold;">Open the PDF →</a>
  </td></tr></table>
  <p style="${P}"><strong>One thing before you go:</strong> this works best when you actually print it (or open it on a tablet) and fill in the worksheets. Reading it once and forgetting it is what happened with the last 4 self-improvement books you bought.</p>
  <p style="${P}">Block 20 minutes today. Fill the first worksheet. That's the whole ask.</p>
  ${SIG}`),
  },
  disciplineDay0En: {
    subject: (pdf) => `Your ${pdf.title} workbook is here`,
    html: () => shell('Welcome — Your 30-Day Workbook', 'Motiva Hub · Practice Workbook', 'Your workbook is ready',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Here is your copy of <strong>{{pdf_title}}</strong>: a {{pdf_pages}}-page workbook with 30 adaptable daily practices, three weekly review days, a final decision page and clickable research sources.</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td align="center" style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:24px;">
    <p style="font-size:13px; color:#555555; margin:0 0 12px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:2px;">Download</p>
    <a href="{{pdf_url}}" style="display:inline-block; background:#111111; color:#ffffff; text-decoration:none; padding:14px 32px; border-radius:6px; font-size:15px; font-weight:bold;">Open the workbook →</a>
  </td></tr></table>
  <p style="${P}"><strong>Start with Day 1.</strong> Choose one behaviour, write down why it matters and define a version small enough to repeat on an ordinary day.</p>
  <p style="${P}">Thirty days is a review point, not a deadline. If you miss a day, note what got in the way and resume at the next sensible opportunity.</p>
  ${SIG}`),
  },
  disciplineDay0Fr: {
    subject: (pdf) => `Votre cahier ${pdf.title} est prêt`,
    html: () => shell('Bienvenue — Votre cahier de 30 jours', 'Motiva Hub · Cahier de pratique', 'Votre cahier est prêt',
      `<p style="${P}">{{salutation}},</p>
  <p style="${P}">Voici votre exemplaire de <strong>{{pdf_title}}</strong> : un cahier de {{pdf_pages}} pages avec 30 pratiques quotidiennes adaptables, trois jours de bilan hebdomadaire, une page de décision finale et des sources scientifiques cliquables.</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td align="center" style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:24px;">
    <p style="font-size:13px; color:#555555; margin:0 0 12px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:2px;">Téléchargement</p>
    <a href="{{pdf_url}}" style="display:inline-block; background:#111111; color:#ffffff; text-decoration:none; padding:14px 32px; border-radius:6px; font-size:15px; font-weight:bold;">Ouvrir le cahier →</a>
  </td></tr></table>
  <p style="${P}"><strong>Commencez au jour 1.</strong> Choisissez un comportement, notez pourquoi il compte et définissez une version assez petite pour être répétée lors d’une journée ordinaire.</p>
  <p style="${P}">Trente jours sont un point de bilan, pas une échéance. Si vous manquez un jour, notez ce qui a bloqué et reprenez à la prochaine occasion raisonnable.</p>
  ${SIG_FR}`, 'fr'),
  },
  day2: {
    subject: () => 'Did you fill page 4?',
    html: () => shell('Day 2 · The One Thing', 'Day 2 · The One Thing', 'Did you fill page 4?',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">I ask because most people download a PDF, skim it, feel productive for about 90 seconds, and never open it again. I've done it myself. It's the most common failure pattern in self-improvement.</p>
  <p style="${P}"><strong>The fix is stupidly simple:</strong> the worksheet takes 8 minutes. You write down one existing habit (your "anchor") and one new tiny behavior you'll stack on top of it. That's it. That's the whole system.</p>
  <div style="background:#f7f7f7; border-left:4px solid #111111; padding:16px 20px; margin:20px 0;">
    <p style="font-size:14px; color:#555555; margin:0; font-style:italic;">"After I [ANCHOR], I will [NEW HABIT] for [2 minutes or less]."</p>
  </div>
  <p style="${P}">If you've already done it — great. In two days I'll send you the one thing that separates people who maintain habits from people who white-knuckle for two weeks and quit.</p>
  ${SIG}`),
  },
  day4: {
    subject: () => 'The 20-second rule that changed everything',
    html: () => shell('Day 4 · Environment', 'Day 4 · Environment', 'The 20-second rule that changed everything',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Here's what separates people who keep habits from people who lose them: <strong>friction</strong>.</p>
  <p style="${P}">Not motivation. Not discipline. The number of seconds between "I should do this" and actually doing it. If your guitar is in the closet → you don't play. If your running shoes are under the bed → you don't run. If your phone is face-up on your desk → you lose 40 minutes.</p>
  <div style="background:#f7f7f7; border-left:4px solid #111111; padding:16px 20px; margin:20px 0;">
    <p style="font-size:14px; color:#555555; margin:0;"><strong>Try today:</strong> pick one good habit and reduce its activation to under 20 seconds. Pick one bad habit and add 20 seconds of friction. That's the entire intervention.</p>
  </div>
  <p style="${P}">Soon: the book that made this click for me (and why I recommend a specific edition).</p>
  ${SIG}`),
  },
  day7: {
    subject: () => 'The one book I actually re-read every year',
    html: () => shell('Day 7 · The Book', 'Day 7 · The Book', 'The one book I actually re-read every year',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">I've read about 40 self-improvement books. Most are one good idea padded to 250 pages. But one I go back to every January:</p>
  <div style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:24px; margin:20px 0; text-align:center;">
    <p style="font-size:12px; color:#555555; margin:0 0 8px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:2px;">Recommendation</p>
    <h3 style="font-size:20px; color:#1a1a1a; margin:0 0 8px;">Atomic Habits — James Clear</h3>
    <p style="font-size:14px; color:#666; margin:0 0 16px;">The book that turned "habit stacking" from a psychology paper into a system you can use today.</p>
    <a href="https://www.amazon.fr/dp/1847941834?tag=motivahub-21&utm_source=email&utm_medium=welcome-sequence&utm_campaign=day7-book" style="display:inline-block; background:#111111; color:#ffffff; text-decoration:none; padding:12px 28px; border-radius:6px; font-size:14px;">View on Amazon →</a>
  </div>
  <p style="${P}"><em>Full transparency: this is an affiliate link. If you buy through it, we earn a small commission at no cost to you. We only recommend what we actually use. More on our <a href="https://the-motivahub.com/affiliate-disclosure/" style="color:#555555;">disclosure page</a>.</em></p>
  <p style="${P}">Next (last email in this sequence): two free tools to track the habit you built, and one more guide you might want.</p>
  ${SIG}`),
  },
  day10: {
    subject: () => 'Two free tools + one more guide',
    html: () => shell('Day 10 · What\'s Next', 'Day 10 · What\'s Next', 'Two free tools + one more guide',
      `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Last email in this short series. You've got the PDF, you've (hopefully) filled the worksheet, and you've rearranged at least one corner of your environment. That's more than most people do with a free download.</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr>
    <td width="48%" style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:16px;">
      <p style="font-size:13px; color:#555555; margin:0 0 6px; font-weight:bold;">Habit Tracker</p>
      <p style="font-size:12px; color:#666; margin:0 0 10px;">Track your streak, week by week. No app, no signup.</p>
      <a href="https://the-motivahub.com/tracker/" style="font-size:13px; color:#111111; text-decoration:underline;">Open →</a>
    </td><td width="4%"></td>
    <td width="48%" style="background:#f7f7f7; border:1px solid #e4e4e4; border-radius:8px; padding:16px;">
      <p style="font-size:13px; color:#555555; margin:0 0 6px; font-weight:bold;">Habit Stacker Tool</p>
      <p style="font-size:12px; color:#666; margin:0 0 10px;">Build your stack formula interactively.</p>
      <a href="https://the-motivahub.com/tools/habit-stacker/" style="font-size:13px; color:#111111; text-decoration:underline;">Open →</a>
    </td>
  </tr></table>
  <div style="background:#111111; border-radius:8px; padding:20px 24px; margin:16px 0 24px; text-align:center;">
    <p style="font-size:12px; color:#f2f2f2; margin:0 0 6px; font-family:Arial,sans-serif; text-transform:uppercase; letter-spacing:2px;">Free · 10 pages</p>
    <p style="font-size:18px; color:#f2f2f2; margin:0 0 12px;">The Home Athlete Blueprint</p>
    <a href="https://the-motivahub.com/guides/home-athlete/" style="display:inline-block; background:#111111; color:#ffffff; text-decoration:none; padding:10px 24px; border-radius:6px; font-size:14px; font-weight:bold;">Get the PDF →</a>
  </div>
  <p style="${P}">After this, you'll hear from me once a week (the newsletter). One essay, one book, one practice. No courses, no sales funnels. If it's not useful, the unsubscribe link is in every email.</p>
  ${SIG}`),
  },
};

// Steps the cron is responsible for (Day 0 is sent immediately by pdf-subscribe).
export const SEQUENCE_STEPS = [
  { key: 'day2', afterDays: 2 },
  { key: 'day4', afterDays: 4 },
  { key: 'day7', afterDays: 7 },
  { key: 'day10', afterDays: 10 },
];

export function fill(html, { firstName = '', pdf = {} } = {}) {
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const safeName = escapeHtml(firstName || '');
  return html
    .replaceAll('{{first_name}}', safeName || 'there')
    .replaceAll('{{salutation}}', safeName ? `Bonjour ${safeName}` : 'Bonjour')
    .replaceAll('{{pdf_title}}', escapeHtml(pdf.title || 'your guide'))
    .replaceAll('{{pdf_pages}}', String(pdf.pages || ''))
    .replaceAll('{{pdf_url}}', escapeHtml(pdf.url || 'https://the-motivahub.com/guides/'));
}

// PDF catalog shared by both endpoints.
export const PDF_CATALOG = {
  '30-days-discipline': { title: '30 Days of Discipline', pages: 34, url: 'https://the-motivahub.com/30-days-discipline.pdf', locale: 'en' },
  '30-days-discipline-fr': { title: '30 Jours de Discipline', pages: 34, url: 'https://the-motivahub.com/30-days-discipline-fr.pdf', locale: 'fr' },
  'habit-stack-kit': { title: 'The Habit Stack Kit', pages: 14, url: 'https://the-motivahub.com/habit-stack-kit.pdf', locale: 'en' },
  'discipline-kitchen': { title: 'The Discipline Kitchen', pages: 12, url: 'https://the-motivahub.com/discipline-kitchen.pdf', locale: 'en' },
  'home-athlete': { title: 'The Home Athlete Blueprint', pages: 10, url: 'https://the-motivahub.com/home-athlete.pdf', locale: 'en' },
};

export const DISCIPLINE_SEQUENCE_STEPS = [
  { key: 'disciplineDay2', afterDays: 2 },
  { key: 'disciplineDay4', afterDays: 4 },
  { key: 'disciplineDay7', afterDays: 7 },
  { key: 'disciplineDay10', afterDays: 10 },
];

export const DISCIPLINE_TEMPLATES = {
  en: {
    disciplineDay2: {
      subject: () => 'Start with one cue, not a perfect streak',
      html: () => shell('Day 2 · Name the Cue', 'Day 2 · Name the Cue', 'Start with one cue',
        `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Open Day 2 of the workbook and notice when your chosen action happens — or where you usually get stuck. A place, a time, an emotion or an existing routine can all serve as a cue.</p>
  <p style="${P}">Then complete one sentence: <strong>“If [cue], then I will [small action] at [place].”</strong> Add a backup cue for days when the first one is unavailable.</p>
  <p style="${P}">You are gathering information, not proving willpower. A specific plan is a support, not a guarantee.</p>
  ${SIG}`),
    },
    disciplineDay4: {
      subject: () => 'Make the next action easier to start',
      html: () => shell('Day 4 · Reduce Friction', 'Day 4 · Reduce Friction', 'Make starting easier',
        `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">If an action feels disproportionately hard, look for a practical obstacle before assuming you need more discipline. Prepare the object, clear one surface, close one app or shorten the first step.</p>
  <p style="${P}"><strong>Today’s experiment:</strong> make one reversible change that reduces the effort between noticing the cue and beginning.</p>
  <p style="${P}">Keep the change small enough to test. If it does not help, revise it rather than judging yourself.</p>
  ${SIG}`),
    },
    disciplineDay7: {
      subject: () => 'What habit research does — and does not — promise',
      html: () => shell('Day 7 · Evidence With Limits', 'Day 7 · Evidence With Limits', 'Thirty days is not a deadline',
        `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">A 2024 systematic review included 20 studies and 2,601 participants. Time to automaticity varied widely, and 11 studies had a high risk of bias. Thirty days cannot be treated as a universal deadline.</p>
  <p style="${P}">In one real-world study of 96 volunteers, the median time to reach 95% of a modelled automaticity asymptote was 66 days, with a range of 18 to 254 days. That is context, not a prediction for every habit.</p>
  <p style="${P}">Use this week’s review to decide what to keep, what to adjust and what to stop.</p>
  ${SIG}`),
    },
    disciplineDay10: {
      subject: () => 'Keep, revise or stop',
      html: () => shell('Day 10 · Choose What Continues', 'Day 10 · Choose What Continues', 'Make one next decision',
        `<p style="${P}">Hi {{first_name}},</p>
  <p style="${P}">Completion is not the outcome. A routine you can use is. Review the final page of the workbook and choose one practice to keep unchanged, revise or stop.</p>
  <p style="${P}">If a practice created friction, fatigue or pressure, changing it is useful information. You can also return to the <a href="https://the-motivahub.com/30-days-discipline/" style="color:#555555;">full online program</a> or use the <a href="https://the-motivahub.com/tools/habit-stacker/" style="color:#555555;">Habit Stacker</a> for the next experiment.</p>
  <p style="${P}">There is no identity to prove. There is only the next useful action.</p>
  ${SIG}`),
    },
  },
  fr: {
    disciplineDay2: {
      subject: () => 'Commencez par un déclencheur, pas par une série parfaite',
      html: () => shell('Jour 2 · Nommez le déclencheur', 'Jour 2 · Nommez le déclencheur', 'Commencez par un déclencheur',
        `<p style="${P}">{{salutation}},</p>
  <p style="${P}">Ouvrez le jour 2 du cahier et observez quand votre action se produit, ou l’endroit où vous bloquez habituellement. Un lieu, un moment, une émotion ou une routine existante peuvent servir de déclencheur.</p>
  <p style="${P}">Complétez ensuite une phrase : <strong>« Si [déclencheur], alors je ferai [petite action] à [lieu]. »</strong> Ajoutez un déclencheur de secours pour les jours où le premier n’est pas disponible.</p>
  <p style="${P}">Vous recueillez des informations, vous ne prouvez pas votre volonté. Un plan précis aide, mais ne garantit rien.</p>
  ${SIG_FR}`, 'fr'),
    },
    disciplineDay4: {
      subject: () => 'Rendez la prochaine action plus facile à commencer',
      html: () => shell('Jour 4 · Réduisez la friction', 'Jour 4 · Réduisez la friction', 'Facilitez le démarrage',
        `<p style="${P}">{{salutation}},</p>
  <p style="${P}">Si une action semble disproportionnellement difficile, cherchez un obstacle pratique avant de conclure qu’il faut plus de discipline. Préparez l’objet, dégagez une surface, fermez une application ou réduisez le premier pas.</p>
  <p style="${P}"><strong>Expérience du jour :</strong> faites un changement réversible qui réduit l’effort entre le déclencheur et le début de l’action.</p>
  <p style="${P}">Gardez le changement assez petit pour le tester. S’il n’aide pas, ajustez-le plutôt que de vous juger.</p>
  ${SIG_FR}`, 'fr'),
    },
    disciplineDay7: {
      subject: () => 'Ce que la recherche sur les habitudes promet — et ne promet pas',
      html: () => shell('Jour 7 · Des preuves avec leurs limites', 'Jour 7 · Des preuves avec leurs limites', 'Trente jours ne sont pas une échéance',
        `<p style="${P}">{{salutation}},</p>
  <p style="${P}">Une revue systématique de 2024 a inclus 20 études et 2 601 participants. Le temps d’automaticité variait beaucoup, et 11 études présentaient un risque élevé de biais. Trente jours ne peuvent donc pas être un délai universel.</p>
  <p style="${P}">Dans une étude en conditions réelles menée auprès de 96 volontaires, le temps médian pour atteindre 95 % d’une asymptote d’automaticité modélisée était de 66 jours, avec une plage de 18 à 254 jours. C’est un contexte, pas une prédiction pour toutes les habitudes.</p>
  <p style="${P}">Utilisez le bilan de la semaine pour décider ce qu’il faut garder, ajuster ou arrêter.</p>
  ${SIG_FR}`, 'fr'),
    },
    disciplineDay10: {
      subject: () => 'Gardez, ajustez ou arrêtez',
      html: () => shell('Jour 10 · Choisissez ce qui continue', 'Jour 10 · Choisissez ce qui continue', 'Prenez une décision pour la suite',
        `<p style="${P}">{{salutation}},</p>
  <p style="${P}">Terminer n’est pas le résultat. Une routine utilisable l’est. Relisez la page finale du cahier et choisissez une pratique à garder inchangée, à modifier ou à arrêter.</p>
  <p style="${P}">Si une pratique a créé de la friction, de la fatigue ou de la pression, la changer est une information utile. Vous pouvez aussi revenir au <a href="https://the-motivahub.com/fr/30-days-discipline/" style="color:#555555;">programme complet en ligne</a> ou utiliser le <a href="https://the-motivahub.com/fr/tools/habit-stacker/" style="color:#555555;">Générateur d’habitudes</a> pour la prochaine expérience.</p>
  <p style="${P}">Il n’y a aucune identité à prouver. Il n’y a que la prochaine action utile.</p>
  ${SIG_FR}`, 'fr'),
    },
  },
};

const SEQUENCE_BY_SOURCE = {
  'habit-stack-kit': SEQUENCE_STEPS,
  '30-days-discipline': DISCIPLINE_SEQUENCE_STEPS,
  '30-days-discipline-fr': DISCIPLINE_SEQUENCE_STEPS,
};

export function getSequenceSteps(source) {
  return SEQUENCE_BY_SOURCE[source] || [];
}

export function getTemplate(source, stepKey) {
  if (source === '30-days-discipline') {
    if (stepKey === 'day0') return TEMPLATES.disciplineDay0En;
    return DISCIPLINE_TEMPLATES.en[stepKey] || null;
  }
  if (source === '30-days-discipline-fr') {
    if (stepKey === 'day0') return TEMPLATES.disciplineDay0Fr;
    return DISCIPLINE_TEMPLATES.fr[stepKey] || null;
  }
  if (stepKey === 'day0') return TEMPLATES.day0;
  if (source === 'habit-stack-kit') return TEMPLATES[stepKey] || null;
  return null;
}
