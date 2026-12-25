/* Les mouvements des bêtes à quatre pattes et des créatures ailées. */
import { O } from '../sculpture/os';
import { monte } from './gestes';
import type { Pose } from './pose';

const { sin, cos, PI, max } = Math;

export interface Allure {
  /** Part de course (0 à l'arrêt, 1 en pleine course) et phase du pas. */
  marche: number;
  phase: number;
  temps: number;
  /** Avancement de l'attaque en cours (0 à 1), ou -1. */
  attaque: number;
  /** Avancement de la chute (0 à 1), ou -1. */
  chute: number;
}

function patte(p: Pose, cuisse: number, mollet: number, ph: number, k: number): void {
  p.tourne(cuisse, -sin(ph) * 0.62 * k);
  p.tourne(mollet, max(0, cos(ph)) * 0.85 * k);
}

export function quadrupede(p: Pose, a: Allure): void {
  const souffle = sin(a.temps * 2);
  const m = a.marche;
  patte(p, O.brasG, O.avantG, a.phase, m);
  patte(p, O.brasD, O.avantD, a.phase + PI, m);
  patte(p, O.cuisseG, O.molletG, a.phase + PI * 0.9, m);
  patte(p, O.cuisseD, O.molletD, a.phase - PI * 0.1, m);
  p.saut.y += Math.abs(sin(a.phase)) * 0.05 * m + souffle * 0.006;
  p.tourne(O.torse, sin(a.phase * 2) * 0.05 * m + souffle * 0.012, 0);
  p.tourne(O.tete, souffle * 0.05 + 0.08 * m, sin(a.temps * 0.7) * 0.22 * (1 - m));
  p.tourne(O.traine, sin(a.temps * 1.7) * 0.1, sin(a.temps * 2.3) * 0.4);
  p.tourne(O.flotte, 0.1 + max(0, souffle) * 0.08);
  if (a.attaque >= 0) {
    const arme = monte(0, 0.3, a.attaque) - monte(0.32, 0.48, a.attaque);
    const mord = monte(0.32, 0.48, a.attaque) - monte(0.65, 1, a.attaque);
    p.tourne(O.torse, -0.42 * arme + 0.16 * mord);
    p.tourne(O.brasG, -0.95 * arme - 0.3 * mord);
    p.tourne(O.brasD, -0.75 * arme - 0.1 * mord);
    p.tourne(O.tete, -0.35 * arme + 0.45 * mord);
    p.tourne(O.flotte, 0.75 * arme);
    p.saut.z += 0.42 * mord - 0.12 * arme;
  }
  if (a.chute >= 0) {
    const k = monte(0, 0.5, a.chute);
    p.corps.z += 1.5 * k;
    p.saut.y -= 0.5 * k;
  }
}

/** Créature ailée : elle plane, bat des ailes, et pique pour frapper. */
export function ailee(p: Pose, a: Allure, vive: boolean): void {
  const v = vive ? 34 : 5.2;
  const b = sin(a.temps * v) * (vive ? 0.32 : 0.55);
  p.saut.y += (vive ? 0.35 : 0.55) + sin(a.temps * (vive ? 2.4 : 5.2) - 0.8) * 0.12;
  p.tourne(O.brasG, 0, 0, b + 0.1);
  p.tourne(O.brasD, 0, 0, -b - 0.1);
  p.tourne(O.avantG, 0, 0, sin(a.temps * v - 0.9) * (vive ? 0.12 : 0.5));
  p.tourne(O.avantD, 0, 0, -sin(a.temps * v - 0.9) * (vive ? 0.12 : 0.5));
  p.corps.x += 0.28 * a.marche;
  p.tourne(O.cuisseG, 0.35 * a.marche + sin(a.temps * 2) * 0.05);
  p.tourne(O.cuisseD, 0.35 * a.marche - sin(a.temps * 2) * 0.05);
  p.tourne(O.traine, 0.15 + sin(a.temps * 2.6) * 0.16, sin(a.temps * 1.9) * 0.12);
  p.tourne(O.tete, sin(a.temps * 1.3) * 0.06, sin(a.temps * 0.8) * 0.2);
  if (a.attaque >= 0) {
    const pique = monte(0.2, 0.46, a.attaque) - monte(0.6, 1, a.attaque);
    p.corps.x += 0.75 * pique;
    p.saut.z += 0.6 * pique;
    p.saut.y -= 0.35 * pique;
  }
  if (a.chute >= 0) {
    const k = monte(0, 0.6, a.chute);
    p.corps.x -= 1.4 * k;
    p.saut.y -= 1.1 * k;
  }
}
