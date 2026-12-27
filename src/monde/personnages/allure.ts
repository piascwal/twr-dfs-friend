/* L'allure d'un personnage de papier : il pivote pour changer de côté, rebondit en marchant, se tasse puis
   s'étire en frappant, et blanchit sous un coup. Rien que des nombres, à partir du temps. */

/** Héros montrés ainsi ; les autres gardent l'affichage simple. */
export const EN_RELIEF: ReadonlySet<string> = new Set(['mat']);

export interface Allure {
  /** Demi-tour en cours : 0 regarde à droite, π à gauche. */
  tour: number;
  /** Hauteur du rebond, en parts de sa taille. */
  saut: number;
  /** Hauteur du corps (1 : normale) ; sa largeur fait l'inverse. */
  etirement: number;
  /** Penché vers là où il regarde (négatif : en arrière). */
  penche: number;
  /** Blanc du coup reçu, de 0 à 1. */
  eclair: number;
}

/** Ce qu'il faut savoir du personnage ; les temps sont en secondes. */
export interface Gestes {
  tour: number;
  /** Avancement du cycle de marche (deux pas par tour), null à l'arrêt. */
  marche: number | null;
  /** Depuis le début de son attaque et sa vigueur, null s'il ne frappe pas. */
  frappe: { depuis: number; force: number } | null;
  /** Depuis le dernier coup reçu. */
  touche: number;
  aTerre: boolean;
}

/** Durée d'un demi-tour. */
const DEMI_TOUR = 0.24;
const REBOND = 0.055;
const PLEIN_BLANC = 0.06;
const FIN_BLANC = 0.2;

type Etape = readonly [temps: number, valeur: number];
/** Élan ramassé, détente quand le poing part, puis retour. */
const FRAPPE_CORPS: readonly Etape[] = [[0, 0], [0.07, -0.1], [0.16, 0.12], [0.25, -0.03], [0.32, 0]]; // prettier-ignore
const FRAPPE_PENCHE: readonly Etape[] = [[0, 0], [0.07, -0.09], [0.16, 0.16], [0.24, 0.1], [0.32, 0]]; // prettier-ignore
const TOUCHE_CORPS: readonly Etape[] = [[0, -0.13], [0.09, 0.05], [0.2, 0]]; // prettier-ignore

/** Valeur d'une suite d'étapes à cet instant, adoucie entre deux étapes. */
function suis(etapes: readonly Etape[], t: number): number {
  const i = etapes.findIndex(([quand]) => quand > t);
  const [avant, apres] = [etapes[i - 1], etapes[i]];
  if (!avant || !apres) return i < 0 ? 0 : (etapes[0]?.[1] ?? 0);
  const k = (t - avant[0]) / (apres[0] - avant[0]);
  return avant[1] + (apres[1] - avant[1]) * k * k * (3 - 2 * k);
}

/** Fait avancer le demi-tour vers le côté regardé. */
export function pivote(tour: number, gauche: boolean, dt: number): number {
  const but = gauche ? Math.PI : 0;
  const pas = (Math.PI / DEMI_TOUR) * dt;
  return Math.abs(but - tour) <= pas ? but : tour + Math.sign(but - tour) * pas;
}

export function allure(g: Gestes): Allure {
  const eclair = Math.min(1, Math.max(0, 1 - (g.touche - PLEIN_BLANC) / (FIN_BLANC - PLEIN_BLANC)));
  if (g.aTerre) return { tour: g.tour, saut: 0, etirement: 1, penche: 0, eclair };
  const { depuis, force } = g.frappe ?? { depuis: 0, force: 0 };
  const pas = g.marche === null ? 0 : Math.abs(Math.sin(g.marche * 2 * Math.PI));
  const balance = g.marche === null ? 0 : Math.sin(g.marche * 2 * Math.PI) * 0.025 + 0.05;
  const marche = g.marche === null ? 0 : (pas - 0.5) * 0.06;
  return {
    tour: g.tour,
    saut: pas * REBOND,
    etirement: 1 + marche + suis(FRAPPE_CORPS, depuis) * force + suis(TOUCHE_CORPS, g.touche),
    penche: balance + suis(FRAPPE_PENCHE, depuis) * force + suis(TOUCHE_CORPS, g.touche) * 0.8,
    eclair,
  };
}
