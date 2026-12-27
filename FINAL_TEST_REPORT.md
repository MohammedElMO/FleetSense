# FleetSense · Recette du 27 décembre 2026

## Vérifications locales

| Étape | Résultat |
|---|---|
| 1. Démarrage | Sept services Docker actifs. Accueil et santé applicative HTTP 200. Accès anonyme à la santé IA refusé (401). Ancienne page /lab absente (404). |
| 2. Rôles | Sur une base isolée, validation d’agence, isolation des comptes, réservation, modification, prolongation, paiement enregistré, caution, inspection, contrat PDF et avis. |
| 3. Aide à la décision | Les sept fonctions ont répondu au test via le proxy. Revente du véhicule témoin à 94 894 MAD, trois scénarios de décote, tarif, demande, rentabilité, simulation et optimisation. |
| 4. Copilot | Deux synthèses Groq sur des questions client fictives avec recherche et suivi des contraintes. Réponses locales vérifiées pour l’annulation et la prolongation. |
| 5. Interface | Edge après optimisation du catalogue. Carte, retour après connexion, favoris, réservation de quatre jours à 1 400 MAD, changement de dates et documents validés. Affichage arabe à 390 px sans débordement sur les écrans contrôlés. |
| 6. Données | 87 542 annonces historiques distinctes, prix positifs. 11 843 villes et une boîte de vitesses manquantes. Six recherches donnent les mêmes identifiants dans le même ordre après optimisation. Page 3 000 mesurée à 0,54 s contre 2,06 s avant, sur une exécution locale. |
| 7. Répétition | [Scénario du jury](DEMO_GUIDE.md) exécuté et [PDF](Investment-demo.pdf) généré. |
| 8. Documentation | [Installation](RUN.md), [méthodes et limites](AI_FEATURES.md), paramètres d’exemple sans clé privée. |
| 9. Validation | Tests Maven et compilation de production réussis. 72 tests Python réussis avec quatre avertissements de dépréciation, 30 tests frontend réussis. Ruff, mypy, ESLint et TypeScript validés. Les recettes ont été exécutées dans Docker car Make était absent de Windows. |

Après arrêt et redémarrage de la pile de test, les comptes de lignes contrôlés étaient identiques. La répétition des sept fonctions et le parcours client mobile ont été rejoués après la modification SQL. Le parcours complet de location avait été testé avant cette modification.

## Interprétation et limites

Cas de Casablanca sur trois ans avec 800 000 MAD. Six véhicules retenus sur 30 candidats, 783 000 MAD investis et 17 000 MAD disponibles. Les deux pondérations du risque testées donnent ici la même sélection. Le bénéfice cumulé estimé de 999 161 MAD dépend des hypothèses. Aucune perte observée dans cette simulation ne garantit une absence de risque.

Les annonces historiques ne prouvent ni disponibilité réelle ni location effective. Des images sont représentatives. Le paiement est enregistré sans débit bancaire. La traduction reste partielle. La génération Groq en direct a été vérifiée côté client uniquement. Les tests locaux ne couvrent ni une forte charge simultanée ni toutes les configurations externes.
