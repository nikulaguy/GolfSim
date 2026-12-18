/** Rapport de couverture des golfs, régénéré à chaque build des données (F21) */
import type {
  Course,
  CoverageStatus,
} from "../../src/features/courses/types.ts";

const LABEL: Record<CoverageStatus, string> = {
  complete: "Complet",
  partial: "Partiel",
  missing: "Absent",
};
const ORDER: CoverageStatus[] = ["complete", "partial", "missing"];

const osmLink = (osmId: string): string => {
  const type = osmId.startsWith("r") ? "relation" : "way";
  return `[${osmId}](https://www.openstreetmap.org/${type}/${osmId.slice(1)})`;
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  });

export const coverageReport = (
  courses: Course[],
  source: string,
  osmDate: string
): string => {
  const count = (status: CoverageStatus): number =>
    courses.filter((c) => c.status === status).length;
  const rows = ORDER.flatMap((status) =>
    courses
      .filter((c) => c.status === status)
      .map((c) => {
        const withGreen = c.holes.filter((h) => h.greenId).length;
        const elevation = c.elevationSource ? "Oui" : "Non";
        return `| ${c.name} | ${LABEL[status]} | ${c.holes.length} | ${withGreen} | ${c.greens.length} | ${c.tees.length} | ${elevation} | ${osmLink(c.osmId)} |`;
      })
  );
  return `# Couverture OpenStreetMap des golfs d'Île-de-France

Fichier généré par \`pnpm data\` : ne pas modifier à la main.

Données OSM du ${formatDate(osmDate)} (heure de Paris), source : ${source}.

## Méthode

- Tous les objets \`leisure=golf_course\` d'Île-de-France connus (${courses.length}), practices et doublons inclus.
- Chaque trou (\`golf=hole\`) est rattaché au green le plus proche de la fin de sa ligne de jeu (30 m max) et aux départs proches de son début (40 m max).
- **Complet** : au moins 9 trous, dont 90 % rattachés à un green. GPS par trou possible (avant, centre, arrière du green).
- **Partiel** : trous ou greens présents mais incomplets. GPS dégradé.
- **Absent** : ni trou ni green. Partie possible en mode score seul.
- Altitude : MNT LiDAR HD de l'IGN, complété par le RGE ALTI 1 m là où le LiDAR manque.

## Synthèse

| Statut | Nombre |
| --- | --- |
${ORDER.map((s) => `| ${LABEL[s]} | ${count(s)} |`).join("\n")}

## Détail

| Golf | Statut | Trous | Trous avec green | Greens | Départs | Altitude | OSM |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
`;
};
