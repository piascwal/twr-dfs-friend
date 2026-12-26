/* Les héros de mêlée, sculptés d'après leurs personnages d'origine : visage, coiffure et tenue. */
import { bois, facettes, lance, planche, tarasque } from './armes';
import { boucles, courts, longs, tempes } from './coiffures';
import { corps, jupe } from './corps';
import type { V3 } from './formes';
import { O } from './os';
import type { Sculpture } from './sculpture';
import { tete } from './visage';

const JEAN = { genre: 'jean', teinte: 0x5f8fbe } as const;

/** MAT : boucles noires, tempes et barbe poivre et sel, tee-shirt noir, jean et baskets blanches. */
export function mat(): Sculpture {
  const peau = 0xb97650;
  const s = corps({ peau, carrure: 1.12, haut: 0x1a1b1f, manches: 1, ample: true, bas: 0x2f5a86, motifBas: JEAN, jambes: 2, chaussures: 0xc4c8cc, semelle: 0xaeb3b8 }); // prettier-ignore
  s.boule(O.molletG, [0.165, 0.12, -0.075], [0.036, 0.034, 0.03], 0x1c7a45, { mode: 'peint', miroir: true });
  tete(s, {
    peau,
    yeux: 0x2c1a12,
    sourcils: 0x231a18,
    barbe: { couleur: 0x3a3c3f, mele: 0x8d9093, moustache: 0x2a2b2d, longueur: 0.4 },
  });
  tempes(s, 0x4a4c50, 0x7f8285);
  boucles(s, 0x141518, 0x4a4d52);
  planche(s);
  return s;
}

/** BUBU : barbe brune fournie, tee-shirt écru à la Tarasque, bermuda en jean, tongs. */
export function bubu(): Sculpture {
  const peau = 0xd08c62;
  const s = corps({ peau, carrure: 1.24, haut: 0xd9cfb4, manches: 1, ample: true, bas: 0x2f5a86, motifBas: JEAN, jambes: 1, chaussures: 0x15161a, semelle: 0x1b1c20, pieds: 'tongs' }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x3a2416,
    sourcils: 0x24170f,
    epais: 1.15,
    fronce: 0.4,
    sourire: 0.8,
    barbe: { couleur: 0x20140d, mele: 0x4a3020, longueur: 0.75 },
  });
  courts(s, { sombre: 0x20140d, clair: 0x55382a, long: 0.045, fou: 0.4 });
  const corpsSerpent: V3[] = [[0.07, 1.4, 0.18], [-0.02, 1.43, 0.19], [-0.08, 1.37, 0.19], [-0.02, 1.31, 0.19], [0.08, 1.27, 0.17], [0.07, 1.19, 0.16], [-0.03, 1.17, 0.16], [-0.09, 1.11, 0.15], [-0.02, 1.04, 0.17], [0.09, 1.05, 0.15]]; // prettier-ignore
  s.ruban(O.torse, corpsSerpent, 0.021, 0.012, 0x17181b, { mode: 'peint', imprime: true });
  s.boule(O.torse, [0.085, 1.4, 0.17], [0.035, 0.024, 0.06], 0x17181b, { mode: 'peint', imprime: true });
  tarasque(s);
  return s;
}

/** JBM : cheveux bruns ondulés, barbe courte, sweat à capuche gris violet, gros casque audio autour du cou. */
export function jbm(): Sculpture {
  const peau = 0xb87c55;
  const gris = 0x54566a;
  const s = corps({ peau, carrure: 1.08, haut: gris, manches: 2, ample: true, bas: 0x2f5878, motifBas: JEAN, jambes: 2, chaussures: 0x1b1c21, semelle: 0xc4c8cc }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x3a2a1a,
    sourcils: 0x2c1f14,
    barbe: { couleur: 0x33241a, mele: 0x6a4e38, longueur: 0.3 },
  });
  courts(s, { sombre: 0x33231a, clair: 0x6b4c34, long: 0.062, sens: 0.3, fou: 1.5 });
  capuche(s, gris);
  s.bloc(O.torse, [0, 1.06, 0.13], [0.11, 0.062, 0.05], 0.02, gris, { fond: 0.012 });
  for (const x of [0.03]) s.ruban(O.torse, [[x, 1.44, 0.16], [x + 0.008, 1.3, 0.175]], 0.0065, 0.0065, 0xb9bcc8, { miroir: true }); // prettier-ignore
  // casque audio
  s.anneau(O.torse, [0, 1.5, 0.01], 0.125, 0.016, 0x15161a, { rot: [0.35, 0, 0], matiere: 'laque' });
  s.disque(O.torse, [0.105, 1.465, 0.12], 0.055, 0.055, 0.026, 0x15161a, {
    miroir: true,
    rot: [1.3, 0, -0.5],
    matiere: 'laque',
  });
  s.anneau(O.torse, [0.112, 1.468, 0.142], 0.036, 0.007, 0x4cc8ff, {
    miroir: true,
    rot: [1.3, 0, -0.5],
    matiere: 'lueur',
  });
  lance(s);
  return s;
}

/** Capuche posée sur les épaules. */
export function capuche(s: Sculpture, teinte: number): void {
  s.boule(O.torse, [0, 1.47, -0.13], [0.15, 0.09, 0.08], teinte, { fond: 0.04 });
  s.anneau(O.torse, [0, 1.485, -0.02], 0.115, 0.034, teinte, { rot: [0.35, 0, 0], fond: 0.025 });
}

/** CLEM : crinière ondulée châtain doré, haut blanc aux épaules nues, sac en bandoulière, longue jupe ocre. */
export function clem(): Sculpture {
  const peau = 0xdd9d75;
  const s = corps({ peau, carrure: 0.97, fine: true, haut: 0xdfe0e2, manches: 0, col: 1.4, bas: 0xa8651a, jambes: 0, jupe: true, chaussures: 0x6b3f22, semelle: 0x5a3620, pieds: 'tongs' }); // prettier-ignore
  tete(s, { peau, yeux: 0x2f7fd0, sourcils: 0x7a5228, levres: 0xb85a50, fin: true, epais: 1.2 });
  // épaules nues sous l'encolure, manches ballon
  s.boule(O.torse, [0, 1.53, 0], [0.34, 0.098, 0.3], peau, { mode: 'peint', matiere: 'peau' });
  for (const [x, y, r] of [[0.305, 1.34, 0.085], [0.345, 1.28, 0.08]] as const) s.boule(O.brasG, [x, y, 0], [r, 0.06, r], 0xdfe0e2, { miroir: true, fond: 0.03 }); // prettier-ignore
  s.membre(O.torse, [0.13, 1.47, 0.07], [0.12, 1.36, 0.14], 0.013, 0.013, 0x26262c, {
    miroir: true,
    matiere: 'cuir',
  });
  jupe(s, 0xa8651a, 0.3, 0.34);
  s.anneau(O.bassin, [0, 1.015, 0], 0.13, 0.017, 0x7d4a14, { plat: 0.014, fond: 0.01 });
  // sac en bandoulière
  s.ruban(O.torse, [[-0.15, 1.5, -0.02], [-0.06, 1.4, 0.15], [0.08, 1.2, 0.15], [0.17, 1.03, 0.08]], 0.013, 0.013, 0x7a4320, { matiere: 'cuir' }); // prettier-ignore
  s.boule(O.bassin, [0.235, 0.9, 0.07], [0.065, 0.1, 0.1], 0x8a4c24, { matiere: 'cuir' });
  s.boule(O.bassin, [0.255, 0.935, 0.075], [0.06, 0.075, 0.095], 0x6b3818, { matiere: 'cuir' });
  s.boule(O.bassin, [0.315, 0.9, 0.08], 0.014, 0xe0b65c, { matiere: 'metal' });
  longs(s, { racine: 0x7a4f24, pointe: 0xd9a55a, bas: 1.24, onde: 0.024 });
  bois(s);
  return s;
}

/** ELO : longs cheveux auburn et frange, créoles, robe de paillettes bleu nuit et turquoise fendue. */
export function elo(): Sculpture {
  const peau = 0xe0a07c;
  const robe = 0x0c2350;
  const motif = { genre: 'paillettes', teinte: 0x1f9aa8 } as const;
  const s = corps({ peau, carrure: 0.96, fine: true, haut: robe, motifHaut: motif, manches: 0, col: 1.37, bas: robe, motifBas: motif, jambes: 0, chaussures: 0x123a86, semelle: 0x0c2350, pieds: 'bottines' }); // prettier-ignore
  tete(s, { peau, yeux: 0x2f9fd0, sourcils: 0x4a2616, levres: 0xc04a55, fin: true, fronce: 0.3 });
  s.membre(O.torse, [0.085, 1.4, 0.13], [0.105, 1.5, 0.02], 0.014, 0.013, robe, { miroir: true, motif });
  s.boule(O.torse, [0, 1.56, 0], [0.4, 0.085, 0.3], peau, { mode: 'peint', matiere: 'peau' });
  // chevilles nues au-dessus des escarpins
  s.membre(O.molletG, [0.16, 0.115, -0.02], [0.16, 0.3, -0.02], 0.075, 0.09, peau, {
    mode: 'peint',
    matiere: 'peau',
    miroir: true,
  });
  // un pan devant, un pan derrière : les jambes sortent sur les côtés
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.034;
    s.membre(
      O.bassin,
      [x * 1.4, 0.96, 0.105 - Math.abs(x) * 0.3],
      [x, 0.2, 0.2 + (i % 2) * 0.012],
      0.04,
      0.026,
      robe,
      { fond: 0.04, motif },
    );
    s.membre(
      O.traine,
      [x * 1.8, 0.96, -0.1 + Math.abs(x) * 0.2],
      [x * 1.9, 0.14, -0.27 + (i % 2) * 0.014],
      0.05,
      0.028,
      robe,
      { fond: 0.045, motif },
    );
  }
  s.disque(O.bassin, [0, 0.87, 0], 0.2, 0.155, 0.1, robe, { fond: 0.03, motif });
  longs(s, { racine: 0x3a1a0f, pointe: 0x8a4a28, bas: 1.16, frange: true });
  s.anneau(O.tete, [0.132, 1.66, 0.09], 0.034, 0.0085, 0xd9dde4, {
    miroir: true,
    rot: [1.57, 0, 0.6],
    matiere: 'metal',
    rigide: true,
  });
  facettes(s);
  return s;
}
