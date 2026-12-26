/* Le corps des héros : des figurines trapues à grosse tête, gros poings et grosses chaussures. Volumes
   ronds et francs, peu de détails : on doit reconnaître chacun de loin, à sa silhouette et à ses couleurs. */
import { CARTOON as R, O, osMiroir } from '../os';
import { Sculpture, type Cadre, type Options, type Teinte } from '../sculpture';

type Motif = NonNullable<Options['motif']>;

export interface Tenue {
  peau: number;
  /** Largeur du buste et grosseur des membres (1 : normale). */
  carrure: number;
  /** Silhouette féminine : taille marquée, membres plus fins. */
  fine?: boolean;
  haut: Teinte;
  motifHaut?: Motif;
  /** Manches : 0 aucune, 1 courtes, 2 longues. */
  manches: 0 | 1 | 2;
  bas: Teinte;
  motifBas?: Motif;
  /** Jambes couvertes : 0 nues, 1 short, 2 pantalon. */
  jambes: 0 | 1 | 2;
  /** Pantalon retroussé : teinte du revers. */
  revers?: number;
  /** Encolure : largeur et profondeur (1 : ras du cou). */
  col?: number;
  chaussures: number;
  semelle: number;
  pieds?: 'baskets' | 'bottines' | 'tongs' | 'nus';
}

const PEAU: Options = { matiere: 'peau' };
const avec = (motif: Motif | undefined): Options => (motif ? { motif } : {});

function buste(s: Sculpture, t: Tenue): void {
  const l = t.carrure * (t.fine ? 0.78 : 1);
  const o: Options = { fond: 0.08, ...avec(t.motifHaut) };
  s.boule(O.bassin, [0, 0.54, 0], [0.2 * l, 0.12, 0.165], t.bas, { ...avec(t.motifBas), fond: 0.04 });
  if (t.fine) {
    s.boule(O.torse, [0, 0.7, 0], [0.165, 0.17, 0.135], t.haut, o);
    s.boule(O.torse, [0, 0.86, 0], [0.205, 0.13, 0.15], t.haut, o);
    s.boule(O.torse, [0.07, 0.835, 0.1], [0.085, 0.075, 0.075], t.haut, { ...o, miroir: true });
  } else {
    s.boule(O.torse, [0, 0.72, 0.01], [0.235 * l, 0.2, 0.2], t.haut, o);
    s.boule(O.torse, [0, 0.86, -0.005], [0.265 * l, 0.16, 0.185], t.haut, o);
    s.disque(O.torse, [0, 0.6, 0.005], 0.238 * l, 0.225 * l, 0.045, t.haut, o);
  }
  s.membre(O.torse, [0.08, 0.93, 0], [R.EPAULE[0] - 0.02, 0.915, 0], 0.09, 0.1 * l, t.haut, { ...o, miroir: true }); // prettier-ignore
  s.membre(O.tete, [0, 0.93, 0], [0, 1.08, 0], t.fine ? 0.07 : 0.1, t.fine ? 0.07 : 0.1, t.peau, PEAU);
  const c = t.col ?? 1;
  s.boule(O.torse, [0, 1.0, 0.055], [0.125 * c, 0.075 * c, 0.14 * c], t.peau, { ...PEAU, mode: 'peint' });
}

function bras(s: Sculpture, t: Tenue): void {
  const g = t.fine ? 0.76 : 0.55 + t.carrure * 0.45;
  const nu: Options = { ...PEAU, fond: 0.03, miroir: true };
  const o: Options = { ...avec(t.motifHaut), fond: 0.03, miroir: true };
  const long = t.manches === 2;
  const [c, oc] = long ? [t.haut, o] : [t.peau, nu];
  s.membre(O.brasG, R.EPAULE, R.COUDE, 0.082 * g, 0.075 * g, c, oc);
  s.membre(O.avantG, R.COUDE, R.POIGNET, 0.078 * g, (long ? 0.082 : 0.07) * g, c, oc);
  if (t.manches === 1)
    s.membre(O.brasG, R.EPAULE, [0.345, 0.8, 0], 0.112 * g, 0.122 * g, t.haut, { ...o, fond: 0.012 });
  if (long)
    s.anneau(O.avantG, [0.492, 0.575, 0.04], 0.072 * g, 0.022, t.haut, { ...o, rot: [0.25, 0, 0.55] });
  poing(s, t.peau, g);
}

/** Gros poing fermé : une boule, trois sillons et un pouce. */
function poing(s: Sculpture, peau: number, g: number): void {
  const o: Options = { ...PEAU, miroir: true };
  const k = 0.35 + g * 0.65;
  s.boule(O.mainG, [0.53, 0.5, 0.07], [0.088 * k, 0.095 * k, 0.1 * k], peau, { ...o, fond: 0.02 });
  for (let i = 0; i < 4; i++)
    s.membre(O.mainG, [0.555, 0.56 - i * 0.04, 0.125], [0.51, 0.558 - i * 0.04, 0.15], 0.032 * k, 0.03 * k, peau, { ...o, fond: 0.006 }); // prettier-ignore
  s.membre(O.mainG, [0.475, 0.545, 0.1], [0.5, 0.515, 0.17], 0.034 * k, 0.03 * k, peau, {
    ...o,
    fond: 0.008,
  });
}

function jambes(s: Sculpture, t: Tenue): void {
  const g = t.fine ? 0.78 : 0.55 + t.carrure * 0.45;
  const nu: Options = { ...PEAU, fond: 0.03, miroir: true };
  const o: Options = { ...avec(t.motifBas), fond: 0.04, miroir: true };
  const [c, oc] = t.jambes === 2 ? [t.bas, o] : [t.peau, nu];
  const bas = t.jambes === 2 ? 0.1 : 0.072;
  s.membre(O.cuisseG, R.HANCHE, R.GENOU, 0.118 * g, bas * g * 1.04, c, oc);
  s.membre(O.molletG, R.GENOU, [0.145, 0.15, 0], bas * g * 1.04, bas * g, c, oc);
  if (t.jambes === 1)
    s.membre(O.cuisseG, R.HANCHE, [0.14, 0.34, 0], 0.125 * g, 0.132 * g, t.bas, { ...o, fond: 0.015 });
  if (t.jambes === 2)
    s.anneau(O.molletG, [0.147, 0.145, 0], 0.088 * g, 0.027, t.revers ?? t.bas, {
      ...o,
      fond: 0.01,
      plat: 0.012,
    });
  pieds(s, t);
}

function pieds(s: Sculpture, t: Tenue): void {
  const M = O.molletG;
  const o: Options = { miroir: true, matiere: 'cuir', fond: 0.03 };
  if (t.pieds === 'tongs' || t.pieds === 'nus') {
    s.boule(M, [0.155, 0.075, 0.05], [0.085, 0.05, 0.15], t.peau, { ...o, ...PEAU });
    if (t.pieds === 'nus') return;
    s.ruban(M, [[0.08, 0.07, 0.03], [0.155, 0.14, 0.085], [0.23, 0.07, 0.03]], 0.024, 0.024, t.chaussures, { ...o, fond: 0 }); // prettier-ignore
    s.boule(M, [0.155, 0.026, 0.05], [0.105, 0.028, 0.185], t.semelle, { miroir: true });
    return;
  }
  const k = t.fine ? 0.84 : 1;
  if (t.pieds === 'bottines') {
    s.membre(M, [0.147, 0.09, -0.01], [0.145, 0.24, -0.01], 0.088 * k, 0.088 * k, t.chaussures, o);
    s.boule(M, [0.155, 0.085, 0.07], [0.09 * k, 0.075, 0.13 * k], t.chaussures, o);
    s.anneau(M, [0.146, 0.2, -0.01], 0.088 * k, 0.016, 0xc99a4b, { miroir: true, matiere: 'metal' });
    s.bloc(M, [0.155, 0.02, -0.055], [0.05, 0.03, 0.045], 0.012, t.semelle, { miroir: true });
  } else {
    s.boule(M, [0.15, 0.1, -0.01], [0.098 * k, 0.085, 0.11 * k], t.chaussures, o);
    s.boule(M, [0.16, 0.085, 0.1], [0.105 * k, 0.075, 0.125 * k], t.chaussures, o);
    for (const z of [0.05, 0.095])
      s.membre(M, [0.115, 0.19 - z * 0.45, z], [0.195, 0.19 - z * 0.45, z], 0.016, 0.016, t.semelle, { miroir: true }); // prettier-ignore
  }
  s.boule(M, [0.157, 0.034, 0.05], [0.112 * k, 0.036, 0.19 * k], t.semelle, { miroir: true });
}

export function figurine(t: Tenue): Sculpture {
  const s = new Sculpture(osMiroir);
  buste(s, t);
  bras(s, t);
  jambes(s, t);
  return s;
}

/** Où vont les armes, conçues pour un corps plus grand : dans chaque poing, ou autour du buste. */
const DROITE = { de: [-0.62, 0.8, 0.07], vers: [-0.53, 0.5, 0.085], taille: 0.95 } satisfies Cadre;
const GAUCHE = { de: [0.62, 0.8, 0.07], vers: [0.53, 0.5, 0.085], taille: 0.95 } satisfies Cadre;
const AUTOUR = { de: [0, 1.4, 0], vers: [0, 1.12, 0], taille: 1.05 } satisfies Cadre;

export function enMain(s: Sculpture, arme: (s: Sculpture) => void): void {
  s.dansCadre(
    (os) => (os === O.mainG ? GAUCHE : os === O.flotte ? AUTOUR : DROITE),
    () => arme(s),
  );
}

/** Robe ou jupe : une cloche souple à gros plis. */
export function cloche(s: Sculpture, teinte: Teinte, bas: number, evase: number, motif?: Motif): void {
  const o: Options = { ...avec(motif), fond: 0.05 };
  const haut = 0.62;
  s.disque(O.bassin, [0, (haut + bas) / 2, 0], evase, 0.185, (haut - bas) / 2, teinte, {
    ...o,
    sans: { c: [0, bas - 0.02, 0], r: [evase - 0.05, 0.06, evase - 0.05] },
  });
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    s.membre(O.bassin, [x * 0.17, haut - 0.03, z * 0.15], [x * evase * 0.96, bas + 0.045, z * evase * 0.96], 0.02, 0.06, teinte, o); // prettier-ignore
  }
}
