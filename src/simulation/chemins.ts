/* Recherche de chemin sur la grille du terrain. `trouveChemin` mène un héros au point touché en contournant
   relief, eau et bâtiments (A*, puis lignes droites) ; `prochainPas`, plus simple, sert à l'IA. */
import { CASE } from '../donnees/reglages';
import { distance } from './carte';
import { casesOccupees, libre, type Obstacle } from './obstacles';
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
  return s !== SOL.eau && s !== SOL.mare && s !== SOL.roche && s !== SOL.arbre;
};

const caseDe = (p: Vec): number =>
  Math.min(CASES - 1, Math.max(0, Math.floor(p.y / CASE))) * CASES +
  Math.min(CASES - 1, Math.max(0, Math.floor(p.x / CASE)));

const centreDe = (i: number): Vec => ({
  x: ((i % CASES) + 0.5) * CASE,
  y: (Math.floor(i / CASES) + 0.5) * CASE,
});

type Passage = (i: number) => boolean;

/** Coin coupé : on ne passe pas en diagonale entre deux cases bloquées. */
function diagonaleLibre(i: number, dx: number, dy: number, passe: Passage): boolean {
  if (dx === 0 || dy === 0) return true;
  return passe(i + dx) && passe(i + dy * CASES);
}

/** Appelle `f` pour chaque case voisine où l'on peut aller, avec la longueur du pas. */
function voisines(i: number, passe: Passage, f: (n: number, cout: number) => void): void {
  const x = i % CASES;
  const y = Math.floor(i / CASES);
  for (const [dx, dy] of VOISINS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= CASES || ny >= CASES) continue;
    const n = ny * CASES + nx;
    if (passe(n) && diagonaleLibre(i, dx, dy, passe)) f(n, dx !== 0 && dy !== 0 ? Math.SQRT2 : 1);
  }
}

/** Prochain point où aller pour rejoindre `but` en contournant les obstacles (ou `but` s'il est proche). */
export function prochainPas(de: Vec, but: Vec): Vec {
  const depart = caseDe(de);
  const arrivee = caseDe(but);
  if (depart === arrivee) return but;
  const venu = new Int32Array(CASES * CASES).fill(-1);
  venu[arrivee] = arrivee;
  const file = [arrivee];
  const passe: Passage = (n) => marchable(n) || n === depart;
  // on part du but pour connaître, depuis le départ, la case suivante
  for (let k = 0; k < file.length; k++) {
    const i = file[k] ?? 0;
    if (i === depart) break;
    voisines(i, passe, (n) => {
      if (venu[n] !== -1) return;
      venu[n] = i;
      file.push(n);
    });
  }
  const suivant = venu[depart] ?? -1;
  if (suivant < 0) return but;
  return suivant === arrivee ? but : centreDe(suivant);
}

/** File de priorité (tas binaire) : la case de plus petit score sort la première. */
class Tas {
  private readonly cases: number[] = [];
  private readonly scores: number[] = [];

  get vide(): boolean {
    return this.cases.length === 0;
  }

  private echange(a: number, b: number): void {
    [this.cases[a], this.cases[b]] = [this.cases[b]!, this.cases[a]!];
    [this.scores[a], this.scores[b]] = [this.scores[b]!, this.scores[a]!];
  }

  ajoute(c: number, score: number): void {
    let i = this.cases.push(c) - 1;
    this.scores.push(score);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.scores[parent]! <= this.scores[i]!) break;
      this.echange(i, parent);
      i = parent;
    }
  }

  retire(): number {
    const premier = this.cases[0]!;
    this.echange(0, this.cases.length - 1);
    this.cases.pop();
    this.scores.pop();
    for (let i = 0; ;) {
      let petit = i;
      for (const f of [2 * i + 1, 2 * i + 2])
        if (f < this.cases.length && this.scores[f]! < this.scores[petit]!) petit = f;
      if (petit === i) return premier;
      this.echange(i, petit);
      i = petit;
    }
  }
}

/** Cases du départ jusqu'à l'arrivée, ou jusqu'à la case atteinte la plus proche si elle est inaccessible. */
function casesDuChemin(depart: number, arrivee: number, passe: Passage): number[] {
  const venu = new Int32Array(CASES * CASES).fill(-1);
  const cout = new Float32Array(CASES * CASES).fill(Infinity);
  const but = centreDe(arrivee);
  const reste = (i: number): number => distance(centreDe(i), but) / CASE;
  const tas = new Tas();
  cout[depart] = 0;
  tas.ajoute(depart, reste(depart));
  let meilleure = depart;
  while (!tas.vide) {
    const i = tas.retire();
    if (reste(i) < reste(meilleure)) meilleure = i;
    if (i === arrivee) break;
    voisines(i, passe, (n, pas) => {
      const c = (cout[i] ?? 0) + pas;
      if (c >= (cout[n] ?? 0) - 1e-4) return;
      cout[n] = c;
      venu[n] = i;
      tas.ajoute(n, c + reste(n));
    });
  }
  const chemin: number[] = [];
  for (let i = meilleure; i !== depart && i >= 0; i = venu[i] ?? -1) chemin.push(i);
  return chemin.reverse();
}

/** Pas de vérification le long d'une ligne droite, en mètres. */
const PAS_LIGNE = 0.5;

function ligneLibre(liste: readonly Obstacle[], de: Vec, a: Vec): boolean {
  const l = distance(de, a);
  // un peu de marge de chaque côté, pour ne pas raser les coins
  const marge = { x: (-(a.y - de.y) / (l || 1)) * 0.4, y: ((a.x - de.x) / (l || 1)) * 0.4 };
  for (let d = PAS_LIGNE; d < l; d += PAS_LIGNE) {
    const p = { x: de.x + ((a.x - de.x) * d) / l, y: de.y + ((a.y - de.y) * d) / l };
    for (const s of [-1, 1])
      if (!libre(liste, de, { x: p.x + marge.x * s, y: p.y + marge.y * s })) return false;
  }
  return libre(liste, de, a);
}

/** Jusqu'où (en cases) on cherche la sortie d'un obstacle : plus que le rayon de la citadelle. */
const RAYON_SORTIE = 4;

/** Case libre la plus proche d'un point pris dans un obstacle, en s'éloignant de son centre. */
function sortie(liste: readonly Obstacle[], de: Vec, passe: Passage): number | null {
  const depart = caseDe(de);
  let mieux: number | null = null;
  let ecart = Infinity;
  for (let dy = -RAYON_SORTIE; dy <= RAYON_SORTIE; dy++)
    for (let dx = -RAYON_SORTIE; dx <= RAYON_SORTIE; dx++) {
      const x = (depart % CASES) + dx;
      const y = Math.floor(depart / CASES) + dy;
      if (x < 0 || y < 0 || x >= CASES || y >= CASES || !passe(y * CASES + x)) continue;
      const c = centreDe(y * CASES + x);
      const d = distance(c, de);
      if (d >= ecart || !libre(liste, de, c)) continue;
      [mieux, ecart] = [y * CASES + x, d];
    }
  return mieux;
}

/** Points de passage de `de` jusqu'à `vers` (ou au plus près), en lignes droites entre les obstacles. */
export function trouveChemin(liste: readonly Obstacle[], de: Vec, vers: Vec): Vec[] {
  if (ligneLibre(liste, de, vers)) return [{ ...vers }];
  const occupees = casesOccupees(liste);
  const arrivee = caseDe(vers);
  const passe: Passage = (i) => marchable(i) && !occupees[i];
  // au pied d'un mur ou sous un bâtiment qui vient de sortir de terre : on commence par s'en dégager
  const dehors = passe(caseDe(de)) ? null : sortie(liste, de, passe);
  const cases = casesDuChemin(dehors ?? caseDe(de), arrivee, passe);
  if (dehors !== null) cases.unshift(dehors);
  const points = cases.map(centreDe);
  if (cases.at(-1) === arrivee && libre(liste, points.at(-1) ?? de, vers)) points[points.length - 1] = vers;
  const lignes: Vec[] = [];
  let ici = de;
  for (let i = 0; i < points.length; i++) {
    const suivant = points[i + 1];
    if (suivant && ligneLibre(liste, ici, suivant)) continue;
    ici = points[i]!;
    lignes.push({ ...ici });
  }
  return lignes;
}

/** Cases reliées au centre de la carte à pied (calculé une fois) : le reste est enclavé. */
const RELIEES: Uint8Array = (() => {
  const vues = new Uint8Array(CASES * CASES);
  const depart = caseDe({ x: (CASES * CASE) / 2, y: (CASES * CASE) / 2 });
  const file = [depart];
  vues[depart] = 1;
  while (file.length)
    voisines(file.pop() ?? 0, marchable, (n, cout) => {
      if (vues[n] || cout > 1) return;
      vues[n] = 1;
      file.push(n);
    });
  return vues;
})();

/** Un point d'où l'on peut rejoindre le reste de la carte à pied (pas une poche fermée). */
export const relie = (p: Vec): boolean => RELIEES[caseDe(p)] === 1;
