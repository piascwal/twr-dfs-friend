/* Les mouvements des personnages debout : repos, course, coups et sorts. Chaque geste est une courbe du
   temps (0 à 1) ; rien n'est enregistré, tout se calcule. */
import { O } from '../sculpture/os';
import type { Pose } from './pose';

/** Façon de tenir son arme. */
export type Style = 'lourd' | 'lance' | 'baton' | 'tir' | 'lames' | 'poings' | 'orbe' | 'colosse';

const { sin, cos, PI, max, min } = Math;

/** Monte de 0 à 1 entre `a` et `b`, en douceur. */
export const monte = (a: number, b: number, t: number): number => {
  const k = max(0, min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Armement puis frappe : -1 (prêt à frapper) vers 1 (coup porté), puis retour à 0. */
const frappe = (t: number): number => -monte(0, 0.28, t) + 2 * monte(0.28, 0.46, t) - monte(0.62, 1, t);

export function repos(p: Pose, style: Style, t: number): void {
  const souffle = sin(t * 2.1);
  p.saut.y += souffle * 0.008;
  p.tourne(O.torse, 0.05 + souffle * 0.022, -0.12);
  p.tourne(O.tete, -0.02 - souffle * 0.014, 0.12);
  p.tourne(O.cuisseG, -0.16, 0, 0.09);
  p.tourne(O.molletG, 0.18);
  p.tourne(O.cuisseD, 0.12, 0, -0.09);
  p.tourne(O.molletD, 0.1);
  p.tourne(O.traine, 0.06 + souffle * 0.03);
  garde(p, style, souffle);
  p.tourne(O.flotte, 0, t * (style === 'orbe' ? 0 : 0.9));
  if (style === 'orbe') p.saut.y += 0.1 + sin(t * 1.4) * 0.05;
}

/** Position des bras selon l'arme, à l'arrêt comme en course. */
function garde(p: Pose, style: Style, souffle: number): void {
  // la main libre reste levée, poing fermé, comme dans leurs images d'origine
  p.tourne(O.brasG, -0.5, 0, -0.34 + souffle * 0.03);
  p.tourne(O.avantG, -1.45 - souffle * 0.04);
  switch (style) {
    case 'baton':
      p.tourne(O.brasD, -0.35, 0, 0.22);
      p.tourne(O.avantD, -0.5);
      p.tourne(O.mainD, 0.85);
      break;
    case 'tir':
      p.tourne(O.brasD, -0.1, 0, 0.22);
      p.tourne(O.avantD, -0.35);
      p.tourne(O.mainD, 0.45);
      p.tourne(O.brasG, -0.35, -0.5);
      break;
    case 'poings':
    case 'colosse':
      p.tourne(O.brasD, -0.15, 0, 0.18);
      p.tourne(O.avantD, -0.75);
      break;
    default:
      p.tourne(O.brasD, 0.1, 0, 0.18);
      p.tourne(O.avantD, -0.45);
      p.tourne(O.mainD, style === 'lance' ? 0.1 : -0.25);
  }
}

/** Course : `ph` avance avec la distance parcourue. */
export function course(p: Pose, style: Style, ph: number, t: number): void {
  const s = sin(ph);
  const c = cos(ph);
  p.saut.y += Math.abs(c) * 0.075 - 0.03;
  p.tourne(O.bassin, 0.12, s * 0.1);
  p.tourne(O.torse, 0.2, -s * 0.26);
  p.tourne(O.tete, -0.24, s * 0.16);
  p.tourne(O.cuisseG, -s * 0.95 - 0.12);
  p.tourne(O.molletG, 0.35 + max(0, c) * 1.25);
  p.tourne(O.cuisseD, s * 0.95 - 0.12);
  p.tourne(O.molletD, 0.35 + max(0, -c) * 1.25);
  garde(p, style, 0);
  p.tourne(O.brasG, s * 0.65);
  p.tourne(O.brasD, style === 'baton' || style === 'tir' ? -s * 0.15 : -s * 0.5);
  p.tourne(O.traine, 0.75 + sin(t * 11) * 0.1, 0, sin(t * 7) * 0.06);
  p.tourne(O.flotte, 0, t * (style === 'orbe' ? 0 : 0.9));
  if (style === 'orbe') p.saut.y += 0.1;
}

function coup(p: Pose, style: Style, f: number, revers: boolean): void {
  const cote = revers ? -1 : 1;
  switch (style) {
    case 'lance':
      p.tourne(O.torse, 0.12 * f, 0.6 * f);
      p.tourne(O.brasD, -0.55 - 0.65 * f, 0, 0.2);
      p.tourne(O.avantD, 0.35 * f);
      p.tourne(O.mainD, 0.75 + 0.2 * f);
      p.saut.z += 0.18 * f;
      break;
    case 'baton':
    case 'orbe':
      p.tourne(O.torse, 0.14 * f, 0.4 * f);
      p.tourne(O.brasD, -0.95 * f - 0.3);
      p.tourne(O.avantD, 0.25 * f);
      p.tourne(O.mainD, 0.7 * f);
      p.tourne(O.brasG, -0.9 * max(0, f), 0, -0.3);
      break;
    case 'tir':
      p.tourne(O.brasD, -1.15 + 0.18 * max(0, f), 0, 0.05);
      p.tourne(O.avantD, 0.3 - 0.35 * max(0, f));
      p.tourne(O.mainD, 0.75);
      p.tourne(O.brasG, -1.1, -0.35);
      p.tourne(O.torse, -0.12 * max(0, f));
      p.saut.z -= 0.09 * max(0, f);
      break;
    case 'poings':
    case 'colosse': {
      const os = revers ? O.brasG : O.brasD;
      p.tourne(O.torse, 0.16 * f, 0.65 * f * cote);
      p.tourne(os, -0.6 - 0.95 * f);
      p.tourne(os + 1, 0.55 * f);
      p.saut.z += 0.16 * f;
      break;
    }
    case 'lames':
      p.tourne(O.torse, 0.1, 0.95 * f * cote);
      p.tourne(O.brasD, -1.0, 0.5 * f, -0.35 - 0.4 * f);
      p.tourne(O.brasG, -1.0, 0.5 * f, 0.35 - 0.4 * f);
      break;
    default:
      p.tourne(O.torse, 0.3 * f, 0.75 * f * cote);
      p.tourne(O.brasD, -1.35 + 0.75 * f, 0.45 * f, 0.05 - 0.35 * f);
      p.tourne(O.avantD, -0.55 + 0.75 * f);
      p.tourne(O.mainD, 0.25 + 0.75 * f);
      p.tourne(O.brasG, -0.4 * f, 0, -0.1);
  }
}

/** Coup de base, un geste différent une fois sur deux. */
export function attaque(p: Pose, style: Style, t: number, revers: boolean): void {
  coup(p, style, frappe(t), revers);
}

/** Sort au sol : le héros lève les bras et abat son arme en s'accroupissant. */
export function ecrase(p: Pose, t: number): void {
  const haut = monte(0, 0.34, t) - monte(0.36, 0.5, t);
  const bas = monte(0.36, 0.5, t) - monte(0.72, 1, t);
  p.saut.y += haut * 0.42 - bas * 0.24;
  p.tourne(O.torse, -0.35 * haut + 0.62 * bas);
  p.tourne(O.tete, -0.25 * bas);
  p.tourne(O.brasD, -2.7 * haut - 0.95 * bas);
  p.tourne(O.brasG, -2.6 * haut - 0.85 * bas);
  p.tourne(O.mainD, 0.9 * bas);
  p.tourne(O.cuisseG, -0.85 * bas - 0.4 * haut);
  p.tourne(O.cuisseD, -0.55 * bas + 0.3 * haut);
  p.tourne(O.molletG, 1.3 * bas + 0.8 * haut);
  p.tourne(O.molletD, 1.25 * bas + 0.9 * haut);
  p.tourne(O.traine, 1.1 * bas - 0.2 * haut);
}

/** Tour complet sur soi, arme tendue. */
export function tourbillon(p: Pose, t: number): void {
  const k = monte(0, 0.15, t) - monte(0.8, 1, t);
  p.corps.y += monte(0.06, 0.86, t) * PI * 4;
  p.saut.y += sin(monte(0, 1, t) * PI) * 0.26;
  p.tourne(O.torse, 0.12 * k);
  p.tourne(O.brasD, -0.5 * k, 0, -1.15 * k);
  p.tourne(O.brasG, -0.3 * k, 0, 1.05 * k);
  p.tourne(O.cuisseG, -0.5 * k);
  p.tourne(O.molletG, 0.9 * k);
  p.tourne(O.traine, 1.2 * k);
}

/** Ruée : corps lancé vers l'avant. */
export function fonce(p: Pose, t: number): void {
  const k = monte(0, 0.12, t) - monte(0.6, 1, t);
  p.corps.x += 0.55 * k;
  p.saut.y += 0.1 * k;
  p.tourne(O.tete, -0.45 * k);
  p.tourne(O.brasD, -1.25 * k);
  p.tourne(O.brasG, 0.95 * k);
  p.tourne(O.cuisseG, -1.1 * k);
  p.tourne(O.molletG, 1.25 * k);
  p.tourne(O.cuisseD, 0.75 * k);
  p.tourne(O.molletD, 0.35 * k);
  p.tourne(O.traine, 1.25 * k);
}

/** Incantation : arme brandie vers le ciel, corps soulevé. */
export function invoque(p: Pose, t: number): void {
  const k = monte(0, 0.25, t) - monte(0.75, 1, t);
  p.saut.y += 0.34 * k + sin(t * 20) * 0.01 * k;
  p.tourne(O.torse, -0.24 * k);
  p.tourne(O.tete, -0.28 * k);
  p.tourne(O.brasD, -2.35 * k, 0, 0.15 * k);
  p.tourne(O.avantD, 0.35 * k);
  p.tourne(O.mainD, 1.5 * k);
  p.tourne(O.brasG, -0.9 * k, 0, 0.75 * k);
  p.tourne(O.cuisseG, -0.35 * k);
  p.tourne(O.molletG, 0.75 * k);
  p.tourne(O.molletD, 0.4 * k);
  p.tourne(O.traine, 0.7 * k);
}

/** Encaisse un coup. */
export function touche(p: Pose, t: number): void {
  const k = sin(min(1, t) * PI);
  p.tourne(O.torse, -0.3 * k, 0.2 * k);
  p.tourne(O.tete, -0.25 * k);
  p.saut.z -= 0.08 * k;
}

/** Tombe en arrière et reste au sol. */
export function tombe(p: Pose, t: number): void {
  const k = monte(0, 0.42, t);
  p.corps.x -= k * 1.45;
  p.saut.y += sin(min(1, t / 0.42) * PI) * 0.22 - 0.72 * k;
  p.tourne(O.brasD, -0.4 * k, 0, -0.9 * k);
  p.tourne(O.brasG, -0.2 * k, 0, 0.9 * k);
  p.tourne(O.cuisseG, -0.5 * k);
  p.tourne(O.molletG, 0.85 * k);
  p.tourne(O.tete, -0.2 * k);
}

export function victoire(p: Pose, t: number): void {
  p.saut.y += Math.abs(sin(t * 5)) * 0.14;
  p.tourne(O.torse, -0.15);
  p.tourne(O.brasD, -2.7 + sin(t * 5) * 0.12, 0, -0.15);
  p.tourne(O.mainD, 1.3);
  p.tourne(O.brasG, -0.5, 0, 0.6);
}
