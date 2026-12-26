/* Les coiffures des héros, reprises de leurs images d'origine : boucles, cheveux courts, longues chevelures. */
import type { V3 } from './formes';
import { O } from './os';
import type { Options, Sculpture } from './sculpture';
import { meches, ouverture } from './visage';

const T = O.tete;
const cheveux = (clair: number): Options => ({
  matiere: 'cheveux',
  motif: { genre: 'cheveux', teinte: clair },
});

/** Une masse de boucles serrées sur le dessus du crâne. */
export function boucles(s: Sculpture, sombre: number, clair: number): void {
  const o = cheveux(clair);
  s.boule(T, [0, 1.892, -0.012], [0.148, 0.074, 0.163], sombre, { ...o, fond: 0.01 });
  for (let i = 0; i < 74; i++) {
    const y = 1 - (i / 74) * 1.12;
    const r = Math.sqrt(Math.max(0.05, 1 - y * y));
    const a = i * 2.4;
    const avance = Math.max(0, Math.cos(a)) * r * r * 0.02 * ((i * 7) % 3);
    const c: V3 = [Math.sin(a) * r * 0.152, 1.888 + y * 0.092 - avance, -0.01 + Math.cos(a) * r * 0.17];
    s.anneau(T, c, 0.0165, 0.0125, sombre, { ...o, fond: 0.006, rot: [i * 1.3, i * 0.7, i] });
  }
}

/** Côtés ras sous une masse de cheveux. */
export function tempes(s: Sculpture, sombre: number, clair: number, front = 1.86): void {
  const motif = { genre: 'ras', teinte: clair } as const;
  s.boule(T, [0, 1.792, -0.03], [0.146, 0.14, 0.158], sombre, {
    matiere: 'cheveux',
    fond: 0.012,
    motif,
    sans: ouverture(front, 0.121),
  });
}

export interface Courts {
  sombre: number;
  clair: number;
  /** Longueur des mèches du dessus, en mètres. */
  long?: number;
  /** Direction des mèches : vers l'avant (1), en arrière (-1), de côté (`cote`). */
  sens?: number;
  cote?: number;
  /** Désordre des mèches (0 : lissées). */
  fou?: number;
}

/** Cheveux courts : dégradé sur les côtés, mèches travaillées sur le dessus. */
export function courts(s: Sculpture, c: Courts): void {
  const { sombre, clair, long = 0.05, sens = 1, cote = 0.2, fou = 0.5 } = c;
  const o = cheveux(clair);
  s.boule(T, [0, 1.796, -0.026], [0.149, 0.149, 0.163], sombre, {
    ...o,
    fond: 0.008,
    sans: ouverture(1.868, 0.12),
  });
  s.boule(T, [0, 1.888, -0.01], [0.128, 0.062, 0.148], sombre, { ...o, fond: 0.02 });
  for (let i = 0; i < 40; i++) {
    const [rang, k] = [Math.floor(i / 8), (i % 8) / 7 - 0.5];
    const z = 0.115 - rang * 0.058;
    const h = ((i * 37) % 11) / 11 - 0.5;
    const x = k * 0.225 * Math.sqrt(1 - (z * z) / 0.045);
    const y = 1.79 + 0.147 * Math.sqrt(Math.max(0.1, 1 - (x / 0.15) ** 2 - ((z + 0.02) / 0.18) ** 2));
    const bout: V3 = [
      x + (cote + h * fou * 1.4) * long,
      y + long * (0.75 + h * fou),
      z + long * (sens * 0.75 + h * fou),
    ];
    s.membre(T, [x, y - 0.005, z], bout, 0.027, 0.008, sombre, { ...o, fond: 0.02 });
  }
}

export interface Longs {
  racine: number;
  pointe: number;
  /** Longueur : hauteur où s'arrêtent les pointes. */
  bas?: number;
  /** Ampleur des ondulations, en mètres. */
  onde?: number;
  /** Les pointes changent de couleur (sinon simples reflets). */
  degrade?: boolean;
  frange?: boolean;
  /** Une mèche passe devant l'épaule. */
  devant?: boolean;
}

/** Longue chevelure : une masse dans le dos, des mèches qui encadrent le visage. */
export function longs(s: Sculpture, l: Longs): void {
  const { racine, pointe, bas = 1.02, onde = 0, degrade = false, frange = false, devant = true } = l;
  const motif = { genre: degrade ? 'degrade' : 'cheveux', teinte: pointe } as const;
  const o: Options = { matiere: 'cheveux', motif, fond: 0.03 };
  const long = 1.62 - bas;
  s.boule(T, [0, 1.796, -0.028], [0.155, 0.166, 0.166], racine, {
    ...o,
    fond: 0.008,
    sans: ouverture(frange ? 1.835 : 1.888, 0.1),
  });
  s.boule(T, [0, 1.62, -0.1], [0.165, 0.2, 0.09], racine, o);
  s.boule(O.traine, [0, 1.6 - long * 0.35, -0.15], [0.19, long * 0.42, 0.07], racine, o);
  s.boule(O.traine, [0, 1.6 - long * 0.68, -0.17], [0.16, long * 0.4, 0.05], racine, o);
  if (frange) rideau(s, racine, o);
  const v = (x: number, y: number, z: number, i: number): V3 => [
    x + Math.sin(i * 2.1 + x * 40) * onde,
    y,
    z + Math.cos(i * 1.7 + x * 30) * onde * 0.7,
  ];
  const suite = (haut: readonly V3[], x: number, z: number, fin: number, n = 5): V3[] => {
    const depart = haut[haut.length - 1] as V3;
    return [
      ...haut,
      ...Array.from({ length: n }, (_, i) =>
        v(x, depart[1] - ((depart[1] - fin) * (i + 1)) / n, z * (0.6 + (0.4 * (i + 1)) / n), i),
      ),
    ];
  };
  const liste = [
    { points: suite([[0.05, 1.94, 0.03], [0.135, 1.85, 0.04], [0.16, 1.69, 0.03]], 0.16, devant ? 0.13 : 0.02, bas + 0.1), gros: 0.042, fin: 0.02 },
    { points: suite([[0.06, 1.93, -0.05], [0.148, 1.8, -0.04], [0.175, 1.62, -0.05]], 0.165, -0.14, bas), gros: 0.05, fin: 0.024 },
    { points: suite([[0.05, 1.5, -0.17]], 0.055, -0.19, bas - 0.07, 4), gros: 0.05, fin: 0.018 },
  ]; // prettier-ignore
  if (devant && !frange) liste.push({ points: suite([[0.004, 1.952, 0.075], [0.07, 1.915, 0.112], [0.122, 1.82, 0.095], [0.142, 1.67, 0.08]], 0.13, 0.155, bas + 0.16, 4), gros: 0.024, fin: 0.018 }); // prettier-ignore
  if (onde > 0.012) for (const [i, z] of [0.07, 0, -0.08].entries()) liste.push({ points: suite([[0.09, 1.91, z], [0.17, 1.8, z]], 0.2, z, bas + 0.22 + i * 0.04), gros: 0.036, fin: 0.018 }); // prettier-ignore
  meches(s, racine, racine, liste, T, motif);
}

/** Frange qui tombe sur les sourcils. */
function rideau(s: Sculpture, racine: number, o: Options): void {
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.0245;
    const z = 0.152 - x * x * 5;
    s.ruban(T, [[x * 0.75, 1.93, 0.1], [x * 0.95, 1.885, z - 0.004], [x * 1.08, 1.812 + (i % 3) * 0.007 - Math.abs(x) * 0.12, z + 0.008]], 0.021, 0.009, racine, { ...o, fond: 0.012 }); // prettier-ignore
  }
}
