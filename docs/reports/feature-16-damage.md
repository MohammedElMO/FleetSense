# Inspection assistée · prototype

Dans une réservation prête au départ ou en cours, ouvrir l’inspection, puis
« Dommages ». Choisir une photo JPEG ou PNG par angle (10 Mo maximum).
Privilégier des photos nettes, de même orientation et éclairage. Utiliser des
photos sans personnes ni documents. Les images sont converties localement en
JPEG 640 × 640 avec marges et envoyées au serveur FleetSense. Aucune requête
Groq. Ni les images ni les coordonnées ne sont enregistrées en base.

Relire chaque proposition avant de cliquer sur Ajouter après vérification.
L’action insère un marqueur modifiable dans la description. Enregistrer
l’inspection pour conserver ces catégories. Si une image est remplacée,
mettre à jour ou retirer son marqueur avant validation. Au retour, la comparaison
porte uniquement sur les catégories du même côté. Deux impacts différents
peuvent avoir la même catégorie. Ne jamais déduire la responsabilité ou une
retenue sur caution de ce résultat. Les scores ne sont pas calibrés.

## Modèle

ColCar YOLO11m, entraîné par un tiers sur [Car Damage Type Detection End Game](https://universe.roboflow.com/landebeau7/car-damage-type-detection-end-game-ranzq) (landebeau7, CC BY 4.0 selon la fiche).
Le fichier ONNX est utilisé sans modification. FleetSense utilise les rectangles,
sans masques, seuil 0,35 et suppression des doublons par catégorie à 0,45.
Pour installer à nouveau, depuis la racine, télécharger le fichier vérifié
ci-dessous avant de démarrer Docker. Le volume release/models est en lecture seule.

```powershell
New-Item -ItemType Directory -Force release/models/damage/champion
$file = "release/models/damage/champion/model.onnx"
curl.exe -fL https://huggingface.co/beaunix/colcar-vision/resolve/e7339008e63e60891ad7d030735561072439a362/car_defects_model.onnx -o $file
if ((Get-FileHash $file).Hash -ne "8cd9bd96c22491ce5f09b7f5124259e11dd53cf52f8e8665f50d53584578042a") { throw "Hash mismatch" }
```

Le service vérifie aussi cette empreinte au premier chargement. Le mode manuel
reste disponible si le fichier manque. Une analyse à la fois par processus.

## Essai exploratoire

Six vignettes de la première colonne de la [figure publique CarDD](https://cardd-ustc.github.io/img/Annotation_visualization.png)
ont donné, dans l’ordre, bosse, aucune détection, rayure, vitre brisée, feu cassé
et bosse. Le dernier exemple montre un pneu à plat. Environ 4 s à froid et
1 à 1,3 s ensuite sous Docker sur cette machine. Ce test ne mesure pas la
précision sur des photos de locations marocaines. Pas de classe pare-chocs.

Modèle tiers [ColCar](https://huggingface.co/beaunix/colcar-vision) sous AGPL-3.0, révision e7339008e63e60891ad7d030735561072439a362. Inférence CPU, aucun entraînement FleetSense. Voir le dépôt amont pour les sources, crédits et conditions de redistribution.
