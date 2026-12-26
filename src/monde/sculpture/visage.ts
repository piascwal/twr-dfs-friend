/* Les têtes : un crâne, une mâchoire, des pommettes, de vrais yeux sous des paupières. Les réglages donnent
   à chaque héros le visage de son personnage d'origine. */
import type { V3 } from './formes';
import { O } from './os';
import type { Options, Sculpture } from './sculpture';

export interface Visage {
  peau: number;
  yeux: number;
  sourcils: number;
  levres?: number;
  /** Visage féminin : mâchoire fine, petit nez, cils, lèvres pleines. */
  fin?: boolean;
  epais?: number;
  fronce?: number;
  sourire?: number;
  /** Barbe : ses deux teintes mêlées et sa longueur (0.3 : de trois jours, 1 : fournie). */
  barbe?: { couleur: number; mele?: number; moustache?: number; longueur: number };
}

const T = O.tete;
const poil: Options = { matiere: 'cheveux' };
const CHAIR: Options = { matiere: 'peau', motif: { genre: 'visage', teinte: 0 } };

export function tete(s: Sculpture, v: Visage): void {
  const { yeux, sourcils, levres = 0x8f5140, fin = false, epais = 1, fronce = 0.6, sourire = 0 } = v;
  s.visage = { yeux, sourcils, levres, fin, epais, fronce, sourire };
  const p: Options = { ...CHAIR, fond: 0.035 };
  const m = { ...p, miroir: true };
  s.boule(T, [0, 1.785, -0.012], [0.137, 0.148, 0.158], v.peau, p);
  if (fin) {
    s.boule(T, [0, 1.715, 0.045], [0.111, 0.135, 0.108], v.peau, { ...p, fond: 0.06 });
    s.membre(T, [0.075, 1.68, 0.03], [0.02, 1.618, 0.102], 0.036, 0.03, v.peau, { ...m, fond: 0.06 });
    s.boule(T, [0, 1.614, 0.112], [0.028, 0.026, 0.028], v.peau, { ...p, fond: 0.04 });
    s.boule(T, [0, 1.652, 0.134], [0.036, 0.021, 0.019], v.peau, { ...p, fond: 0.03 });
  } else {
    s.boule(T, [0, 1.715, 0.06], [0.113, 0.125, 0.098], v.peau, p);
    s.membre(T, [0.102, 1.685, 0], [0.052, 1.602, 0.108], 0.034, 0.037, v.peau, m);
    s.boule(T, [0, 1.606, 0.118], [0.054, 0.034, 0.037], v.peau, p);
    s.boule(T, [0.075, 1.715, 0.112], [0.034, 0.024, 0.026], v.peau, m);
    s.boule(T, [0, 1.652, 0.138], [0.038, 0.019, 0.018], v.peau, { ...p, fond: 0.03 });
  }
  const a = fin ? 0 : 1;
  s.membre(
    T,
    [0.016, 1.791, 0.145 + a * 0.01],
    [0.08 + a * 0.018, 1.795, 0.115 - a * 0.007],
    0.015 + a * 0.006,
    0.014,
    v.peau,
    { ...m, fond: 0.025 },
  );
  s.boule(T, [0.054, 1.757, 0.168], [0.04, 0.02, 0.026], v.peau, { ...m, mode: 'creuse', fond: 0.02 });
  s.boule(T, [0.054, 1.757, 0.127], [0.03, 0.02, 0.023], v.peau, { ...m, fond: 0.008 });
  oreilles(s, v);
  if (v.barbe) barbe(s, v.barbe);
  nez(s, v);
}

function oreilles(s: Sculpture, v: Visage): void {
  s.boule(T, [0.14, 1.742, -0.005], [0.018, 0.041, 0.027], v.peau, {
    matiere: 'peau',
    fond: 0.012,
    miroir: true,
    rot: [0.15, 0.3, 0],
  });
  s.boule(T, [0.157, 1.745, 0.004], [0.01, 0.023, 0.014], v.peau, {
    matiere: 'peau',
    mode: 'creuse',
    miroir: true,
    rot: [0.15, 0.3, 0],
  });
}

function nez(s: Sculpture, v: Visage): void {
  const k = v.fin ? 0.68 : 1;
  const p: Options = { ...CHAIR, fond: 0.018 };
  s.membre(T, [0, 1.782, 0.148], [0, 1.72, 0.166 + 0.018 * k], 0.013 * k, 0.017 * k, v.peau, p);
  s.boule(T, [0, 1.712, 0.172 + 0.013 * k], [0.02 * k, 0.017 * k, 0.02 * k], v.peau, p);
  s.boule(T, [0.018 * k, 1.707, 0.164], [0.013 * k, 0.011 * k, 0.015 * k], v.peau, {
    ...p,
    fond: 0.01,
    miroir: true,
  });
}

function barbe(s: Sculpture, b: NonNullable<Visage['barbe']>): void {
  const e = 0.006 + b.longueur * 0.014;
  const o: Options = { ...poil, fond: 0.02, motif: { genre: 'ras', teinte: b.mele ?? b.couleur } };
  const m = { ...o, miroir: true };
  s.membre(T, [0.122, 1.745, 0.018], [0.112, 1.672, 0.022], 0.012 + e * 0.5, 0.02 + e, b.couleur, m);
  s.membre(T, [0.108, 1.672, 0.018], [0.05, 1.602, 0.106], 0.022 + e, 0.034 + e, b.couleur, m);
  s.boule(T, [0, 1.6, 0.116], [0.055 + e, 0.036 + e, 0.041 + e], b.couleur, o);
  const h = b.moustache ?? b.couleur;
  s.ruban(T, [[0, 1.682, 0.164], [0.032, 1.676, 0.156], [0.053, 1.648, 0.136], [0.05, 1.615, 0.124]], 0.0085 + e * 0.35, 0.011 + e * 0.3, h, { ...m, fond: 0.012 }); // prettier-ignore
  s.boule(T, [0, 1.632, 0.153], [0.014, 0.014, 0.006 + e * 0.5], h, { ...o, fond: 0.01 });
}

/** Ouverture du visage dans une coiffure ou un casque ; `front` : hauteur de la racine des cheveux. */
export const ouverture = (front = 1.852, large = 0.118): { c: V3; r: V3; bloc: boolean } => ({
  c: [0, front - 0.18, 0.185],
  r: [large, 0.18, 0.15],
  bloc: true,
});

/** Calotte de cheveux qui laisse le visage dégagé ; `volume` ajoute de l'épaisseur. */
export function calotte(s: Sculpture, couleur: number, volume = 0, front = 1.852, large = 0.118): void {
  const e = 0.013 + volume;
  s.boule(T, [0, 1.79, -0.022], [0.139 + e, 0.152 + e, 0.158 + e], couleur, {
    ...poil,
    fond: 0.008,
    sans: ouverture(front, large),
  });
}

export interface Meche {
  points: readonly V3[];
  /** Épaisseur à la racine et à la pointe. */
  gros?: number;
  fin?: number;
}

const melange = (a: number, b: number, t: number): number =>
  [16, 8, 0].reduce((c, d) => {
    const [x, y] = [(a >> d) & 255, (b >> d) & 255];
    return c | (Math.round(x + (y - x) * t) << d);
  }, 0);

/** Mèches de cheveux, de la racine à la pointe, dont la couleur peut s'éclaircir en descendant. */
export function meches(
  s: Sculpture,
  racine: number,
  pointe: number,
  liste: readonly Meche[],
  os: number = T,
  motif: Options['motif'] = { genre: 'cheveux', teinte: racine },
): void {
  for (const { points, gros = 0.05, fin = 0.012 } of liste) {
    const n = points.length - 1;
    for (let i = 0; i < n; i++) {
      const r = (k: number): number => gros + ((fin - gros) * k) / n;
      s.membre(
        os,
        points[i] as V3,
        points[i + 1] as V3,
        r(i),
        r(i + 1),
        melange(racine, pointe, (i + 0.5) / n),
        { ...poil, motif, fond: i ? 0.01 : 0.035, miroir: (points[0]?.[0] ?? 0) !== 0 },
      );
    }
  }
}

/** Lunettes de soleil relevées sur les cheveux. */
export function lunettes(s: Sculpture, verre: number, monture: number, y = 1.905, z = 0.142): void {
  const rot: V3 = [-0.55, 0.12, 0];
  s.boule(T, [0.052, y, z], [0.045, 0.034, 0.016], monture, {
    miroir: true,
    rot,
    matiere: 'laque',
    rigide: true,
  });
  s.boule(T, [0.052, y + 0.004, z + 0.01], [0.035, 0.025, 0.014], verre, {
    miroir: true,
    rot,
    matiere: 'laque',
    rigide: true,
  });
  s.membre(T, [-0.02, y + 0.008, z + 0.01], [0.02, y + 0.008, z + 0.01], 0.008, 0.008, monture, {
    matiere: 'laque',
    rigide: true,
  });
  s.membre(T, [0.096, y - 0.004, z - 0.01], [0.148, y - 0.085, z - 0.13], 0.008, 0.008, monture, {
    miroir: true,
    matiere: 'laque',
    rigide: true,
  });
}
