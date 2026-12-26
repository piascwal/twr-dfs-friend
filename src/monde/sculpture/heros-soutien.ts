/* Les héros de soutien, d'après leurs personnages d'origine. */
import { lotus, pin, sceau } from './armes';
import { courts, longs } from './coiffures';
import { corps } from './corps';
import { chemise } from './heros-distance';
import { capuche } from './heros-melee';
import { O } from './os';
import type { Sculpture } from './sculpture';
import { tete } from './visage';

/** JBG : cheveux auburn, barbe rousse, grande écharpe grise, sweat bleu gris, jean clair, baskets marine. */
export function jbg(): Sculpture {
  const peau = 0xd58a66;
  const gris = 0x46566a;
  const s = corps({ peau, carrure: 1.14, haut: gris, manches: 2, ample: true, bas: 0x5a8fb8, motifBas: { genre: 'jean', teinte: 0xa9cde4 }, jambes: 2, chaussures: 0x1a2a4a, semelle: 0xc4c8cc }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x2f4a66,
    sourcils: 0x4a2214,
    barbe: { couleur: 0x6b2c12, mele: 0xb0562a, longueur: 0.4 },
  });
  courts(s, { sombre: 0x38190f, clair: 0x70371f, long: 0.05, sens: 0.6, fou: 0.7 });
  capuche(s, gris);
  s.bloc(O.torse, [0, 1.06, 0.13], [0.11, 0.062, 0.05], 0.02, gris, { fond: 0.012 });
  const laine = 0x2b2d32;
  s.anneau(O.torse, [0, 1.51, 0.015], 0.092, 0.042, laine, { rot: [0.25, 0, 0] });
  s.anneau(O.torse, [0, 1.555, 0.02], 0.084, 0.034, laine, { rot: [0.05, 0, 0.08], fond: 0.01 });
  for (const x of [0.03, 0.062])
    s.membre(O.torse, [x, 1.48, 0.15], [x * 1.15, 1.16, 0.18], 0.028, 0.026, laine, { fond: 0.02 });
  sceau(s);
  return s;
}

/** ROULIAN : cheveux noirs en bataille, bouc et moustache, chemise bordeaux aux manches retroussées. */
export function roulian(): Sculpture {
  const peau = 0xcb8a62;
  const bordeaux = 0x5c1424;
  const s = corps({ peau, carrure: 1.08, haut: bordeaux, manches: 1, ample: true, col: 1.41, bas: 0x2f5a86, motifBas: { genre: 'jean', teinte: 0x5f8fbe }, jambes: 2, chaussures: 0x6a1a26, semelle: 0xc4c8cc }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x1f1510,
    sourcils: 0x15100e,
    epais: 1.15,
    barbe: { couleur: 0x2a1e18, mele: 0x6b4c3a, moustache: 0x181210, longueur: 0.12 },
  });
  courts(s, { sombre: 0x0f0f12, clair: 0x3a3c44, long: 0.085, sens: 0.1, cote: 0.5, fou: 1.1 });
  chemise(s, bordeaux);
  // manches retroussées au coude
  s.membre(O.brasG, [0.35, 1.27, 0], [0.425, 1.16, 0], 0.074, 0.07, bordeaux, { miroir: true, fond: 0.02 });
  s.membre(O.brasG, [0.42, 1.17, 0], [0.44, 1.14, 0], 0.078, 0.078, bordeaux, { miroir: true, fond: 0.006 });
  pin(s);
  return s;
}

/** INDIANNE : longues boucles auburn, kimono bordeaux brodé, haut lacé, bracelets de jade, sarouel, pieds nus. */
export function indianne(): Sculpture {
  const peau = 0xd9966c;
  const kimono = 0x5a1a2a;
  const brode = { genre: 'frises', teinte: 0xb8824a } as const;
  const saroual = { genre: 'frises', teinte: 0xd8a070 } as const;
  const s = corps({ peau, carrure: 0.97, fine: true, haut: 0xb08a58, manches: 0, col: 1.42, bas: 0x8a3a26, motifBas: saroual, jambes: 2, chaussures: peau, pieds: 'nus' }); // prettier-ignore
  tete(s, { peau, yeux: 0x4a6a3a, sourcils: 0x5a2c16, levres: 0xb05a4c, fin: true, fronce: 0.35 });
  s.boule(O.tete, [0.016, 1.709, 0.178], 0.0045, 0xe0c070, { matiere: 'metal', rigide: true });
  // sarouel ample, serré aux chevilles
  const ample = { fond: 0.06, miroir: true, motif: saroual } as const;
  s.membre(O.cuisseG, [0.11, 0.8, 0], [0.17, 0.46, 0.01], 0.14, 0.15, 0x8a3a26, ample);
  s.membre(O.molletG, [0.17, 0.46, 0.01], [0.165, 0.22, -0.01], 0.15, 0.075, 0x8a3a26, ample);
  s.anneau(O.molletG, [0.162, 0.17, -0.02], 0.052, 0.014, 0xb08a58, { miroir: true, plat: 0.012 });
  s.boule(O.bassin, [0, 0.72, 0], [0.12, 0.12, 0.12], 0x8a3a26, { fond: 0.07, motif: saroual });
  s.anneau(O.bassin, [0, 1.0, 0], 0.135, 0.02, 0xb08a58, { plat: 0.02, fond: 0.01 });
  // kimono ouvert : manches larges et pans
  const k = { fond: 0.03, miroir: true, motif: brode } as const;
  s.membre(O.brasG, [0.21, 1.47, -0.02], [0.4, 1.2, 0], 0.088, 0.115, kimono, k);
  s.membre(O.brasG, [0.4, 1.2, 0], [0.44, 1.13, 0.01], 0.115, 0.13, kimono, k);
  s.membre(O.torse, [0.13, 1.46, 0.06], [0.15, 1.05, 0.1], 0.04, 0.045, kimono, k);
  s.membre(O.torse, [0.1, 1.45, -0.1], [0.11, 1.02, -0.13], 0.075, 0.075, kimono, k);
  for (const y of [1.36, 1.3, 1.24, 1.18]) for (const c of [1, -1]) s.membre(O.torse, [-0.022 * c, y, 0.152], [0.022 * c, y - 0.045, 0.145], 0.006, 0.006, 0x4a2a1a, {}); // prettier-ignore
  for (const [t, c] of [[0.55, 0x1f8a5a], [0.68, 0x35b07a], [0.8, 0x1f8a5a]] as const) s.anneau(O.avantG, [0.44 + 0.14 * t, 1.14 - 0.27 * t, 0.06 * t], 0.044, 0.011, c, { miroir: true, rot: [0.2, 0, 0.48], matiere: 'laque' }); // prettier-ignore
  s.ruban(O.torse, [[-0.07, 1.48, 0.07], [-0.03, 1.42, 0.13], [0.03, 1.42, 0.13], [0.07, 1.48, 0.07]], 0.007, 0.007, 0x1f8a5a, { matiere: 'laque' }); // prettier-ignore
  s.boule(O.torse, [0, 1.4, 0.143], [0.016, 0.022, 0.012], 0x35d08a, { matiere: 'lueur' });
  longs(s, { racine: 0x4a1e0e, pointe: 0xb05a28, bas: 1.14, onde: 0.026 });
  lotus(s);
  return s;
}
