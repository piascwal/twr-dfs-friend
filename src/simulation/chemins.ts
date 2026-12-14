/* Recherche de chemin sur la grille du terrain (en largeur, 8 voisins) : sert à l'IA pour contourner
   le relief et la rivière. Les joueurs, eux, dirigent leur héros à la main. */
import { CASE } from '../donnees/reglages';
import { CASES, TERRAIN, SOL } from './terrain';
import type { Vec } from './types';

const VOISINS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

const marchable = (i: number): boolean => {
  const s = TERRAIN[i];
  return s !== SOL.eau && s !== SOL.roche && s !== SOL.arbre;
};

const caseDe = (p: Vec): number =>
  Math.min(CASES - 1, Math.max(0, Math.floor(p.y / CASE))) * CASES +
  Math.min(CASES - 1, Math.max(0, Math.floor(p.x / CASE)));

const centreDe = (i: number): Vec => ({
  x: ((i % CASES) + 0.5) * CASE,
  y: (Math.floor(i / CASES) + 0.5) * CASE,
});

/** Coin coupé : on ne passe pas en diagonale entre deux cases bloquées. */
function diagonaleLibre(i: number, dx: number, dy: number): boolean {
  if (dx === 0 || dy === 0) return true;
  return marchable(i + dx) && marchable(i + dy * CASES);
}

/** Prochain point où aller pour rejoindre `but` en contournant les obstacles (ou `but` s'il est proche). */
export function prochainPas(de: Vec, but: Vec): Vec {
  const depart = caseDe(de);
  const arrivee = caseDe(but);
  if (depart === arrivee) return but;
  const venu = new Int32Array(CASES * CASES).fill(-1);
  venu[arrivee] = arrivee;
  const file = [arrivee];
  // on part du but pour connaître, depuis le départ, la case suivante
  for (let k = 0; k < file.length; k++) {
    const i = file[k] ?? 0;
    if (i === depart) break;
    const x = i % CASES;
    const y = Math.floor(i / CASES);
    for (const [dx, dy] of VOISINS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= CASES || ny >= CASES) continue;
      const n = ny * CASES + nx;
      if (venu[n] !== -1 || (!marchable(n) && n !== depart) || !diagonaleLibre(i, dx, dy)) continue;
      venu[n] = i;
      file.push(n);
    }
  }
  const suivant = venu[depart] ?? -1;
  if (suivant < 0) return but;
  return suivant === arrivee ? but : centreDe(suivant);
}
