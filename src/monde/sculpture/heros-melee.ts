/* Les héros de mêlée en figurines : leurs vêtements d'origine, quelques pièces héroïques à leur thème. */
import { bois, facettes, lance, planche, tarasque } from './armes';
import { cloche, enMain, figurine } from './figurine/corps';
import { pieces, type Alliage } from './figurine/parures';
import {
  barbe,
  boucles,
  bouille,
  calotte,
  courts,
  creoles,
  criniere,
  frange,
  torsades,
} from './figurine/tete';
import { capuche, casqueAudio, IMPRIME } from './figurine/vetements';
import type { V3 } from './formes';
import { O } from './os';
import type { Sculpture } from './sculpture';

const JEAN = 0x3a6fa8;
const REVERS = 0x6d9fd0;
const ACIER: Alliage = { plaque: 0x39455e, bord: 0xe0a848, cristal: 0x4fe3ff };
const ECAILLE: Alliage = { plaque: 0x3f7048, bord: 0xd9a24a, cristal: 0xff7a1f };
const HERMINE: Alliage = { plaque: 0x262b3a, bord: 0xd5dee9, cristal: 0x4cc8ff };
const SYLVE: Alliage = { plaque: 0x4f7a3a, bord: 0xc08a45, cristal: 0x9dff6a };
const MINUIT: Alliage = { plaque: 0x24388c, bord: 0xdfe4f2, cristal: 0xff4fd8 };

/** MAT : boucles noires, tempes et barbe de trois jours blanches, tee-shirt noir, jean, baskets blanches. */
export function mat(): Sculpture {
  const peau = 0xd08d60;
  const s = figurine({ peau, carrure: 1.12, haut: 0x25272e, manches: 1, bas: JEAN, jambes: 2, revers: REVERS, chaussures: 0xe6e8ea, semelle: 0xc9ced4 }); // prettier-ignore
  s.boule(O.molletG, [0.15, 0.13, -0.1], [0.06, 0.05, 0.05], 0x1f8a50, { mode: 'peint', miroir: true });
  bouille(s, { peau, yeux: 0x4a2a18, sourcils: 0x1f1c1d, epais: 1.05, fronce: 0.7, rase: 0xdcdfe2 });
  calotte(s, 0xb9bdc2, 1.6, 0.008, 0xeef0f2);
  boucles(s, 0x1b1c21, 0x3b3e47);
  pieces(s, ACIER, { carrure: 1.08, harnais: 0x6a3b22 });
  enMain(s, planche);
  return s;
}

/** BUBU : barbe brune fournie, tee-shirt écru à la Tarasque, bermuda en jean, tongs. */
export function bubu(): Sculpture {
  const peau = 0xd9966a;
  const s = figurine({ peau, carrure: 1.22, haut: 0xe6dcc0, manches: 1, bas: JEAN, jambes: 1, chaussures: 0x15161a, semelle: 0x1b1c20, pieds: 'tongs' }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x4a2c1a,
    sourcils: 0x2a1a10,
    epais: 1.05,
    fronce: 0.45,
    rase: 0x2f1d12,
    dense: 1,
  });
  barbe(s, 0x2f1d12, 0x3a2517, 0x2a1a10, -0.012);
  courts(s, { sombre: 0x2a1a10, clair: 0x4a3020, long: 0.07, sens: 0.1, fou: 0.4 });
  // la Tarasque imprimée : un serpent lové, sa crête et sa gueule
  const serpent = Array.from({ length: 22 }, (_, i): V3 => {
    const t = i / 21;
    return [Math.sin(t * 9.4 + 0.6) * (0.115 - t * 0.03), 0.875 - t * 0.215, 0.2];
  });
  s.ruban(O.torse, serpent, 0.026, 0.011, 0x1c1d22, IMPRIME);
  s.boule(O.torse, [0.085, 0.895, 0.2], [0.052, 0.03, 0.05], 0x1c1d22, IMPRIME);
  s.membre(O.torse, [0.12, 0.905, 0.2], [0.16, 0.925, 0.2], 0.014, 0.006, 0x1c1d22, IMPRIME);
  s.membre(O.torse, [0.12, 0.885, 0.2], [0.155, 0.87, 0.2], 0.012, 0.005, 0x1c1d22, IMPRIME);
  pieces(s, ECAILLE, { carrure: 1.16, pointes: 0xf0e2c0 });
  enMain(s, tarasque);
  return s;
}

/** JBM : cheveux bruns en bataille, barbe courte, sweat à capuche, casque audio autour du cou. */
export function jbm(): Sculpture {
  const peau = 0xc98a5f;
  const gris = 0x646b92;
  const s = figurine({ peau, carrure: 1.06, haut: gris, manches: 2, bas: 0x3a6a94, jambes: 2, revers: 0x6d9fc4, chaussures: 0x202127, semelle: 0xdfe2e6 }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x4a3018,
    sourcils: 0x33241a,
    epais: 0.95,
    fronce: 0.5,
    rase: 0x4a3324,
    dense: 0.62,
  });
  calotte(s, 0x3b291d, 1.6, 0.014);
  boucles(s, 0x46301f, 0x6e4d35);
  capuche(s, gris);
  casqueAudio(s, 0x1b1c22, 0x4cc8ff);
  pieces(s, HERMINE, { carrure: 1.05 });
  enMain(s, lance);
  return s;
}

/** CLEM : boucles blondes, haut blanc aux épaules nues, sac en bandoulière, longue jupe ocre, sandales. */
export function clem(): Sculpture {
  const peau = 0xf0b48a;
  const ocre = 0xc07a24;
  const s = figurine({ peau, carrure: 1, fine: true, haut: 0xeceef0, manches: 0, col: 1.9, bas: ocre, jambes: 0, chaussures: 0x6b3f22, semelle: 0x5a3620, pieds: 'tongs' }); // prettier-ignore
  bouille(s, { peau, yeux: 0x2f86d8, sourcils: 0x8a5c2c, levres: 0xc8605a, fin: true, epais: 0.58, fronce: 0.1, sourire: 0.4 }); // prettier-ignore
  s.boule(O.brasG, [0.285, 0.83, 0], [0.1, 0.075, 0.1], 0xeceef0, { miroir: true, fond: 0.03 });
  cloche(s, ocre, 0.13, 0.32);
  const cuir = { matiere: 'cuir' } as const;
  s.ruban(O.torse, [[-0.16, 0.95, 0.05], [-0.07, 0.87, 0.17], [0.07, 0.74, 0.16], [0.17, 0.62, 0.1]], 0.02, 0.02, 0x7a4320, cuir); // prettier-ignore
  s.boule(O.bassin, [0.27, 0.5, 0.12], [0.07, 0.1, 0.12], 0x9a5a2c, cuir);
  s.boule(O.bassin, [0.29, 0.54, 0.125], [0.066, 0.07, 0.115], 0x74401c, cuir);
  s.boule(O.bassin, [0.355, 0.505, 0.13], 0.02, 0xe0b65c, { matiere: 'metal' });
  torsades(s, 0xb98138, 0xe6b963, 0.86, 0.045);
  pieces(s, SYLVE, { fine: true, genoux: false });
  enMain(s, bois);
  return s;
}

/** ELO : longs cheveux auburn et frange, créoles, robe de paillettes bleu nuit et turquoise fendue. */
export function elo(): Sculpture {
  const peau = 0xf2b690;
  const robe = 0x14387a;
  const motif = { genre: 'paillettes', teinte: 0x2fc4cc } as const;
  const s = figurine({ peau, carrure: 1, fine: true, haut: robe, motifHaut: motif, manches: 0, col: 1.75, bas: robe, motifBas: motif, jambes: 0, chaussures: 0x1a4aa0, semelle: 0x0f2450, pieds: 'bottines' }); // prettier-ignore
  bouille(s, { peau, yeux: 0x2f9fe0, sourcils: 0x4a2616, levres: 0xd04a5c, fin: true, epais: 0.52, fronce: 0.05, sourire: 0.7 }); // prettier-ignore
  s.membre(O.torse, [0.08, 0.86, 0.15], [0.12, 0.99, 0.03], 0.022, 0.02, robe, { miroir: true, motif });
  s.disque(O.bassin, [0, 0.52, 0], 0.21, 0.18, 0.09, robe, { motif, fond: 0.04 });
  // un pan devant, un pan derrière : les jambes sortent sur les côtés
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.05;
    s.membre(O.bassin, [x * 1.3, 0.54, 0.13], [x * 1.1, 0.16, 0.235 + (i % 2) * 0.014], 0.05, 0.036, robe, { fond: 0.04, motif }); // prettier-ignore
    s.membre(O.traine, [x * 1.6, 0.54, -0.11], [x * 2.1, 0.1, -0.27 + (i % 2) * 0.014], 0.06, 0.04, robe, { fond: 0.045, motif }); // prettier-ignore
  }
  criniere(s, 0x4a2214, 0x9a5230, 0.8);
  frange(s, 0x4a2214, 0x6b3420);
  creoles(s);
  pieces(s, MINUIT, { fine: true, genoux: false });
  enMain(s, facettes);
  return s;
}
