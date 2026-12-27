# Phase report — Assistant de recommandation
## Objectif
Interpréter une demande en français et appliquer des critères vérifiables au catalogue et au solveur existants. Qwen est utilisé en inférence locale. Aucun entraînement supplémentaire.


## Fonctionnement
Le serveur Spring interroge Ollama avec un schéma JSON. Le client vérifie les critères extraits avec le texte de la demande. Le choix des dates reste manuel. Les offres filtrées présentent d’abord le tarif le plus bas par modèle. Les agences disposent du plan d’investissement et d’une comparaison de trois annonces présélectionnées par l’utilisateur. La comparaison classe les bénéfices cumulés simulés et indique le risque de perte. Le catalogue du solveur reste celui des 75 configurations.

## Limites
Qwen peut omettre des critères ou mal interpréter une négation. Les contraintes reconnues restent visibles et modifiables. Les annonces sont historiques. Le prix demandé sert de coût d’achat hypothétique. La simulation repose sur les hypothèses du modèle de revente, des tarifs et des charges. L’évaluation de pertinence sur des utilisateurs réels reste à mener.

### Groq integration
Use opt-in Groq structured extraction for rental and investment preferences. Validate using synthetic French requests and keep the existing financial calculations independent.

Both authenticated Groq smoke tests returned HTTP 200. Casablanca automatic, five seats, 400 MAD/day and Casablanca investment, 800,000 MAD over three years produced the expected fields. These are integration checks only.

### Historical shortlist experiment
Retrieve alternatives within a per-car ceiling from demo.market. Compare national asking prices within exact make/model/year/fuel/transmission cohorts. Use a transparent screening score, then run existing financial scenarios. Request a grounded explanation from the configured language model using anonymous numeric evidence only. No model weights change. Test budget, missing data, hard filters, peer references and fallback independently.

On the local 87,542-row snapshot, the 800,000 MAD per-car example returned listing IDs 78039, 76596 and 80592, priced from 140,000 to 280,000 MAD. The three cheapest complete candidates in the same year window were each 5,000 MAD and none met the peer screen. This is a sanity check on candidate selection, not proof of better realized returns.

A 160,000 MAD Renault query with manual transmission, diesel, year >= 2018 and mileage <= 120,000 km returned three matching records. A 1 MAD ceiling returned an empty set and zero returned HTTP 400. Regression tests cover missing imports, invalid limits and an offline provider. Test independent labeled recommendations before considering instruction tuning.
