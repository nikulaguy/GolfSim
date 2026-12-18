# SimGolf

PWA mobile compagnon de golf : distances GPS, carte de score, analyse de swing vidéo. Golfs d'Île-de-France, données OpenStreetMap et IGN.

## Démarrer

```bash
nvm use        # Node 22
corepack enable
pnpm install
pnpm dev
```

Le paquet `@frontguys/ds` est servi par le registre GitLab déclaré dans `.npmrc`.

## Données parcours

```bash
pnpm data             # reconstruit public/courses depuis l'instantané OSM (data/osm/snapshot.json)
pnpm data --refresh   # nouvel instantané OSM (Overpass, sinon API OSM), environ 4 min
```

Sortie : un fichier JSON par golf dans `public/courses/`, un index, et le rapport `docs/couverture-osm-idf.md`.
Altitude : MNT LiDAR HD de l'IGN, complété par le RGE ALTI 1 m (environ 3 min pour les 73 golfs).

## Documentation

- `docs/plan-specs-fonctionnelles.md` : plan priorisé et specs
- `docs/architecture-lots.md` : architecture
- `docs/couverture-osm-idf.md` : couverture des golfs d'IDF dans OSM
- `AGENTS.md` : conventions de code
