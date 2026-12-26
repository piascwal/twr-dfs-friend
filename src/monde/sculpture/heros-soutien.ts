/* Les héros de soutien en figurines, d'après leurs personnages d'origine. */
import { lotus, pin, sceau } from './armes';
import { enMain, figurine } from './figurine/corps';
import { pieces, type Alliage } from './figurine/parures';
import { barbe, bouille, courts, torsades } from './figurine/tete';
import { capuche, chemise, echarpe } from './figurine/vetements';
import { CARTOON as R, O } from './os';
import type { Sculpture } from './sculpture';

const REGISTRE: Alliage = { plaque: 0x3a4d70, bord: 0xf0c050, cristal: 0xffd24a };
const PORPHYRE: Alliage = { plaque: 0x9a3e28, bord: 0xe0a850, cristal: 0xff9a2a };
const LOTUS: Alliage = { plaque: 0x8a4226, bord: 0xecbc5a, cristal: 0x35d08a };

/** JBG : cheveux auburn, barbe rousse, grande écharpe grise, sweat bleu gris, jean clair, baskets marine. */
export function jbg(): Sculpture {
  const peau = 0xe49c74;
  const gris = 0x5a6e8a;
  const s = figurine({ peau, carrure: 1.12, haut: gris, manches: 2, bas: 0x6ba4d0, jambes: 2, revers: 0xa9cde4, chaussures: 0x223a68, semelle: 0xe6e8ea }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x3a5a78,
    sourcils: 0x5a2a16,
    epais: 1.05,
    fronce: 0.75,
    rase: 0x8f3f1c,
    dense: 1,
  });
  barbe(s, 0x8f3f1c, 0xa04a22, 0x7a3416, -0.02);
  courts(s, { sombre: 0x4a2415, clair: 0x7a3f24, long: 0.12, sens: 0.5, fou: 0.6 });
  capuche(s, gris);
  echarpe(s, 0x3a3d45);
  pieces(s, REGISTRE, { carrure: 1.08 });
  enMain(s, sceau);
  return s;
}

/** ROULIAN : cheveux noirs en bataille, bouc et moustache, chemise bordeaux aux manches retroussées. */
export function roulian(): Sculpture {
  const peau = 0xdb9a6e;
  const bordeaux = 0x8a1c34;
  const s = figurine({ peau, carrure: 1.08, haut: bordeaux, manches: 1, col: 1.25, bas: 0x3a6fa8, jambes: 2, revers: 0x6d9fd0, chaussures: 0x8a2430, semelle: 0xe6e8ea }); // prettier-ignore
  bouille(s, {
    peau,
    yeux: 0x2c1d14,
    sourcils: 0x1c1614,
    epais: 1.05,
    fronce: 0.5,
    rase: 0x33261f,
    dense: 0.55,
  });
  s.boule(O.tete, [0, 1.09, 0.235], [0.075, 0.06, 0.045], 0x211916, { matiere: 'poil', fond: 0.02 });
  courts(s, { sombre: 0x18181c, clair: 0x3a3c46, long: 0.14, sens: 0.1, cote: 0.25, fou: 1.2 });
  chemise(s, bordeaux);
  s.membre(O.brasG, [0.34, 0.8, 0], R.COUDE, 0.112, 0.104, bordeaux, { miroir: true, fond: 0.02 });
  pieces(s, PORPHYRE, { carrure: 1.05, harnais: 0x5a3220 });
  enMain(s, pin);
  return s;
}

/** INDIANNE : longues boucles auburn, kimono bordeaux brodé, bracelets de jade, sarouel, pieds nus. */
export function indianne(): Sculpture {
  const peau = 0xe8a878;
  const kimono = 0x7a2238;
  const brode = { genre: 'frises', teinte: 0xd8a050 } as const;
  const saroual = { genre: 'frises', teinte: 0xe8b480 } as const;
  const s = figurine({ peau, carrure: 1, fine: true, haut: 0xc8a068, manches: 0, col: 1.3, bas: 0xb0482c, motifBas: saroual, jambes: 2, chaussures: peau, semelle: peau, pieds: 'nus' }); // prettier-ignore
  bouille(s, { peau, yeux: 0x5a7a44, sourcils: 0x6a3418, levres: 0xb85c4c, fin: true, epais: 0.58, fronce: 0.1, sourire: 0.45 }); // prettier-ignore
  const ample = { fond: 0.06, miroir: true, motif: saroual } as const;
  s.membre(O.cuisseG, [0.1, 0.5, 0], [0.145, 0.32, 0.01], 0.135, 0.15, 0xb0482c, ample);
  s.membre(O.molletG, [0.145, 0.32, 0.01], [0.147, 0.17, 0], 0.15, 0.085, 0xb0482c, ample);
  s.anneau(O.molletG, [0.147, 0.135, 0], 0.075, 0.022, LOTUS.bord, {
    miroir: true,
    plat: 0.015,
    matiere: 'metal',
  });
  // kimono ouvert : manches larges et pans
  const k = { fond: 0.03, miroir: true, motif: brode } as const;
  s.membre(O.brasG, [0.2, 0.92, -0.01], [0.37, 0.74, 0], 0.095, 0.135, kimono, k);
  s.membre(O.torse, [0.14, 0.95, 0.09], [0.175, 0.6, 0.12], 0.05, 0.06, kimono, k);
  s.membre(O.torse, [0.1, 0.94, -0.08], [0.11, 0.58, -0.12], 0.09, 0.09, kimono, k);
  s.ruban(O.torse, [[0, 0.84, 0.195], [0.07, 0.9, 0.165], [0.1, 0.98, 0.09]], 0.013, 0.013, 0x2bb377, { miroir: true, matiere: 'laque' }); // prettier-ignore
  s.boule(O.torse, [0, 0.825, 0.205], [0.03, 0.038, 0.02], 0x35d08a, { matiere: 'lueur' });
  torsades(s, 0x6b2e16, 0xa8562a, 0.76, 0.055);
  pieces(s, LOTUS, { fine: true, genoux: false });
  enMain(s, lotus);
  return s;
}
