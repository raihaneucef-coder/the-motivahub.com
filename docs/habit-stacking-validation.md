# Validation du lot Habit Stacking

## Périmètre

- Articles `habit-stacking-routine` et `habit-stacking-made-simple` EN/FR.
- Outil `Habit Stacker` EN/FR.
- Dictionnaires de traduction associés.
- Spécifications Pinterest actives et ancien plan de génération.
- Bandeau de consentement partagé, après découverte d’un défaut de premier tap mobile.
- Régressions Playwright ciblées.

## Corrections vérifiées

### Article et traduction

- Article EN réécrit : 1 307 mots selon le compteur du projet, 31 clés de corps séquentielles (`p2` à `p32`).
- Les 31 clés FR existent, sont uniques et correspondent au contenu anglais.
- Titre et description FR sont alignés sur le frontmatter.
- Sept anciennes clés FR (`p35` à `p41`) supprimées ; elles contenaient encore les promesses neurales, le délai fixe et les conclusions non étayées.
- Le test personnel de 30 jours est présenté comme une observation `n = 1`, pas comme une preuve causale.
- Les sources primaires et méta-analyses sont distinguées :
  - Gollwitzer (1999), DOI `10.1037/0003-066X.54.7.493` ;
  - Gollwitzer & Sheeran (2006), DOI `10.1016/S0065-2601(06)38002-1` ;
  - Sheeran, Listrom & Gollwitzer (2025), DOI `10.1080/10463283.2024.2334563` ;
  - Lally et al. (2010), DOI `10.1002/ejsp.674` ;
  - Singh et al. (2024), `PMC11641623`.
- La règle « ne jamais manquer deux fois » est présentée comme une heuristique de reprise, pas comme un seuil scientifique.
- Le plan de 28 jours est présenté comme une période d’expérience et de revue, pas comme une preuve d’automaticité.

### Article complémentaire `habit-stacking-made-simple`

- Article EN réécrit : 510 mots selon le compteur du projet, 18 clés de corps uniques.
- Les 18 clés FR existent et sont uniques ; avec le titre et la description, le bloc FR contient exactement 20 clés.
- Anciennes clés FR `p1`, `p14`, `p15` supprimées ; aucune clé manquante ou supplémentaire.
- Suppression des formulations présentant l’empilement comme la méthode la plus simple, le signal comme obligatoire chaque jour ou l’élan comme automatique.
- Distinction explicite entre l’article de Gollwitzer (1999), la méta-analyse de 2006 portant sur 94 tests et celle de 2025 portant sur 642 tests, avec correction du biais de publication.
- « Deux minutes » est présenté comme une option pratique, pas comme un seuil scientifique.
- Le test de sept jours est présenté comme une période d’observation, pas comme un délai de formation.
- Divulgation affiliée inutile supprimée.
- Liens internes EN/FR recentrés sur le guide complet, le Habit Stacker et le protocole du jour manqué ; les trois cibles répondent en local.
- SVG corrigé : les mentions `≤ 2` sous les maillons ont été supprimées.
- Épingles Pinterest EN/FR synchronisées : titres de 52 et 55 caractères, descriptions de 207 et 212 caractères, priorités `105.1` et `104.6`, images sources présentes.

### Outil Habit Stacker

- Métadonnées EN/FR alignées sur un plan « si… alors » et une expérience souple de 28 jours.
- Dictionnaires EN/FR synchronisés : 30 clés `hs*` dans chaque langue.
- FAQ visible et schéma `FAQPage` alignés mot pour mot.
- `applicationCategory` corrigé en `LifestyleApplication`.
- Auteur du schéma FR aligné sur l’entité Person canonique.
- Breadcrumb FR traduit.
- Réinitialisation complète du formulaire : sélection, champs personnalisés et résultat.
- Liens internes EN/FR vers l’article corrigé.

### Consentement

Défaut reproduit sur Mobile Chrome : le bandeau s’affichait sur `pointerdown`, entre l’enfoncement et le relâchement du premier tap. Il recouvrait la cible et le clic était perdu.

Correctif : `show()` est différé avec `setTimeout(show, 0)` afin que le clic initial se termine avant l’affichage du bandeau. Le choix explicite Accept/Reject reste inchangé.

### Pinterest

- Épingle EN active réécrite dans `docs/pins-content-oct2026.json`.
- Jumeau FR ajouté.
- Ancien plan `docs/pinterest-batch-empty-boards-oct2026.json` et valeurs codées en dur du générateur corrigés.
- Longueurs validées : titre EN 50 caractères, description EN 199 ; titre FR 56, description FR 247.
- Images sources présentes.
- Aucun doublon ajouté dans `docs/pins-queue-all.json` : l’article est déjà suivi dans le lot actif.
- Aucun PNG Pinterest régénéré à ce stade.

## Preuves d’exécution

### Build local

`npm run build` réussi :

- 487 pages générées ;
- 243 pages FR analysées, 0 journal ignoré, 243 réécrites ;
- 175 TOC remplies, 0 TOC vide supprimée, 1 445 identifiants de titres générés ;
- CSS minifié de 185,7 Ko à 137,0 Ko ;
- sitemap : 454 URLs ;
- IndexNow ignoré : build local, pas un déploiement de production.

### Tests Playwright contre `http://127.0.0.1:4321`

| Lot | Résultat |
|---|---|
| `habit stack` (deux articles + outil, Chromium + Mobile Chrome) | 6 réussis |
| `Consent and analytics runtime` (Chromium + Mobile Chrome) | 6 réussis |
| SSR/toggle FR du Habit Stacker (Chromium + Mobile Chrome) | 4 réussis |
| **Total** | **16 réussis** |

Première exécution du lot étendu : 14 tests réussis, 2 échecs. Les deux échecs provenaient d’une regex de régression trop large qui traversait la fin de phrase et confondait 1999 avec la méta-analyse de 2006. La regex a été limitée à une seule phrase, sans modifier le contenu ; les 16 tests passent après relance.

Validations statiques :

- JSON `articles-fr.json`, `dict-en.json`, `dict-fr.json` parsés avec succès ;
- 33 clés FR pour `habit-stacking-routine` : titre, description et 31 clés de corps ;
- aucune clé obsolète `p33` à `p41` pour `habit-stacking-routine` ;
- 20 clés FR pour `habit-stacking-made-simple` : titre, description et 18 clés de corps ;
- aucune clé obsolète `p1`, `p14` ou `p15` pour `habit-stacking-made-simple` ;
- JSON des épingles, traductions et dictionnaires parsés avec succès ;
- `git diff --check` sans erreur.

## Limites et suite

- Les deux articles et l’outil sont validés contre le build local ; ils ne sont pas déployés.
- Les PNG Pinterest du lot restent à régénérer avant publication.
- La validation scientifique du cluster complet, les PDF et le rapport scientifique global restent ouverts.
- La recherche concurrentielle/GitHub et l’audit des backlinks restent également ouverts.
- Aucun commit, push ou déploiement n’a été effectué.
