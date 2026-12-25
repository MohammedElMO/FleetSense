# FleetSense AI — Annexe scientifique du 15 décembre 2026

## État de l’art ciblé et choix des données

Cette revue ciblée couvre le marché marocain de l’occasion et le choix de flotte sous incertitude. Elle ne prétend pas couvrir toute la littérature.

- [Tabarnoust et al., Data in Brief, 2025](https://doi.org/10.1016/j.dib.2025.112087) documentent MUCars-2024. Nous retenons cette source marocaine et les annonces Avito 2025 et 2026 pour la diversité locale des véhicules. Les prix affichés ne prouvent ni le prix de transaction ni la trajectoire future d’une voiture.
- [Oliveira, Carravilla et Oliveira, Omega, 2017](https://doi.org/10.1016/j.omega.2016.08.011) étudient les liens entre gestion de flotte et gestion des revenus. Nous évaluons l’effet du choix des modèles sur le bénéfice et le rendement sous contrainte de capital.
- [Oliveira et al., European Journal of Operational Research, 2019](https://doi.org/10.1016/j.ejor.2019.01.015) modélisent conjointement capacité et prix avec demande incertaine et sensible au tarif. FleetSense fixe le tarif central avant de déterminer les quantités. L’effet d’un changement de tarif sur la demande et la concurrence entre voitures restent à modéliser.
- [Turo](https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info) apporte la diversité des modèles mais provient des États-Unis. [TipCar](https://tipcar.ma/presse) fournit une médiane par ville pour cinq marchés marocains. Seules 6 configurations sur 30 correspondent au modèle tarifaire. Les 24 autres utilisent la médiane. Le trafic aérien et les trajets de Turin servent aux analyses de saisonnalité séparées. Ils ne valident pas le nombre de jours loués.
- [HCP, IPC mensuel](https://data.gov.ma/data/fr/dataset/data_i4166) fournit 318 304 valeurs d’indice, dont 10 904 liées à l’automobile. Les niveaux initiaux des dépenses demeurent des hypothèses. Ces indices mesurent des variations de prix et ne donnent pas des factures individuelles.

## Tâche 1 — Comparaison des prix de revente

Le [rapport de revente](feature-1-resale.md) distingue deux corpus. Sur MUCars seul, CatBoost présente la plus faible erreur absolue moyenne, soit 22 497 MAD. Sur les 87 542 annonces fusionnées, la comparaison v2 utilise 61 279 lignes d’apprentissage, 13 131 de calibration et 13 132 de test.

| Modèle v2 | Erreur absolue moyenne sur test en MAD |
|---|---:|
| Médiane hiérarchique | 28 322 |
| Ridge | 30 214 |
| Forêt aléatoire | 26 679 |
| LightGBM | 25 815 |
| CatBoost | 26 049 |

LightGBM minimise cette métrique, mais CatBoost obtient une erreur moindre en validation groupée par modèle automobile. Ces résultats sont ceux du rapport historique. Le [fichier de comparaison de la version distribuée](../../release/models/resale/runs/20261213T234656Z-nogit/comparison.json) ne contient que LightGBM et donne 28 360 MAD sur test. Il faut reproduire la comparaison à découpage et paramètres identiques avant d’attribuer 25 815 MAD au modèle distribué. Aucune nouvelle formation des modèles n’a été effectuée pour cette synthèse.

## Tâche 2 — Protocole de sélection

Le [script](benchmark_fleet.py) appelle le solveur du projet et récupère les mêmes scénarios pour les stratégies de référence. À la racine du dépôt, avec l’image Docker de l’API déjà construite, exécuter sous PowerShell :

```powershell
docker run --rm --network none -e FLEETSENSE_SNAPSHOT=/app/snapshot -e OPENBLAS_NUM_THREADS=1 -v "$((Resolve-Path release/models).Path):/app/snapshot:ro" -v "$((Resolve-Path docs/reports/benchmark_fleet.py).Path):/app/benchmark.py:ro" fleetsense-ml-api python /app/benchmark.py
```

Casablanca, horizon d’un an, sept unités au maximum, trois par configuration, rendement minimal de flotte de 15 %. Chaque unité supporte 11 000 MAD de frais fixes, 4 000 MAD de base d’entretien, zéro coût variable additionnel et jusqu’à 6 000 MAD d’imprévus. Les jours loués suivent une loi triangulaire de paramètres 150, 240 et 300. Le tarif varie de 75 à 125 % du tarif central. La graine 2026 aligne les 10 000 tirages. Les trois stratégies gloutonnes ajoutent les voitures dans leur ordre de priorité en vérifiant les contraintes après chaque ajout. Le MILP maximise le bénéfice moyen ou un score composé de 75 % de ce bénéfice et 25 % de la moyenne des 500 scénarios les plus défavorables par modèle.

### Bénéfices annuels moyens simulés avant impôt, en MAD

| Budget | Moins cher | Rendement | Bénéfice unitaire | MILP | MILP prudent |
|---:|---:|---:|---:|---:|---:|
| 500 000 | 216 949 | 252 100 | 222 926 | 254 219 | 254 219 |
| 1 000 000 | 321 264 | 435 410 | 350 988 | 476 319 | 476 319 |
| 2 000 000 | 321 264 | 435 410 | 541 649 | 541 649 | 541 649 |
| 5 000 000 | 321 264 | 435 410 | 541 649 | 541 649 | 541 649 |

Les deux variantes MILP donnent les mêmes bénéfices sur ces quatre budgets avec le catalogue complet. Aucun avantage de la pondération du risque n’est démontré ici. Les stratégies utilisent les mêmes scénarios pour sélectionner et évaluer les choix. Ce test interne n’établit pas la supériorité en conditions réelles.

### Sensibilité et portée

À un million de MAD, le catalogue complet retient trois Logan 2019, trois Dokker 2019 et un Evoque 2018. La perte annuelle calculée est respectivement de 0, 280 et 42 822 MAD par unité. Les deux premières valeurs sont particulièrement optimistes. Le tarif médian et ces faibles pertes expliquent en partie le résultat.

Avec les six configurations tarifaires correspondantes uniquement, la sélection devient trois Evoque et une Fiesta, pour 313 705 MAD de bénéfice simulé. Les classements par rendement et bénéfice unitaire égalent alors le MILP. Sur le catalogue complet, après réoptimisation, un plancher expérimental de dépréciation de 10 % donne 411 159 MAD, une durée centrale de 180 jours donne 309 387 MAD et leur combinaison donne 244 227 MAD. Ce plancher est un scénario de sensibilité, sans prétention empirique.

Les [40 comparaisons et trois tests de sensibilité](benchmark_fleet.json) conservent les allocations et les résultats. Prochaine validation à prévoir sur des données marocaines indépendantes de réservations, de factures et de reventes, avec séparation temporelle et comparaison sur plusieurs villes.
