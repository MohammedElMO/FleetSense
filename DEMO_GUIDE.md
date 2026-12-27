# FleetSense · Démonstration devant le jury

**Question de recherche** — Quels véhicules une agence marocaine devrait-elle acheter avec un budget donné, en tenant compte des revenus, des coûts et du risque ?

## Avant la séance

- Démarrer Docker Desktop. Suivre [RUN.md](RUN.md#delivery). Vérifier la page [d’accueil](http://localhost:3000) et [l’état de l’API](http://localhost:3000/api/health).
- Préparer trois profils de navigateur séparés pour le client, l’agence approuvée et l’administrateur. Deux onglets du même profil partagent la même session.
- Choisir une voiture appartenant au compte agence utilisé et vérifier ses dates libres. Ne pas choisir une annonce de simulation pour la démonstration d’approbation. Utiliser des données et pièces fictives. Conserver la copie du rapport d’investissement à portée de main.
- Choisir des dates futures. L’estimation de prix et les résultats de simulation ne constituent ni une offre réelle ni une promesse de rendement.

## 1 · Commencer par la décision d’achat (3 minutes)

1. Dans le compte agence, ouvrir **Investissement**. Sélectionner Casablanca, 800 000 MAD, 3 ans, 7 véhicules maximum, un ROI minimum de 15 % et une protection de 25 %. Garder les autres paramètres par défaut, dont 240 jours loués/an. Laisser les filtres de marque et de catégorie ouverts.
2. Déplier **Marché automobile**, puis cliquer sur **Optimiser la flotte historique**. Cette section utilise les annonces historiques. Le catalogue de configurations modifiables est une expérience distincte.
3. Présenter la présélection, le budget restant et les hypothèses. Pendant la répétition, 30 candidats ont donné **6 véhicules pour 783 000 MAD**. Il reste **17 000 MAD**. Ces chiffres dépendent des données et des hypothèses.
4. La même flotte a été choisie à 0 % et à 25 % de protection. Le critère change, mais ces deux niveaux ne suffisent pas à changer la solution sur cet exemple. Une fréquence de perte simulée nulle ne garantit pas la rentabilité réelle.
5. Ouvrir **Imprimer / Enregistrer en PDF**. En cas d’indisponibilité, utiliser la copie de répétition [Investment-demo.pdf](Investment-demo.pdf) incluse dans l’archive.

## 2 · Justifier la décision (2 minutes)

Dans **Simulations**, montrer Revente, Dépréciation, Tarif journalier, Saisonnalité, Rentabilité, Risques puis Allocation du budget. Exemple de revente testé avec une Dacia Sandero 2019, 85 000 km, diesel, boîte manuelle, 6 CV, Casablanca, 30 000 km/an. Expliquer l’intervalle de prix, les frais et les hypothèses. Dans **Parc automobile → Analyse IA**, montrer la projection d’un véhicule enregistré et sa source tarifaire.

## 3 · Client puis agence (2 minutes)

- Client — Rechercher la voiture de l’agence, choisir une période libre, enregistrer un favori et envoyer la demande. Montrer Mes réservations.
- Agence — Ouvrir Calendrier, accepter la demande et télécharger le contrat dans Contrats. Illustrer un paiement de démonstration, sans débit réel. Une demande de modification d’une réservation confirmée doit précéder le paiement et la signature.
- Administrateur — Montrer la gestion des agences et des utilisateurs, puis Performance du parc. Les chiffres d’exploitation excluent la flotte simulée étendue.

## 4 · Assistant (1 minute)

Activer Groq uniquement pour des questions fictives. Essayer « Bghit tomobil automatique f Casa ma tfoutch 400 dh », puis « From 10 January 2027 until 15 January 2027 » ou une autre période future. Vérifier ville, boîte, plafond et dates. La disponibilité peut changer. Sans Internet, désactiver Groq, définir les dates dans le catalogue et poser « Voitures automatiques à Casablanca moins de 400 DH ».

## Réponse courte sur les limites

« Les prix de revente sont estimés à partir d’annonces. La tarification locative associe des facteurs américains à des repères marocains. La saisonnalité aérienne ne fournit pas le taux d’occupation. Nous comparons des scénarios sous contraintes. La validation sur les résultats réels des agences reste à faire. »

[Modèles et données](AI_FEATURES.md) · [Vérifications](FINAL_TEST_REPORT.md)
