# PWA compagnon de golf : plan priorisé et spécifications fonctionnelles

Version 1, 17/12/2026. À valider avant tout code.
Décisions prises : PWA mobile, React, Design System Frontguys, données OSM extraites au build, altitude IGN, analyse de swing par vidéo uniquement, cible RGAA 4.1 niveau AA.

## 1. Cadre

**Utilisateur** : un golfeur, joue principalement en Île-de-France, en partie et au practice, téléphone en main ou en poche.

**Objectifs** :
1. Jouer sans regarder longtemps l'écran : distances fiables en 2 secondes, score saisi en 3 touches.
2. Comprendre son jeu : historique, statistiques, différentiel WHS.
3. Progresser au practice : analyse vidéo du swing, conseils concrets.

**Hors périmètre v1** : compte utilisateur, synchronisation cloud, multijoueur, réseau social, montre connectée, capteurs externes, conseil de club par IA.

**Contraintes** :
- Hors ligne obligatoire une fois le golf téléchargé (réseau faible sur parcours).
- Aucune donnée personnelle ni vidéo envoyée sur un serveur.
- HTTPS (requis pour GPS et caméra).
- Données parcours dépendantes d'OSM : 57 golfs IDF complets, 15 partiels, 22 absents (voir `couverture-osm-idf.md`).

## 2. Plan priorisé

Priorité : **P0** indispensable au MVP, **P1** forte valeur juste après, **P2** utile, **P3** optionnel.

| Ordre | Jalon | Fonctions | Priorité | Critère de sortie |
| --- | --- | --- | --- | --- |
| 1 | Socle | F01, F02, F20, audit DS | P0 | App installable, hors ligne, 0 erreur axe, composants DS manquants listés |
| 2 | Données parcours | F21, F22 | P0 | GeoJSON + altitude des 72 golfs complets ou partiels |
| 3 | **MVP terrain** | F04, F05, F06, F07, F08, F10, F11 | P0 | 18 trous joués en réel à Bussy, Lésigny ou Disneyland sans blocage |
| 4 | Suivi du jeu | F12, F13, F14 | P1 | Historique, stats et différentiel WHS justes sur 3 parties |
| 5 | Confort en jeu | F03, F09, F15 | P1 | Partie jouée avec annonces vocales, mesure de coups |
| 6 | **Swing v1** | F16, F17, F18 | P1 | Analyse de face et de profil, conseils cohérents sur 10 vidéos |
| 7 | Swing v2 | F19 | P2 | Écart mesuré face à un launch monitor, ou estimations masquées si l'écart est trop grand |
| 8 | Contribution OSM | F23 | P3 | Crécy et Saint-Germain-lès-Corbeil complétés dans OSM |

Raison de l'ordre : le terrain est l'usage quotidien et dépend de données déjà prêtes pour 3 de tes 5 golfs. Le swing v1 est indépendant et peut passer en 3e position si tu préfères.

## 3. Spécifications fonctionnelles

Format par fonction : objectif, règles de gestion (RG), critères d'acceptation (CA), états, accessibilité.

### F01 Installation et hors ligne (P0)

- RG1 : l'app est installable (manifest, icônes, `display: standalone`, orientation libre).
- RG2 : l'app (code) fonctionne sans réseau après la première visite.
- RG3 : un golf est disponible hors ligne une fois téléchargé (F04). Les tuiles orthophoto de son emprise sont mises en cache (zoom 15 à 19).
- RG4 : une nouvelle version s'annonce par un message non bloquant, appliquée au prochain lancement, **jamais pendant une partie**.
- CA : en mode avion, un golf téléchargé s'ouvre, la carte et les distances s'affichent.
- États : hors ligne (bandeau discret), espace de stockage insuffisant (alerte avec taille requise).

### F02 Autorisations GPS et caméra (P0)

- RG1 : demande au moment du besoin (début de partie pour le GPS, première capture pour la caméra), jamais au lancement.
- RG2 : un écran explique l'usage avant la demande système.
- RG3 : refus : l'app reste utilisable (score sans GPS, import vidéo sans caméra) et indique comment réactiver.
- CA : refuser le GPS ne bloque pas la saisie de score.

### F03 Profil joueur (P1)

- Champs : index WHS, unité (mètres par défaut, yards), main dominante (droitier, gaucher), départ habituel, distances moyennes par club (optionnel).
- RG1 : la main dominante inverse les repères de l'analyse de swing.
- RG2 : les distances par club alimentent l'indication « club suggéré » en F07 (affichée seulement si renseignées).

### F04 Choix du golf (P0)

- Liste des golfs IDF issus de F21, triés par distance si GPS autorisé, sinon alphabétique.
- Recherche par nom ou commune, favoris épinglés en tête.
- Chaque golf affiche son **statut de données** : Complet, Partiel, Absent, avec explication en une phrase.
- RG1 : « Absent » : partie possible en mode score seul, sans GPS par trou.
- RG2 : « Partiel » : distances limitées aux éléments présents (ex. bout de ligne de trou si aucun green).
- RG3 : bouton « Télécharger pour hors ligne » avec taille estimée, progression, suppression.
- CA : Bussy-Guermantes, Lésigny-Réveillon et Golf Disneyland affichent « Complet ».

### F05 Parcours, départ et carte de score du golf (P0)

- Choix du parcours pour les golfs à plusieurs boucles (ex. Lésigny 36 trous, Disneyland 27).
- Par trou : par et handicap du trou repris d'OSM (`par`, `handicap`) si présents, sinon saisis une fois puis mémorisés.
- Départ : couleur choisie, Slope et SSS (Course Rating) saisis une fois par départ, mémorisés.
- RG1 : sans Slope ni SSS, la partie est possible mais le différentiel WHS n'est pas calculé (indiqué clairement).
- Limite : le regroupement des trous en boucles n'est pas fiable dans OSM, une étape de correction manuelle est prévue.

### F06 Démarrer une partie (P0)

- Paramètres : golf, parcours, départ, 9 ou 18 trous, trou de départ (1 ou 10), formule (stroke play, stableford).
- RG1 : une seule partie en cours. Reprise automatique après fermeture de l'app.
- RG2 : verrouillage écran évité pendant la partie (Wake Lock), désactivable.
- CA : fermer l'app au trou 7 puis la rouvrir ramène au trou 7, score conservé.

### F07 Vue trou en jeu (P0, fonction centrale)

Affichage principal, lisible en un coup d'œil :
- Distance **centre du green**, en très grand.
- Distances **avant** et **arrière** du green.
- Dénivelé joueur vers centre du green (m, signe + ou −) et **distance jouée** estimée.
- Précision GPS actuelle.
- Numéro, par et handicap du trou, score en cours.

Affichage secondaire :
- Carte orthophoto orientée départ vers green, position du joueur, green, obstacles.
- Obstacles (bunkers, eau, hors limites si cartographiés) : distance pour atteindre et pour passer.
- Pente du green : sens dominant et pourcentage, sur demande.
- Club suggéré si F03 renseigné.

Règles :
- RG1 : avant et arrière = points d'entrée et de sortie du green sur la ligne joueur vers centre du green.
- RG2 : distances mises à jour à chaque position GPS, affichage lissé pour éviter le scintillement.
- RG3 : précision > 10 m : avertissement visible. > 25 m : distances grisées et marquées « imprécises ».
- RG4 : distance jouée = distance + dénivelé × coefficient (1 par défaut, réglable). Libellée « estimation ».
- RG5 : joueur à plus de 1 km du golf : message, pas de distances.
- RG6 : golf partiel : seules les valeurs calculables s'affichent, les autres indiquent « non cartographié ».
- CA : sur un green cartographié, l'écart entre distance centre affichée et mesure sur la carte est inférieur à 3 m (hors erreur GPS).

### F08 Changement de trou (P0)

- RG1 : passage automatique au trou suivant quand le joueur entre dans la zone de départ suivante, **avec confirmation** (bandeau « Passer au trou 8 ? », validé en un geste ou ignoré).
- RG2 : navigation manuelle précédent, suivant, liste des trous.
- RG3 : jamais de changement de trou sans action si un score n'est pas saisi, une invite propose la saisie.

### F09 Mesure de coup (P1)

- Bouton « Marquer mon coup » : enregistre la position, puis distance parcourue en direct jusqu'à la balle.
- RG1 : coups mesurés attachés au trou, au club si choisi.
- RG2 : alimente les distances moyennes par club (F03) après au moins 5 mesures, avec médiane.

### F10 Saisie du score (P0)

- Par trou : coups (compteur + et −, pré rempli au par), putts, fairway touché (gauche, centre, droite, sans objet sur par 3), pénalités, sortie de bunker.
- GIR calculé automatiquement (coups − putts ≤ par − 2).
- RG1 : saisie possible depuis la vue trou en 3 touches au plus pour le cas courant.
- RG2 : modification possible de tout trou jusqu'à la clôture de la partie.
- RG3 : stableford calculé avec les coups reçus (index, Slope, SSS, par, handicap des trous).
- CA : une partie de 18 trous saisie sans GPS produit les mêmes totaux qu'une carte papier.

### F11 Carte de score et fin de partie (P0)

- Tableau des trous : par, coups, putts, stableford, totaux aller, retour, total.
- Résumé : brut, net, stableford, putts, fairways, GIR, pénalités.
- Clôture : confirmation, puis partie en lecture seule (réouverture possible).
- Abandon : partie conservée et marquée « incomplète ».

### F12 Historique et statistiques (P1)

- Liste des parties : date, golf, score, stableford, différentiel.
- Statistiques sur 5, 10, 20 parties ou toutes : moyenne de score, putts par trou, % fairways, % GIR, score moyen par type de trou (par 3, 4, 5), distribution des scores (eagle à triple et plus), tendance.
- RG1 : un graphique a toujours un équivalent en tableau.
- RG2 : filtres par golf et par période.

### F13 Différentiel WHS (P1)

- Différentiel = (113 / Slope) × (score brut ajusté − SSS − PCC), PCC = 0 par défaut.
- Score brut ajusté : maximum double bogey net par trou.
- Index estimé : moyenne des 8 meilleurs différentiels sur les 20 dernières parties éligibles.
- RG1 : affiché comme **estimation personnelle**, jamais comme index officiel FFGolf.
- Point à vérifier en développement : règles exactes de calcul sur 9 trous.

### F14 Sauvegarde (P1)

- Export JSON complet (parties, profil, réglages, sans vidéos), import avec aperçu et confirmation.
- RG1 : rappel d'export après 5 parties non sauvegardées (les données d'un navigateur peuvent être effacées).

### F15 Mode terrain : voix et plein soleil (P1)

- Annonce vocale à la demande (bouton) ou automatique au changement de trou : « Trou 7, par 4, 142 mètres du centre, 3 mètres de montée ».
- Thème plein soleil : contrastes renforcés, tailles agrandies.
- RG1 : annonces automatiques désactivées par défaut.

### F16 Capture et import de vidéo de swing (P1)

- Capture directe (caméra arrière) ou import depuis la galerie, y compris ralentis 120 ou 240 i/s.
- Guide de cadrage : vue de face ou de profil, corps entier visible, téléphone fixe à hauteur de hanche, distance indicative 3 m.
- Détection automatique d'un mauvais cadrage (corps coupé, trop sombre, trop loin) avec message.
- RG1 : vidéos stockées localement, supprimables, taille totale affichée.
- RG2 : durée max 10 s, découpage automatique autour du swing.

### F17 Analyse de swing (P1)

- Détection des phases : adresse, haut de backswing, impact, finish.
- Mesures (vue de face) : déplacement latéral de la tête et des hanches, inclinaison des épaules.
- Mesures (vue de profil) : angle de colonne à l'adresse et à l'impact, maintien de la posture, rotation estimée des hanches et des épaules.
- Tempo : ratio backswing / downswing (référence courante autour de 3 pour 1).
- Lecture : vidéo image par image, squelette superposé activable, repères des phases.
- Conseils : 1 à 3 conseils maximum, classés par impact, chacun avec l'observation mesurée, la cause probable et un exercice de practice.
- RG1 : chaque conseil est issu d'une règle explicite et documentée. Aucun conseil sans mesure fiable.
- RG2 : niveau de confiance affiché par mesure. Confiance faible : mesure masquée.
- Limite : MediaPipe ne suit ni le club ni la balle. Plan du club et chemin de club non mesurés en v1.

### F18 Bibliothèque et comparaison (P2)

- Liste des swings : date, vue, club, notes.
- Comparaison côte à côte synchronisée sur les phases (deux swings, ou un swing face à une référence personnelle).

### F19 Estimations de balle (P2)

- Vitesse de club estimée (vitesse des mains × rapport de levier), vitesse de balle (facteur de smash par club), carry et distance totale (modèle balistique simple), angle d'attaque uniquement sur vidéo ≥ 240 i/s.
- RG1 : toute valeur affichée avec une fourchette, libellée « estimation ».
- RG2 : calibration : saisie de distances réelles observées au practice pour ajuster les coefficients.
- RG3 : si l'écart de calibration dépasse un seuil défini en développement, la valeur n'est pas affichée.
- Position franche : ces chiffres ne remplacent pas un radar.

### F20 Réglages (P0)

- Unités, thème (système, clair, sombre, plein soleil), voix, coefficient de distance jouée, maintien de l'écran, gestion du stockage, export et import, à propos (sources : © contributeurs OpenStreetMap, ODbL, IGN).

### F21 Pipeline données parcours (P0, technique)

- Extraction OSM au build : périmètre golf, trous (ligne départ vers green, `ref`, `par`, `handicap`), greens, départs, fairways, bunkers, eau.
- Rattachement de chaque green et départ à son trou (proximité de la ligne du trou).
- Rapport de couverture régénéré à chaque build.
- Mention ODbL obligatoire dans l'app.

### F22 Altitude (P0, technique)

- Précalcul via IGN Géoplateforme : altitude des départs, centres de greens, profil le long de chaque trou, grille légère sur chaque green pour la pente.
- En jeu : altitude du joueur interpolée sur la grille précalculée du trou, **pas l'altitude GPS** (trop imprécise).

### F23 Contribution OSM (P3)

- Guide pas à pas pour tracer greens et départs manquants dans iD, prise en compte au build suivant.

## 4. Exigences d'accessibilité transverses (RGAA 4.1, AA)

| Exigence | Critère RGAA |
| --- | --- |
| Contraste texte ≥ 4,5:1, 3:1 pour les grands textes | 3.2 |
| Contraste des composants d'interface et graphiques ≥ 3:1 | 3.3 |
| Carte : alternative textuelle complète (distances, obstacles, dénivelé) | 1.6 |
| Distances et changements de trou annoncés via message de statut, débit limité | 7.5 |
| Focus toujours visible | 10.7 |
| Contenu lisible sans défilement horizontal à 320 px CSS | 10.11 |
| Champs étiquetés, erreurs explicites | 11.1, 11.10 |
| Portrait et paysage | 13.9 |
| Aucun geste complexe obligatoire (pincer, glisser) sur la carte et la vidéo | 13.10 |
| Actions déclenchées au relâchement, annulables | 13.11 |

Compléments : cibles tactiles de 44 × 44 px minimum, `prefers-reduced-motion` respecté, compteurs + et − utilisables au clavier et au lecteur d'écran, résultats de swing en texte structuré. Tests manuels VoiceOver iOS et TalkBack Android à chaque jalon.

## 5. Design System Frontguys : couverture

Composants disponibles (Storybook) utilisables directement : Button, IconButton, LinkButton, Link, FormField, Checkbox, Textarea, Validation, Alert, Badge, Card, Accordion, List, Heading, Text, SrOnly, Stack, Section, Avatar. Icônes utiles : MapPin, Plus, Minus, Upload, Download, Delete, Edit, Calendar, Star, Close, Success, Error, Up, Down.

Constat franc : ce DS est conçu pour un site éditorial. Une app de jeu mobile demande des composants qui n'y figurent pas (liste à confirmer, le catalogue Storybook n'a été lu que partiellement) :
- Compteur numérique (score, putts)
- Groupe de boutons radio ou contrôle segmenté (fairway, formule)
- Select ou liste de choix
- Onglets et barre de navigation basse
- Dialogue et feuille modale (bottom sheet)
- Message temporaire (toast) et message de statut
- Tableau (carte de score)
- Indicateur de progression (téléchargement, analyse)
- Lecteur vidéo image par image
- Bloc chiffre clé (distance en très grand)
- Icônes golf (drapeau, green, bunker, eau, départ)

**Décision (17/12)** : composants créés **dans l'app uniquement**, sans promotion au DS. Ils suivent strictement les normes des composants Frontguys : tokens obligatoires (aucune valeur en dur), CSS Modules, même structure de fichiers, de props et de stories que les composants du DS.

## 6. Risques

| Risque | Impact | Parade |
| --- | --- | --- |
| Données OSM incomplètes ou fausses | Distances fausses | Statut par golf, correction OSM, rapport à chaque build |
| Précision GPS du téléphone | ± 3 à 10 m usuels | Précision affichée, seuils RG3 de F07 |
| Stockage navigateur effacé (iOS) | Perte de l'historique | Export rappelé (F14), stockage persistant demandé |
| Limites caméra du navigateur iOS | Pas de haute cadence en direct | Import de ralentis depuis l'app Appareil photo |
| Estimations de balle trompeuses | Perte de confiance | Fourchettes, calibration, masquage (F19) |
| Instances Overpass instables | Build bloqué | Plusieurs instances en repli, données versionnées |

## 7. Décisions attendues

1. Ordre des jalons : terrain d'abord (reco) ou swing v1 avant.
2. ~~Composants manquants~~ : tranché, dans l'app, normes DS Frontguys.
3. F09, F15, F18 : confirmer la priorité.
4. Hors périmètre v1 confirmé (multijoueur, cloud, montre).
