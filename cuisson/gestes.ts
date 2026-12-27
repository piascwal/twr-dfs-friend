/* Les mouvements des créatures photographiées : repos, marche, attaque et chute. Chaque geste est une
   courbe du temps ; `t` va de 0 à 1 sur la durée de l'animation (une boucle pour le repos et la marche). */
import type { Pose } from './pose';
import { O } from './sculpture/os';

const { sin, cos, PI, max } = Math;
const TOUR = PI * 2;

export type Mouvement = 'Repos' | 'Marche' | 'Attaque' | 'KO';
export type Geste = (p: Pose, mouvement: Mouvement, t: number) => void;

/** Monte de 0 à 1 entre `a` et `b`, en douceur. */
const monte = (a: number, b: number, t: number): number => {
  const k = max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** L'élan qui se prend, puis le coup qui part. */
const elan = (t: number): number => monte(0, 0.3, t) - monte(0.32, 0.5, t);
const coup = (t: number): number => monte(0.32, 0.5, t) - monte(0.75, 1.1, t);

function patte(p: Pose, cuisse: number, mollet: number, ph: number, k = 1): void {
  p.tourne(cuisse, -sin(ph) * 0.62 * k);
  p.tourne(mollet, max(0, cos(ph)) * 0.85 * k);
}

export const quadrupede: Geste = (p, mouvement, t) => {
  const ph = t * TOUR;
  p.tourne(O.tete, sin(ph) * 0.05);
  p.tourne(O.traine, 0.1, sin(ph) * 0.3);
  if (mouvement === 'Repos') p.tourne(O.torse, sin(ph) * 0.025);
  if (mouvement === 'Marche') {
    patte(p, O.brasG, O.avantG, ph);
    patte(p, O.brasD, O.avantD, ph + PI);
    patte(p, O.cuisseG, O.molletG, ph + PI * 0.9);
    patte(p, O.cuisseD, O.molletD, ph - PI * 0.1);
    p.saut.y += Math.abs(sin(ph)) * 0.08;
    p.tourne(O.torse, sin(ph * 2) * 0.06);
  }
  if (mouvement === 'Attaque') {
    const [a, c] = [elan(t), coup(t)];
    p.tourne(O.torse, -0.45 * a + 0.16 * c);
    p.tourne(O.brasG, -0.95 * a - 0.4 * c);
    p.tourne(O.brasD, -0.75 * a - 0.2 * c);
    p.tourne(O.tete, -0.35 * a + 0.45 * c);
    p.tourne(O.flotte, 0.75 * a + 0.2 * c);
    p.saut.z += 0.42 * c - 0.15 * a;
  }
  if (mouvement === 'KO') chavire(p, t, 0.5);
};

/** Tombe sur le flanc. */
function chavire(p: Pose, t: number, bas: number): void {
  const k = monte(0, 0.8, t);
  p.corps.z += 1.45 * k;
  p.saut.y -= bas * k;
}

/** Le dragon marche peu : il se soulève d'un battement d'ailes, et crache en tendant le cou. */
export const dragon: Geste = (p, mouvement, t) => {
  const ph = t * TOUR;
  const vole = mouvement === 'Marche';
  const bat = sin(ph) * (vole ? 0.62 : 0.1) + (vole ? 0.08 : -0.12);
  const plie = sin(ph - 0.9) * (vole ? 0.5 : 0.07);
  for (const [bras, avant, main, c] of [
    [O.brasG, O.avantG, O.mainG, 1],
    [O.brasD, O.avantD, O.mainD, -1],
  ] as const) {
    p.tourne(bras, 0, 0, bat * c);
    p.tourne(avant, 0, 0, plie * c);
    p.tourne(main, 0, 0, plie * 0.7 * c);
  }
  p.tourne(O.traine, 0.05 * sin(ph), sin(ph) * 0.16);
  p.tourne(O.tete, sin(ph) * 0.05, 0);
  if (vole) {
    p.saut.y += 0.55 - sin(ph - 0.6) * 0.16;
    p.corps.x += 0.16;
    p.tourne(O.cuisseG, 0.6);
    p.tourne(O.cuisseD, 0.75);
    p.tourne(O.tete, -0.1);
  }
  if (mouvement === 'Attaque') {
    const [a, c] = [elan(t), coup(t)];
    p.tourne(O.brasG, 0, 0.2 * a, 0.45 * a - 0.3 * c);
    p.tourne(O.brasD, 0, -0.2 * a, -0.45 * a + 0.3 * c);
    p.tourne(O.torse, -0.22 * a + 0.22 * c);
    p.tourne(O.tete, -0.42 * a + 0.5 * c);
    p.tourne(O.flotte, 0.15 * a + 0.65 * c);
    p.saut.z += 0.25 * c - 0.15 * a;
  }
  if (mouvement === 'KO') {
    const k = monte(0, 0.8, t);
    p.saut.y -= 0.5 * k;
    p.corps.z += 0.3 * k;
    p.tourne(O.brasG, 0, 0, -0.75 * k);
    p.tourne(O.brasD, 0, 0, 0.95 * k);
    p.tourne(O.tete, 0.95 * k, 0.3 * k);
    p.tourne(O.cuisseG, -1.1 * k, 0, 0.4 * k);
    p.tourne(O.cuisseD, -1.1 * k, 0, -0.4 * k);
  }
};

const PATTES_GAUCHES = [O.brasG, O.avantG, O.mainG, O.cuisseG] as const;
const PATTES_DROITES = [O.brasD, O.avantD, O.mainD, O.cuisseD] as const;

export const araignee: Geste = (p, mouvement, t) => {
  const ph = t * TOUR;
  p.saut.y += sin(ph * (mouvement === 'Marche' ? 2 : 1)) * 0.03;
  p.tourne(O.flotte, sin(ph) * 0.12);
  const pas = (os: number, i: number, cote: number): void => {
    const a = ph + (i + (cote > 0 ? 0 : 1)) * PI;
    if (mouvement === 'Marche') p.tourne(os, 0, sin(a) * 0.32, max(0, cos(a)) * 0.24 * cote);
    if (mouvement === 'Attaque' && i === 0) p.tourne(os, -0.9 * elan(t) + 0.3 * coup(t));
    if (mouvement === 'KO') p.tourne(os, 0, 0, -0.75 * monte(0.1, 0.9, t) * cote);
  };
  PATTES_GAUCHES.forEach((os, i) => pas(os, i, 1));
  PATTES_DROITES.forEach((os, i) => pas(os, i, -1));
  if (mouvement === 'Attaque') {
    p.tourne(O.bassin, -0.4 * elan(t) + 0.2 * coup(t));
    p.saut.z += 0.35 * coup(t) - 0.15 * elan(t);
  }
  if (mouvement === 'KO') {
    p.corps.z += PI * monte(0, 0.7, t);
    p.saut.y += sin(monte(0, 0.7, t) * PI) * 0.3 - 0.55 * monte(0.3, 0.9, t);
  }
};

/** La brute, debout, sa masse dans la main droite. */
export const brute: Geste = (p, mouvement, t) => {
  const ph = t * TOUR;
  p.tourne(O.torse, 0.08 + sin(ph) * 0.025);
  p.tourne(O.brasG, -0.3, 0, -0.2);
  p.tourne(O.avantG, -0.8);
  p.tourne(O.brasD, -0.15, 0, 0.18);
  p.tourne(O.avantD, -0.75);
  if (mouvement === 'Marche') {
    const s = sin(ph);
    p.saut.y += Math.abs(cos(ph)) * 0.07 - 0.03;
    p.tourne(O.torse, 0.08, -s * 0.2);
    p.tourne(O.cuisseG, -s * 0.7 - 0.1);
    p.tourne(O.molletG, 0.25 + max(0, cos(ph)) * 0.9);
    p.tourne(O.cuisseD, s * 0.7 - 0.1);
    p.tourne(O.molletD, 0.25 + max(0, -cos(ph)) * 0.9);
    p.tourne(O.brasG, s * 0.5);
    p.tourne(O.brasD, -s * 0.4);
  }
  if (mouvement === 'Attaque') {
    const [a, c] = [elan(t), coup(t)];
    p.tourne(O.torse, -0.3 * a + 0.5 * c, -0.3 * a + 0.35 * c);
    p.tourne(O.brasD, -2.2 * a - 0.7 * c);
    p.tourne(O.avantD, -0.2 * a + 0.5 * c);
    p.tourne(O.brasG, -0.7 * a);
    p.tourne(O.flotte, 0.35 * a + 0.2 * c);
    p.saut.y += 0.15 * a - 0.08 * c;
  }
  if (mouvement === 'KO') {
    const k = monte(0, 0.8, t);
    p.corps.x -= k * 1.45;
    p.saut.y -= 0.6 * k;
    p.tourne(O.brasD, 0, 0, -0.8 * k);
    p.tourne(O.brasG, 0, 0, 0.8 * k);
  }
};
