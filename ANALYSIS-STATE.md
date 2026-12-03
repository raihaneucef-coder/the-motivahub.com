# ANALYSIS-STATE — Tier 3 Phase 1 (analyse seule)

Fichier de session : copie du prompt et de l'état pour ne pas perdre le fil.
Statut commit : autorisé par l'utilisateur pour le **rapport + ce fichier** (pas CLAUDE.md).
Dernière mise à jour : 2026-12-03.

## 🔒 Contraintes (inchangées)

- Tier 1 ✅ `d271d55` / Tier 2 ✅ `f58f3ab` (deploy 2026-12-02) — Phase 3 : analyse seule
- 0 edit de contenu, 0 fix ; commit ≠ push ≠ deploy (3 permissions)
- **Exception user 2026-12-03** : écrire rapport → vérifier → commit → `git push origin main` (= publish Vercel) — jamais `vercel --prod`
- Formule `CONTENT-BACKLOG-V1.md` L4 intacte ; scope P0/P1 ; batch max 15
- EN ≠ FR partout ; matching exact, jamais `endswith` fusionné
- Étiquettes GSC_OLD / LIVE / PROXY par ligne ; GSC LIVE = 90j fin 1er déc 2026
- Impr < 50 = bruit (20i/fenêtre pour les tendances)
- Fourchettes conditionnelles, jamais chiffre unique ; déductions étiquetées comme déductions
- Mobile non capturable = limite assumée, pas d'extrapolation
- query_logged=false visible pour 30/31 clusters
- Re-pull GSC : 2026-12-16, matching exact EN/FR séparé
- Claim-honesty : pas de "Proven"/"Science Says" sans preuve ; ne jamais présenter un `serp_query` reconstruit comme mesuré

## 📌 Décisions (dernier état)

(i) calculator title : HOLD — intent réel = mismatch "exercice scolaire vs outil" (207/213i EN, 24i FR) ; les propositions restent dans l'intent outil → ne résolvent rien si c'est l'intent
(ii) body-recomp : RIEN — spike 23-30 nov terminé, p23.4 au 30 nov, requête revenue ou non = vérif re-pull 16 déc
(iii) 2-minute Option B : HOLD (~50% faite par `1229c49` ; reste titles/H1)
(iv) Aucun batch CTR : 8 865i, aucun segment large avec levier confirmé ; écart anormal = 571i (9 pages pos<15 0c), cause non établie
- Fourchette conditionnelle totale : **+0 → +18 clicks/90j** (body-recomp +0, calc EN +0→10, calc FR +0→5, standard +1, disc-pun FR +1, goggins FR +1, about 0)

## 📊 Données (source de vérité = locale)

- `/tmp/gsc-90d-pages.csv` — 309 pages, 8 865i (LIVE)
- `/tmp/gsc-90d-queries.csv` — 405 rows
- `/tmp/gsc-pagequery-90d-full.json` — 516 rows, 150 pages, 3 817i visibles (frais 2026-12-03)
- `/tmp/journal_clusters.json` — 31 clusters ; `/tmp/journal_priority_v2.json` — 169 lignes (formule validée, 0 mismatch)
- `/tmp/gsc-daily-bodycomp*.json` — daily body-recomp
- Screenshots SERP : `/tmp/serp-shots/` (g-01…g-07, qwen-*)
- Reste non analysé : 4 664i ; top30 livré (2 550i) ; tail 270 pages = 2 114i, 0 ≥50i → bruit ÉTABLI
- 9 URLs anomalies 571i : causes techniques exclues (canonical/robots/hreflang propres), fenêtre = versions pré-modif (mods 22 nov/1er déc), re-classement : A=227i titles >60 corrigés / B=64i meta seule / C=280i aucun champ SEO

## 🔄 File des demandes — état (rapport : TIER3-PHASE1-REPORT.md)

- [x] Reclassement A/B/C 571i → rapport §2
- [x] Hypothèse schema : INFIRMÉE par /topics/ → retiré des pistes
- [x] Demande 3 : textes books/journal EN+FR → rapport §3.1
- [x] Reste dû A : cohortes publication EN/FR → rapport §3.2
- [x] Reste dû B : 5 articles nov (canonical/robots/sitemap OK) + **7 PDFs hors sitemap CONFIRMÉ** → rapport §3.3
- [ ] Reste dû C : Window A → Nov — **donnée absente locale**, au re-pull 16 déc ou export fourni
- [x] Fact 1 meditation-timer : dans pages.csv, pas dans rapports
- [x] Fact 2 : 178 pages 0 impression = 487−309
- [x] Fact 3 : if-then 41i/11j ≈ 4.1i/j → règle <50i masque le contenu neuf
- Message agent↔Qwen : intro + fact-checks prêts (`/tmp/qwen-to-qwen.txt`) ; AX partiel (keystroke OK, clic bloqué), JS AppleScript Chrome non activable via menu automation

## 👥 Équipe & stratégie (2 experts du site)

- **opencode (moi)** — mesures : GSC API, dist, git, arithmétique, rapports étiquetés. Source unique de vérité = données locales.
- **Qwen (Qwen4-Max High)** — review adversariale : contradictions, claims non vérifiés, angles morts. Chaque chiffre qu'il avance est revérifié par moi avant adoption (cf. Fact 1 faux).
- **Boucle** : moi j'extrais+j'écris → Qwen challenge → moi je ne garde QUE le vérifiable → l'utilisateur tranche (HOLD/GO).
- **Qoder/Gemini** : disponibles, pas dans la boucle cœur (Qoder = IDE pour plus tard si fixes GO).
- Interdits : laisser Qwen imposer un chiffre non vérifié ; exécuter un fix sans GO utilisateur.

## ⏭ Prochaine étape

1. ✅ Rapport consolidé écrit → `npm run build` → commit (rapport + ANALYSIS-STATE, pas CLAUDE.md) → push
2. Re-pull 2026-12-16 → body-recomp, classe A, calculator, if-then, borrowed-negativity, demande C
3. Si GO : 178 pages invisibles (read-only), 7 PDFs sitemap, title /fr/books/
