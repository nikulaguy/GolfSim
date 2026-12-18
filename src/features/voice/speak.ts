/** Annonce vocale (F15) via la synthèse vocale du système, en français */
export const canSpeak = (): boolean =>
  typeof window !== "undefined" && "speechSynthesis" in window;

export const speak = (text: string): void => {
  if (!canSpeak()) {
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  window.speechSynthesis.speak(utterance);
};

interface HoleAnnouncement {
  holeNumber: number;
  par: number | null;
  /** Distance au centre déjà formulée pour la voix, ex. « 142 mètres » */
  centerSpoken: string | null;
  /** Dénivelé en mètres, positif en montée */
  delta: number | null;
}

/** « Trou 7, par 4, 142 mètres du centre, 3 mètres de montée » */
export const holeAnnouncement = ({
  holeNumber,
  par,
  centerSpoken,
  delta,
}: HoleAnnouncement): string => {
  const parts = [`Trou ${holeNumber}`];
  if (par !== null) {
    parts.push(`par ${par}`);
  }
  if (centerSpoken) {
    parts.push(`${centerSpoken} du centre`);
  }
  const rounded = delta === null ? 0 : Math.round(delta);
  if (rounded !== 0) {
    const meters = Math.abs(rounded);
    parts.push(
      `${meters} mètre${meters > 1 ? "s" : ""} de ${rounded > 0 ? "montée" : "descente"}`
    );
  }
  return parts.join(", ");
};
