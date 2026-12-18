# Couverture OpenStreetMap des golfs d'Île-de-France

Fichier généré par `pnpm data` : ne pas modifier à la main.

Données OSM du 17/12/2026 13:35 (heure de Paris), source : https://api.openstreetmap.org/api/0.6.

## Méthode

- Tous les objets `leisure=golf_course` d'Île-de-France connus (93), practices et doublons inclus.
- Chaque trou (`golf=hole`) est rattaché au green le plus proche de la fin de sa ligne de jeu (30 m max) et aux départs proches de son début (40 m max).
- **Complet** : au moins 9 trous, dont 90 % rattachés à un green. GPS par trou possible (avant, centre, arrière du green).
- **Partiel** : trous ou greens présents mais incomplets. GPS dégradé.
- **Absent** : ni trou ni green. Partie possible en mode score seul.
- Altitude : MNT LiDAR HD de l'IGN, complété par le RGE ALTI 1 m là où le LiDAR manque.

## Synthèse

| Statut | Nombre |
| --- | --- |
| Complet | 56 |
| Partiel | 17 |
| Absent | 20 |

## Détail

| Golf | Statut | Trous | Trous avec green | Greens | Départs | Altitude | OSM |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exclusiv Golf de Courson | Complet | 36 | 36 | 36 | 133 | Oui | [w155575427](https://www.openstreetmap.org/way/155575427) |
| Golf Bluegreen Rueil-Malmaison | Complet | 9 | 9 | 8 | 10 | Oui | [w425982307](https://www.openstreetmap.org/way/425982307) |
| Golf d'Ableiges | Complet | 27 | 27 | 28 | 6 | Oui | [r20324338](https://www.openstreetmap.org/relation/20324338) |
| Golf d'Ecancourt | Complet | 9 | 9 | 5 | 9 | Oui | [w74463795](https://www.openstreetmap.org/way/74463795) |
| Golf d'Étiolles | Complet | 25 | 25 | 25 | 51 | Oui | [w194844502](https://www.openstreetmap.org/way/194844502) |
| Golf d’Ormesson | Complet | 18 | 18 | 19 | 58 | Oui | [w27486869](https://www.openstreetmap.org/way/27486869) |
| Golf d'Ozoir-la-Ferrière | Complet | 27 | 27 | 28 | 75 | Oui | [w28684357](https://www.openstreetmap.org/way/28684357) |
| Golf de Béthemont | Complet | 18 | 18 | 18 | 25 | Oui | [r1310109](https://www.openstreetmap.org/relation/1310109) |
| Golf de Buc-Toussus | Complet | 12 | 12 | 16 | 0 | Oui | [w156015232](https://www.openstreetmap.org/way/156015232) |
| Golf de Bussy-Guermantes | Complet | 27 | 27 | 27 | 47 | Oui | [r375467](https://www.openstreetmap.org/relation/375467) |
| Golf de Cély | Complet | 18 | 18 | 19 | 53 | Oui | [w23009387](https://www.openstreetmap.org/way/23009387) |
| Golf de Cergy Vauréal | Complet | 18 | 18 | 21 | 26 | Oui | [r17130632](https://www.openstreetmap.org/relation/17130632) |
| Golf de Domont-Montmorency | Complet | 18 | 18 | 19 | 51 | Oui | [w111797453](https://www.openstreetmap.org/way/111797453) |
| Golf de Feucherolles | Complet | 18 | 18 | 17 | 59 | Oui | [w47473272](https://www.openstreetmap.org/way/47473272) |
| Golf de Fontainebleau | Complet | 18 | 18 | 20 | 56 | Oui | [w42287906](https://www.openstreetmap.org/way/42287906) |
| Golf de Gadancourt | Complet | 18 | 18 | 18 | 48 | Oui | [r21184875](https://www.openstreetmap.org/relation/21184875) |
| Golf de Gif-sur-Yvette Chevry | Complet | 9 | 9 | 10 | 0 | Oui | [r19268438](https://www.openstreetmap.org/relation/19268438) |
| Golf de Guerville | Complet | 18 | 18 | 20 | 56 | Oui | [w168102447](https://www.openstreetmap.org/way/168102447) |
| Golf de Joyenval | Complet | 37 | 37 | 35 | 179 | Oui | [r2351017](https://www.openstreetmap.org/relation/2351017) |
| Golf de l'Île Fleurie | Complet | 9 | 9 | 18 | 18 | Oui | [w166523254](https://www.openstreetmap.org/way/166523254) |
| Golf de l'Isle Adam | Complet | 18 | 18 | 19 | 93 | Oui | [w166054741](https://www.openstreetmap.org/way/166054741) |
| Golf de Lésigny-Réveillon | Complet | 36 | 36 | 38 | 144 | Oui | [w28797766](https://www.openstreetmap.org/way/28797766) |
| Golf de Marivaux | Complet | 18 | 18 | 18 | 56 | Oui | [w166326788](https://www.openstreetmap.org/way/166326788) |
| Golf de Marolles-en-Brie | Complet | 18 | 18 | 18 | 18 | Oui | [r19211100](https://www.openstreetmap.org/relation/19211100) |
| Golf de Mennecy Chevannes | Complet | 18 | 18 | 30 | 44 | Oui | [w209108682](https://www.openstreetmap.org/way/209108682) |
| Golf de Montgriffon | Complet | 19 | 18 | 21 | 0 | Oui | [r7743283](https://www.openstreetmap.org/relation/7743283) |
| Golf de Noisy le Roi | Complet | 9 | 9 | 9 | 19 | Oui | [w22604155](https://www.openstreetmap.org/way/22604155) |
| Golf de Paris | Complet | 15 | 15 | 24 | 27 | Oui | [r9926146](https://www.openstreetmap.org/relation/9926146) |
| Golf de Roissy | Complet | 18 | 18 | 24 | 0 | Oui | [w87256088](https://www.openstreetmap.org/way/87256088) |
| Golf de Rosny-sous-Bois | Complet | 9 | 9 | 11 | 17 | Oui | [w23279540](https://www.openstreetmap.org/way/23279540) |
| Golf de Saint-Cloud | Complet | 36 | 36 | 38 | 63 | Oui | [w22752042](https://www.openstreetmap.org/way/22752042) |
| Golf de Saint-Germain-en-Laye | Complet | 27 | 27 | 34 | 66 | Oui | [w1350321773](https://www.openstreetmap.org/way/1350321773) |
| Golf de Saint-Nom la Bretêche | Complet | 35 | 35 | 32 | 54 | Oui | [w22604082](https://www.openstreetmap.org/way/22604082) |
| Golf de Saint-Ouen l'Aumône | Complet | 9 | 9 | 11 | 9 | Oui | [r444895](https://www.openstreetmap.org/relation/444895) |
| Golf de Sénart | Complet | 18 | 18 | 20 | 53 | Oui | [r2849080](https://www.openstreetmap.org/relation/2849080) |
| Golf de Seraincourt | Complet | 18 | 18 | 18 | 43 | Oui | [w42303198](https://www.openstreetmap.org/way/42303198) |
| Golf de Thiverval-Grignon | Complet | 18 | 18 | 23 | 0 | Oui | [w1055963578](https://www.openstreetmap.org/way/1055963578) |
| Golf de Vaires-Torcy | Complet | 9 | 9 | 12 | 7 | Oui | [w31513841](https://www.openstreetmap.org/way/31513841) |
| Golf de Val Grand | Complet | 18 | 18 | 18 | 5 | Oui | [w24809232](https://www.openstreetmap.org/way/24809232) |
| Golf de Verrières-le-Buisson | Complet | 9 | 9 | 10 | 9 | Oui | [w213162073](https://www.openstreetmap.org/way/213162073) |
| Golf de Villennes | Complet | 24 | 23 | 24 | 68 | Oui | [w85447354](https://www.openstreetmap.org/way/85447354) |
| Golf de Viltain Saint-Marc | Complet | 18 | 18 | 18 | 61 | Oui | [r14180078](https://www.openstreetmap.org/relation/14180078) |
| Golf départemental | Complet | 9 | 9 | 9 | 9 | Oui | [r17333547](https://www.openstreetmap.org/relation/17333547) |
| Golf des Yvelines | Complet | 27 | 26 | 29 | 74 | Oui | [w120946651](https://www.openstreetmap.org/way/120946651) |
| Golf Disneyland | Complet | 27 | 27 | 28 | 111 | Oui | [r62114](https://www.openstreetmap.org/relation/62114) |
| Golf du Château de la Chouette | Complet | 18 | 18 | 18 | 0 | Oui | [r21742414](https://www.openstreetmap.org/relation/21742414) |
| Golf du Château de Rochefort | Complet | 18 | 18 | 20 | 33 | Oui | [w242406556](https://www.openstreetmap.org/way/242406556) |
| Golf du Coudray-Montceaux | Complet | 27 | 27 | 29 | 39 | Oui | [w23068336](https://www.openstreetmap.org/way/23068336) |
| Golf du Haras de Jardy | Complet | 9 | 9 | 12 | 21 | Oui | [r19268500](https://www.openstreetmap.org/relation/19268500) |
| Golf du Haras Lupin | Complet | 9 | 9 | 15 | 11 | Oui | [w167467631](https://www.openstreetmap.org/way/167467631) |
| Golf du Parc du Tremblay | Complet | 9 | 9 | 10 | 66 | Oui | [w174117499](https://www.openstreetmap.org/way/174117499) |
| Golf du Tremblay | Complet | 18 | 18 | 18 | 0 | Oui | [w184742274](https://www.openstreetmap.org/way/184742274) |
| Golf National | Complet | 40 | 39 | 51 | 140 | Oui | [w290619725](https://www.openstreetmap.org/way/290619725) |
| Paris International Golf Club | Complet | 18 | 18 | 21 | 89 | Oui | [w49038958](https://www.openstreetmap.org/way/49038958) |
| Racing Club de France - Golf de la Boulie | Complet | 45 | 45 | 48 | 43 | Oui | [w1408185825](https://www.openstreetmap.org/way/1408185825) |
| Rouge | Complet | 20 | 20 | 23 | 20 | Oui | [w1350396782](https://www.openstreetmap.org/way/1350396782) |
| Crécy Golf Club | Partiel | 27 | 0 | 0 | 0 | Oui | [w41736051](https://www.openstreetmap.org/way/41736051) |
| Golf de Forges Les Bains | Partiel | 0 | 0 | 9 | 0 | Oui | [w159969048](https://www.openstreetmap.org/way/159969048) |
| Golf de Fourqueux | Partiel | 27 | 1 | 1 | 0 | Oui | [w47473334](https://www.openstreetmap.org/way/47473334) |
| Golf de l'Île de loisirs de Bois-le-Roi | Partiel | 9 | 0 | 0 | 0 | Oui | [w25995180](https://www.openstreetmap.org/way/25995180) |
| Golf de la Grande Vallée | Partiel | 9 | 8 | 11 | 35 | Oui | [w27134737](https://www.openstreetmap.org/way/27134737) |
| Golf de Maisons Laffitte | Partiel | 9 | 6 | 10 | 7 | Oui | [r7886332](https://www.openstreetmap.org/relation/7886332) |
| Golf de Maudétour | Partiel | 0 | 0 | 2 | 0 | Oui | [w145189474](https://www.openstreetmap.org/way/145189474) |
| Golf de Meaux-Boutigny | Partiel | 27 | 22 | 27 | 0 | Oui | [w1019723368](https://www.openstreetmap.org/way/1019723368) |
| Golf de Saint-Aubin | Partiel | 33 | 0 | 0 | 0 | Oui | [r19230188](https://www.openstreetmap.org/relation/19230188) |
| Golf de Saint-Germain-lès-Corbeil | Partiel | 18 | 1 | 1 | 4 | Oui | [r19218935](https://www.openstreetmap.org/relation/19218935) |
| Golf de Saint-Quentin en Yvelines | Partiel | 42 | 36 | 37 | 122 | Oui | [w22673458](https://www.openstreetmap.org/way/22673458) |
| Golf de Villarceaux | Partiel | 0 | 0 | 3 | 0 | Oui | [w148729889](https://www.openstreetmap.org/way/148729889) |
| Golf des Boucles de Seine | Partiel | 24 | 1 | 1 | 1 | Oui | [w42285314](https://www.openstreetmap.org/way/42285314) |
| Golf du château d’Augerville | Partiel | 18 | 3 | 5 | 25 | Oui | [w594773158](https://www.openstreetmap.org/way/594773158) |
| Golf du Prieuré | Partiel | 4 | 4 | 7 | 11 | Oui | [w42346959](https://www.openstreetmap.org/way/42346959) |
| Golf ParisLongchamp | Partiel | 0 | 0 | 5 | 0 | Oui | [w579387325](https://www.openstreetmap.org/way/579387325) |
| Golf sans nom | Partiel | 0 | 0 | 3 | 0 | Oui | [r11110556](https://www.openstreetmap.org/relation/11110556) |
| Golf Bluegreen Bellefontaine | Absent | 0 | 0 | 0 | 0 | Non | [w687955612](https://www.openstreetmap.org/way/687955612) |
| Golf Clément Ader | Absent | 0 | 0 | 0 | 0 | Non | [r2915032](https://www.openstreetmap.org/relation/2915032) |
| Golf de l'Hermitage | Absent | 0 | 0 | 0 | 0 | Non | [w685169687](https://www.openstreetmap.org/way/685169687) |
| Golf de l'Yvette | Absent | 0 | 0 | 0 | 0 | Non | [w299046267](https://www.openstreetmap.org/way/299046267) |
| Golf de la Croix des Anges | Absent | 0 | 0 | 0 | 0 | Non | [w1447253378](https://www.openstreetmap.org/way/1447253378) |
| Golf de la Forteresse | Absent | 0 | 0 | 0 | 0 | Non | [w243804869](https://www.openstreetmap.org/way/243804869) |
| Golf de la Marsaudière | Absent | 0 | 0 | 0 | 0 | Non | [w343687533](https://www.openstreetmap.org/way/343687533) |
| Golf de Villacoublay-Air | Absent | 0 | 0 | 0 | 0 | Non | [w47422171](https://www.openstreetmap.org/way/47422171) |
| Golf de Villarceaux | Absent | 0 | 0 | 0 | 0 | Non | [w148729888](https://www.openstreetmap.org/way/148729888) |
| Golf éducatif de Collégien | Absent | 0 | 0 | 0 | 0 | Non | [w1398563959](https://www.openstreetmap.org/way/1398563959) |
| Golf Isabella | Absent | 0 | 0 | 0 | 0 | Non | [w47473145](https://www.openstreetmap.org/way/47473145) |
| Golf sans nom | Absent | 0 | 0 | 0 | 0 | Non | [w1071941781](https://www.openstreetmap.org/way/1071941781) |
| Golf sans nom | Absent | 0 | 0 | 0 | 0 | Non | [w123654812](https://www.openstreetmap.org/way/123654812) |
| Golf sans nom | Absent | 0 | 0 | 0 | 0 | Non | [w1263279760](https://www.openstreetmap.org/way/1263279760) |
| Golf sans nom | Absent | 0 | 0 | 0 | 0 | Non | [w921867815](https://www.openstreetmap.org/way/921867815) |
| Golf sans nom | Absent | 0 | 0 | 0 | 0 | Non | [w87253546](https://www.openstreetmap.org/way/87253546) |
| La Vaucouleurs Golf Club | Absent | 0 | 0 | 0 | 0 | Non | [w817784239](https://www.openstreetmap.org/way/817784239) |
| Practice de Golf du Château de Villiers-le-Mahieu | Absent | 0 | 0 | 0 | 0 | Non | [w830322596](https://www.openstreetmap.org/way/830322596) |
| Practice Golf | Absent | 0 | 0 | 0 | 0 | Non | [w186903193](https://www.openstreetmap.org/way/186903193) |
| Privé (domaine Dassault) | Absent | 0 | 0 | 0 | 0 | Non | [w56236701](https://www.openstreetmap.org/way/56236701) |
