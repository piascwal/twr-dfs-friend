/* L'habillage du maillage : où tombe exactement chaque sommet (calé sur la limite entre deux matières, pour
   des coutures nettes), sa couleur, sa matière, l'ombre des creux et les os qui le portent. */
import { BufferAttribute, BufferGeometry } from 'three';
import { lis, type Lecture } from './lecture';
import type { Trait } from './sculpture';

/** Largeur du partage entre deux os voisins, en mètres. */
export const PLI = 0.045;

type P3 = [number, number, number];
type Champ = (x: number, y: number, z: number) => number;

/** Pente d'un champ de distance en un point. */
function pente(f: Champ, p: P3, e: number): P3 {
  const [x, y, z] = p;
  return [
    (f(x + e, y, z) - f(x - e, y, z)) / (2 * e),
    (f(x, y + e, z) - f(x, y - e, z)) / (2 * e),
    (f(x, y, z + e) - f(x, y, z - e)) / (2 * e),
  ];
}

const point = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const memeAllure = (a: Trait, b: Trait): boolean =>
  a.couleur.every((v, i) => v === b.couleur[i]) &&
  a.motif.every((v, i) => v === b.motif[i]) &&
  a.matiere === b.matiere &&
  a.equipe === b.equipe &&
  b.fond > 0;

/** Le champ qui s'annule sur la limite entre la matière d'ici et sa voisine la plus proche. */
function limite(traits: readonly Trait[], ici: Trait, p: P3, pas: number): Champ | null {
  let ecart = pas * 1.05;
  let champ: Champ | null = null;
  const di = ici.forme.distance(...p);
  for (const t of traits) {
    if (t === ici || t.mode === 'creuse' || memeAllure(ici, t)) continue;
    const peinture = t.mode === 'peint' || ici.mode === 'peint';
    const v = t.forme.distance(...p);
    const e = Math.abs(peinture ? (t.mode === 'peint' ? v : di) : v - di);
    if (e >= ecart) continue;
    ecart = e;
    const p1 = ici.mode === 'peint' ? ici : t;
    champ = peinture
      ? p1.forme.distance
      : (x, y, z): number => t.forme.distance(x, y, z) - ici.forme.distance(x, y, z);
  }
  return champ;
}

/** Amène le point à la fois sur la surface et sur la limite entre deux matières. */
function cale(traits: readonly Trait[], p: P3, bord: Champ, pas: number): P3 {
  const surface: Champ = (x, y, z) => lis(traits, x, y, z);
  let q: P3 = [...p];
  for (let i = 0; i < 4; i++) {
    const e = pas * 0.2;
    const a = pente(surface, q, e);
    const b = pente(bord, q, e);
    const [fa, fb] = [surface(...q), bord(...q)];
    const [aa, bb, ab] = [point(a, a), point(b, b), point(a, b)];
    const det = aa * bb - ab * ab;
    if (det < 0.02) break;
    const u = (fa * bb - fb * ab) / det;
    const v = (fb * aa - fa * ab) / det;
    q = [q[0] - a[0] * u - b[0] * v, q[1] - a[1] * u - b[1] * v, q[2] - a[2] * u - b[2] * v];
  }
  return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < pas * 1.1 ? q : p;
}

interface Sommet {
  p: P3;
  traits: readonly Trait[];
}

export class Peau {
  private readonly sommets: Sommet[] = [];
  private readonly positions: number[] = [];
  private readonly normales: number[] = [];
  private readonly couleurs: number[] = [];
  private readonly matieres: number[] = [];
  private readonly motifs: number[] = [];
  private readonly os: number[] = [];
  private readonly poids: number[] = [];
  private readonly index: number[] = [];
  /** Un sommet par matière qui passe par ce point. */
  private readonly habilles = new Map<string, number>();
  private readonly rang = new Map<Trait, number>();
  private readonly lecture: Lecture = { d: 0, trait: null };

  constructor(private readonly pas: number) {}

  sommet(traits: readonly Trait[], brut: P3): number {
    lis(traits, ...brut, this.lecture);
    const ici = this.lecture.trait;
    const bord = ici && limite(traits, ici, brut, this.pas);
    this.sommets.push({ traits, p: bord ? cale(traits, brut, bord, this.pas) : brut });
    return this.sommets.length - 1;
  }

  /** Deux triangles, de la matière qui règne au milieu des quatre sommets. */
  carre(a: number, b: number, c: number, d: number): void {
    const s = [a, b, c, d].map((i) => this.sommets[i] as Sommet);
    const m = [0, 1, 2].map((k) => s.reduce((v, x) => v + (x.p[k] ?? 0), 0) / 4) as P3;
    const traits = (s[0] as Sommet).traits;
    const n = pente((x, y, z) => lis(traits, x, y, z), m, this.pas * 0.4);
    const e = this.pas * 0.15 + lis(traits, ...m);
    lis(traits, m[0] - n[0] * e, m[1] - n[1] * e, m[2] - n[2] * e, this.lecture);
    const t = this.lecture.trait ?? (traits[0] as Trait);
    const [i, j, k, l] = [a, b, c, d].map((v) => this.habille(v, t)) as [number, number, number, number];
    const court = (u: Sommet, v: Sommet): number =>
      Math.hypot(u.p[0] - v.p[0], u.p[1] - v.p[1], u.p[2] - v.p[2]);
    if (court(s[0] as Sommet, s[2] as Sommet) <= court(s[1] as Sommet, s[3] as Sommet))
      this.index.push(i, j, k, i, k, l);
    else this.index.push(i, j, l, j, k, l);
  }

  private habille(i: number, t: Trait): number {
    const r = this.rang.get(t) ?? this.rang.size;
    this.rang.set(t, r);
    const cle = `${i}/${r}`;
    const connu = this.habilles.get(cle);
    if (connu !== undefined) return connu;
    const { p, traits } = this.sommets[i] as Sommet;
    const propre = t.fond === 0 && t.mode === 'ajoute';
    const champ: Champ = propre ? t.forme.distance : (x, y, z) => lis(traits, x, y, z);
    const g = pente(champ, p, this.pas * 0.5);
    const l = Math.hypot(...g) || 1;
    const n: P3 = [g[0] / l, g[1] / l, g[2] / l];
    const ombre = this.creux(traits, p, n);
    this.positions.push(...p);
    this.normales.push(...n);
    for (const c of t.couleur) this.couleurs.push(c * ombre);
    this.matieres.push(t.matiere.metal, t.matiere.rugosite, t.matiere.lueur, t.equipe ? 1 : 0);
    this.motifs.push(...t.motif);
    this.attache(traits, t, p);
    const neuf = this.positions.length / 3 - 1;
    this.habilles.set(cle, neuf);
    return neuf;
  }

  /** Ombre des creux : ce que les formes voisines cachent du ciel. */
  private creux(tr: readonly Trait[], [x, y, z]: P3, [nx, ny, nz]: P3): number {
    let o = 0;
    for (const [d, p] of [
      [0.03, 9],
      [0.075, 5],
      [0.15, 2.2],
    ] as const)
      o += Math.max(0, d - lis(tr, x + nx * d, y + (ny + 0.25) * d, z + nz * d)) * p;
    return Math.max(0.36, 1 - o * 0.95);
  }

  private attache(traits: readonly Trait[], gagnant: Trait, p: P3): void {
    const parts = new Map<number, number>();
    if (!gagnant.rigide)
      for (const t of traits) {
        if (t.mode !== 'ajoute' || t.rigide) continue;
        const v = Math.exp(-Math.max(0, t.forme.distance(...p)) / PLI);
        if (v > 0.03) parts.set(t.os, Math.max(parts.get(t.os) ?? 0, v ** 2));
      }
    if (!parts.size) parts.set(gagnant.os, 1);
    const tri = [...parts].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = tri.reduce((s, [, v]) => s + v, 0);
    // en 255es dont la somme tombe juste : le moindre écart déplacerait le sommet de plusieurs millimètres
    const parts255 = [0, 1, 2, 3].map((i) => Math.round(((tri[i]?.[1] ?? 0) / total) * 255));
    parts255[0] = 255 - (parts255[1] ?? 0) - (parts255[2] ?? 0) - (parts255[3] ?? 0);
    for (let i = 0; i < 4; i++) {
      this.os.push(tri[i]?.[0] ?? 0);
      this.poids.push((parts255[i] ?? 0) / 255);
    }
  }

  geometrie(): BufferGeometry {
    const g = new BufferGeometry();
    const flottants = (nom: string, v: number[]): void => {
      g.setAttribute(nom, new BufferAttribute(new Float32Array(v), 3));
    };
    flottants('position', this.positions);
    flottants('normal', this.normales);
    flottants('color', this.couleurs);
    const octets = (v: number[]): BufferAttribute =>
      new BufferAttribute(
        Uint8Array.from(v, (x) => Math.round(x * 255)),
        4,
        true,
      );
    g.setAttribute('aMatiere', octets(this.matieres));
    g.setAttribute('aMotif', octets(this.motifs));
    g.setAttribute('aPoids', octets(this.poids));
    g.setAttribute('aOs', new BufferAttribute(Uint8Array.from(this.os), 4));
    g.setIndex(new BufferAttribute(Uint32Array.from(this.index), 1));
    return g;
  }
}
