# PWA compagnon de golf : architecture et lots

Proposition du 17/12/2026, à valider avant tout code.

## Constat sur la source OSM

Vérification de tous les golfs IDF faite : voir `couverture-osm-idf.md` (94 objets, 57 complets, 15 partiels, 22 absents). Les instances Overpass publiques sont instables (le 17/12 au matin : overpass-api.de en 406, deux miroirs en panne, une seule à jour). Conséquence : l'app n'interroge **jamais** Overpass en direct. Les données sont extraites au build, puis servies en fichiers statiques.

## Architecture

| Couche | Choix | Raison |
| --- | --- | --- |
| App | Vite, React, TypeScript, PWA (vite-plugin-pwa / Workbox) | Hors ligne indispensable sur un parcours, installable iOS et Android |
| Stockage | IndexedDB (Dexie), aucun backend en v1 | Données personnelles locales, export JSON pour sauvegarde |
| Carte | MapLibre GL JS + orthophotos IGN Géoplateforme (WMTS, sans clé) | Fond aérien précis en France, gratuit |
| Données parcours | Script Node au build : Overpass (plusieurs instances en repli) ou PBF Geofabrik IDF → un GeoJSON par golf (trous, greens, départs, bunkers, eau) | Pas de dépendance runtime à Overpass, cache hors ligne par golf |
| Altitude | IGN Géoplateforme : API altimétrie (RGE ALTI 1 m) et MNT LiDAR HD, précalculés au build | Dénivelé départ/green, profil du trou, pente du green en grille légère |
| GPS | Geolocation `watchPosition` haute précision, Wake Lock, précision affichée | Distances avant/centre/arrière du green, au prochain obstacle |
| Swing | Capture ou import vidéo, MediaPipe Pose Landmarker (WASM/WebGPU), 100 % local | Aucune vidéo envoyée en ligne |
| Hébergement | Statique HTTPS (GitHub Pages, Netlify ou Vercel) | HTTPS requis pour GPS et caméra |

## Limites à accepter (objectif, pas marketing)

- **Golf absent ou incomplet dans OSM** = pas de GPS par trou. Remède : cartographier toi-même dans OSM (1 à 2 h par parcours), le pipeline le récupère au build suivant.
- **Slope et Course Rating** ne sont pas dans OSM : saisie manuelle depuis la carte de score pour calculer le différentiel WHS.
- **Attributs balle depuis une vidéo de téléphone** (vitesse de balle, angle d'attaque, carry, distance totale) : uniquement des **estimations**. MediaPipe ne suit pas le club ni la balle. Vitesse de club déduite de la vitesse des mains, puis facteur de smash et modèle balistique : marge d'erreur large, non comparable à un radar. Angle d'attaque : très peu fiable en 30/60 i/s, envisageable seulement sur ralenti 240 i/s importé depuis l'app Appareil photo (Safari plafonne généralement la capture directe à 60 i/s). Calibration possible avec quelques mesures réelles de practice.
- **Distance jouée** (corrigée du dénivelé) : règle simple, affichée comme estimation.

## Accessibilité (cible RGAA 4.1, niveau AA)

- Toute info de la carte existe en texte : distances, dénivelé, obstacles. Région live `polite`, mise à jour limitée (pas plus d'une annonce toutes les 5 s ou au changement de seuil).
- Annonce vocale optionnelle (`speechSynthesis`) pour jouer sans regarder l'écran.
- Thème haut contraste plein soleil, cibles tactiles de 44 px minimum, aucune action uniquement par geste, portrait et paysage (critère 13.9), `prefers-reduced-motion`.
- Analyse swing : résultats en texte structuré, pas seulement en superposition vidéo.
- Contrôle continu : axe-core en CI, tests manuels VoiceOver et TalkBack par lot.

## Lots

| Lot | Contenu | Livrable vérifiable |
| --- | --- | --- |
| L0 Socle | Projet Vite/React/TS, PWA, tokens de design, gabarit accessible, CI (lint, tests, axe) | App installable, vide, 0 erreur axe |
| L1 Données parcours | Pipeline OSM → GeoJSON par golf, rapport de couverture régénéré à chaque build | Rapport complet, fichiers par golf |
| L2 Altitude | Précalcul IGN : altitude départ/green, profil, pente des greens | Données de dénivelé par trou |
| L3 Jeu GPS | Choix du golf, détection du trou, distances avant/centre/arrière, obstacles, dénivelé, distance jouée, hors ligne | Test terrain sur un golf cartographié |
| L4 Scores | Carte de score (coups, putts, fairway, GIR, pénalités), historique, stats, différentiel WHS | Partie complète saisie et exportée |
| L5 Swing v1 | Capture/import, pose, phases (adresse, haut, impact, finish), tempo, rotations, tête, angle de colonne, conseils par règles | Analyse d'une vidéo de face et de profil |
| L6 Swing v2 | Estimations vitesse de club, vitesse de balle, carry, distance totale, calibration | Écart mesuré face à un launch monitor si tu y as accès |

Ordre proposé : L0 → L1 → L2 → L3 → L4 → L5 → L6. L4 et L5 peuvent passer avant L3 si tu veux du concret sans dépendre d'OSM.

## Décisions attendues

1. Valider la stack (React) ou imposer la tienne.
2. Utiliser un design system existant (le tien ?) ou en créer un minimal dans L0.
3. Ordre des lots.
