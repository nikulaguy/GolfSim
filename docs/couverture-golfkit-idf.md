# Couverture GolfKit en Île-de-France

Vérifié le 17/12/2026.

## Constat principal

- Le repo `Grassy-Inc/golfkit` ne contient **aucune donnée de golf**. Ce sont des exemples d'appel et des snippets MCP. Le service et sa base sont fermés ("The GolfKit service itself is not open source").
- Les données sont servies par une API payante à l'appel (`api.golfkit.dev`, clé `gk_live_...`, crédit de démarrage gratuit).
- Le README précise : "Hole data is mostly US". Couverture annoncée : 30 000+ golfs recherchables, 18 000 avec trous cartographiés, 11 000+ avec élévation lidar, majoritairement aux US.
- En dehors des US, la géométrie des trous (green, fairway, bunkers, tees) provient d'OpenStreetMap (`osm/README.md`). Un golf sans trous `golf=hole` + `golf=green` dans OSM n'a donc pas de GPS par trou.

## Méthode

Sans clé API, vérification faite via la recherche publique de Grassy (grassy.golf/search, même éditeur que GolfKit), par nom de golf, commune et mots-clés "FR-IDF", "Île-de-France", "Paris". **Limite :** cet index public n'est pas garanti identique à la base GolfKit. Le niveau de détail (trous, green avant/centre/arrière, élévation) n'est pas visible sans `list_holes` via l'API.

## Les 5 golfs demandés

| Golf | Trouvé |
| --- | --- |
| Bussy-Guermantes | Non |
| Lésigny (Réveillon) | Non |
| Val d'Europe / Disneyland | Non |
| Crécy (Golf de la Brie) | Non |
| Saint-Germain-lès-Corbeil | Non |

Contrôles positifs pour valider la recherche : "Ozoir" et "Etiolles" retournent bien leur golf.

## Golfs IDF trouvés (31 entrées)

**Seine-et-Marne (77)** : Golf d'Ozoir-la-Ferrière

**Essonne (91)** : Golf d'Étiolles, Golf de Verrières-le-Buisson, Golf de Val Grand (Bondoufle), Golf de Mennecy Chevannes, Golf Bluegreen Saint-Aubin, Golf de Gif-Chevry, Golf du Stade Français Courson

**Yvelines (78)** : Le Golf National (Albatros, Aigle, Oiselet), Golf L'Oiselet (Magny-les-Hameaux), Racing Club de France La Boulie, Golf de Fourqueux, Golf de Saint-Germain-en-Laye, Golf de Noisy-le-Roi, Golf de Saint-Nom-la-Bretèche, Golf de Feucherolles, Golf du Château de Rochefort, Golf du Tremblay, Golf de Seraincourt, Golf des Yvelines (Grosrouvre), Golf du Château de la Chouette

**Val-d'Oise (95)** : Golf International de Roissy, Golf d'Ecancourt, Golf de Gadancourt, Golf du Prieuré

**Hauts-de-Seine (92)** : Le Golf de Paris (Saint-Cloud), Golf du Haras Lupin (Vaucresson)

**Val-de-Marne (94)** : Golf d'Ormesson

**Paris (75)** : Open Golf Club (8e), Oaks of St. George (localisation imprécise)

Niveau de données par golf : **non vérifiable sans clé API.** Aucun n'affiche de signe de cartographie détaillée côté site public.

## Golfs IDF manquants

L'Île-de-France compte environ 150 golfs. Moins de 35 apparaissent. La Seine-et-Marne, ta zone de jeu, n'a qu'une entrée (Ozoir). Exemples absents testés : les 5 golfs demandés, Fontainebleau, Torcy.

## Conclusion

GolfKit n'est pas une base fiable pour un GPS en jeu sur tes parcours. Pistes :

1. **OpenStreetMap direct** (Overpass API, gratuit, ODbL) : c'est déjà la source de GolfKit hors US. Vérifier pour chaque golf la présence de `golf=hole`, `golf=green`, `golf=tee`. Si absent, tu peux cartographier toi-même tes 5 golfs dans OSM (1 à 2 h par parcours).
2. **Élévation** : IGN LiDAR HD (gratuit, couverture France) remplace le lidar GolfKit.
3. **Confirmer GolfKit** : créer une clé (crédit gratuit), puis `search_courses` + `list_holes` sur les 5 golfs. Coût estimé < 0,05 $.
