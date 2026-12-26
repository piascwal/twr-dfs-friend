/* Les héros qui frappent de loin et ceux de contact léger, en figurines d'après leurs personnages. */
import { bouteille, cintres, enceintes, lune, raquette } from './armes';
import { cloche, enMain, figurine } from './figurine/corps';
import { pieces, type Alliage } from './figurine/parures';
import { barbe, bouille, courts, creoles, criniere, frange, lunettes } from './figurine/tete';
import { chemise, IMPRIME } from './figurine/vetements';
import { CARTOON, O } from './os';
import type { Options, Sculpture } from './sculpture';

const JEAN = 0x3a6fa8;
const REVERS = 0x6d9fd0;
const ASTRE: Alliage = { plaque: 0x4b2f78, bord: 0xf0bd5a, cristal: 0xd49bff };
const VIGNE: Alliage = { plaque: 0x2c6a4a, bord: 0xe0a848, cristal: 0xffc94a };
const LAGON: Alliage = { plaque: 0x17708a, bord: 0xf3e2b3, cristal: 0x43f0d8 };
const CARMIN: Alliage = { plaque: 0x8a1c2c, bord: 0xf0c069, cristal: 0xff5a7c };
const SCENE: Alliage = { plaque: 0x44306e, bord: 0xe0b040, cristal: 0xff4fa3 };

/** ROULIE : longs cheveux bruns dorés aux pointes, lunettes sur la tête, robe noire à fleurs, bottines. */
export function roulie(): Sculpture {
  const peau = 0xf0b07c;
  const robe = 0x2a1c2c;
  const motif = { genre: 'fleurs', teinte: 0xf0694a } as const;
  const s = figurine({ peau, carrure: 1, fine: true, haut: robe, motifHaut: motif, manches: 2, bas: robe, motifBas: motif, jambes: 0, chaussures: 0x2b2320, semelle: 0x15110f, pieds: 'bottines' }); // prettier-ignore
  bouille(s, { peau, yeux: 0x5b3218, sourcils: 0x3d2415, levres: 0xc24a48, fin: true, epais: 0.52, fronce: 0.05, sourire: 0.75 }); // prettier-ignore
  cloche(s, robe, 0.2, 0.31, motif);
  criniere(s, 0x4f2d18, 0xf0ab42, 0.74);
  lunettes(s, 0x26272e, 0xc07a35, 1.7, 0.3);
  creoles(s);
  pieces(s, ASTRE, { fine: true, genoux: false, epaules: 'deux' });
  enMain(s, lune);
  return s;
}

/** LOLO : cheveux bruns, lunettes sur la tête, barbe courte, chemisette violette, avant-bras tatoués. */
export function lolo(): Sculpture {
  const peau = 0xd2956a;
  const violet = 0x5a5280;
  const s = figurine({ peau, carrure: 1.18, haut: violet, manches: 1, col: 1.25, bas: JEAN, jambes: 2, revers: REVERS, chaussures: 0x6a3f26, semelle: 0x3a2418 }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x44301f,
    sourcils: 0x33231a,
    epais: 1,
    fronce: 0.55,
    rase: 0x4e3626,
    dense: 0.8,
  });
  courts(s, { sombre: 0x36241a, clair: 0x5f4230, long: 0.13, sens: 0.1, fou: 0.6 });
  lunettes(s, 0x2a4058, 0x1a1c22, 1.72, 0.27);
  chemise(s, violet);
  const encre: Options = { mode: 'peint', matiere: 'peau', miroir: true, motif: { genre: 'tatouage', teinte: 0x4a3a3c } }; // prettier-ignore
  s.membre(O.avantG, CARTOON.COUDE, CARTOON.POIGNET, 0.13, 0.1, peau, encre);
  pieces(s, VIGNE, { carrure: 1.13 });
  enMain(s, bouteille);
  return s;
}

/** RORO : cheveux courts, lunettes rouges, très bronzé, tee-shirt gris bleu, short bleu vif, tongs. */
export function roro(): Sculpture {
  const peau = 0xb86d40;
  const s = figurine({ peau, carrure: 1.16, haut: 0x4a5a6e, manches: 1, bas: 0x1a66c4, jambes: 1, chaussures: 0x17181d, semelle: 0x24262e, pieds: 'tongs' }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x3a2416,
    sourcils: 0x2a1b12,
    epais: 1,
    fronce: 0.55,
    rase: 0x4a2c1a,
    dense: 0.5,
  });
  courts(s, { sombre: 0x2c1d14, clair: 0x54382a, long: 0.12, sens: 0.5, fou: 0.6 });
  lunettes(s, 0xb01c2a, 0x7a0f18, 1.72, 0.27);
  // hexagone ouvert sur la poitrine
  const coin = (k: number): [number, number, number] => {
    const a = (k / 6) * Math.PI * 2 + 0.9;
    return [Math.cos(a) * 0.09, 0.8 + Math.sin(a) * 0.08, 0.2];
  };
  for (let i = 0; i < 5; i++) s.membre(O.torse, coin(i), coin(i + 1), 0.017, 0.017, 0xe6e8ec, IMPRIME);
  pieces(s, LAGON, { carrure: 1.11 });
  enMain(s, raquette);
  return s;
}

/** SOSO : longs cheveux bruns et frange, collier turquoise, brassière rouge, legging noir, bottes à rebond. */
export function soso(): Sculpture {
  const peau = 0xe0a077;
  const noir = 0x24262d;
  const rouge = 0xd0262c;
  const s = figurine({ peau, carrure: 1, fine: true, haut: peau, manches: 0, bas: noir, jambes: 2, chaussures: noir, semelle: rouge, pieds: 'bottines' }); // prettier-ignore
  bouille(s, { peau, yeux: 0x5a351f, sourcils: 0x33211a, levres: 0xb84e48, fin: true, epais: 0.6, fronce: 0.35, sourire: 0.35 }); // prettier-ignore
  s.disque(O.torse, [0, 0.83, 0.02], 0.3, 0.3, 0.075, rouge, { mode: 'peint' });
  s.membre(O.torse, [0.09, 0.88, 0.14], [0.12, 1.0, 0.03], 0.045, 0.03, rouge, {
    mode: 'peint',
    miroir: true,
  });
  for (let i = -3; i <= 3; i++)
    s.boule(O.torse, [i * 0.037, 0.955 - (9 - i * i) * 0.006, 0.125 + (9 - i * i) * 0.0035], 0.02, i % 2 ? 0x2bb3a0 : 0x4fe0c8, { matiere: 'laque' }); // prettier-ignore
  s.anneau(O.molletG, [0.16, -0.0, 0.05], 0.1, 0.022, rouge, { miroir: true, rot: [0, 0, 1.57], matiere: 'laque', plat: 0.035 }); // prettier-ignore
  criniere(s, 0x3b261a, 0x7d5234, 0.84);
  frange(s, 0x3b261a, 0x5a3b27);
  pieces(s, CARMIN, { fine: true });
  enMain(s, cintres);
  return s;
}

/** TOM : cheveux et barbe roux, lunettes, yeux bleus, débardeur gris à l'emblème doré, short bleu. */
export function tom(): Sculpture {
  const peau = 0xeaaa80;
  const s = figurine({ peau, carrure: 1.22, haut: 0x3f464f, manches: 0, col: 1.5, bas: 0x2a6cc0, jambes: 1, chaussures: 0x2a2c33, semelle: 0x9aa0a8 }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x2f8fe8,
    sourcils: 0x7a3c1c,
    epais: 0.95,
    fronce: 0.4,
    rase: 0xa34f20,
    dense: 1,
  });
  barbe(s, 0xa04c1e, 0xb85c28, 0x8f4219, -0.016);
  courts(s, { sombre: 0x6b3516, clair: 0xa3562a, long: 0.14, sens: 0, fou: 0.7 });
  lunettes(s, 0x2a4058, 0x1a1c22, 1.72, 0.27);
  // emblème : ailes dorées et cœur bleu
  const or: Options = { ...IMPRIME, miroir: true };
  s.ruban(O.torse, [[0, 0.7, 0.2], [0.075, 0.72, 0.2], [0.125, 0.78, 0.2], [0.1, 0.85, 0.2]], 0.019, 0.012, 0xf0bc48, or); // prettier-ignore
  s.ruban(O.torse, [[0, 0.745, 0.2], [0.05, 0.78, 0.2], [0.045, 0.84, 0.2], [0, 0.875, 0.2]], 0.015, 0.015, 0xf0bc48, or); // prettier-ignore
  s.boule(O.torse, [0, 0.8, 0.2], [0.03, 0.042, 0.05], 0x3fa0ff, IMPRIME);
  pieces(s, SCENE, { carrure: 1.16 });
  enMain(s, enceintes);
  return s;
}
