/* Les pièces héroïques des figurines : épaulières, gantelets, genouillères, cape, ceinturon. De gros
   volumes lisibles de loin : plaque sombre, bord doré, cristal qui luit. */
import type { V3 } from '../formes';
import { CARTOON as R, O } from '../os';
import type { Options, Sculpture, Teinte } from '../sculpture';

export interface Alliage {
  plaque: number;
  bord: number;
  cristal: number;
}

const DUR: Options = { matiere: 'metal', rigide: true };
const M: Options = { ...DUR, miroir: true };

const entre = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Épaulière à lames superposées ; `t` : grosseur ; `cote` : les deux épaules ou la gauche seule. */
export function epauliere(s: Sculpture, a: Alliage, t = 1, deux = true): void {
  const o: Options = { ...DUR, miroir: deux };
  const [x, y] = [R.EPAULE[0] + 0.045, R.EPAULE[1] + 0.035];
  for (let i = 2; i >= 0; i--) {
    const c: V3 = [x + i * 0.034 * t, y - i * 0.058 * t, 0];
    const r = (0.148 - i * 0.012) * t;
    const sans = {
      c: [c[0] - 0.05, c[1] - r * 0.95, 0] as V3,
      r: [r * 1.7, r * 0.78, r * 1.7] as V3,
      bloc: true,
    };
    s.boule(O.brasG, c, [r * 1.06, r, r * 1.12], a.bord, { ...o, sans });
    s.boule(O.brasG, [c[0], c[1] + 0.014, 0], [r * 1.06, r, r * 1.12], a.plaque, {
      ...o,
      sans: { ...sans, c: [sans.c[0], sans.c[1] + 0.03, 0] },
    });
  }
  s.cristal(O.brasG, [x + 0.03, y + 0.085 * t, 0.115 * t], [0.035 * t, 0.055 * t, 0.03 * t], a.cristal, { miroir: deux }); // prettier-ignore
}

/** Gantelets évasés sur l'avant-bras. */
function gantelets(s: Sculpture, a: Alliage, g = 1): void {
  const haut = entre(R.COUDE, R.POIGNET, 0.22);
  const bas = entre(R.COUDE, R.POIGNET, 1);
  s.membre(O.avantG, haut, bas, 0.108 * g, 0.082 * g, a.plaque, M);
  s.membre(O.avantG, haut, entre(haut, bas, 0.1), 0.121 * g, 0.119 * g, a.bord, M);
  s.membre(O.avantG, bas, entre(bas, haut, 0.1), 0.095 * g, 0.095 * g, a.bord, M);
}

/** Genouillères. */
function genouilleres(s: Sculpture, a: Alliage, g = 1): void {
  const [x, y] = [R.GENOU[0], R.GENOU[1]];
  s.boule(O.molletG, [x + 0.005, y + 0.005, 0.085 * g], [0.095 * g, 0.092, 0.07], a.bord, M);
  s.boule(O.molletG, [x + 0.005, y + 0.008, 0.108 * g], [0.072 * g, 0.068, 0.062], a.plaque, M);
}

/** Ceinturon à grosse boucle. */
function ceinturon(s: Sculpture, a: Alliage, l = 1): void {
  const y = 0.585;
  s.disque(O.bassin, [0, y, 0.005], 0.236 * l, 0.242 * l, 0.036, 0x4b2c1f, { matiere: 'cuir' });
  s.boule(O.bassin, [0, y, 0.222], [0.075, 0.062, 0.035], a.bord, DUR);
  s.cristal(O.bassin, [0, y, 0.25], [0.036, 0.042, 0.025], a.cristal);
}

/** Cape à gros plis attachée aux épaules, qui vole avec l'os de traîne. */
export function cape(s: Sculpture, teinte: Teinte, a: Alliage, bas = 0.16, large = 0.36): void {
  for (let i = -5; i <= 5; i++) {
    const k = i / 5;
    const pli = i % 2 ? 0.022 : -0.018;
    s.membre(O.traine, [k * 0.21, 0.95, -0.15], [k * large * 0.85, 0.55, -0.235 + pli * 0.6], 0.055, 0.056, teinte, { fond: 0.05 }); // prettier-ignore
    s.membre(O.traine, [k * large * 0.85, 0.55, -0.235 + pli * 0.6], [k * large, bas, -0.31 + pli], 0.056, 0.046, teinte, { fond: 0.05 }); // prettier-ignore
  }
  s.ruban(O.torse, [[0.2, 0.955, 0.09], [0.24, 0.985, -0.02], [0.13, 0.985, -0.14], [0, 0.975, -0.165]], 0.05, 0.055, teinte, { miroir: true, fond: 0.03 }); // prettier-ignore
  s.boule(O.torse, [0.195, 0.955, 0.125], 0.05, a.bord, { ...DUR, miroir: true });
}

export interface Pieces {
  carrure?: number;
  fine?: boolean;
  /** Harnais de cuir en travers du buste. */
  harnais?: number;
  genoux?: boolean;
  ceinture?: boolean;
  epaules?: 'une' | 'deux';
  /** Pointes sur l'épaulière (os, glace). */
  pointes?: number;
}

/** Les pièces héroïques posées sur les vêtements de tous les jours : c'est la panoplie de chaque héros. */
export function pieces(s: Sculpture, a: Alliage, p: Pieces = {}): void {
  const { carrure = 1, fine = false, harnais, genoux = true, ceinture = true, epaules = 'une', pointes } = p;
  if (harnais !== undefined) {
    const cuir: Options = { matiere: 'cuir' };
    s.ruban(O.torse, [[-0.22, 0.95, 0.06], [-0.1, 0.85, 0.2], [0.06, 0.73, 0.222], [0.2, 0.63, 0.12]], 0.034, 0.034, harnais, cuir); // prettier-ignore
    s.ruban(
      O.torse,
      [
        [-0.22, 0.95, -0.06],
        [-0.05, 0.85, -0.2],
        [0.2, 0.63, -0.12],
      ],
      0.034,
      0.034,
      harnais,
      cuir,
    );
    s.boule(O.torse, [-0.04, 0.8, 0.235], [0.05, 0.05, 0.026], a.bord, DUR);
  }
  epauliere(s, a, fine ? 0.82 : 1.12, epaules === 'deux');
  if (pointes !== undefined)
    for (const [x, y, z] of [[0.36, 1.05, 0.07], [0.41, 1.0, -0.03], [0.31, 1.08, -0.05]] as const)
      s.membre(O.brasG, [x, y - 0.02, z], [x + 0.06, y + 0.12, z * 1.5], 0.042, 0.008, pointes, { matiere: 'laque', rigide: true, miroir: epaules === 'deux' }); // prettier-ignore
  gantelets(s, a, fine ? 0.8 : 1);
  if (genoux) genouilleres(s, a, fine ? 0.82 : 1);
  if (ceinture) ceinturon(s, a, fine ? 0.74 : carrure);
  cape(s, 'equipe', a, 0.42, fine ? 0.27 : 0.3);
}
