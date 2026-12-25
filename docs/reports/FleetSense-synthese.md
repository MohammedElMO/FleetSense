# FleetSense AI
## Quels véhicules acheter pour constituer une flotte rentable ?
Rapport d’avancement scientifique • Équipe FleetSense • 15 décembre 2026

Nous avons terminé le développement des cinq fonctionnalités demandées et vérifié leur fonctionnement dans FleetSense. La validation économique auprès d’agences marocaines reste à réaliser.

### Les cinq fonctionnalités livrées
1. Prix de revente. Nous estimons la valeur d’occasion et projetons son évolution sur 1 à 10 ans selon l’âge et le kilométrage du véhicule.
2. Revenus locatifs. Nous combinons le tarif journalier estimé et le nombre de jours de location simulé.
3. Dépenses. Nous intégrons les frais fixes, l’entretien, les imprévus et la dépréciation au calcul du bénéfice.
4. Comparaison. Nous évaluons le bénéfice, le rendement et le risque de perte pour chaque véhicule.
5. Sélection sous budget. L’optimiseur propose les modèles et les quantités à acheter selon le budget disponible, le rendement minimal et la taille maximale de la flotte.

### Données marocaines utilisées
MUCars 2024 et Avito Maroc 2025–2026. Après nettoyage et fusion, 87 542 annonces servent à étudier les prix affichés sur le marché marocain de l’occasion [1].
TipCar Maroc. Les tarifs médians de cinq villes servent de références locales pour la location.
Haut-Commissariat au Plan. Les indices mensuels des prix de janvier 2017 à août 2026 comprennent 10 904 valeurs liées à l’automobile. Ils permettent de projeter l’évolution des coûts d’entretien.
Cette liste se limite aux sources marocaines. Le modèle tarifaire exploite aussi des données étrangères.

### Notre contribution et nos résultats
Les travaux sur la gestion de flotte et la demande incertaine [2, 3] ont guidé notre approche. Nous avons comparé cinq méthodes de prédiction du prix de revente, puis combiné 10 000 simulations par véhicule et une optimisation en nombres entiers. Nous avons testé cinq stratégies sur quatre budgets et deux catalogues, soit 40 cas, auxquels s’ajoutent trois tests de sensibilité.

À Casablanca, pour un budget de 1 000 000 MAD, sept véhicules au maximum et une hypothèse centrale de 240 jours loués, les deux variantes de l’optimiseur donnent le même résultat annuel.

| Stratégie d’achat | Capital engagé | Bénéfice simulé | Rendement |
| Prix d’achat croissant | 754 000 MAD | 321 264 MAD | 42,61 % |
| Bénéfice unitaire décroissant | 961 000 MAD | 350 988 MAD | 36,52 % |
| Rendement décroissant | 778 500 MAD | 435 410 MAD | 55,93 % |
| Optimisation classique et prudente | 963 000 MAD | 476 319 MAD | 49,46 % |

La flotte proposée comprend trois Dacia Logan, trois Dacia Dokker et un Range Rover Evoque. Six véhicules utilisent le tarif médian de 350 MAD par jour. Avec 180 jours loués et une dépréciation minimale de 10 %, trois Kia Picanto remplacent les Dokker et le bénéfice simulé passe à 244 227 MAD.

### Articles scientifiques publiés
[1] Tabarnoust et al. (2025). Moroccan used cars dataset: Insights into the used car market. Data in Brief. doi.org/10.1016/j.dib.2025.112087
[2] Oliveira et al. (2017). Fleet and revenue management in car rental companies: A literature review and an integrated conceptual framework. Omega. doi.org/10.1016/j.omega.2016.08.011
[3] Oliveira et al. (2019). A co-evolutionary matheuristic for the car rental capacity-pricing stochastic problem. European Journal of Operational Research. doi.org/10.1016/j.ejor.2019.01.015
