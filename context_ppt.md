> Archive de travail. Pour la présentation actuelle, consulter [le guide du jury](DEMO_GUIDE.md) et [les fonctionnalités IA](AI_FEATURES.md).

# FleetSense AI · Guide de présentation pour l’équipe

**Question du professeur** — Quels véhicules une agence marocaine doit-elle acheter pour maximiser son bénéfice avec un budget limité ?

> Notre point de départ est une décision d’achat. Une voiture peu chère peut coûter cher à entretenir ou perdre rapidement de sa valeur. Nous estimons donc ce qu’elle peut rapporter, ce qu’elle coûte et sa valeur à la revente. Ensuite, nous comparons plusieurs combinaisons de véhicules sous un même budget. La plateforme de location permet de montrer comment une agence utiliserait ces résultats.

**Accès rapide** · [Préparation](#avant-la-séance) · [Répartition des rôles](#déroulé-de-10-minutes-à-trois-voix) · [Discours détaillé](#discours) · [Questions techniques](#questions-techniques) · [Démo pas à pas](#demo) · [Architecture](#architecture) · [Dépannage](#secours)

Le début de ce fichier sert de fiche de révision. La seconde partie contient neuf diapositives minutées. Les citations sont à prononcer et les tableaux servent de support visuel ou de réponse aux questions.

## À lire par toute l’équipe en une minute

**Résultat à retenir.** Pour le scénario de référence à Casablanca, le solveur propose trois Dacia Logan, trois Dacia Dokker et un Range Rover Evoque. Sur un budget d’un million de dirhams, il engage 963 000 MAD. Le bénéfice annuel moyen simulé avant impôt atteint 476 319 MAD. La meilleure stratégie simple atteint 435 410 MAD avec moins de capital. Si l’activité ralentit et que la perte de valeur augmente, la solution réoptimisée descend à 244 227 MAD. Cette sensibilité est un résultat important de l’étude.

| Demande du professeur | Ce que nous pouvons montrer | Ce qui reste à vérifier |
|---|---|---|
| Estimer la valeur de revente | Comparaison de cinq méthodes, intervalle et courbe sur cinq ans | Prix de transaction et reventes successives d’un même véhicule |
| Estimer les revenus | Tarif journalier et scénarios de jours loués | Tarifs réellement encaissés et taux d’occupation locaux |
| Intégrer les dépenses | Budgets par poste, indices HCP et saisie des dépenses | Factures marocaines par véhicule et par kilomètre |
| Comparer les véhicules | Comparateur opérationnel et évaluation du risque | Robustesse sur des agences indépendantes |
| Respecter le budget | Choix des quantités par MILP et trois stratégies de référence | Performance future sur une période indépendante |
| Situer la recherche | Trois publications commentées dans l’annexe | Élargir la revue avant toute soumission scientifique |

**Les chiffres à ne pas confondre**

- **87 542** annonces marocaines décrivent le marché de l’occasion. **61 279** ont servi à ajuster les modèles dans la comparaison historique.
- **30 784** observations Turo concernent les tarifs américains. **318 304** valeurs HCP décrivent des indices de prix. Ces sources ont des unités différentes et leurs tailles ne s’additionnent pas en un nombre de voitures.
- **120** véhicules de démonstration sont répartis entre six villes. Les **127** véhicules du poste du présentateur incluent sept véhicules déjà enregistrés. Une nouvelle installation a sa propre base.
- **30** configurations servent à reproduire l’expérience scientifique. **75** options par ville sont proposées dans le catalogue élargi. Le classement automatique des 87 542 annonces reste à développer.
- **10 000** correspond au nombre de scénarios générés par simulation. Cette taille ne mesure pas le nombre de locations observées.

**Si le professeur demande ce qui est terminé** — « Nous avons réalisé les sept modules, la plateforme de location et une première comparaison expérimentale des stratégies d’achat. L’application est démontrable localement. La validation économique sur les résultats réels de plusieurs agences marocaines reste à mener. »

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

<a id="discours"></a>

## Fiches orales pour les diapositives

Les citations sont des propositions de discours. Les notes qui suivent servent à répondre aux questions. En dix minutes, montrez trois écrans en direct et gardez les autres en réserve. Si le professeur demande le résultat immédiatement, commencez par la diapositive 8 puis expliquez comment vous l’avez obtenu.

### Diapositive 1 · La décision à prendre · 40 secondes

**Intervenant 1 · À afficher** — Casablanca, 1 000 000 MAD, un an, sept voitures au maximum.

> Bonjour Monsieur. Imaginons que nous dirigeons une agence à Casablanca. Nous disposons d’un million de dirhams. Acheter les voitures les moins chères permet de constituer une flotte, mais quel bénéfice restera-t-il après l’entretien et la perte de valeur ? Nous allons comparer quatre manières d’utiliser ce budget et montrer ce qui peut faire changer la recommandation.

Distinguer dès le départ la question du client, « Quelle voiture louer ? », de celle de l’investisseur, « Quelles voitures acheter ? ». La deuxième guide notre recherche. Limiter la visite de la page d’accueil à quelques secondes.

### Diapositive 2 · Construire une base marocaine · 1 min 20

| Source | Lignes brutes | Lignes retenues | Apport et limite |
|---|---:|---:|---|
| MUCars 2024 | 101 896 | 63 521 | Base principale du marché marocain de l’occasion |
| Avito 2025 | 22 842 | 11 843 | Diversité des modèles, ville indisponible |
| Avito 2026 | 12 862 | 12 178 | Prix plus récents et information géographique |
| Ensemble | 137 600 | 87 542 | Observations d’annonces à différentes périodes |

> Nous avons réuni trois sources marocaines. Nous harmonisons les noms des marques et des modèles, éliminons les observations inutilisables et recherchons les doublons. Lorsque le kilométrage est donné sous forme d’intervalle, nous prenons son milieu. Nous conservons ainsi 87 542 annonces. Une annonce indique ce que le vendeur demande. Pour connaître le montant réellement payé, il faudrait les transactions.

**Pourquoi conserver plusieurs années ?** Elles diversifient les véhicules observés. Elles introduisent aussi des différences de prix et de composition du marché. Pour calculer l’âge pendant l’apprentissage, nous utilisons l’année de l’annonce. Une voiture de 2019 affichée en 2024 avait cinq ans à cette date.

**Transition vers l’intervenant 2** — « Une fois les annonces harmonisées, comment vérifier si un modèle estime correctement le prix d’un véhicule qu’il n’a pas vu ? »

### Diapositive 3 · Expérience de revente · 1 min 20

Afficher le tableau des cinq méthodes plus haut. Ouvrir la page Revente et choisir dans les listes une configuration disponible. Garder le même véhicule pour la dépréciation.

> Notre première référence est une médiane de prix pour des véhicules comparables. Nous testons ensuite une régression linéaire régularisée, une forêt aléatoire et deux méthodes de boosting. Pour les départager, nous privilégions la MAE. Une erreur exprimée en dirhams est directement interprétable par l’agence. Sur le test historique, LightGBM réduit l’erreur moyenne de 2 507 MAD par rapport à la médiane.

- **Apprentissage** — 61 279 lignes pour ajuster les modèles. La comparaison historique utilise une validation croisée à cinq plis avec un budget de recherche comparable.
- **Calibration** — 13 131 lignes séparées servent à mesurer les écarts entre prédictions et observations afin de construire des intervalles.
- **Test** — 13 132 lignes réservées à l’évaluation finale. Les résultats du tableau concernent ce découpage historique.
- **Généralisation** — En validation groupée par modèle automobile, CatBoost obtient une MAE de 36 531 MAD contre 46 072 pour LightGBM. Le cas d’un modèle inédit est plus difficile que celui d’un exemplaire supplémentaire d’un modèle connu.

**Si le professeur demande la significativité** — Le rapport historique indique un test de Friedman avec p ≈ 0,000668. Ce test global examine si les méthodes ont des performances comparables sur les plis. Il ne suffit pas pour conclure que l’écart de 234 MAD entre LightGBM et CatBoost est significatif. Les plis partagent aussi une partie des données d’apprentissage.

**Si l’écran affiche un autre chiffre** — Le run livré dans Git donne une MAE de 28 360 MAD, une MAPE de 22,91 % et un R² de 0,596. Sa comparaison ne contient que LightGBM. Vérifier le run chargé avant de citer une métrique. Un R² de 0,596 ne signifie pas « 59,6 % des véhicules correctement prédits ».

### Diapositive 4 · Dépréciation et incertitude · 50 secondes

> Pour estimer la perte de valeur, nous faisons évoluer l’âge et le kilométrage du même véhicule. Nous observons ensuite la différence entre sa valeur actuelle estimée et sa valeur future projetée. Ces points de courbe permettent de tester plusieurs durées de détention.

**Exemple pédagogique, distinct des sorties du modèle.** Un véhicule vaut aujourd’hui 150 000 MAD. Sa valeur projetée dans trois ans est de 105 000 MAD. La perte totale serait de 45 000 MAD, soit 30 % de la valeur initiale. La moyenne arithmétique de 15 000 MAD par an ne suppose pas que la courbe réelle soit linéaire.

**Comment lire l’intervalle ?** Sur le test historique, 89,5 % des prix observés se situaient dans les intervalles visant 90 % de couverture. Cette propriété s’évalue sur un ensemble de cas comparables. Un changement du marché ou un horizon de cinq ans peut détériorer la couverture. Nous ne disposons pas de cinq années de reventes observées pour chaque véhicule.

### Diapositive 5 · Tarif et demande · 50 secondes

> Nous distinguons le prix d’une journée et le nombre de journées effectivement louées. Pour le prix, nous utilisons un facteur relatif appris sur Turo puis une médiane marocaine. Pour la saisonnalité, nous étudions les variations du trafic aérien. Les deux composantes ont des limites différentes.

**Tarif.** Le modèle CatBoost distribué utilise 30 784 observations américaines, réparties en 21 548 pour l’apprentissage, 4 618 pour la calibration et 4 618 pour le test. Le taux de conversion enregistré est de 10,2075 MAD par dollar au 11 décembre 2026. La conversion change l’unité monétaire. L’adaptation au marché local vient de l’ancrage sur les médianes de TipCar.

- Facteur véhicule = prédiction américaine convertie / référence de 671,411 MAD.
- Tarif indicatif local = facteur véhicule × médiane de la ville.
- Exemple fictif avec un facteur de 1,20 et une médiane de 350 MAD. Le tarif proposé serait de 420 MAD par jour.
- Sur le test américain, la MAE est de 355,62 MAD par jour et la MAPE de 32,95 %. Ces erreurs ne mesurent pas la précision au Maroc. Les intervalles transférés au Maroc restent indicatifs.
- Dans la démo, lire à voix haute la source du prix. « Médiane de ville » signifie que le tarif est collectif. Les 120 voitures importées ont toutes reçu une référence médiane initiale.

**Demande.** Les 48 fichiers mensuels UK CAA couvrent octobre 2022 à septembre 2026. On divise les passagers par le nombre de jours du mois, on normalise chaque cycle octobre–septembre autour de 100, puis on moyenne les mois correspondants de trois cycles. Le profil 2027 utilise les données d’octobre 2023 à septembre 2026.

| Ville | Erreur moyenne de l’indice saisonnier | Année précédente | Indice constant à 100 |
|---|---:|---:|---:|
| Agadir | 8,52 | 10,09 | 5,59 |
| Casablanca | 9,18 | 8,71 | 18,28 |
| Marrakech | 6,23 | 5,80 | 8,54 |
| Tanger | 6,76 | 7,36 | 20,26 |
| Fès | 19,34 | 25,78 | 19,27 |
| Rabat | 8,46 | 23,44 | 8,54 |

Les erreurs sont exprimées en points d’indice sur octobre 2025 à septembre 2026. Une valeur plus faible est préférable. La moyenne saisonnière arrive en tête à Tanger et Rabat. À Agadir et Fès, la référence constante fait mieux. **Perspectives** y neutralise l’ajustement saisonnier. Un seul cycle de test fournit une première indication de stabilité.

**Transition vers l’intervenant 3** — « Nous savons maintenant estimer une valeur et proposer un tarif. Comment transformer ces informations en une décision d’investissement ? »

### Diapositive 6 · Rentabilité d’une voiture · 1 minute

> Prenons un exemple simplifié pour distinguer chiffre d’affaires, trésorerie d’exploitation et bénéfice économique. Un véhicule peut encaisser beaucoup de loyers et perdre en même temps une partie importante de sa valeur.

| Exemple annuel fictif hors impôts et financement | Calcul | Résultat |
|---|---|---:|
| Capital initial | Prix d’achat | 150 000 MAD |
| Chiffre d’affaires | 350 MAD × 240 jours | 84 000 MAD |
| Charges variables | 25 MAD × 240 jours | 6 000 MAD |
| Entretien et autres charges fixes | 4 000 + 11 000 | 15 000 MAD |
| Solde d’exploitation | 84 000 − 6 000 − 15 000 | 63 000 MAD |
| Dépréciation sur un an | 150 000 − 135 000 | 15 000 MAD |
| Bénéfice économique | 63 000 − 15 000 | **48 000 MAD** |
| ROI annuel simple | 48 000 / 150 000 | **32 %** |

Le seuil de rentabilité de cet exemple est de 30 000 / (350 − 25), soit **93 jours entiers** en arrondissant au-dessus. On ne soustrait pas simultanément le prix d’achat complet et la dépréciation dans ce calcul annuel. Pour une analyse de trésorerie sur la durée de détention, on comptabiliserait l’achat au départ et l’encaissement de la revente à la fin.

**Rôle du HCP.** Le montant initial d’entretien reste une hypothèse de l’agence. L’indice permet de faire évoluer ce budget. Après comparaison sur 15 fenêtres temporelles croissantes, la régression Ridge mutualisée a été retenue pour plusieurs postes et les prix constants pour les services. Sur le contrôle séparé à un an, la prévision améliore strictement la référence constante pour le carburant uniquement. Son erreur reste élevée, à 21,77 points contre 23,40. Conserver le scénario à prix constants pour comparer.

### Diapositive 7 · Risque et choix des quantités · 1 min 20

> Au lieu de supposer que chaque voiture sera louée exactement 240 jours, nous simulons plusieurs situations. Ensuite, le solveur choisit des quantités entières compatibles avec le budget, le nombre maximal de voitures et le rendement exigé.

**Monte Carlo, dans le benchmark annuel**

1. Pour chaque configuration, générer 10 000 scénarios avec une graine de 2026 pour rendre les comparaisons reproductibles.
2. Tirer les jours loués selon une loi triangulaire de minimum 150, mode 240 et maximum 300. Le mode est la valeur la plus probable. La moyenne théorique vaut (150 + 240 + 300) / 3 = 230 jours avant arrondi.
3. Faire varier le tarif entre 75 % et 125 % du tarif central. Dans ce modèle, les tirages du tarif et des jours sont indépendants. Les imprévus vont de 0 à 6 000 MAD avec un mode nul.
4. Échantillonner ensemble les variations historiques des catégories de coûts afin de préserver une partie de leur évolution commune. Dans le benchmark, le budget d’entretien de base est de 4 000 MAD et les frais fixes sont de 11 000 MAD par voiture. Le coût variable additionnel est nul, contrairement à l’exemple pédagogique précédent.
5. Calculer le bénéfice de chaque scénario. Pour illustrer la probabilité de perte, 300 résultats négatifs sur 10 000 donneraient 3 %. Cette fréquence dépend des hypothèses.

**MILP, en termes simples.** Pour chaque modèle i, le solveur choisit une quantité entière xᵢ. Le prix d’achat est Cᵢ, le bénéfice simulé moyen μᵢ et la moyenne des 500 résultats les plus faibles Tᵢ. Le paramètre α vaut 0 pour le scénario standard et 0,25 pour le prudent.

| Élément | Formulation dans l’expérience à Casablanca |
|---|---|
| Objectif | Maximiser Σ xᵢ × [(1 − α) × μᵢ + α × Tᵢ] |
| Capital | Σ xᵢ × Cᵢ ≤ 1 000 000 MAD |
| Taille | Σ xᵢ ≤ 7 |
| Disponibilité | xᵢ entier compris entre 0 et 3 |
| Rendement moyen de la flotte | Σ xᵢ × μᵢ ≥ 0,15 × Σ xᵢ × Cᵢ |

Le score prudent pénalise les mauvais scénarios de chaque configuration. Il ne calcule pas directement le risque extrême conjoint de la flotte. Le solveur peut conserver du budget ou renoncer à acheter. Un rendement minimal moyen ne garantit pas ce rendement dans chaque scénario.

### Diapositive 8 · Démonstration et comparaison · 1 min 40

**Manipulation à répéter avant de parler.** Ouvrir le [laboratoire de sélection](http://localhost:3000/lab/optimizer), choisir Casablanca et une année, supprimer les filtres et conserver les véhicules avec médiane. Vérifier les paramètres de la diapositive 7. Ne pas utiliser le catalogue à 75 options pour reproduire le tableau à 30. Si la sortie diffère, montrer le [résultat enregistré](docs/reports/benchmark_fleet.json) et indiquer la configuration utilisée.

> À budget identique, l’ordre dans lequel on choisit les voitures peut changer le résultat. Le classement par rendement individuel donne 435 410 MAD de bénéfice annuel simulé. L’optimisation simultanée donne 476 319 MAD. Elle choisit trois Logan, trois Dokker et un Evoque. Il reste 37 000 MAD sur le budget initial.

Le gain simulé de 40 909 MAD représente environ **9,4 %** du bénéfice de la stratégie par ROI. Le MILP engage aussi **184 500 MAD de capital supplémentaire**. On compare ici les bénéfices sous un même plafond. Pour comparer l’efficacité par dirham investi, le ROI de la stratégie simple vaut environ 55,9 % et celui du MILP environ 49,5 %. Ce classement inversé est cohérent avec l’objectif choisi.

| Changement de scénario avec réoptimisation | Bénéfice moyen simulé | Lecture |
|---|---:|---|
| Référence, 30 configurations | 476 319 MAD | Les tarifs médians sont admis |
| Uniquement les six configurations avec tarif apparié | 313 705 MAD | Les stratégies par ROI et bénéfice individuel égalent le MILP |
| Plancher de dépréciation de 10 % | 411 159 MAD | Le résultat dépend des faibles pertes de valeur estimées |
| Durée centrale de 180 jours | 309 387 MAD | Moins de jours loués réduisent les recettes |
| Plancher de 10 % et durée centrale de 180 jours | 244 227 MAD | Environ 49 % de moins que la référence |

**Point essentiel à défendre.** Dans la solution de référence, une seule unité sur sept dispose d’un tarif apparié. Les pertes de valeur annuelles calculées par unité sont de 0 MAD pour la Logan et de 280 MAD pour le Dokker. Ces valeurs très faibles justifient le test de sensibilité. Le plancher de 10 % est une hypothèse de stress, pas une mesure du marché.

### Diapositive 9 · Conclusion et validation future · 1 minute

> Notre expérience montre que la sélection conjointe peut améliorer le bénéfice simulé par rapport à un simple classement, dans certaines configurations. Elle montre aussi que le résultat dépend beaucoup des jours loués et de la dépréciation. Pour mesurer l’utilité réelle, la prochaine étape sera de confronter nos décisions aux comptes de plusieurs agences marocaines.

**Protocole proposé pour la suite, encore à réaliser**

1. Constituer un historique anonymisé par véhicule et par mois, y compris les mois sans location. Relever prix d’achat, journées disponibles, journées louées, recettes nettes, immobilisations, coûts et prix de revente.
2. Séparer les périodes dans l’ordre chronologique. Calculer la recommandation uniquement avec les données connues au moment de l’achat.
3. Comparer les méthodes sur les mêmes véhicules admissibles et les mêmes contraintes. Utiliser des scénarios d’évaluation indépendants des scénarios de sélection.
4. Rapporter bénéfice, capital investi, ROI, fréquence de perte et incertitude par ville. Documenter le biais lié aux voitures que les agences n’ont jamais achetées et dont les gains restent inconnus.

<a id="questions-techniques"></a>

## Aide-mémoire pour les questions techniques

| Si le professeur demande… | Réponse courte |
|---|---|
| Pourquoi 87 542 lignes mais seulement 61 279 pour apprendre ? | On réserve deux ensembles pour calibrer les intervalles puis évaluer le modèle sans réutiliser les exemples d’apprentissage. |
| Pourquoi pas uniquement des données marocaines ? | Les annonces et indices locaux sont disponibles. Les tarifs détaillés et historiques de réservation manquent. Turo et UK CAA apportent deux informations indirectes dont nous évaluons séparément les limites. |
| Est-ce que tout est de l’IA ? | Nous combinons apprentissage supervisé, prévision statistique, calcul économique, simulation et optimisation. Chaque étape répond à une question différente. |
| La demande alimente-t-elle directement le solveur ? | Dans l’expérience publiée, le nombre de jours est paramétré. L’indice saisonnier est exploité séparément dans Perspectives. |
| D’où vient l’occupation affichée dans Perspectives ? | Le tableau utilise les jours de location terminés sur la période observée lorsque trois locations et 90 jours d’historique sont disponibles. Sinon, il utilise une hypothèse modifiable de 60 % par défaut. |
| Pourquoi 10 000 simulations ? | C’est un choix de calcul reproductible. Il faut tester la stabilité avec plusieurs graines et tailles de simulation avant de conclure à la convergence. |
| Le cas prudent est-il meilleur ? | Les résultats moyens des deux variantes coïncident sur les quatre budgets étudiés. Nous n’avons pas démontré d’avantage supplémentaire dans cette expérience. |
| Le modèle se réentraîne-t-il lors d’une réservation ? | Les modèles sont entraînés hors ligne. La réservation alimente PostgreSQL et les indicateurs opérationnels. Aucun entraînement automatique n’est déclenché. |
| Pourquoi ne pas maximiser le ROI directement ? | L’agence vise le bénéfice total sous un budget et impose un ROI minimal. Maximiser un ratio pourrait privilégier une petite flotte laissant une grande partie du capital inutilisée. |
| Quelle affirmation peut-on défendre aujourd’hui ? | Nous avons une méthode reproductible et des résultats simulés. Le gain financier réellement observé dans des agences reste à mesurer. |

### Où retrouver les preuves pendant la discussion

- [Revente et comparaison historique](docs/reports/feature-1-resale.md) et [mesures du modèle distribué](release/models/resale/runs/20261213T234656Z-nogit/comparison.json).
- [Rapport de tarification](docs/reports/feature-3-rental.md) et [fiche du modèle CatBoost livré](release/models/rental/champion/model_card.json).
- [Prévision de la saisonnalité](docs/reports/feature-4-demand.md) et [validation des coûts](docs/reports/feature-5-profitability.md).
- [Simulation du risque](docs/reports/feature-6-risk.md), [code de simulation](ml/src/fleetsense_ml/tasks/risk/simulate.py) et [solveur MILP](ml/src/fleetsense_ml/tasks/optimizer/solve.py).
- [Protocole, références scientifiques et commande de reproduction](docs/reports/FleetSense-protocole.md), [comparaisons enregistrées](docs/reports/benchmark_fleet.json) et [synthèse de deux pages](docs/reports/FleetSense-synthese.pdf).

**Dernière vérification avant d’entrer en salle** — Garder ouverts les écrans Revente, Dépréciation et Fleet Optimizer, puis le PDF et le tableau des résultats en secours. Choisir une seule personne pour manipuler le navigateur. Si le temps est réduit à trois minutes, utiliser les diapositives 1, 8 et 9.

<a id="demo"></a>

## Démo pas à pas · De la recherche au retour

**Matériel à préparer** — Un navigateur pour le client, un second profil pour l’agence ou l’administrateur. Utiliser deux profils distincts évite que la connexion d’un rôle remplace la session de l’autre. Tester la veille ou avant le passage avec une réservation fictive. Ne projeter ni mot de passe ni code de vérification.

| Étape | Action à montrer | Résultat attendu |
|---|---|---|
| 1 · Visiteur | Dans l’accueil, choisir Casablanca, deux dates et un véhicule. Ouvrir les filtres de prix, boîte et places. | Le catalogue se limite aux véhicules admissibles. Le détail indique agence, caractéristiques et total. |
| 2 · Client | Cliquer sur « Se connecter pour réserver ». Se connecter avec le client vérifié. | La voiture et les dates sont reprises. Relire le tarif avant de confirmer. |
| 3 · Demande | Envoyer la demande puis ouvrir Mes réservations. | PENDING indique une demande en attente. Les dates sont bloquées pendant son examen. |
| 4 · Agence | Dans Calendrier, ouvrir la demande, saisir la caution et accepter. | CONFIRMED rend le contrat PDF disponible. Un refus libère les dates. Pour les agences Démo, utiliser l’administrateur. |
| 5 · Paiement | Télécharger le contrat. Choisir le paiement de démonstration. | Aucun débit réel. L’agence peut aussi enregistrer un règlement externe déjà reçu en espèces ou par virement. |
| 6 · Départ | Pour une location déjà commencée et payée, saisir kilométrage, carburant, état et remise de la caution. | ACTIVE indique que la voiture a été remise au client. |
| 7 · Retour | Saisir l’inspection finale. Justifier toute retenue et confirmer le remboursement externe du solde. | COMPLETED clôture la location. Le client peut donner son avis sur la location terminée. |

**Raccourci pour la soutenance** — Si vous n’avez que dix minutes, arrêtez la démo client à la demande en attente. Revenez à la décision d’achat. Pour répéter tout le cycle, choisissez aujourd’hui comme date de prise en charge et demain comme retour. Un départ futur empêche une remise des clés immédiate.

**Distinguer les statuts.** Une réservation décrit un contrat et ses étapes. L’état d’une voiture indique si elle est disponible, réservée, louée, en maintenance ou archivée. Une maintenance bloque la disponibilité. L’archivage conserve l’historique.

## Démo agence · Piloter une flotte existante

| Écran | À montrer ou à commenter |
|---|---|
| Parc automobile | Ajouter un véhicule avec marque, modèle, année, immatriculation, kilométrage, catégorie, boîte, énergie, places et portes. Les données d’achat restent internes. Les photos chargées par l’agence remplacent les illustrations. |
| Entretien et dépenses | Indisponibilité pendant une intervention, dépense datée, catégorie et montant. Une facture manquante fausse le solde calculé. |
| Finances | Distinguer devis, versements encaissés et dépenses enregistrées. Le module de paiement simulé sert aux tests. |
| Analyse IA | Choisir un véhicule, lire l’estimation de revente et sa source, vérifier l’hypothèse de tarif et expliquer la projection annuelle. |
| Comparateur | Sélectionner jusqu’à cinq véhicules et conserver les mêmes hypothèses pour comparer leurs résultats. |
| Perspectives | Sélectionner un mois, lire les journées réservées, la capacité et l’occupation estimée. Expliquer le recours au taux de remplacement lorsque l’historique est limité. |
| Investissement | Faire varier le budget, l’horizon de un à cinq ans ou le degré de prudence. Relever les quantités, le coût engagé et le risque. |

**Exemple de recommandation tarifaire.** Avec une référence de 300 MAD, un facteur saisonnier de 1 et 90 % des jours déjà réservés contre 60 % attendus, la règle ajoute 30 % de l’écart de 30 points, soit 9 %. La proposition est donc 327 MAD. La règle combine aussi la moitié de l’écart saisonnier à la normale. La variation totale est plafonnée à ±20 %. Appliquer le montant exige une confirmation et modifie le tarif de base des prochains devis. Pendant la présentation, laisser le prix inchangé.

**Remplacement.** Le scénario historique soustrait la dépréciation annuelle projetée au solde des douze derniers mois. Il faut un historique suffisant, un encaissement, une dépense et une estimation. Un résultat négatif invite à examiner un remplacement. Vérifier les coûts manquants, la saison et la durée réelle d’exploitation avant toute décision. Le logiciel ne vend ni n’achète automatiquement une voiture.

<a id="architecture"></a>

## Architecture · Du clic à la réponse

**Parcours métier** — Navigateur → Next.js → Spring Boot → PostgreSQL 16. Une demande de location passe par le serveur qui vérifie le compte, les dates, le tarif et la disponibilité. Une contrainte PostgreSQL empêche le chevauchement des créneaux bloquants d’un même véhicule. La date de retour est exclue de la période facturée.

**Parcours IA** — Navigateur → Next.js → Spring Boot → FastAPI → modèles et rapports déjà préparés. Les calculs de risque et d’optimisation sont exécutés à la demande. Les modèles prédictifs sont entraînés séparément. L’inférence locale ne nécessite pas de jeton d’API de génération de texte.

| Service Docker | Rôle | Repère pour la démo |
|---|---|---|
| frontend | Next.js, React, TypeScript, interface et relais des requêtes | localhost:3000 |
| backend | Spring Boot, règles de gestion, autorisations, contrats et accès IA | localhost:8080 |
| postgres | PostgreSQL 16 et migrations Flyway | Réseau Docker interne |
| ml-api | Python, FastAPI, prédiction, simulation, optimisation | localhost:8000, via Spring pour l’application |
| mailpit | Boîte de réception locale pour les vérifications | localhost:8025 |

**Sécurité et confidentialité.** Trois rôles séparent les droits. Le client gère ses réservations. L’agence intervient sur son propre parc. L’administrateur supervise les agences et les utilisateurs. Spring utilise BCrypt pour les mots de passe et des cookies HttpOnly pour la session. Les justificatifs sont chiffrés avec AES-GCM. Ne jamais employer de véritables pièces d’identité pendant les essais. Le catalogue public exclut les plaques et les données d’achat.

**Repères dans le dépôt**

- [Interface publique](frontend/src/features/storefront/store.tsx), [tableaux de bord](frontend/src/app/dashboard.tsx) et [perspectives](frontend/src/app/outlook.tsx).
- [Disponibilité et réservations](backend/src/main/java/com/fleetsense/Rentals.java), [cycle de location](backend/src/main/java/com/fleetsense/RentalFlow.java) et [sécurité](backend/src/main/java/com/fleetsense/Security.java).
- [Composants de calcul](ml/src/fleetsense_ml/tasks), [routes IA](ml/src/fleetsense_api/routers) et [modèles distribués](release/models).
- [Import PostgreSQL](backend/demo/import.sql), [préparation des données](ml/src/fleetsense_ml/data/showroom.py) et [photographies et licences](frontend/public/maroc/CREDITS.txt).

<a id="secours"></a>

## Dépannage et plan de secours

| Symptôme | Vérification ou solution |
|---|---|
| L’accueil ne s’ouvre pas | Vérifier Docker Desktop puis exécuter `docker compose ps` depuis le dépôt. Si les services sont absents, relancer `docker compose up -d --build --wait`. |
| Compte agence bloqué | Vérifier l’approbation depuis l’administration. Pour un client, copier le code reçu dans Mailpit. |
| Page IA inaccessible | Se connecter comme administrateur ou agence approuvée. Vérifier [la santé du backend](http://localhost:3000/api/health) puis [celle de l’IA](http://localhost:3000/api/ai/health). |
| Catalogue vide | Effacer les dates et filtres, vérifier la ville et les voitures actives. Sur une base neuve, ajouter un véhicule ou suivre la procédure d’import du [guide de démarrage](RUN.md). |
| Tarif ou dates refusés | Actualiser la fiche. Une autre demande, un blocage ou une modification du tarif peut invalider une ancienne proposition. |
| Aucun achat recommandé | Contrôler budget, plafond de véhicules, ROI minimal, quantités disponibles et filtres. Une solution vide peut être rationnelle. |
| Le chiffre de 476 319 MAD ne réapparaît pas | Vérifier le laboratoire à 30 candidats, Casablanca, un an, 240 jours et les coûts du protocole. En cas d’écart, montrer les résultats archivés et décrire la différence. |
| Démonstration interrompue | Passer à la synthèse PDF, à la comparaison des stratégies et au tableau de sensibilité inclus dans ce guide. |

**Arrêt après la séance.** Utiliser `docker compose stop` pour suspendre les services et `docker compose start` pour les reprendre. Après `docker compose down`, relancer avec `docker compose up -d --wait`. Éviter l’option `-v` qui supprime les volumes gérés par Compose.

**Ce que les tests vérifient.** Sur la version préparée, 71 tests Python et 24 tests frontend ont réussi. Des essais séparés ont vérifié les autorisations, la réservation après connexion sur mobile et la répétition de l’import sans doublons. Ces vérifications portent sur le fonctionnement du logiciel. La validité économique des prévisions exige des observations indépendantes.

## Bibliographie commentée et répartition finale

**MUCars.** [Tabarnoust et al., Data in Brief, 2025](https://doi.org/10.1016/j.dib.2025.112087) décrivent les données marocaines du marché de l’occasion. Nous combinons cette source avec deux millésimes Avito. Nous conservons la distinction entre prix d’annonce et transaction.

**Gestion de flotte.** [Oliveira, Carravilla et Oliveira, Omega, 2017](https://doi.org/10.1016/j.omega.2016.08.011) relient les décisions de flotte et la gestion des revenus. Cette perspective motive la comparaison de portefeuilles complets plutôt que le seul classement individuel.

**Demande incertaine.** [Oliveira et al., European Journal of Operational Research, 2019](https://doi.org/10.1016/j.ejor.2019.01.015) étudient la capacité et le prix conjointement. Notre expérience fixe le tarif central puis simule les variations. Une évolution possible serait d’estimer comment le prix modifie la demande.

**Sources complémentaires.** [Turo](https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info) fournit les observations américaines de tarification. [TipCar](https://tipcar.ma/presse) fournit des références de prix locales. Les séries [HCP](https://data.gov.ma/data/fr/dataset/data_i4166) décrivent l’évolution des coûts. Les rapports [UK CAA](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/) servent à étudier la saisonnalité.

| Responsable | Dernière vérification avant la séance |
|---|---|
| Données et littérature | Savoir expliquer le nettoyage, la provenance et les limites géographiques. Préparer le PDF de secours hors ligne. |
| Modélisation | Identifier le modèle chargé et les deux versions de MAE. Tester une fiche véhicule et sa courbe. |
| Décision et démonstration | Vérifier les paramètres du laboratoire, ouvrir le benchmark et répéter l’explication du ROI et du bénéfice. |
| Ensemble de l’équipe | Décider qui manipule le navigateur, chronométrer les transitions et répéter la réponse à la question initiale. |

**Phrase de clôture** — « Nous pouvons expliquer pourquoi une combinaison est retenue avec un budget et des hypothèses donnés. Notre prochaine expérience devra mesurer à quel point cette recommandation résiste aux conditions réelles d’exploitation d’une agence marocaine. »
