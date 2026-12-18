# Analyse de swing : règles et seuils (F17)

Ce document répond à F17 RG1 : chaque conseil vient d'une règle explicite. Le code de référence est `src/features/swing/analysis.ts`.

## Statut des seuils

Seule la référence de tempo (autour de 3 pour 1) vient des specs. Les autres seuils sont des valeurs de départ, choisies pendant le développement. Elles n'ont pas encore été validées sur de vraies vidéos. Il faut les calibrer sur au moins 10 swings, de face et de profil, comme le prévoit le critère de sortie du jalon 6.

## Détection des phases

| Phase | Règle |
|---|---|
| Repère | Le pic de vitesse des mains (milieu des poignets) repère la descente. |
| Adresse | Dernière immobilité avant ce pic, mains sous le milieu du buste. La montée commence quand les mains s'écartent de 5 % de la longueur du buste. |
| Haut du backswing | Point le plus haut des mains entre l'adresse et le pic. |
| Finish | Première immobilité après le pic. |
| Impact | Point le plus bas des mains entre le haut et le finish. |

Les mains sont suivies même peu visibles. Vu de profil, le corps les masque à l'adresse, mais MediaPipe estime leur position de façon stable. La confiance du tempo ne tient donc compte que du haut du backswing et de l'impact.

Angle de vue : il est déduit de la première pose. Si la largeur des épaules dépasse 0,4 fois la longueur du buste, la vue est de face, sinon de profil. L'angle détecté remplace celui choisi à l'import, et l'app le signale.

Immobilité : la vitesse des mains reste sous 8 % du pic pendant 3 images de suite. Comme ces seuils sont relatifs au pic, un ralenti ne fausse pas la détection.

Sur des données de test, un tempo réel de 3 pour 1 est mesuré à 2,7 pour 1. La montée est détectée un peu après son vrai début, d'où une sous-estimation d'environ 10 %. Il faut vérifier cet écart sur de vraies vidéos.

## Confiance (RG2)

| Niveau | Règle |
|---|---|
| Haute | Visibilité minimale des points utilisés, aux images utilisées, d'au moins 0,8. |
| Moyenne | Visibilité d'au moins 0,6. |
| Faible | Visibilité sous 0,6. La mesure est masquée et ne produit aucun conseil. |

Les rotations utilisent la profondeur, que MediaPipe estime. Leur confiance est donc plafonnée à « moyenne » et elles ne déclenchent aucun conseil.

## Conseils

Il y a 3 conseils au maximum, dans cet ordre d'impact :

| Ordre | Conseil | Vue | Déclencheur |
|---|---|---|---|
| 1 | Posture | Profil | Le buste se redresse de plus de 8° entre l'adresse et l'impact. |
| 2 | Sway | Face | Au haut du backswing, les hanches se décalent à l'opposé de la cible de plus de 20 % de la largeur des épaules. |
| 3 | Tête | Face | La tête se déplace latéralement de plus de 25 % de la largeur des épaules entre l'adresse et l'impact. |
| 4 | Tempo rapide | Les deux | Le tempo est sous 2,5 pour 1. |
| 5 | Tempo lent | Les deux | Le tempo est au-dessus de 4 pour 1. |

## Cadrage (F16)

| Problème | Règle |
|---|---|
| Trop sombre | Luminosité moyenne sous 0,25. |
| Corps non détecté | Personne détectée sur moins de 60 % des images. |
| Corps coupé | À la première image, la tête, les épaules, les hanches ou les chevilles sont peu visibles ou à moins de 2 % du bord. |
| Trop loin | Moins de 40 % de la hauteur de l'image entre le nez et les chevilles. |

## Limites

MediaPipe ne suit ni le club ni la balle. Le plan et le chemin de club ne sont donc pas mesurés.

## Estimations de balle (F19)

Ces chiffres ne remplacent pas un radar. Le seul critère de validation est un écart mesuré face à un launch monitor.

| Étape | Règle | Source |
|---|---|---|
| Vitesse des mains | Vitesse maximale du milieu des poignets entre le haut du backswing et l'impact. Points 3D en mètres estimés par MediaPipe, temps corrigé du facteur de ralenti choisi. | Mesure de l'app |
| Vitesse de club | Vitesse des mains × 4,9 | PING Enso, via golf.com : 98 mph de club pour 20 mph de mains chez un joueur de 5 à 12 de handicap |
| Vitesse de balle | Vitesse de club × facteur de smash du club | Moyennes PGA Tour TrackMan (driver 1,48 ; fer 7 1,33 ; PW 1,23) |
| Carry | Vitesse de balle × (carry / vitesse de balle de la moyenne PGA Tour du club) | Moyennes PGA Tour TrackMan |
| Distance totale | Non estimée : pas de donnée de référence fiable pour le roulement. | |
| Angle d'attaque | Non mesuré : MediaPipe ne suit pas le club. | |

Clubs couverts : du driver au pitching wedge. TrackMan ne publie pas de moyenne pour les autres wedges.

Le rapport de 4,9 a été relevé au driver. Il est appliqué à tous les clubs, et la calibration corrige ensuite l'écart.

### Fourchettes et calibration

- Sans calibration, la fourchette est de ±20 %. Après au moins une distance observée, elle passe à ±10 %. Ces deux valeurs sont des choix de développement.
- Calibration (RG2) : pour un swing, tu saisis le carry que tu as observé au practice. Le coefficient appliqué est la médiane des rapports entre carry observé et carry estimé, sur tous les swings.
- Masquage (RG3) : rien n'est affiché si le coefficient sort de 0,5 à 2, ou si l'écart moyen dépasse 15 % (dès 2 distances saisies). Ces seuils sont des choix de développement.
- Si les mains vont à moins de 3 m/s, il n'y a pas d'estimation : le geste n'est pas un swing complet, ou la vitesse de la vidéo est mal réglée.

Sources : [golf.com, PING Enso](https://golf.com/instruction/ping-enso-data-play-smart/) ; [TrackMan, moyennes PGA Tour](https://support.trackmangolf.com/hc/en-us/articles/5089752464667-Shot-Analysis-Tour-Averages-On-PGA-LPGA-Tour).
