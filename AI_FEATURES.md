# FleetSense · Modèles, données et limites

Les sept outils sont accessibles dans **Simulations** pour les agences approuvées et les administrateurs. Les fiches du parc et l’espace Investissement réutilisent les calculs utiles à la décision. Le client voit les offres sans accès aux coûts d’achat des agences.

| Fonction | Méthode et données | Interprétation |
|---|---|---|
| [Revente](docs/reports/feature-1-resale.md) | LightGBM après comparaison de cinq approches. MUCars et deux extractions Avito, 87 542 annonces nettoyées | Prix affichés, intervalle conforme. Les métriques dépendent de la version du modèle. |
| [Dépréciation](docs/reports/feature-2-depreciation.md) | Réutilisation du modèle de revente avec âge et kilométrage projetés | Scénarios comparables, sans deuxième entraînement. |
| [Tarif journalier](docs/reports/feature-3-rental.md) | CatBoost, Turo US et repères TipCar en MAD | Correspondance exacte, année voisine ou médiane selon la disponibilité des données. Les scores américains ne mesurent pas l’erreur marocaine. |
| [Demande](docs/reports/feature-4-demand.md) | Indice mensuel de trafic aérien Royaume-Uni–Maroc sur six villes. Expérience horaire de Turin séparée | Indicateur touristique. Les jours loués sont une hypothèse. |
| [Rentabilité](docs/reports/feature-5-profitability.md) | Revenus moins charges et dépréciation. Indices de prix HCP, 318 304 valeurs historiques, projections de coûts | ROI estimé sur capital investi. Éviter de compter la dépréciation deux fois. |
| [Risque](docs/reports/feature-6-risk.md) | 10 000 simulations de Monte Carlo | Fréquence des pertes selon les hypothèses. Les scénarios ne sont pas de nouvelles observations réelles. |
| [Optimisation](docs/reports/feature-7-optimizer.md) | Programmation linéaire en nombres entiers, SciPy / HiGHS | Budget, limite de véhicules et ROI minimum. L’objectif pondère le profit moyen et la moyenne des 5 % de résultats les plus faibles par véhicule. La solution est limitée aux candidats admis. |

## Assistant et recommandations

- PostgreSQL filtre les données métier. La recherche sémantique indexe 23 passages de référence dans pgvector avec MiniLM multilingue, 384 dimensions. Les voitures restent dans les tables SQL.
- Groq peut interpréter une question et jusqu’à trois questions précédentes avec consentement. Le serveur contrôle le rôle et calcule les résultats chiffrés. La synthèse générée doit être vérifiée.
- Les suggestions personnalisées utilisent une similarité pondérée avec la dernière location terminée. La présélection historique compare prix et kilométrage à des annonces similaires. Aucun LLM n’a été affiné et aucun modèle supervisé de classement d’investissement n’a été entraîné.
- Les 87 542 annonces comprennent une annonce sans boîte de vitesses. La simulation locative utilise 120 exemples initiaux et 87 421 véhicules supplémentaires. Les véhicules des agences locales s’ajoutent séparément. Les illustrations du catalogue ne prouvent pas l’état d’un véhicule.
