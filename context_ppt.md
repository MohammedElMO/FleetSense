# FleetSense AI · Guide de présentation pour l’équipe

**Question du professeur** — Quels véhicules une agence marocaine doit-elle acheter pour maximiser son bénéfice avec un budget limité ?

> Notre point de départ est une décision d’achat. Une voiture peu chère peut coûter cher à entretenir ou perdre rapidement de sa valeur. Nous estimons donc ce qu’elle peut rapporter, ce qu’elle coûte et sa valeur à la revente. Ensuite, nous comparons plusieurs combinaisons de véhicules sous un même budget. La plateforme de location permet de montrer comment une agence utiliserait ces résultats.

## Avant la séance

Pour une copie locale existante, sauvegardez vos modifications puis exécutez ces commandes depuis le dépôt.

```sh
git fetch origin
git switch feat/role-dashboards
git pull --ff-only origin feat/role-dashboards
```

Pour un nouveau poste, utilisez plutôt ces deux commandes.

```sh
git clone --branch feat/role-dashboards https://github.com/MohammedElMO/FleetSense.git
cd FleetSense
```

1. Démarrez Docker Desktop. Pour une base neuve, créez un fichier privé `.env` à la racine avec `ADMIN_EMAIL` et `ADMIN_PASSWORD` (16 à 72 caractères ASCII, mot de passe unique). Ces paramètres créent le premier administrateur uniquement.
2. Lancez `docker compose up -d --build --wait` puis `docker compose ps`. Vérifiez les cinq services avant la séance. Le premier build nécessite Internet.
3. Ouvrez [FleetSense](http://localhost:3000), cliquez sur **Connexion** et utilisez un compte administrateur ou agence approuvée. Ouvrez ensuite le [laboratoire IA](http://localhost:3000/lab). Les modèles fournis dans [release/models](release/models) évitent tout réentraînement. Un modèle local déjà installé peut avoir priorité.
4. **Git ne copie pas la base PostgreSQL du présentateur.** Le laboratoire et l’optimiseur fonctionnent même sans flotte. Pour montrer une réservation sur une base neuve, inscrivez une agence, approuvez-la avec le compte administrateur et ajoutez une voiture depuis son espace. Exemple de démonstration avec une Renault Clio 2021 à Casablanca, 5 places, 5 portes et une immatriculation fictive unique au format 45821-A-6. Pour le compte client, récupérez le code dans [Mailpit](http://localhost:8025). Utilisez des documents fictifs.
5. Pour reproduire les 120 véhicules, consultez la [procédure Phase 5](RUN.md#phase-5--presentation). Elle nécessite le parquet fusionné local. Les exports privés, secrets et volumes Docker ne sont pas dans Git. Si le temps manque, utilisez directement le laboratoire et la [synthèse PDF](docs/reports/FleetSense-synthese.pdf).

## Déroulé de 10 minutes à trois voix

| Durée | Intervenant | Ce que le public doit comprendre |
|---|---|---|
| 0–2 min | Données et bibliographie | Présenter la question, les sources marocaines et la différence entre prix affiché et prix de vente. |
| 2–5 min | Prédiction | Montrer le prix de revente, son intervalle et la courbe de dépréciation. Expliquer le choix du modèle et ses limites. |
| 5–9 min | Rentabilité et sélection | Montrer un cas à un million de MAD, la comparaison des stratégies et la sensibilité aux hypothèses. |
| 9–10 min | Équipe | Revenir à la question du professeur, résumer les limites et proposer une validation terrain. |

### 1. Données et travaux existants

Les trois sources marocaines regroupent **87 542 annonces nettoyées**. MUCars 2024 apporte 63 521 lignes, Avito 2025 en apporte 11 843 et Avito 2026 en apporte 12 178. Le traitement comprend la normalisation des marques et modèles, les bornes de cohérence et la déduplication. Certains kilométrages proviennent de tranches. Avito 2025 ne fournit pas de ville.

Pour la bibliographie, Tabarnoust et al. (2025) documentent MUCars. Oliveira et al. (2017 et 2019) relient composition de flotte, tarification et demande incertaine. Notre prototype fixe un tarif central avant de choisir les quantités. L’effet du tarif sur la demande reste à étudier. Les références, DOI et différences méthodologiques figurent dans [l’annexe scientifique](docs/reports/FleetSense-protocole.md).

### 2. Les sept fonctionnalités

| Écran | Méthode et interprétation |
|---|---|
| [1 · Revente](http://localhost:3000/lab/resale) | LightGBM estime le prix affiché à partir des caractéristiques du véhicule. La calibration conforme vise une couverture de 90 % sur des données comparables. |
| [2 · Dépréciation](http://localhost:3000/lab/depreciation) | On fait évoluer l’âge et le kilométrage sur cinq ans au maximum avec le même modèle. Il s’agit d’une projection, sans suivi longitudinal des ventes. |
| [3 · Tarif journalier](http://localhost:3000/lab/rental-price) | Les facteurs appris sur Turo aux États-Unis sont associés aux médianes marocaines TipCar. En l’absence de correspondance, afficher la référence utilisée. La validation américaine ne garantit pas la précision locale. |
| [4 · Demande](http://localhost:3000/lab/demand) | Le trafic aérien UK CAA entre Royaume-Uni et Maroc donne un indice saisonnier. 120 signifie 20 % au-dessus du trafic quotidien moyen de la ville. Les jours loués restent une hypothèse dans le benchmark. |
| [5 · Rentabilité](http://localhost:3000/lab/profitability) | Revenus locatifs moins dépenses et perte de valeur. Les indices HCP servent à faire évoluer les coûts. Les 318 304 observations d’indice, dont 10 904 liées à l’automobile, ne sont pas des factures d’entretien. |
| [6 · Risque](http://localhost:3000/lab/risk) | 10 000 simulations Monte Carlo font varier notamment tarif, jours loués et dépenses. Examiner bénéfice moyen, scénarios défavorables et fréquence de perte. |
| [7 · Optimisation](http://localhost:3000/lab/optimizer) | La programmation linéaire en nombres entiers (MILP) choisit combien d’unités acheter par modèle sous contraintes. Le budget est un plafond. |

**Comment défendre le choix du modèle ?** La comparaison historique v2 répartit 87 542 lignes entre apprentissage (61 279), calibration (13 131) et test (13 132). L’erreur absolue moyenne ou MAE indique de combien de MAD la prédiction s’écarte en moyenne du prix affiché.

| Méthode historique | MAE sur test en MAD |
|---|---:|
| Médiane hiérarchique | 28 322 |
| Ridge | 30 214 |
| Forêt aléatoire | 26 679 |
| LightGBM | 25 815 |
| CatBoost | 26 049 |

LightGBM a la plus faible MAE sur ce test, avec un R² de 0,612 et une couverture de 89,5 %. CatBoost fait mieux lorsqu’on réserve des modèles automobiles entiers pour la validation. Le choix dépend donc de la population à prédire.

**Attention aux versions.** Les 25 815 MAD proviennent du [rapport historique](docs/reports/feature-1-resale.md). Le [run LightGBM distribué](release/models/resale/runs/20261213T234656Z-nogit/comparison.json) rapporte **28 360 MAD**. Présenter les deux séparément. Il faut reproduire les expériences à protocole identique pour expliquer l’écart.

### 3. Démo centrale et résultat à commenter

Dans **Lab → Fleet Optimizer**, choisir Casablanca, un an, 1 000 000 MAD, sept véhicules maximum, trois unités disponibles par modèle, ROI minimal de 15 % et 240 jours centraux de location. Garder les 30 configurations et les coûts du protocole. Comparer à la version prudente avec une pondération de 25 %.

> Avec un million de dirhams, faut-il acheter les voitures les moins chères ou sélectionner la combinaison qui rapporte le plus ? Nous avons testé ces stratégies avec les mêmes contraintes et les mêmes scénarios.

| Stratégie sur 30 configurations | Capital engagé | Bénéfice annuel moyen simulé avant impôt |
|---|---:|---:|
| Moins cher en premier | 754 000 MAD | 321 264 MAD |
| Meilleur ROI individuel en premier | 778 500 MAD | 435 410 MAD |
| Meilleur bénéfice individuel en premier | 961 000 MAD | 350 988 MAD |
| MILP standard ou prudent | 963 000 MAD | 476 319 MAD |

Le portefeuille simulé comprend trois Logan 2019, trois Dokker 2019 et un Evoque 2018. Le MILP dépasse de **40 909 MAD** la meilleure stratégie simple sur ce cas. À deux millions, la stratégie par bénéfice individuel égale le MILP. La pondération prudente n’apporte aucun gain démontré sur les quatre budgets testés.

**La limite à expliquer spontanément.** Les Logan et Dokker ont une dépréciation estimée très faible. Avec un plancher expérimental de 10 % et 180 jours centraux de location, la réoptimisation donne **244 227 MAD**. Les résultats dépendent des hypothèses. Sélection et évaluation utilisent ici les mêmes scénarios. Il reste à valider les gains sur des locations et reventes indépendantes au Maroc.

Sources internes du tableau et des hypothèses dans le [protocole](docs/reports/FleetSense-protocole.md), le [script de comparaison](docs/reports/benchmark_fleet.py) et les [résultats enregistrés](docs/reports/benchmark_fleet.json). Les trois stratégies de référence sont comparées hors ligne.

## Questions probables

**Pourquoi ne voit-on pas 87 542 voitures à louer ?** Ce nombre désigne les annonces de marché. Sur le poste de démonstration, 120 voitures ont été associées à six agences fictives, en plus de sept voitures existantes. La disponibilité dépend des dates. Les cinq photos de modèles sont illustratives. Les 120 tarifs initiaux utilisent des médianes, dont Casablanca comme référence pour Rabat, Tanger et Fès.

**Pourquoi les résultats du tableau de bord diffèrent-ils ?** L’espace **Investissement** présente 75 options par ville prise en charge. Le benchmark reproductible du laboratoire en utilise 30, dont six avec une correspondance tarifaire. Le solveur ne parcourt pas les 87 542 annonces.

**Quelle est la contribution ?** Articuler estimation de la valeur résiduelle, calcul économique, simulation du risque et sélection sous contrainte dans une application pour le marché marocain. Plusieurs étapes reposent encore sur des paramètres saisis. Le prochain test doit utiliser des réservations, factures et reventes observées dans plusieurs agences.

**Comment fonctionne l’application ?** Next.js transmet les requêtes à Spring Boot. Spring gère les rôles et les opérations dans PostgreSQL 16, puis relaie les appels IA vers FastAPI. L’entraînement est hors ligne. La réservation, les contrats PDF, les inspections, les cautions et le paiement simulé illustrent l’utilisation opérationnelle. Les écrans **Perspectives** et **Investissement** montrent l’aide à la décision.

**Conclusion orale** — « L’intérêt du système est de montrer quelle combinaison choisir avec un budget donné et quelles hypothèses pourraient changer cette décision. Notre prochaine étape scientifique est de tester cette recommandation sur des données réelles d’exploitation. »
