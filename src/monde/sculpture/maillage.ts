/* Transforme une sculpture en maillage : on mesure les distances sur une grille (par petits cubes, en ne
   gardant que les formes proches), puis un sommet par case traversée par la surface (« surface nets »). */
import type { BufferGeometry } from 'three';
import { lis } from './lecture';
import { Peau, PLI } from './peau';
import type { Sculpture, Trait } from './sculpture';

/** Cases sur le côté d'un cube de calcul. */
const CUBE = 6;

interface Grille {
  min: [number, number, number];
  n: [number, number, number];
  pas: number;
  valeurs: Float32Array;
  /** Formes proches de chaque cube traversé par la surface (null : cube vide ou plein). */
  cubes: (Trait[] | null)[];
  nc: [number, number, number];
}

function cadre(traits: readonly Trait[], pas: number): Grille {
  const min: [number, number, number] = [1e6, 1e6, 1e6];
  const max: [number, number, number] = [-1e6, -1e6, -1e6];
  for (const t of traits) {
    if (t.mode !== 'ajoute') continue;
    for (const a of [0, 1, 2] as const) {
      min[a] = Math.min(min[a], t.forme.centre[a] - t.forme.portee - pas * 2);
      max[a] = Math.max(max[a], t.forme.centre[a] + t.forme.portee + pas * 2);
    }
  }
  const nc = [0, 1, 2].map((a) => Math.ceil(((max[a] ?? 0) - (min[a] ?? 0)) / pas / CUBE)) as [
    number,
    number,
    number,
  ];
  const n = nc.map((c) => c * CUBE + 1) as [number, number, number];
  return { min, n, pas, nc, valeurs: new Float32Array(n[0] * n[1] * n[2]).fill(1), cubes: [] };
}

function remplit(g: Grille, traits: readonly Trait[]): void {
  const [nx, ny] = g.n;
  const demi = (CUBE * g.pas) / 2;
  const diagonale = demi * Math.sqrt(3);
  for (let cz = 0; cz < g.nc[2]; cz++)
    for (let cy = 0; cy < g.nc[1]; cy++)
      for (let cx = 0; cx < g.nc[0]; cx++) {
        const x0 = g.min[0] + cx * CUBE * g.pas;
        const y0 = g.min[1] + cy * CUBE * g.pas;
        const z0 = g.min[2] + cz * CUBE * g.pas;
        const m: [number, number, number] = [x0 + demi, y0 + demi, z0 + demi];
        const proches = traits.filter(({ forme: f, fond }) => {
          const e = Math.hypot(m[0] - f.centre[0], m[1] - f.centre[1], m[2] - f.centre[2]);
          return e < f.portee + diagonale + fond + PLI;
        });
        const d = proches.length ? lis(proches, ...m) : 1;
        const traverse = proches.length > 0 && Math.abs(d) < diagonale * 1.9;
        g.cubes.push(traverse ? proches : null);
        if (!traverse && d > 0) continue;
        for (let k = 0; k <= CUBE; k++)
          for (let j = 0; j <= CUBE; j++)
            for (let i = 0; i <= CUBE; i++) {
              const o = ((cz * CUBE + k) * ny + cy * CUBE + j) * nx + cx * CUBE + i;
              g.valeurs[o] = traverse ? lis(proches, x0 + i * g.pas, y0 + j * g.pas, z0 + k * g.pas) : -1;
            }
      }
}

/** Coins d'une case, et ses douze arêtes. */
const COINS = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1] as const);
const ARETES = [
  [0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7],
] as const; // prettier-ignore

/** Point moyen des arêtes coupées par la surface dans une case (null si elle ne la traverse pas). */
function pointCase(g: Grille, i: number, j: number, k: number): [number, number, number] | null {
  const [nx, ny] = g.n;
  const v = COINS.map(([a, b, c]) => g.valeurs[((k + c) * ny + j + b) * nx + i + a] ?? 1);
  const p: [number, number, number] = [0, 0, 0];
  let n = 0;
  for (const [a, b] of ARETES) {
    const va = v[a] ?? 1;
    const vb = v[b] ?? 1;
    if (va < 0 === vb < 0) continue;
    const t = va / (va - vb);
    const ca = COINS[a] as readonly [number, number, number];
    const cb = COINS[b] as readonly [number, number, number];
    for (const x of [0, 1, 2] as const) p[x] += ca[x] + (cb[x] - ca[x]) * t;
    n++;
  }
  if (!n) return null;
  return [
    g.min[0] + (i + p[0] / n) * g.pas,
    g.min[1] + (j + p[1] / n) * g.pas,
    g.min[2] + (k + p[2] / n) * g.pas,
  ];
}

/** Relie les cases voisines autour de chaque arête de la grille coupée par la surface. */
function tisse(g: Grille, sommets: Map<number, number>, peau: Peau): void {
  const [nx, ny] = g.n;
  const pas = [1, nx, nx * ny] as const;
  for (const o of sommets.keys())
    for (const a of [0, 1, 2] as const) {
      const dedans = (g.valeurs[o] ?? 1) < 0;
      if (dedans === (g.valeurs[o + pas[a]] ?? 1) < 0) continue;
      const u = pas[(a + 1) % 3] ?? 1;
      const v = pas[(a + 2) % 3] ?? 1;
      const q = [o, o - u, o - u - v, o - v].map((c) => sommets.get(c));
      const [q0, q1, q2, q3] = q;
      if (q0 === undefined || q1 === undefined || q2 === undefined || q3 === undefined) continue;
      if (dedans) peau.carre(q0, q1, q2, q3);
      else peau.carre(q0, q3, q2, q1);
    }
}

/** Maille la sculpture avec des cases de `pas` mètres. */
export function maille(s: Sculpture, pas: number): BufferGeometry {
  const g = cadre(s.traits, pas);
  remplit(g, s.traits);
  const peau = new Peau(pas);
  const sommets = new Map<number, number>();
  const [nx, ny] = g.n;
  for (let c = 0; c < g.cubes.length; c++) {
    const traits = g.cubes[c];
    if (!traits) continue;
    const cx = c % g.nc[0];
    const cy = Math.floor(c / g.nc[0]) % g.nc[1];
    const cz = Math.floor(c / (g.nc[0] * g.nc[1]));
    for (let k = cz * CUBE; k < (cz + 1) * CUBE; k++)
      for (let j = cy * CUBE; j < (cy + 1) * CUBE; j++)
        for (let i = cx * CUBE; i < (cx + 1) * CUBE; i++) {
          const p = pointCase(g, i, j, k);
          if (p) sommets.set((k * ny + j) * nx + i, peau.sommet(traits, p));
        }
  }
  tisse(g, sommets, peau);
  const geometrie = peau.geometrie();
  geometrie.userData.visage = s.visage;
  geometrie.userData.encre = s.encre;
  return geometrie;
}
