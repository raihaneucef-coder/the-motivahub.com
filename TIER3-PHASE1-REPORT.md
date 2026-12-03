# TIER 3 — Phase 1 : Rapport d'analyse (analyse seule)

Date : 2026-12-03  
Statut : livré — 0 fix, 0 edit de contenu, 0 deploy  
Sources : GSC LIVE 90j (fin 1er déc 2026), `dist/`, `git`, extraits SERP  
Re-pull suivant : **2026-12-16** (matching exact EN/FR séparé)

---

## 1. Décisions (inchangées)

| # | Sujet | Décision | Raison |
|---|--------|----------|--------|
| i | calculator title | **HOLD** | Intent = mismatch « exercice scolaire vs outil » (207/213i EN, 24i FR) ; propositions restent dans l'intent outil |
| ii | body-recomp | **RIEN** | Spike 23–30 nov terminé (p23.4 au 30 nov) ; retour requête = re-pull 16 déc |
| iii | 2-minute Option B | **HOLD** | ~50% faite (`1229c49`) ; reste titles/H1 |
| iv | batch CTR | **Aucun** | 8 865i, pas de segment large avec levier confirmé ; écart anormal 571i non résolu (voir §2) |

**Fourchette conditionnelle totale : +0 → +18 clicks / 90j**  
(body-recomp +0 · calc EN +0→10 · calc FR +0→5 · standard/disc-pun FR/goggins FR +1 chacun · about 0)  
Chaque ligne dépend de données strippées ou d'un intent non tranché — pas un chiffre unique.

---

## 2. Anomalie 571i (9 pages pos<15, 0c) — re-classement

Causes techniques **exclues** (canonical / robots / hreflang propres sur les 9).

| Classe | Pages | Impressions | Définition |
|--------|-------|-------------|------------|
| **A** | titres >60 corrigés | 227i | goggins EN 75ch, missed EN 73ch, disc-pun FR 79ch |
| **B** | meta seule | 64i | goggins FR |
| **C** | aucun champ SEO modifié | 280i | disc-pun EN 64, lire FR 46, cold-shower 62, books 58, journal 50 |

- Hypothèse **schema : INFIRMÉE** (contrôle `/topics/` : page saine = Org+WebSite seul = 3.30% ; books +Breadcrumb+ItemList = 0% ; journal +ItemList = 0%).
- **Fenêtre = versions antérieures aux mods** (mods 22 nov / 1er déc). Aucune donnée post-modification → cause non conclusive jusqu'au re-pull 16 déc.
- Recherche de cause : **ouverte, pas de fix en Phase 1**.

---

## 3. Demandes livrées

### 3.1 Demande 3 — textes exacts books / journal (EN+FR)

| Page | Title | Meta | H1 |
|------|-------|------|-----|
| `/books/` | 52ch — `19 Best Self-Development Books for 2026 — Motiva Hub` | 144ch | `A Curated Bookshelf for Real Progress.` (38ch) |
| `/fr/books/` | 48ch — **pas de « — Motiva Hub »** | 156ch | 47ch |
| `/journal/` | 52ch | 144ch | `The Journal` (11ch) |
| `/fr/journal/` | 55ch | 155ch | 10ch |

- `/books/` : intro 49ch, 66 liens (44 uniques), 24 items  
- `/fr/books/` : intro 65ch, 66 liens (43 uniques), items=0 (heuristique de détection FR ratée — limite d'extraction)  
- `/journal/` : intro = meta dupliquée (144ch), 283 liens (220 uniques), 217 items  
- `/fr/journal/` : intro 192ch  

### 3.2 Demande A — cohortes de publication (GSC LIVE 90j)

| Fenêtre | EN pages | EN impr | EN clicks | FR pages | FR impr | FR clicks |
|---------|----------|---------|-----------|----------|---------|-----------|
| avant-sep | 112 | 1 375 | 12 | 56 | 712 | 6 |
| sep | 15 | 1 023 | 11 | 14 | 307 | 2 |
| oct | 1 | 2 263 | 0 | 1 | 19 | 0 |
| nov | 4 | 62 | 0 | 0 | 0 | 0 |
| **TOTAL** | **132** | **4 723** | **23** | **71** | **1 038** | **8** |

- oct EN = body-recomposition (spike)  
- 147 articles **sans page GSC (0 impression)** : FR avant-sep 96, EN avant-sep 40, FR nov 5, FR sep 3, EN sep 2, EN nov 1  

### 3.3 Demande B — articles post-1er nov + sitemap

| Article | Pub | Impressions 90j | Canonical | Robots | Sitemap |
|---------|-----|-----------------|-----------|--------|---------|
| if-then-planning | 20 nov | **41i** | OK | index, follow | **OUI** |
| spaced-repetition | 20 nov | 10i | OK | index, follow | **OUI** |
| working-memory | 20 nov | 9i | OK | index, follow | **OUI** |
| borrowed-negativity | 24 nov | **0i** | OK | index, follow | **OUI** |
| strength-training | 24 nov | 2i | OK | index, follow | **OUI** |

- Seul **borrowed-negativity** est à 0 impression (5 jours de vie au 1er déc — sous le seuil de bruit, pas un signal).  
- **Défaut confirmé : 7 PDFs hors sitemap** (`dist/*.pdf` : habit-stack-kit, 30-days-discipline×2, body-recomposition×2, discipline-kitchen, home-athlete) — `sitemap-0.xml` = 454 `<loc>`, 0 `.pdf`. Robots.txt référence bien `sitemap-0.xml`.  
- 5 articles nov : **dans** le sitemap, canonicals propres → pas d'explication « hors sitemap » pour leur 0–41i.

### 3.4 Demande C — positions Window A → Nov

**Restée dûe.** Aucune donnée « Window A » localement (`FR-TOP30-PRIORITY-LIST.md` sans mention GSC_OLD/Window A). Export fourni ou re-pull **16 déc**.

---

## 4. Fact-checks Qwen (3/3 vérifiés en local)

| Claim Qwen | Verdict | Preuve |
|------------|---------|--------|
| Meditation-timer absent des données | **FAUX** / absent des **rapports** = VRAI | `pages.csv` : EN 21i/0c/p69.3, FR 6i/0c/p9.3 — sous seuils, jamais sorti |
| Règle <50i fausse pour contenu nouveau | **VÉRIFIÉ** | if-then publié 20 nov → 11 jours actifs → 41i/11j ≈ 3.7–4.1i/j ; règle masque le neuf |
| 178 pages à 0 impression | **VÉRIFIÉ** | 487 build − 309 CSV = 178 |

**Insight Qwen retenu :** les 6 rapports n'ont analysé que les pages **visibles** (≥1 impression), jamais les 178 invisibles → vrai chantier read-only.

---

## 5. Autres mesures structurantes

### 5.1 Contrôle `/topics/`
- title 47ch, meta 138ch, H1 `Eight subjects. One ascent.`, inbound 243  
- 1 query visible : `site:` 3i p8.3 ; `/fr/topics/` 13i/0c = bruit  
- « — » dans top30 = seuil ≥5i, pas 0 query  
- **Schema : page saine a MOINS de schema** (sens inverse de l'hypothèse initiale)

### 5.2 Arithmétique par page (pos_stripped déduit)
- disc-pun EN : visible p48 → strippées ≈ p9 (cas net)  
- goggins EN : même sens  
- cold-shower : sens **inverse**  
- 4 pages ≈ égal ; goggins FR : impossible (0 visible)  
- **Ne pas généraliser au site** — déduction, pas mesure

### 5.3 Tail du reste (hors top30)
- **270 pages**, 2 114i, moy 7.8i/page  
- **0 page ≥50i**, max 41i, médiane 5i, 198 <10i  
- « 45% du reste = bruit, pas de levier » → **ÉTABLI**

### 5.4 Cohortes / contenu neuf
- if-then-planning : 41i en 11 jours = preuve que le seuil 50i/90j est inadapté aux pages neuves  
- 178 pages 0 impression : analyse read-only possible (type, inbound, canonical, liens internes) sans fix

---

## 6. Limites assumées

- Mobile Google non capturable — pas d'extrapolation  
- Google SERP automatisé = reCAPTCHA  
- Queries strippées = inconnues ; `query_logged=false` pour 30/31 clusters  
- Pas de données post-deploy Tier 1/2 → re-pull **2026-12-16**  
- Extraction items `/fr/books/` = heuristique ratée (0 détecté)  
- Chrome AX/JS AppleScript instable en session — pas bloquant pour l'analyse (données locales)

---

## 7. Prochaines étapes (Phase suivante)

1. **Re-pull 16 déc** : body-recomp retour ? titles classe A ? calculator intent ? if-then ? borrowed-negativity ?  
2. Décision GO/HOLD sur : calculator (i), 2-minute reste (iii), eventuel batch sur classe A si post-mod confirmé  
3. Chantier optionnel (si GO) : analyse read-only des **178 pages invisibles**  
4. Defauts à corriger (si GO fix) : **7 PDFs hors sitemap** ; title `/fr/books/` sans suffixe de marque  
5. Demande C : export Window A ou mesures au re-pull  

---

*Fichier de session : `ANALYSIS-STATE.md` (état verrouillé décisions/data/file).  
CLAUDE.md reste untracked, jamais commiter.*
