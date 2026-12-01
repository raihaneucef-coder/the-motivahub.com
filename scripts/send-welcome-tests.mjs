/**
 * Envoi des modèles de bienvenue vers une boîte de test.
 * Usage : RESEND_API_KEY=re_xxx TEST_EMAIL=you@gmail.com node scripts/send-welcome-tests.mjs
 */
import { PDF_CATALOG, fill, getSequenceSteps, getTemplate } from '../src/data/welcomeEmails.js';

const KEY = process.env.RESEND_API_KEY;
const TO = process.env.TEST_EMAIL;
const FROM = process.env.RESEND_FROM || 'Motiva Hub <hello@the-motivahub.com>';
const FIRST_NAME = process.env.TEST_NAME || 'Youssef';

if (!KEY || !TO) {
  console.error('Variables RESEND_API_KEY ou TEST_EMAIL manquantes.');
  process.exit(1);
}

async function send(subject, html) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: TO, subject, html }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${response.status} ${JSON.stringify(data)}`);
  return data.id;
}

const plan = [];
for (const source of ['habit-stack-kit', '30-days-discipline', '30-days-discipline-fr']) {
  const pdf = PDF_CATALOG[source];
  plan.push({ source, stepKey: 'day0', pdf });
  for (const step of getSequenceSteps(source)) {
    plan.push({ source, stepKey: step.key, pdf });
  }
}
for (const source of ['discipline-kitchen', 'home-athlete']) {
  plan.push({ source, stepKey: 'day0', pdf: PDF_CATALOG[source] });
}

console.log(`\nEnvoi de ${plan.length} emails de test à ${TO} depuis ${FROM}\n`);
for (const { source, stepKey, pdf } of plan) {
  const template = getTemplate(source, stepKey);
  if (!template) {
    console.error(`  ERROR ${source} · ${stepKey} : modèle introuvable`);
    continue;
  }
  const subject = `[TEST · ${source} · ${stepKey}] ${template.subject(pdf)}`;
  try {
    const id = await send(subject, fill(template.html(), { firstName: FIRST_NAME, pdf }));
    console.log(`  OK ${subject} → ${id}`);
  } catch (error) {
    console.error(`  ERROR ${subject} → ${error.message}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 400));
}
console.log('\nTerminé.\n');
