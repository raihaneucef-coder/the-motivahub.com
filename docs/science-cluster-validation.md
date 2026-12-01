# Validation consolidée du cluster scientifique

## Périmètre

Cette validation couvre les contenus du site qui ont fait l’objet d’une correction scientifique dans le lot local en cours :

- `nervous-system-reset-focus` ;
- `hydratation-performance` ;
- `fuel-before-willpower` ;
- `water-before-willpower` ;
- `the-morning-athlete` ;
- `two-minute-rule-guide` ;
- `two-minute-threshold` ;
- `regle-deux-minutes` ;
- `2-minute-rule-system` ;
- `comment-creer-des-habitudes` ;
- `regle-21-jours` ;
- `habit-stacking-made-simple` ;
- `habit-stacking-routine` ;
- outil `Habit Stacker` EN/FR.

Elle ne prétend pas valider l’ensemble des articles du site ni remplacer une nouvelle revue systématique de chaque domaine.

## Méthode

- Vérifier le claim avant correction : formulation source, population, protocole, taille d’échantillon, durée, mesure et limites.
- Distinguer les études primaires, les méta-analyses et les prises de position professionnelles.
- Ne pas transformer une association en causalité ni un résultat moyen en règle individuelle.
- Présenter les protocoles de 7, 28, 30 ou 90 jours comme des tests d’usage, pas comme des délais scientifiques de formation.
- Conserver les liens DOI, PubMed ou PMC dans le contenu visible et dans les traductions FR.
- Vérifier le rendu local EN/FR, les métadonnées, les clés de traduction et les liens internes ciblés.
- Exécuter les tests contre `dist` via `http://127.0.0.1:4321`, jamais contre le live pour valider des changements locaux.

## Corrections scientifiques consolidées

| Contenu | Problème vérifié | Correction éditoriale | Sources principales |
|---|---|---|---|
| `nervous-system-reset-focus` | Le stress était présenté comme une suppression du cortex préfrontal ; la respiration comme un reset rapide et universel. | Effets aigus du stress présentés avec variabilité ; respiration lente présentée comme une option, sans avantage démontré d’une expiration plus longue ; auto-test de 30 jours identifié comme observation personnelle. | Shields et al. (2016), `PMC5003767` ; Birdee et al. (2023), `PMC10395759`. |
| `hydratation-performance` | Seuil universel de 2 %, quota fixe de 500 ml et promesses de performance excessives. | Effets différenciés selon tâche, intensité, chaleur, durée et personne ; soif pour les efforts courts en conditions douces ; estimation de la transpiration pour les efforts longs ; risque d’hyponatrémie et individualisation. | Goulet (2013), PubMed `22763119` ; Wittbrodt & Millard-Stafford (2018), `29933347` ; Ganio et al. (2011), `21736786` ; NATA (2017), `PMC5634236` ; EFSA (2010), DOI `10.2903/j.efsa.2010.1459`. |
| `fuel-before-willpower` | La maîtrise de soi était assimilée à un réservoir de glucose épuisable. | Modèle d’ego depletion présenté comme non robuste après correction du biais de publication ; faim, fatigue et stress restent des facteurs contextuels sans expliquer mécaniquement toute baisse de volonté. | Carter & McCullough (2014), PubMed `25126083` ; Leidy et al. (2015), `25926512`. |
| `water-before-willpower` | La déshydratation était traitée comme la cause principale des échecs de volonté et des nuits sèches. | Perte liquidienne nocturne variable ; 500 ml non universel ; effets cognitifs étudiés chez de jeunes hommes en milieu chaud, avec limites de population et de durée. | Ganio et al. (2011), PubMed `21736786` ; Riebl & Davy (2013), `PMC4207053`. |
| `the-morning-athlete` | « Le matin est le meilleur moment » était généralisé. | Cohérence horaire présentée comme hypothèse d’adhésion chez des adultes en surpoids ou obésité, avec preuves limitées ; le principe reste de choisir un créneau protégé. | Schumacher et al. (2020), PubMed `32658039`. |
| `two-minute-rule-guide` | Élan automatique, porte permanente et production chiffrée non étayée. | Petite action présentée comme réduction de friction possible, pas garantie ; recherche sur les intentions d’implémentation distinguée des tests directs de la règle des deux minutes. | Gollwitzer & Sheeran (2006), DOI `10.1016/S0065-2601(06)38002-1` ; Sheeran et al. (2025), `10.1080/10463283.2024.2334563` ; Lally et al. (2010), `10.1002/ejsp.674` ; Singh et al. (2024), `PMC11641623` ; Wood & Neal (2007), `10.1037/0033-295X.114.4.843`. |
| `two-minute-threshold` | Le seuil de deux minutes était confondu avec la dose complète et la continuation inévitable. | Préparation, petite action et dose utile distinguées ; aucune donnée ne justifie un taux de continuation de 90 % ; effet Zeigarnik présenté avec ses limites. | Ghibellini & Meier (2025), DOI `10.1057/s41599-025-05000-w` ; méta-analyses sur les intentions d’implémentation et la formation des habitudes. |
| `regle-deux-minutes` | Promesses de momentum, production annuelle arbitraire et seuil neurologique supposé. | Deux minutes présentés comme choix pratique ; sept jours comme expérience ; continuité possible, jamais automatique ; projection annuelle recalculée sans promesse de résultat. | Gollwitzer & Sheeran (2006) ; Sheeran et al. (2025) ; Lally et al. (2010) ; Singh et al. (2024) ; Ghibellini & Meier (2025). |
| `2-minute-rule-system` | Système « complet » avec identité, environnement et récupération présentés comme garantis. | Composantes pratiques séparées des preuves ; corrélation habitude-identité présentée comme association ; règle « jamais manquer deux fois » présentée comme heuristique. | Wood & Neal (2007) ; Zhu et al. (2025), DOI `10.1111/aphw.70017` ; Lally et al. (2010) ; Singh et al. (2024) ; méta-analyses sur les intentions d’implémentation. |
| `comment-creer-des-habitudes` | Délais fixes, circuit renforcé chaque jour, environnement supérieur à la volonté et causalité de l’identité. | Variabilité interindividuelle et hétérogénéité conservées ; identité présentée comme association ; tests de 7 et 28 jours sans promesse d’automaticité. | Gollwitzer & Sheeran (2006) ; Sheeran et al. (2025) ; Lally et al. (2010) ; Singh et al. (2024) ; Zhu et al. (2025). |
| `regle-21-jours` | Opposition artificielle entre 21 et 66 jours. | 21 jours traités comme mythe ; 66 jours comme médiane modélisée, petite étude, automaticité auto-déclarée ; fourchette 18–254 jours et limites expliquées. | Lally et al. (2010), DOI `10.1002/ejsp.674` ; Singh et al. (2024), `PMC11641623` ; méta-analyses sur les intentions d’implémentation. |
| `habit-stacking-made-simple` | Méthode « la plus simple », signal obligatoire chaque jour, circuit neuronal automatique et attribution erronée des 94 tests à 1999. | Formulation « si… alors » pratique ; signal fiable ; deux minutes comme option ; attribution corrigée : 1999 pour la théorie, 2006 pour 94 tests, 2025 pour 642 tests et biais de publication. | Gollwitzer (1999), DOI `10.1037/0003-066X.54.7.493` ; Gollwitzer & Sheeran (2006) ; Sheeran et al. (2025). |
| `habit-stacking-routine` | Test personnel de 30 jours transformé en promesse et chaîne à protéger à tout prix. | Observation `n = 1` explicitement séparée des preuves ; revue souple de 28 jours ; reprise sans dramatisation ; limites des sources conservées. | Gollwitzer (1999) ; Gollwitzer & Sheeran (2006) ; Sheeran et al. (2025) ; Lally et al. (2010) ; Singh et al. (2024). |
| `Habit Stacker` | Formulaire et FAQ promettaient une automaticité et un protocole rigide. | Plan « si… alors », expérience de 28 jours, réinitialisation complète, FAQ visible et schéma `FAQPage` alignés. | Mêmes sources sur les intentions d’implémentation et la variabilité de la formation des habitudes. |

## Résultats d’exécution

### Build local

`npm run build` réussi :

- 487 pages générées ;
- 243 fichiers FR analysés, 0 journal ignoré, 243 réécrits ;
- 175 TOC remplies, 0 TOC vide supprimée, 1 445 identifiants de titres générés ;
- CSS minifié de 185,7 Ko à 137,0 Ko ;
- sitemap : 454 URLs ;
- IndexNow ignoré : build local, pas un déploiement de production.

### Tests Playwright contre `http://127.0.0.1:4321`

| Périmètre | Résultat |
|---|---|
| Régressions scientifiques ciblées, Chromium + Mobile Chrome | 22 réussis |
| Audit final EN/FR complet, Chromium + Mobile Chrome | 60 réussis |
| Lot Habit Stacking élargi, consentement et SSR/toggle FR | 16 réussis |

Les tests vérifient notamment :

- les affirmations interdites et les formulations de preuve attendues ;
- les clés FR requises, les titres/descriptions FR et les `wordCount` selon le périmètre de chaque régression ;
- les métadonnées Open Graph ;
- les épingles Pinterest EN/FR pour les articles concernés ;
- les liens internes ajoutés ou corrigés ;
- le fonctionnement du Habit Stacker ;
- le consentement analytics ;
- le SSR FR et le toggle EN.

Les JSON `articles-fr.json`, `dict-en.json`, `dict-fr.json`, `pins-queue-all.json`, `pins-content-oct2026.json` et `pinterest-batch-empty-boards-oct2026.json` sont parsés avec succès. `git diff --check` ne signale aucune erreur.

## Limites restantes

- Les PDF scientifiques ne sont pas encore tous régénérés et validés.
- Les PNG Pinterest ne sont pas régénérés à ce stade.
- Cette validation locale ne mesure ni le trafic live, ni le classement live, ni les Core Web Vitals terrain.
- Les DOI, identifiants PubMed et liens PMC ont été rapprochés des travaux cités ; cette passe ne remplace pas une surveillance bibliographique continue.
- La recherche concurrentielle/GitHub, l’audit des backlinks, le design global et le rapport SEO final restent ouverts.
- Aucun commit, push ou déploiement n’a été effectué.
