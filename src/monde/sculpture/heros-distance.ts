/* Les héros qui frappent de loin et ceux de contact léger, d'après leurs personnages d'origine. */
import { bouteille, cintres, crosse, enceintes, lune, raquette } from './armes';
import { courts, longs } from './coiffures';
import { corps, jupe } from './corps';
import { O, REPERES } from './os';
import type { Sculpture } from './sculpture';
import { lunettes, tete } from './visage';

const JEAN = { genre: 'jean', teinte: 0x5f8fbe } as const;

/** ROULIE : longs cheveux bruns qui virent au doré, lunettes sur la tête, robe à fleurs, bottines. */
export function roulie(): Sculpture {
  const peau = 0xd9925f;
  const robe = 0x1d141d;
  const motif = { genre: 'fleurs', teinte: 0xd8583f } as const;
  const s = corps({ peau, carrure: 0.96, fine: true, haut: robe, motifHaut: motif, manches: 2, col: 1.475, bas: robe, motifBas: motif, jambes: 0, jupe: true, chaussures: 0x1c1716, pieds: 'bottines' }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x4a2a16,
    sourcils: 0x3b2416,
    levres: 0xb4483f,
    fin: true,
    epais: 1.25,
    fronce: 0.4,
  });
  jupe(s, robe, 0.3, 0.335, motif);
  for (const c of [[0.485, 1.05, 0.03], [0.53, 0.96, 0.045]] as const) s.boule(O.avantG, c, [0.056, 0.06, 0.056], robe, { fond: 0.03, motif, miroir: true }); // prettier-ignore
  s.anneau(O.bassin, [0, 1.015, 0], 0.128, 0.013, 0x2c1d28, { plat: 0.01, fond: 0.01 });
  longs(s, { racine: 0x2e1a10, pointe: 0xd68a2c, bas: 1.02, degrade: true });
  lunettes(s, 0x2a2522, 0x8a5426, 1.93, 0.15);
  s.anneau(O.tete, [0.132, 1.66, 0.09], 0.034, 0.0085, 0xd9dde4, {
    miroir: true,
    rot: [1.57, 0, 0.6],
    matiere: 'metal',
    rigide: true,
  });
  s.anneau(O.avantG, [0.565, 0.9, 0.055], 0.04, 0.012, 0x1c1716, {
    rot: [0.3, 0, 0.45],
    matiere: 'cuir',
    plat: 0.01,
  });
  lune(s);
  return s;
}

/** LOLO : cheveux bruns, lunettes sur la tête, barbe courte, chemisette violette, avant-bras tatoués. */
export function lolo(): Sculpture {
  const peau = 0xc08560;
  const violet = 0x4a4560;
  const s = corps({ peau, carrure: 1.18, haut: violet, manches: 1, ample: true, col: 1.41, bas: 0x2f5a86, motifBas: JEAN, jambes: 2, chaussures: 0x4a2c1c, semelle: 0x2c1a12 }); // prettier-ignore
  tete(s, {
    peau,
    yeux: 0x33221a,
    sourcils: 0x2a1c14,
    epais: 1.1,
    barbe: { couleur: 0x33241a, mele: 0x7a5c44, longueur: 0.25 },
  });
  courts(s, { sombre: 0x2a1b12, clair: 0x5c4030, long: 0.055, sens: 0.2, fou: 0.7 });
  lunettes(s, 0x1c2836, 0x17191f, 1.93, 0.135);
  chemise(s, violet);
  const encre = {
    mode: 'peint',
    matiere: 'peau',
    miroir: true,
    motif: { genre: 'tatouage', teinte: 0x3a2f30 },
  } as const;
  s.membre(O.avantG, REPERES.COUDE, REPERES.POIGNET, 0.12, 0.075, peau, encre);
  bouteille(s);
  return s;
}

/** Col ouvert et boutons d'une chemise. */
export function chemise(s: Sculpture, teinte: number): void {
  s.ruban(O.torse, [[0.085, 1.515, -0.03], [0.09, 1.495, 0.05], [0.05, 1.42, 0.13]], 0.021, 0.014, teinte, { miroir: true, fond: 0.008 }); // prettier-ignore
  for (const [y, z] of [[1.3, 0.168], [1.21, 0.15], [1.12, 0.158], [1.03, 0.168]] as const) s.boule(O.torse, [0.008, y, z], 0.011, 0xe8e4dc, { matiere: 'laque' }); // prettier-ignore
}

/** MAR-1 : le petit gardien des Vipers, casque blanc à grille numéro 31, maillot marine et orange, patins. */
export function marin(): Sculpture {
  const peau = 0xe0a27c;
  const marine = 0x16244a;
  const s = corps({
    peau,
    carrure: 1.08,
    haut: marine,
    manches: 2,
    ample: true,
    col: 1.45,
    bas: marine,
    jambes: 2,
    chaussures: 0x17181d,
    semelle: 0x17181d,
  });
  tete(s, { peau, yeux: 0x3a2416, sourcils: 0x4a2c1c, epais: 0.8, fronce: 0.7 });
  bandes(s);
  // casque et grille
  const blanc = 0xc9ccd0;
  s.boule(O.tete, [0, 1.815, -0.012], [0.182, 0.175, 0.2], blanc, {
    rigide: true,
    matiere: 'laque',
    sans: { c: [0, 1.66, 0.19], r: [0.14, 0.185, 0.185], bloc: true },
  });
  for (const x of [0.05, 0.1])
    s.membre(O.tete, [x, 1.96, 0.1], [x, 1.96, -0.12], 0.014, 0.014, 0x9aa0a8, {
      miroir: true,
      mode: 'peint',
      matiere: 'laque',
    });
  for (const x of [-0.028, 0.0, 0.03])
    s.boule(O.tete, [x, 1.915, 0.175], x === 0.03 ? [0.006, 0.02, 0.04] : [0.011, 0.02, 0.04], 0x1b1f33, {
      mode: 'peint',
      matiere: 'laque',
    });
  for (const y of [1.81, 1.775, 1.735, 1.695, 1.655, 1.615]) s.ruban(O.tete, [[-0.145, y, 0.11], [-0.075, y, 0.2], [0.075, y, 0.2], [0.145, y, 0.11]], 0.0055, 0.0055, 0xb9c2d0, { rigide: true, matiere: 'metal' }); // prettier-ignore
  for (const x of [0, 0.045, 0.09])
    s.membre(O.tete, [x, 1.84, 0.195 - x * 0.35], [x, 1.6, 0.2 - x * 0.35], 0.0055, 0.0055, 0xb9c2d0, {
      miroir: x > 0,
      rigide: true,
      matiere: 'metal',
    });
  // gants et lames de patin
  s.boule(O.mainG, [0.62, 0.82, 0.09], [0.085, 0.1, 0.095], marine, {
    miroir: true,
    fond: 0.02,
    matiere: 'cuir',
  });
  s.membre(O.avantG, [0.545, 0.94, 0.045], [0.585, 0.87, 0.065], 0.078, 0.074, marine, {
    miroir: true,
    matiere: 'cuir',
  });
  s.membre(O.molletG, [0.165, 0.09, -0.02], [0.16, 0.24, -0.025], 0.072, 0.078, 0x17181d, {
    miroir: true,
    matiere: 'cuir',
  });
  s.bloc(O.molletG, [0.17, -0.02, 0.05], [0.008, 0.03, 0.15], 0.006, 0xdfe8f2, {
    miroir: true,
    matiere: 'metal',
  });
  crosse(s);
  return s;
}

/** Bandes blanches et orange du maillot, écusson et chaussettes. */
function bandes(s: Sculpture): void {
  const [orange, blanc] = [0xe0561c, 0xd8dade];
  const p = { mode: 'peint', miroir: true } as const;
  const plat = { mode: 'peint', imprime: true } as const;
  s.membre(O.torse, [0.0, 1.41, 0.14], [0.08, 1.5, 0.14], 0.02, 0.02, orange, { ...p, imprime: true });
  for (const [t, c] of [
    [0.4, blanc],
    [0.5, orange],
    [0.6, blanc],
  ] as const)
    // prettier-ignore
    s.anneau(O.brasG, [0.25 + 0.19 * (t + 0.35), 1.42 - 0.28 * (t + 0.35), 0], 0.07, 0.0155, c, { ...p, rot: [0, 0, 0.6] });
  for (const [y, c] of [[0.41, blanc], [0.375, orange], [0.34, blanc]] as const) s.anneau(O.molletG, [0.153, y, 0], 0.075, 0.017, c, { ...p, plat: 0.004 }); // prettier-ignore
  s.boule(O.torse, [0, 1.27, 0.16], [0.078, 0.06, 0.06], blanc, plat);
  s.boule(O.torse, [0, 1.275, 0.16], [0.062, 0.046, 0.07], 0x16244a, plat);
  s.ruban(O.torse, [[-0.035, 1.255, 0.17], [-0.01, 1.285, 0.17], [0.012, 1.262, 0.17], [0.038, 1.293, 0.17]], 0.009, 0.009, orange, plat); // prettier-ignore
}

/** RORO : cheveux courts, lunettes rouges sur la tête, très bronzé, tee-shirt gris bleu, short bleu vif, tongs. */
export function roro(): Sculpture {
  const peau = 0xa8623a;
  const s = corps({
    peau,
    carrure: 1.17,
    haut: 0x3f4d5c,
    manches: 1,
    ample: true,
    bas: 0x124fa0,
    jambes: 1,
    chaussures: 0x17181d,
    semelle: 0x17181d,
    pieds: 'tongs',
  });
  tete(s, {
    peau,
    yeux: 0x2c1a12,
    sourcils: 0x22160f,
    barbe: { couleur: 0x3a2518, mele: 0x8a5636, longueur: 0.05 },
  });
  courts(s, { sombre: 0x22160f, clair: 0x54382a, long: 0.045, sens: 0.6, fou: 0.7 });
  lunettes(s, 0x9a1420, 0x7a0f18, 1.93, 0.135);
  // hexagone ouvert sur la poitrine
  for (let i = 0; i < 5; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 6) * Math.PI * 2 + 0.9);
    s.membre(
      O.torse,
      [Math.cos(a as number) * 0.06, 1.31 + Math.sin(a as number) * 0.06, 0.16],
      [Math.cos(b as number) * 0.06, 1.31 + Math.sin(b as number) * 0.06, 0.16],
      0.012,
      0.012,
      0xd8dade,
      { mode: 'peint', imprime: true },
    );
  }
  raquette(s);
  return s;
}

/** SOSO : longs cheveux bruns et frange, collier turquoise, brassière rouge, legging noir, bottes à rebond. */
export function soso(): Sculpture {
  const peau = 0xcf8f69;
  const s = corps({
    peau,
    carrure: 1,
    fine: true,
    haut: peau,
    manches: 0,
    bas: 0x1b1c20,
    jambes: 2,
    chaussures: 0x1b1c20,
    semelle: 0xb0261f,
    pieds: 'bottines',
  });
  const chair = { matiere: 'peau', mode: 'peint' } as const;
  s.boule(O.torse, [0, 1.2, 0], [0.4, 0.4, 0.4], peau, chair);
  tete(s, { peau, yeux: 0x4a2c1a, sourcils: 0x33211a, levres: 0xa84a44, fin: true, epais: 1.1 });
  // brassière, taille du legging, abdominaux
  s.disque(O.torse, [0, 1.295, 0.02], 0.232, 0.232, 0.085, 0xb01c22, { mode: 'peint' });
  s.membre(O.torse, [0.075, 1.35, 0.13], [0.115, 1.5, 0.02], 0.045, 0.024, 0xb01c22, {
    mode: 'peint',
    miroir: true,
  });
  s.disque(O.bassin, [0, 0.88, 0], 0.4, 0.4, 0.15, 0x1b1c20, { mode: 'peint' });
  s.boule(O.torse, [0, 1.08, 0.135], [0.006, 0.09, 0.02], peau, { matiere: 'peau', mode: 'creuse' });
  for (let i = -4; i <= 4; i++)
    s.boule(
      O.torse,
      [i * 0.021, 1.475 - (16 - i * i) * 0.0028, 0.088 + (16 - i * i) * 0.0032],
      0.0125,
      i % 2 ? 0x1f9a8a : 0x35c4ae,
      { matiere: 'laque' },
    );
  // bottes à rebond
  s.membre(O.molletG, [0.165, 0.1, -0.02], [0.16, 0.27, -0.025], 0.07, 0.078, 0x1b1c20, {
    miroir: true,
    matiere: 'cuir',
  });
  for (const y of [0.16, 0.24])
    s.anneau(O.molletG, [0.162, y, -0.02], 0.074, 0.011, 0xb0261f, { miroir: true, matiere: 'cuir' });
  s.anneau(O.molletG, [0.17, -0.005, 0.05], 0.085, 0.016, 0xb0261f, {
    miroir: true,
    rot: [0, 0, 1.57],
    matiere: 'laque',
    plat: 0.02,
  });
  longs(s, { racine: 0x2e1d14, pointe: 0x70492e, bas: 1.18, frange: true });
  cintres(s);
  return s;
}

/** TOM : cheveux et barbe roux, lunettes sur la tête, yeux bleus, débardeur gris à l'emblème doré, short bleu. */
export function tom(): Sculpture {
  const peau = 0xdc9a74;
  const s = corps({
    peau,
    carrure: 1.24,
    haut: 0x33373d,
    manches: 0,
    ample: true,
    col: 1.4,
    bas: 0x1f57a0,
    jambes: 1,
    chaussures: 0x202228,
    semelle: 0x8d9298,
  });
  tete(s, {
    peau,
    yeux: 0x2f8fe0,
    sourcils: 0x5a2c16,
    barbe: { couleur: 0x7a3616, mele: 0xb8622e, longueur: 0.6 },
  });
  courts(s, { sombre: 0x43220f, clair: 0x8f4c26, long: 0.06, sens: 0.1, fou: 0.8 });
  lunettes(s, 0x1c2836, 0x17191f, 1.935, 0.135);
  // emblème : ailes dorées et cœur bleu
  const or = { mode: 'peint', imprime: true, miroir: true } as const;
  s.ruban(O.torse, [[0, 1.22, 0.17], [0.05, 1.235, 0.17], [0.085, 1.28, 0.17], [0.07, 1.33, 0.17]], 0.013, 0.008, 0xd9a840, or); // prettier-ignore
  s.ruban(O.torse, [[0, 1.255, 0.17], [0.035, 1.28, 0.17], [0.03, 1.335, 0.17], [0, 1.36, 0.17]], 0.01, 0.01, 0xd9a840, or); // prettier-ignore
  s.boule(O.torse, [0, 1.3, 0.17], [0.022, 0.032, 0.05], 0x2f7fd0, { mode: 'peint', imprime: true });
  for (const [x, y] of [[0.05, 1.37], [0.1, 1.34]] as const) s.boule(O.torse, [x, y, 0.16], [0.007, 0.02, 0.05], 0x58b0e8, or); // prettier-ignore
  enceintes(s);
  return s;
}
