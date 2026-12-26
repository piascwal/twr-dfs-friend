/* Les têtes des figurines : une grosse boule expressive. Yeux et bouche sont peints (traits-cartoon.ts) ;
   sourcils, nez, barbe et cheveux sont de vrais volumes, taillés en grosses mèches. */
import type { V3 } from '../formes';
import { O } from '../os';
import type { Options, Sculpture } from '../sculpture';

const T = O.tete;
const CHAIR: Options = { matiere: 'peau', motif: { genre: 'bouille', teinte: 0 } };
const POIL: Options = { matiere: 'poil' };
const M: Options = { ...POIL, miroir: true };

export interface Bouille {
  peau: number;
  yeux: number;
  sourcils: number;
  levres?: number;
  fin?: boolean;
  /** Épaisseur des sourcils, et leur froncement (0 : doux, 1 : combatif). */
  epais?: number;
  fronce?: number;
  sourire?: number;
  /** Barbe et moustache peintes sur la peau, et leur densité (0,5 : trois jours ; 1 : pleine). */
  rase?: number | undefined;
  dense?: number;
}

export function bouille(s: Sculpture, b: Bouille): void {
  const { fin = false, epais = 1, fronce = 0.6, sourire = 0, levres = 0x9c4f3f, rase, dense = 0.5 } = b;
  s.visage = { yeux: b.yeux, sourcils: b.sourcils, levres, fin, epais, fronce, sourire, rase, dense }; // prettier-ignore
  const o: Options = { ...CHAIR, fond: 0.08 };
  s.boule(T, [0, 1.42, -0.01], [0.305, 0.3, 0.3], b.peau, o);
  if (fin) {
    s.boule(T, [0, 1.265, 0.035], [0.215, 0.19, 0.235], b.peau, o);
    s.boule(T, [0, 1.12, 0.13], [0.085, 0.06, 0.1], b.peau, { ...o, fond: 0.12 });
  } else {
    s.boule(T, [0, 1.25, 0.03], [0.265, 0.2, 0.255], b.peau, o);
    s.bloc(T, [0, 1.125, 0.11], [0.13, 0.065, 0.125], 0.06, b.peau, { ...o, rigide: false });
  }
  s.boule(T, [0.305, 1.34, -0.01], [0.045, 0.075, 0.06], b.peau, {
    matiere: 'peau',
    miroir: true,
    fond: 0.01,
  });
  s.boule(T, [0.34, 1.34, 0.012], [0.02, 0.042, 0.03], b.peau, { matiere: 'peau', mode: 'creuse', miroir: true }); // prettier-ignore
  nez(s, b.peau, fin);
  if (fin) return;
  const y = 1.452;
  s.ruban(T, [[0.058, y - fronce * 0.026, 0.292], [0.09, y + 0.004, 0.29], [0.15, y + 0.014, 0.268], [0.215, y - 0.004, 0.222]], 0.025 * epais, 0.013 * epais, b.sourcils, M); // prettier-ignore
}

function nez(s: Sculpture, peau: number, fin: boolean): void {
  const n = fin ? 0.62 : 1;
  const o: Options = { ...CHAIR, fond: 0.03 };
  s.membre(T, [0, 1.385, 0.285], [0, 1.29, 0.318], 0.024 * n, 0.04 * n, peau, o);
  s.boule(T, [0.03 * n, 1.278, 0.3], [0.028 * n, 0.024 * n, 0.032], peau, {
    ...o,
    miroir: true,
    fond: 0.015,
  });
}

/** Barbe : un collier épais autour de la mâchoire, un menton touffu et une moustache. */
export function barbe(s: Sculpture, collier: number, menton: number, moustache: number, e = 0.03): void {
  const o: Options = { ...POIL, fond: 0.03 };
  const m = { ...o, miroir: true };
  s.ruban(T, [[0.292, 1.33, 0.02], [0.285, 1.235, 0.06], [0.225, 1.15, 0.13], [0.12, 1.1, 0.2]], 0.04 + e * 0.3, 0.06 + e, collier, m); // prettier-ignore
  s.membre(T, [0.235, 1.23, 0.13], [0.16, 1.16, 0.2], 0.05 + e * 0.5, 0.05 + e * 0.5, collier, m);
  for (const [x, y, z, r] of [
    [0, 1.085, 0.225, 0.07],
    [0.075, 1.095, 0.215, 0.06],
    [0.04, 1.06, 0.2, 0.06],
  ] as const)
    // prettier-ignore
    s.boule(T, [x, y - e * 0.4, z], r + e * 0.5, menton, { ...o, fond: 0.015, miroir: x > 0 });
  s.ruban(T, [[0.012, 1.25, 0.318], [0.075, 1.232, 0.295], [0.13, 1.18, 0.245]], 0.03, 0.026, moustache, { ...m, fond: 0.012 }); // prettier-ignore
}

/** Calotte de cheveux qui laisse le visage dégagé jusqu'à la hauteur `front`. */
export function calotte(s: Sculpture, teinte: number, front = 1.6, e = 0.025, clair?: number): void {
  s.boule(T, [0, 1.42, -0.025], [0.315 + e, 0.3 + e, 0.3 + e], teinte, {
    ...POIL,
    ...(clair === undefined ? {} : { motif: { genre: 'ras' as const, teinte: clair } }),
    fond: 0.01,
    sans: { c: [0, front - 0.4, 0.33], r: [0.262, 0.4, 0.3], bloc: true },
  });
}

export interface Courts {
  sombre: number;
  clair: number;
  /** Longueur des mèches. */
  long?: number;
  /** Vers l'avant (1), dressées (0), en arrière (-1) ; `cote` : couchées de côté. */
  sens?: number;
  cote?: number;
  /** Désordre (0 : lissées). */
  fou?: number;
}

/** Cheveux courts : côtés nets, grosses mèches taillées sur le dessus. */
export function courts(s: Sculpture, c: Courts): void {
  const { sombre, clair, long = 0.13, sens = 0.6, cote = 0.2, fou = 0.5 } = c;
  calotte(s, sombre, 1.6, 0.018);
  s.boule(T, [0, 1.6, -0.02], [0.27, 0.125, 0.275], sombre, { ...POIL, fond: 0.03 });
  for (let i = 0; i < 25; i++) {
    const [rang, k] = [Math.floor(i / 5), (i % 5) / 4 - 0.5];
    const h = ((i * 37) % 11) / 11 - 0.5;
    const z = 0.235 - rang * 0.115;
    const x = k * 0.47 * Math.sqrt(1 - (z * z) / 0.13);
    const y = 1.49 + 0.235 * Math.sqrt(Math.max(0.08, 1 - (x / 0.31) ** 2 - (z / 0.33) ** 2));
    // la mèche monte, puis se couche : pointe ronde, jamais d'épine
    const [dx, dz] = [(cote + k * 0.6 + h * fou) * long, (sens + h * fou * 0.8) * long];
    const haut = y + long * (0.42 + h * fou * 0.4);
    const pts: V3[] = [[x, y, z], [x + dx * 0.35, haut, z + dz * 0.35], [x + dx, haut + long * 0.06, z + dz], [x + dx * 1.5, haut - long * 0.2, z + dz * 1.45]]; // prettier-ignore
    s.ruban(T, pts, 0.034 + long * 0.26, 0.024, i % 3 === 1 ? clair : sombre, { ...POIL, fond: 0.014 });
  }
}

/** Frange droite qui tombe sur le front. */
export function frange(s: Sculpture, sombre: number, clair: number): void {
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.062;
    const z = 0.31 - x * x * 1.6;
    s.ruban(T, [[x * 0.5, 1.73, 0.13], [x * 0.95, 1.66, z - 0.045], [x * 1.12, 1.525 - Math.abs(x) * 0.12, z - 0.005]], 0.055, 0.026, i % 2 ? clair : sombre, { ...POIL, fond: 0.012 }); // prettier-ignore
  }
}

/** Longue chevelure bouclée : une masse souple d'où sortent de grosses boucles en vagues. */
export function torsades(s: Sculpture, sombre: number, clair: number, bas: number, onde = 0.05): void {
  s.boule(T, [0, 1.43, -0.04], [0.37, 0.35, 0.35], sombre, {
    ...POIL,
    sans: { c: [0, 1.185, 0.37], r: [0.24, 0.41, 0.36], bloc: true },
  });
  s.boule(T, [0, (1.46 + bas) / 2, -0.16], [0.385, (1.58 - bas) / 2, 0.24], sombre, { ...POIL, fond: 0.05 });
  s.membre(T, [0.31, 1.42, 0.09], [0.335, bas + 0.13, 0.1], 0.08, 0.115, sombre, { ...M, fond: 0.05 });
  const n = 25;
  for (let i = 0; i < n; i++) {
    const a = 0.72 + (i / (n - 1)) * (Math.PI * 2 - 1.44);
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const fin = bas + ((i * 5) % 7) * 0.02;
    // de la raie jusqu'aux pointes, d'un seul geste : les vagues grandissent en descendant
    const pts = Array.from({ length: 16 }, (_, k): V3 => {
      const t = k / 15;
      const tour = Math.min(1, t * 2.6);
      const phase = t * 14 + Math.abs(i - 12) * 0.55;
      const vague = Math.sin(phase) * onde * tour * tour;
      const r =
        0.05 + 0.315 * Math.sin((tour * Math.PI) / 2) + Math.cos(phase) * onde * 0.4 * tour + 0.04 * t;
      const y =
        t < 0.385
          ? 1.44 + 0.335 * Math.cos((tour * Math.PI) / 2)
          : 1.44 - ((1.44 - fin) * (t - 0.385)) / 0.615;
      return [x * r + z * vague, y, z * r * 0.93 - 0.03 - x * vague];
    });
    s.ruban(T, pts, 0.052, 0.022, i % 3 === 1 ? clair : sombre, { ...POIL, fond: 0.03 });
  }
}

/** Créoles d'argent ou d'or. */
export function creoles(s: Sculpture, teinte = 0xe8ecf2): void {
  s.anneau(T, [0.32, 1.22, 0.05], 0.055, 0.014, teinte, {
    miroir: true,
    rot: [1.57, 0, 0.3],
    matiere: 'metal',
  });
}

/** Tignasse bouclée : de grosses boucles rondes, chacune creusée en spirale. */
export function boucles(s: Sculpture, sombre: number, clair: number): void {
  s.boule(T, [0, 1.63, -0.02], [0.29, 0.13, 0.28], sombre, { ...POIL, fond: 0.02 });
  const n = 34;
  for (let i = 0; i < n; i++) {
    const h = 1 - (i / n) * 0.98;
    const r = Math.sqrt(1 - h * h);
    const a = i * 2.4;
    const c: V3 = [Math.sin(a) * r * 0.315, 1.6 + h * 0.165, -0.015 + Math.cos(a) * r * 0.305];
    const g = 0.062 + ((i * 7) % 5) * 0.005;
    s.boule(T, c, g, i % 3 === 1 ? clair : sombre, { ...POIL, fond: 0.006 });
    const d: V3 = [c[0] * 1.16, c[1] + h * 0.045, (c[2] + 0.015) * 1.16 - 0.015];
    s.anneau(T, d, g * 0.52, g * 0.27, i % 3 === 1 ? sombre : clair, { ...POIL, rot: [Math.PI / 2 - h * 1.3 * Math.cos(a), 0, Math.sin(a) * 1.2], fond: 0.008 }); // prettier-ignore
  }
}

/** Longue chevelure lisse : une seule masse souple, dont la couleur s'éclaircit vers les pointes. */
export function criniere(s: Sculpture, racine: number, pointe: number, bas: number): void {
  const o: Options = { ...POIL, motif: { genre: 'degrade', teinte: pointe }, fond: 0.05 };
  const m = { ...o, miroir: true };
  s.boule(T, [0, 1.43, -0.04], [0.365, 0.35, 0.345], racine, {
    ...o,
    fond: 0.006,
    sans: { c: [0, 1.185, 0.37], r: [0.24, 0.41, 0.36], bloc: true },
  });
  // le dos, évasé puis resserré aux pointes
  s.boule(T, [0, 1.17, -0.2], [0.33, 0.36, 0.17], racine, o);
  s.boule(T, [0, bas + 0.2, -0.24], [0.27, 0.26, 0.13], racine, o);
  for (const [x, z] of [[0, -0.27], [0.12, -0.26], [0.23, -0.2]] as const)
    s.membre(T, [x, bas + 0.2, z], [x * 0.95, bas - 0.02 + x * 0.25, z - 0.01], 0.09, 0.022, racine, { ...o, miroir: x > 0 }); // prettier-ignore
  // la raie, puis deux pans qui encadrent le visage et tombent devant les épaules
  s.ruban(T, [[0.02, 1.755, 0.11], [0.13, 1.69, 0.245], [0.235, 1.555, 0.235], [0.29, 1.38, 0.18]], 0.05, 0.075, racine, m); // prettier-ignore
  s.membre(T, [0.3, 1.4, 0.13], [0.315, 1.08, 0.12], 0.08, 0.095, racine, m);
  s.membre(T, [0.315, 1.08, 0.12], [0.285, bas + 0.12, 0.17], 0.095, 0.085, racine, m);
  s.membre(T, [0.285, bas + 0.12, 0.17], [0.25, bas - 0.03, 0.2], 0.085, 0.018, racine, m);
  s.membre(T, [0.335, 1.4, -0.02], [0.33, bas + 0.2, -0.03], 0.09, 0.1, racine, m);
  s.boule(T, [0, 1.8, 0.03], [0.012, 0.03, 0.22], racine, { ...POIL, mode: 'creuse' });
}

/** Lunettes de soleil relevées sur les cheveux. */
export function lunettes(s: Sculpture, verre: number, monture: number, y = 1.66, z = 0.26): void {
  const o: Options = { matiere: 'laque', rigide: true };
  const rot: V3 = [-0.75, 0.2, 0];
  s.boule(T, [0.115, y, z], [0.105, 0.078, 0.035], monture, { ...o, miroir: true, rot });
  s.boule(T, [0.115, y + 0.012, z + 0.018], [0.083, 0.058, 0.032], verre, { ...o, miroir: true, rot });
  s.membre(T, [-0.03, y + 0.02, z + 0.02], [0.03, y + 0.02, z + 0.02], 0.017, 0.017, monture, o);
  s.membre(T, [0.215, y - 0.01, z - 0.03], [0.35, y - 0.12, z - 0.24], 0.017, 0.017, monture, { ...o, miroir: true }); // prettier-ignore
}
