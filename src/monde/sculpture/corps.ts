/* Le corps commun des héros : musclé, bien campé, dans les vraies tenues de chacun (tee-shirt, chemise,
   jean, short, robe…). Chaque héros ajoute ensuite sa tête, ses détails et son arme. */
import { O, osMiroir, REPERES } from './os';
import { Sculpture, type Options, type Teinte } from './sculpture';

export interface Morphologie {
  peau: number;
  /** Largeur des épaules et du buste (1 : normale). */
  carrure: number;
  /** Silhouette féminine : taille marquée, bras plus fins. */
  fine?: boolean;
  haut: Teinte;
  /** Longueur des manches : 0 débardeur, 1 courtes, 2 longues. */
  manches: 0 | 1 | 2;
  /** Encolure : hauteur jusqu'où la peau se voit (1.5 : ras du cou, 1.36 : chemise ouverte). */
  col?: number;
  /** Le haut tombe sur les hanches (tee-shirt) au lieu d'être rentré ou court. */
  ample?: boolean;
  bas: Teinte;
  /** Jambes couvertes : 0 nues, 1 short, 2 pantalon. */
  jambes: 0 | 1 | 2;
  /** Motifs des tissus. */
  motifHaut?: NonNullable<Options['motif']>;
  motifBas?: NonNullable<Options['motif']>;
  /** Une jupe couvre les cuisses : elles prennent sa couleur. */
  jupe?: boolean;
  chaussures: Teinte;
  semelle?: number;
  /** Pieds : baskets, bottines, tongs, pieds nus. */
  pieds?: 'baskets' | 'bottines' | 'tongs' | 'nus';
}

const { EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE } = REPERES;
const PEAU: Options = { matiere: 'peau' };
const avec = (motif: Options['motif']): Options => (motif ? { motif } : {});

function buste(s: Sculpture, m: Morphologie): void {
  const l = m.carrure;
  const f = m.fine ? 0.84 : 1;
  const o: Options = { fond: 0.08, ...avec(m.motifHaut) };
  const h = avec(m.motifHaut);
  s.boule(
    O.bassin,
    [0, m.ample ? 0.9 : 0.94, -0.005],
    [0.17 * (m.fine ? 1.06 : 0.5 + l * 0.5), m.ample ? 0.09 : 0.13, 0.13],
    m.bas,
    { fond: 0.05, ...avec(m.motifBas) },
  );
  s.boule(O.torse, [0, 1.13, 0], [0.152 * l * f, 0.17, 0.115], m.haut, o);
  s.boule(O.torse, [0, 1.32, -0.005], [0.215 * l * f, 0.165, 0.14], m.haut, o);
  if (m.fine)
    s.boule(O.torse, [0.072, 1.305, 0.085], [0.078, 0.076, 0.07], m.haut, {
      ...h,
      fond: 0.045,
      miroir: true,
    });
  else {
    s.boule(O.torse, [0.088 * l, 1.365, 0.072], [0.105 * l, 0.078, 0.062], m.haut, {
      ...h,
      fond: 0.05,
      miroir: true,
    });
    s.boule(O.torse, [0.15 * l, 1.26, -0.05], [0.075, 0.14, 0.08], m.haut, {
      ...h,
      fond: 0.06,
      miroir: true,
    });
  }
  s.membre(
    O.torse,
    [0.05, 1.468, -0.03],
    [EPAULE[0] * (m.fine ? 0.88 : 1), EPAULE[1], 0],
    0.06,
    0.078 * f,
    m.haut,
    { ...h, fond: 0.06, miroir: true },
  );
  if (m.ample) {
    s.boule(O.bassin, [0, 1.0, 0], [0.232 * (0.45 + l * 0.55), 0.25, 0.168], m.haut, {
      ...h,
      fond: 0.05,
      sans: { c: [0, 0.78, 0], r: [0.4, 0.12, 0.4], bloc: true },
    });
    for (const [x, z] of [
      [0.09, 0.13],
      [0.17, 0.02],
      [0.1, -0.11],
    ] as const)
      // prettier-ignore
      s.membre(O.torse, [x * 0.75, 1.16, z * 0.75], [x * 1.05, 0.97, z * 1.0], 0.02, 0.028, m.haut, { ...h, fond: 0.045, miroir: true });
  }
  s.membre(
    O.tete,
    [0, 1.44, -0.025],
    [0, 1.62, 0.0],
    0.068 * (m.fine ? 0.78 : 1.02),
    0.06 * (m.fine ? 0.8 : 1),
    m.peau,
    { ...PEAU, fond: 0.03 },
  );
  const col = m.col ?? 1.47;
  s.boule(O.torse, [0, col + 0.1, 0.09], [0.07 + (1.5 - col) * 0.12, 0.1, 0.13], m.peau, {
    ...PEAU,
    mode: 'peint',
  });
}

function bras(s: Sculpture, m: Morphologie): void {
  const g = (m.fine ? 0.72 : 1) * (0.5 + m.carrure * 0.5);
  const nu: Options = { fond: 0.035, miroir: true, ...PEAU };
  const o: Options = { fond: 0.035, miroir: true, ...avec(m.motifHaut) };
  const long = m.manches === 2;
  const haut = long ? m.haut : m.peau;
  const [hautO, manche] = long ? [o, m.haut] : [nu, m.manches ? m.haut : m.peau];
  s.boule(
    O.brasG,
    [EPAULE[0] - 0.005, EPAULE[1] - 0.012, 0],
    [0.084 * g, 0.088 * g, 0.088 * g],
    manche,
    m.manches ? o : nu,
  );
  s.membre(O.brasG, EPAULE, COUDE, 0.072 * g, 0.054 * g, haut, hautO);
  s.boule(O.brasG, [0.338, 1.29, 0.028], [0.06 * g, 0.095 * g, 0.062 * g], haut, {
    ...hautO,
    rot: [0, 0, 0.6],
  });
  if (m.manches === 1) {
    s.membre(O.brasG, [EPAULE[0], EPAULE[1], 0], [0.35, 1.272, 0.004], 0.078 * g, 0.087 * g, m.haut, {
      ...o,
      fond: 0.012,
    });
  }
  s.membre(O.avantG, COUDE, POIGNET, 0.062 * g, 0.041 * g, haut, hautO);
  s.boule(O.avantG, [0.478, 1.06, 0.02], [0.055 * g, 0.1 * g, 0.058 * g], haut, {
    ...hautO,
    rot: [0, 0, 0.5],
  });
  main(s, m, g);
}

/** Main fermée : paume, doigts repliés, pouce par-dessus. */
function main(s: Sculpture, m: Morphologie, g: number): void {
  const o: Options = { fond: 0.014, miroir: true, ...PEAU };
  const k = 0.75 + g * 0.25;
  s.membre(O.mainG, POIGNET, [0.605, 0.82, 0.075], 0.036 * k, 0.042 * k, m.peau, o);
  s.boule(O.mainG, [0.618, 0.795, 0.08], [0.036 * k, 0.05 * k, 0.05 * k], m.peau, o);
  for (let i = 0; i < 4; i++) {
    const y = 0.828 - i * 0.026;
    s.membre(
      O.mainG,
      [0.652, y, 0.1 - i * 0.004],
      [0.634, y - 0.004, 0.135 - i * 0.005],
      0.0175 * k,
      0.0165 * k,
      m.peau,
      { ...o, fond: 0.007 },
    );
  }
  s.membre(O.mainG, [0.59, 0.835, 0.105], [0.612, 0.8, 0.15], 0.02 * k, 0.016 * k, m.peau, {
    ...o,
    fond: 0.01,
  });
}

function jambes(s: Sculpture, m: Morphologie): void {
  const nu: Options = { fond: 0.035, miroir: true, ...PEAU };
  const o: Options = { fond: 0.035, miroir: true, ...avec(m.motifBas) };
  const g = m.fine ? 0.92 : 0.6 + m.carrure * 0.4;
  const [c, oc] = m.jambes === 2 ? [m.bas, o] : [m.peau, nu];
  const [cu, ocu] = m.jupe ? [m.bas, o] : [c, oc];
  s.membre(O.cuisseG, HANCHE, GENOU, 0.105 * g, 0.066 * g, cu, ocu);
  s.boule(O.cuisseG, [0.132, 0.75, 0.03], [0.09 * g, 0.16, 0.085 * g], cu, ocu);
  if (m.jambes === 1)
    s.membre(O.cuisseG, HANCHE, [0.148, 0.57, 0.012], 0.118 * g, 0.108 * g, m.bas, { ...o, fond: 0.02 });
  s.membre(O.molletG, GENOU, CHEVILLE, 0.066 * g, m.jambes === 2 ? 0.064 * g : 0.043 * g, c, oc);
  s.boule(O.molletG, [0.153, 0.37, -0.025], [0.058 * g, 0.115, 0.06 * g], c, oc);
  // plis du pantalon au genou et sur la chaussure
  if (m.jambes === 2 && !m.fine)
    for (const [y, r] of [
      [0.47, 0.068],
      [0.2, 0.066],
      [0.165, 0.074],
    ] as const)
      // prettier-ignore
      s.anneau(y > 0.4 ? O.cuisseG : O.molletG, [0.157, y, 0.0], r * g, 0.011, m.bas, { ...o, fond: 0.02, rot: [0.25, 0, 0.15] });
  pieds(s, m);
}

function pieds(s: Sculpture, m: Morphologie): void {
  const M = O.molletG;
  const o: Options = { fond: 0.03, miroir: true, matiere: 'cuir' };
  const semelle = m.semelle ?? 0x22242c;
  const genre = m.pieds ?? 'baskets';
  const nus = genre === 'tongs' || genre === 'nus';
  const c = nus ? m.peau : m.chaussures;
  const p: Options = nus ? { ...o, ...PEAU } : o;
  s.boule(M, [0.165, 0.078, -0.02], [0.056, 0.062, 0.066], c, p);
  s.membre(M, [0.166, 0.085, 0.0], [0.172, 0.055, 0.115], 0.052, 0.045, c, p);
  s.boule(M, [0.173, 0.047, 0.135], [0.058, 0.04, 0.062], c, p);
  s.membre(M, [0.166, 0.045, -0.03], [0.172, 0.04, 0.1], 0.05, 0.046, c, p);
  if (nus) {
    for (let i = 0; i < 5; i++)
      s.membre(
        M,
        [0.135 + i * 0.021, 0.036, 0.165 - i * 0.008],
        [0.134 + i * 0.023, 0.028, 0.2 - i * 0.011],
        0.0155 - i * 0.0012,
        0.013 - i * 0.001,
        m.peau,
        { ...p, fond: 0.006 },
      );
    if (genre === 'nus') return;
    s.ruban(M, [[0.115, 0.06, 0.06], [0.155, 0.068, 0.15], [0.225, 0.055, 0.055]], 0.012, 0.012, m.chaussures, { miroir: true, matiere: 'cuir' }); // prettier-ignore
  } else if (genre === 'bottines') {
    s.membre(M, [0.165, 0.09, -0.02], [0.16, 0.24, -0.025], 0.062, 0.066, c, o);
    s.bloc(M, [0.165, 0.02, -0.055], [0.036, 0.035, 0.032], 0.012, semelle, { miroir: true });
  } else {
    s.membre(M, [0.165, 0.1, -0.02], [0.162, 0.135, -0.022], 0.06, 0.056, c, o);
    for (const z of [0.045, 0.07, 0.095])
      s.membre(M, [0.145, 0.137 - z * 0.42, z], [0.195, 0.137 - z * 0.42, z], 0.0075, 0.0075, 0xf4f4f0, {
        miroir: true,
      });
  }
  s.bloc(M, [0.17, 0.018, 0.056], [0.05, 0.018, 0.13], 0.017, semelle, { miroir: true });
}

export function corps(m: Morphologie): Sculpture {
  const s = new Sculpture(osMiroir);
  buste(s, m);
  bras(s, m);
  jambes(s, m);
  return s;
}

/** Jupe longue et souple, de la taille jusqu'à la hauteur `bas`. */
export function jupe(
  s: Sculpture,
  teinte: Teinte,
  bas: number,
  evase: number,
  motif?: Options['motif'],
): void {
  const j: Options = { fond: 0.03, ...avec(motif) };
  const haut = 0.72;
  s.disque(O.bassin, [0, 0.86, 0], 0.215, 0.142, 0.15, teinte, j);
  s.disque(O.bassin, [0, (haut + bas) / 2, 0], evase, 0.21, (haut - bas) / 2 + 0.01, teinte, {
    ...j,
    sans: { c: [0, bas - 0.03, 0], r: [evase - 0.035, 0.1, evase - 0.035] },
  });
  for (let i = 0; i < 13; i++) {
    const t = (i / 13) * Math.PI * 2;
    const [x, z] = [Math.sin(t), Math.cos(t)];
    s.membre(O.bassin, [x * 0.15, 0.95, z * 0.13], [x * evase, bas + 0.01, z * evase], 0.008, 0.03, teinte, {
      ...j,
      fond: 0.05,
    });
  }
}
