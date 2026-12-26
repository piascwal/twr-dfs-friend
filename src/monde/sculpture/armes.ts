/* Les armes des héros : c'est là que passe leur côté légendaire. Chacune reprend le thème de son porteur et
   brille de son énergie ; toutes sont tenues dans la main droite, pointe vers l'avant. */
import type { V3 } from './formes';
import { O } from './os';
import type { Sculpture } from './sculpture';
import { BRONZE } from './teintes';

const NUIT = 0x2b3142;
const M = O.mainD;
const metal = { rigide: true, matiere: 'metal' } as const;
const laque = { rigide: true, matiere: 'laque' } as const;
const cuir = { rigide: true, matiere: 'cuir' } as const;
const lueur = { rigide: true, matiere: 'lueur' } as const;

/** Un arc fin aux deux bouts : lune, lames. */
function croissant(s: Sculpture, os: number, points: readonly V3[], gros: number, teinte: number): void {
  const milieu = Math.floor(points.length / 2);
  for (const bras of [points.slice(0, milieu + 1).reverse(), points.slice(milieu)])
    s.ruban(os, bras, gros, 0.006, teinte, metal);
}

/** Planche de skate aux roues d'énergie, tenue comme une masse. */
export function planche(s: Sculpture): void {
  s.membre(M, [-0.62, 0.79, -0.42], [-0.62, 0.79, 0.62], 0.022, 0.022, 0x3b2b22, cuir);
  s.bloc(M, [-0.62, 0.8, 0.95], [0.02, 0.15, 0.42], 0.02, 0x20283c, laque);
  s.boule(M, [-0.62, 0.8, 1.36], [0.02, 0.15, 0.14], 0x20283c, laque);
  s.bloc(M, [-0.6, 0.8, 0.95], [0.03, 0.12, 0.4], 0.02, 0xe0622a, { ...laque, mode: 'peint' });
  s.bloc(M, [-0.6, 0.8, 0.95], [0.035, 0.055, 0.36], 0.02, 0xf2d8a0, { ...laque, mode: 'peint' });
  for (const z of [0.68, 1.22]) {
    s.bloc(M, [-0.67, 0.8, z], [0.04, 0.11, 0.02], 0.01, BRONZE, metal);
    for (const y of [0.68, 0.92]) s.disque(M, [-0.7, y, z], 0.047, 0.047, 0.028, 0x2fe6ff, lueur);
  }
}

/** Masse à tête de Tarasque. */
export function tarasque(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.4], [-0.62, 0.78, 0.8], 0.028, 0.032, 0x4a2f22, cuir);
  s.boule(M, [-0.62, 0.8, 0.98], [0.16, 0.16, 0.21], 0x3f5a38, laque);
  s.anneau(M, [-0.62, 0.8, 0.98], 0.165, 0.024, BRONZE, { ...metal, rot: [1.57, 0, 0] });
  s.boule(M, [-0.62, 0.8, 1.17], 0.06, 0xff7a1f, lueur);
  for (let i = 0; i < 6; i++) {
    const [c, n] = [Math.cos(i * 1.047), Math.sin(i * 1.047)];
    s.membre(
      M,
      [-0.62 + c * 0.13, 0.8 + n * 0.13, 0.98],
      [-0.62 + c * 0.29, 0.8 + n * 0.29, 1.02],
      0.045,
      0.006,
      0xe9d9b5,
      laque,
    );
  }
}

/** Lance-pompe de vélo du coureur breton. */
export function lance(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.75], [-0.62, 0.78, 0.95], 0.026, 0.026, 0xd7dde8, metal);
  s.membre(M, [-0.62, 0.78, 0.45], [-0.62, 0.78, 0.92], 0.046, 0.046, 0x39465c, metal);
  s.membre(M, [-0.62, 0.78, 0.95], [-0.62, 0.78, 1.42], 0.07, 0.006, 0x4cc8ff, lueur);
  s.membre(M, [-0.74, 0.78, -0.74], [-0.5, 0.78, -0.74], 0.026, 0.026, 0x20242e, cuir);
}

/** Glaive de bois vivant. */
export function bois(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.16], [-0.62, 0.78, 0.22], 0.024, 0.026, 0x5a3a22, { rigide: true });
  s.ruban(M, [[-0.62, 0.78, 0.22], [-0.62, 0.84, 0.5], [-0.62, 0.86, 0.8], [-0.62, 0.78, 1.12]], 0.062, 0.01, 0x7a5a34, { rigide: true }); // prettier-ignore
  s.ruban(M, [[-0.62, 0.74, 0.25], [-0.62, 0.785, 0.55], [-0.62, 0.79, 0.95]], 0.036, 0.008, 0x9dff6a, lueur); // prettier-ignore
  s.membre(M, [-0.74, 0.8, 0.2], [-0.5, 0.8, 0.2], 0.024, 0.024, BRONZE, metal);
}

/** Fléau : une boule à facettes au bout de sa chaîne. */
export function facettes(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.2], [-0.62, 0.78, 0.42], 0.024, 0.028, 0xe6e9f5, metal);
  for (let i = 0; i < 4; i++) s.boule(M, [-0.62, 0.77 - i * 0.012, 0.48 + i * 0.07], 0.022, 0xf3d27a, metal);
  s.boule(M, [-0.62, 0.72, 0.92], 0.16, 0xc9d4ff, metal);
  for (let i = 0; i < 18; i++) {
    const h = 1 - (2 * (i + 0.5)) / 18;
    const r = Math.sqrt(1 - h * h) * 0.155;
    s.boule(
      M,
      [-0.62 + Math.cos(i * 2.4) * r, 0.72 + h * 0.155, 0.92 + Math.sin(i * 2.4) * r],
      0.026,
      i % 2 ? 0xff4fd8 : 0x5fe0ff,
      lueur,
    );
  }
}

/** Bâton surmonté d'un croissant de lune et d'une perle d'oracle, et cartes qui tournent autour. */
export function lune(s: Sculpture): void {
  s.membre(M, [-0.625, 0.05, 0.11], [-0.625, 1.72, 0.11], 0.017, 0.017, 0x3b2a52, { rigide: true });
  const arc = Array.from({ length: 17 }, (_, i): V3 => {
    const t = -2.5 + (i / 16) * 5;
    return [-0.625 + Math.sin(t) * 0.17, 1.89 - Math.cos(t) * 0.17, 0.11];
  });
  croissant(s, M, arc, 0.03, 0xe0b65c);
  s.boule(M, [-0.625, 1.89, 0.11], 0.062, 0xa87dff, lueur);
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI * 2 + 0.6;
    const c: V3 = [Math.sin(t) * 0.8, 1.15 + Math.sin(t * 2) * 0.12, Math.cos(t) * 0.8];
    s.bloc(O.flotte, c, [0.07, 0.11, 0.01], 0.01, 0xe0b65c, { rot: [0, t, 0.15], matiere: 'metal' });
    s.bloc(O.flotte, c, [0.056, 0.095, 0.017], 0.008, 0x35246b, { rot: [0, t, 0.15] });
    s.boule(O.flotte, c, [0.028, 0.042, 0.025], 0xb07fff, { ...lueur, rot: [0, t, 0.15] });
  }
}

/** Canon-bouteille à bouchon doré. */
export function bouteille(s: Sculpture): void {
  s.membre(M, [-0.62, 0.84, -0.26], [-0.62, 0.84, 0.3], 0.092, 0.092, 0x1f5b3a, laque);
  s.membre(M, [-0.62, 0.84, 0.3], [-0.62, 0.84, 0.56], 0.092, 0.046, 0x1f5b3a, laque);
  s.membre(M, [-0.62, 0.84, 0.54], [-0.62, 0.84, 0.76], 0.056, 0.056, 0xe0b65c, metal);
  s.boule(M, [-0.62, 0.84, 0.85], 0.05, 0xffc94a, lueur);
  for (const z of [-0.22, 0.26])
    s.anneau(M, [-0.62, 0.84, z], 0.094, 0.016, 0xe0b65c, { ...metal, rot: [1.57, 0, 0] });
  s.bloc(M, [-0.62, 0.84, 0.02], [0.1, 0.07, 0.12], 0.02, 0xf2e8cf, { ...laque, mode: 'peint' });
  s.boule(M, [-0.62, 0.84, -0.34], [0.07, 0.07, 0.04], 0xffc94a, lueur);
}

/** Crosse de gardien au ruban rayé, lame de givre. */
export function crosse(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.7], [-0.62, 0.78, 0.95], 0.024, 0.024, 0x15171c, laque);
  for (const z of [-0.5, -0.35, -0.2, 0.3, 0.45, 0.6])
    s.anneau(M, [-0.62, 0.78, z], 0.0225, 0.009, 0x4fbf3a, { rot: [1.57, 0, 0], rigide: true });
  const lame: V3[] = [[-0.62, 0.78, 0.92], [-0.6, 0.76, 1.08], [-0.47, 0.75, 1.18], [-0.26, 0.75, 1.2]]; // prettier-ignore
  s.ruban(M, lame, 0.036, 0.055, 0xb03a62, laque);
  for (const [i, x] of [-0.56, -0.47, -0.38, -0.29].entries())
    s.boule(M, [x, 0.75, 1.13 + i * 0.022], [0.018, 0.08, 0.09], 0x3a2540, { ...laque, mode: 'peint' });
  for (const [x, z] of [[-0.54, 1.2], [-0.42, 1.27], [-0.29, 1.27]] as const) s.cristal(M, [x, 0.76, z], [0.035, 0.035, 0.12], 0x7fe4ff, { rot: [0, 0.35 + (x + 0.56) * -0.8, 0] }); // prettier-ignore
}

/** Raquette de beach tennis, percée d'éclats de vague. */
export function raquette(s: Sculpture): void {
  s.membre(M, [-0.62, 0.78, -0.18], [-0.62, 0.78, 0.36], 0.03, 0.028, 0xf3e2b3, cuir);
  s.boule(M, [-0.62, 0.78, 0.74], [0.04, 0.26, 0.34], 0x1b6f86, laque);
  s.anneau(M, [-0.62, 0.78, 0.74], 0.275, 0.03, 0xf3e2b3, { ...metal, rot: [0, 0, 1.57] });
  for (const [y, z] of [
    [0, 0],
    [0.12, 0.08],
    [-0.12, 0.08],
    [0.12, -0.09],
    [-0.12, -0.09],
    [0, 0.17],
    [0, -0.17],
  ] as const)
    // prettier-ignore
    s.boule(M, [-0.62, 0.78 + y, 0.74 + z], [0.055, 0.034, 0.034], 0x43f0d8, lueur);
}

/** Deux lames en croissant, forgées dans des cintres. */
export function cintres(s: Sculpture): void {
  for (const [os, x] of [
    [O.mainG, 0.62],
    [O.mainD, -0.62],
  ] as const) {
    const arc = Array.from({ length: 13 }, (_, i): V3 => {
      const t = -1.9 + (i / 12) * 3.8;
      return [x, 0.78 + Math.sin(t) * 0.34, 0.06 + Math.cos(t) * 0.34];
    });
    croissant(s, os, arc, 0.044, 0xf0c069);
    s.ruban(os, arc.slice(2, 11).map((p): V3 => [p[0], p[1], p[2] + 0.036]), 0.016, 0.016, 0xff5a7c, lueur); // prettier-ignore
    s.membre(os, [x, 0.52, 0.0], [x, 1.04, 0.0], 0.019, 0.019, 0x5a3a2a, cuir);
  }
}

/** Poings amplis : une enceinte au bout de chaque bras. */
export function enceintes(s: Sculpture): void {
  const m = { ...metal, miroir: true, rot: [1.57, 0, 0] as V3 };
  s.disque(O.mainG, [0.62, 0.79, 0.12], 0.105, 0.105, 0.075, NUIT, m);
  s.anneau(O.mainG, [0.62, 0.79, 0.195], 0.093, 0.018, BRONZE, m);
  s.boule(O.mainG, [0.62, 0.79, 0.195], [0.068, 0.068, 0.036], 0xff4fa3, { ...lueur, miroir: true });
}

/** Marteau-sceau d'or, et grand registre dans l'autre main. */
export function sceau(s: Sculpture): void {
  const face = { ...metal, rot: [1.57, 0, 0] as V3 };
  s.membre(M, [-0.62, 0.05, 0.1], [-0.62, 1.5, 0.1], 0.024, 0.024, 0x3a2a22, cuir);
  s.disque(M, [-0.62, 1.62, 0.1], 0.13, 0.13, 0.2, 0x34445e, face);
  for (const z of [-0.08, 0.28]) s.disque(M, [-0.62, 1.62, z], 0.155, 0.155, 0.034, 0xe0b65c, face);
  s.disque(M, [-0.62, 1.62, 0.322], 0.1, 0.1, 0.02, 0xffd24a, { ...lueur, rot: [1.57, 0, 0] });
  const g = O.mainG;
  const rot: V3 = [0.2, 0.3, 0];
  s.bloc(g, [0.67, 0.86, 0.2], [0.14, 0.185, 0.042], 0.012, 0x6d2620, { rot, matiere: 'cuir' });
  s.bloc(g, [0.67, 0.86, 0.2], [0.15, 0.17, 0.03], 0.008, 0xf2e8cf, { rot });
  s.bloc(g, [0.682, 0.875, 0.243], [0.04, 0.052, 0.016], 0.008, 0xffd24a, { rot, matiere: 'lueur' });
}

/** Bâton de pin de l'Estérel, une cigale d'ambre à la fourche. */
export function pin(s: Sculpture): void {
  const ecorce = { ...cuir, motif: { genre: 'pelage', teinte: 0x9a6b42 } as const };
  s.ruban(M, [[-0.62, 0.05, 0.1], [-0.6, 0.6, 0.08], [-0.63, 1.1, 0.12], [-0.6, 1.5, 0.1]], 0.026, 0.034, 0x5a3a22, ecorce); // prettier-ignore
  s.ruban(M, [[-0.6, 1.5, 0.1], [-0.75, 1.63, 0.1], [-0.77, 1.82, 0.1], [-0.67, 1.94, 0.1]], 0.032, 0.01, 0x5a3a22, ecorce); // prettier-ignore
  s.ruban(M, [[-0.6, 1.5, 0.1], [-0.47, 1.61, 0.1], [-0.44, 1.78, 0.1], [-0.51, 1.9, 0.1]], 0.029, 0.01, 0x5a3a22, ecorce); // prettier-ignore
  s.boule(M, [-0.61, 1.74, 0.1], [0.06, 0.1, 0.056], 0xff9a2a, lueur);
  for (const x of [-0.565, -0.655])
    s.boule(M, [x, 1.72, 0.045], [0.028, 0.125, 0.07], 0xffe2a8, {
      ...laque,
      rot: [0.4, 0, x > -0.6 ? 0.35 : -0.35],
    });
}

/** Lotus de lumière au creux de la main, et halo de pétales dans le dos. */
export function lotus(s: Sculpture): void {
  for (let i = 0; i < 9; i++) {
    const t = -1.75 + (i / 8) * 3.5;
    s.boule(
      O.flotte,
      [Math.sin(t) * 0.4, 1.4 + Math.cos(t) * 0.4, -0.36],
      [0.05, 0.14, 0.014],
      i % 2 ? 0xe0862a : 0xd04a2a,
      { ...lueur, rot: [0, 0, -t] },
    );
  }
  s.anneau(O.flotte, [0, 1.4, -0.35], 0.24, 0.014, 0xecbc5a, { ...metal, rot: [1.57, 0, 0] });
  s.boule(M, [-0.63, 0.79, 0.32], 0.07, 0xffa040, lueur);
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    s.boule(M, [-0.63 + Math.sin(t) * 0.11, 0.79 + Math.cos(t) * 0.11, 0.3], [0.03, 0.06, 0.014], 0xe05a2a, {
      ...lueur,
      rot: [0, 0, -t],
    });
  }
}
