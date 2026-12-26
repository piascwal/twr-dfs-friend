/* Les créatures de la carte : rôdeurs des camps, leur chef, le titan du centre et les trois gardiens
   géants (phénix, taureau d'airain, cigale de foudre). */
import { BRONZE } from './teintes';
import type { V3 } from './formes';
import { O, osMiroir, REPERES } from './os';
import { Sculpture, type Teinte } from './sculpture';

const OS_CLAIR = 0xe9dcc0;

interface Bete {
  peau: Teinte;
  ventre: Teinte;
  matiere: 'cuir' | 'metal' | 'pierre';
  /** Largeur du poitrail et des pattes (1 : loup, 1.6 : titan). */
  masse: number;
}

/** Une bête à quatre pattes : corps, pattes griffues, cou. La tête s'ajoute ensuite. */
function bete({ peau, ventre, matiere, masse: m }: Bete): Sculpture {
  const s = new Sculpture(osMiroir);
  const o = { fond: 0.09, matiere };
  s.boule(O.bassin, [0, 0.9, -0.38], [0.24 * m, 0.25 * m, 0.33], peau, o);
  s.boule(O.torse, [0, 0.98, 0.18], [0.29 * m, 0.33 * m, 0.42], peau, o);
  s.boule(O.torse, [0, 0.8, 0.12], [0.2 * m, 0.22 * m, 0.4], ventre, o);
  s.membre(O.tete, [0, 1.08, 0.45], [0, 1.18, 0.72], 0.2 * m, 0.16 * m, peau, o);
  const p = { miroir: true, fond: 0.06, matiere };
  s.membre(O.brasG, [0.22 * m, 0.9, 0.38], [0.27 * m, 0.44, 0.42], 0.145 * m, 0.085 * m, peau, p);
  s.membre(O.avantG, [0.27 * m, 0.44, 0.42], [0.27 * m, 0.1, 0.46], 0.085 * m, 0.075 * m, peau, p);
  s.boule(O.mainG, [0.27 * m, 0.07, 0.52], [0.1 * m, 0.07, 0.13 * m], peau, p);
  s.membre(O.cuisseG, [0.2 * m, 0.9, -0.42], [0.25 * m, 0.46, -0.44], 0.16 * m, 0.09 * m, peau, p);
  s.membre(O.molletG, [0.25 * m, 0.46, -0.44], [0.25 * m, 0.1, -0.52], 0.085 * m, 0.07 * m, peau, p);
  s.boule(O.molletG, [0.25 * m, 0.07, -0.44], [0.095 * m, 0.065, 0.13 * m], peau, p);
  for (const dx of [-0.055, 0, 0.055]) {
    s.membre(
      O.mainG,
      [(0.27 + dx) * m, 0.07, 0.6],
      [(0.27 + dx * 1.3) * m, 0.025, 0.73],
      0.028 * m,
      0.006,
      OS_CLAIR,
      { miroir: true, rigide: true },
    );
    s.membre(
      O.molletG,
      [(0.25 + dx) * m, 0.06, -0.36],
      [(0.25 + dx * 1.3) * m, 0.025, -0.24],
      0.026 * m,
      0.006,
      OS_CLAIR,
      { miroir: true, rigide: true },
    );
  }
  return s;
}

/** Gueule : museau, mâchoire à crocs et yeux de braise. */
function gueule(
  s: Sculpture,
  peau: Teinte,
  oeil: number,
  m: number,
  matiere: 'cuir' | 'metal' | 'pierre',
): void {
  const o = { fond: 0.05, matiere };
  s.boule(O.tete, [0, 1.24, 0.8], [0.17 * m, 0.16 * m, 0.2 * m], peau, o);
  s.boule(O.tete, [0, 1.19, 1.0 + 0.06 * (m - 1)], [0.105 * m, 0.08 * m, 0.17 * m], peau, o);
  s.boule(O.flotte, [0, 1.07, 0.93 + 0.05 * (m - 1)], [0.095 * m, 0.045 * m, 0.18 * m], peau, { matiere });
  s.boule(O.tete, [0.095 * m, 1.29, 0.92 + 0.08 * (m - 1)], [0.03 * m, 0.024 * m, 0.036 * m], oeil, {
    miroir: true,
    matiere: 'lueur',
    rigide: true,
  });
  for (const z of [0.98, 1.08])
    s.membre(
      O.tete,
      [0.07 * m, 1.14, z + 0.09 * (m - 1)],
      [0.07 * m, 1.05, z + 0.02 + 0.09 * (m - 1)],
      0.018 * m,
      0.004,
      OS_CLAIR,
      { miroir: true, rigide: true },
    );
}

export function rodeur(): Sculpture {
  const peau = 0x4a4458;
  const s = bete({ peau, ventre: 0x6d5f74, matiere: 'cuir', masse: 1 });
  gueule(s, peau, 0xa6ff4a, 1, 'cuir');
  s.ruban(O.tete, [[0.1, 1.36, 0.74], [0.2, 1.55, 0.62], [0.17, 1.72, 0.52]], 0.05, 0.008, 0x2a2633, { miroir: true, rigide: true }); // prettier-ignore
  for (const [y, z, h] of [
    [1.3, 0.35, 0.3],
    [1.29, 0.12, 0.34],
    [1.22, -0.12, 0.28],
    [1.13, -0.36, 0.24],
  ] as const)
    // prettier-ignore
    s.cristal(z > 0 ? O.torse : O.bassin, [0, y, z], [0.055, h, 0.09], 0x8dff5a, { rot: [-0.5, 0, 0] });
  s.ruban(O.traine, [[0, 0.98, -0.66], [0, 1.02, -0.95], [0, 1.2, -1.2], [0, 1.42, -1.3]], 0.095, 0.012, peau, { fond: 0.04, matiere: 'cuir' }); // prettier-ignore
  return s;
}

/** Chef de camp : une brute cornue debout, massue de cristal. */
export function brute(): Sculpture {
  const s = new Sculpture(osMiroir);
  const { EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE } = REPERES;
  const peau = 0x5a4a63;
  const o = { fond: 0.07, matiere: 'cuir' as const };
  const p = { ...o, miroir: true };
  s.boule(O.bassin, [0, 0.95, 0], [0.27, 0.2, 0.22], 0x3a2a22, o);
  s.boule(O.torse, [0, 1.22, 0.02], [0.33, 0.28, 0.27], 0x7d6a80, o);
  s.boule(O.torse, [0, 1.42, -0.06], [0.42, 0.25, 0.27], peau, o);
  s.boule(O.brasG, [EPAULE[0] + 0.12, 1.46, 0], [0.2, 0.19, 0.2], peau, p);
  s.membre(O.brasG, [EPAULE[0] + 0.1, 1.42, 0], COUDE, 0.15, 0.12, peau, p);
  s.membre(O.avantG, COUDE, POIGNET, 0.13, 0.15, peau, p);
  s.boule(O.mainG, [0.62, 0.77, 0.09], [0.15, 0.15, 0.14], peau, p);
  s.membre(O.cuisseG, HANCHE, GENOU, 0.17, 0.12, 0x3a2a22, p);
  s.membre(O.molletG, GENOU, CHEVILLE, 0.12, 0.12, peau, p);
  s.boule(O.molletG, [0.18, 0.08, 0.07], [0.13, 0.08, 0.18], 0x2a2633, p);
  s.boule(O.tete, [0, 1.63, 0.18], [0.17, 0.17, 0.19], peau, o);
  s.boule(O.flotte, [0, 1.54, 0.3], [0.13, 0.065, 0.12], peau, { matiere: 'cuir' });
  s.membre(O.flotte, [0.08, 1.57, 0.37], [0.1, 1.71, 0.41], 0.03, 0.006, OS_CLAIR, {
    miroir: true,
    rigide: true,
  });
  s.boule(O.tete, [0.075, 1.68, 0.34], [0.03, 0.02, 0.025], 0xffb02a, {
    miroir: true,
    matiere: 'lueur',
    rigide: true,
  });
  s.ruban(O.tete, [[0.13, 1.74, 0.15], [0.34, 1.8, 0.16], [0.43, 1.97, 0.26], [0.38, 2.14, 0.36]], 0.075, 0.01, OS_CLAIR, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
  for (const [x, y] of [
    [0, 1.68],
    [0.17, 1.62],
    [0.32, 1.6],
    [0, 1.45],
    [0.18, 1.4],
  ] as const)
    // prettier-ignore
    s.cristal(O.torse, [x, y, -0.25], [0.07, 0.24, 0.07], 0xffb02a, { miroir: x > 0, rot: [-0.9, 0, -x * 1.5] });
  s.anneau(O.bassin, [0, 1.03, 0], 0.27, 0.04, 0x2a2633, { plat: 0.03, matiere: 'cuir' });
  s.membre(O.mainD, [-0.62, 0.78, -0.3], [-0.62, 0.78, 0.7], 0.05, 0.085, 0x4a3022, { rigide: true });
  s.boule(O.mainD, [-0.62, 0.78, 0.92], [0.2, 0.2, 0.26], 0x59606f, { rigide: true, matiere: 'pierre' });
  for (let i = 0; i < 6; i++) {
    const [c, n] = [Math.cos(i * 1.05), Math.sin(i * 1.05)];
    s.cristal(O.mainD, [-0.62 + c * 0.2, 0.78 + n * 0.2, 0.95], [0.07, 0.16, 0.07], 0xffb02a, {
      rot: [0, 0, i * 1.05 - 1.57],
    });
  }
  return s;
}

/** Le titan du centre : dragon-tortue de roche et de lave. */
export function titan(): Sculpture {
  const peau = 0x3a3540;
  const s = bete({ peau, ventre: 0x5a3a34, matiere: 'pierre', masse: 1.5 });
  gueule(s, peau, 0xff7a1f, 1.45, 'pierre');
  s.boule(O.bassin, [0, 1.12, -0.12], [0.5, 0.42, 0.68], 0x4a5148, { rigide: true, matiere: 'pierre' });
  s.anneau(O.bassin, [0, 1.02, -0.12], 0.52, 0.055, 0x6b5a3a, { rigide: true, matiere: 'metal' });
  const epines: readonly V3[] = [[0, 1.55, 0.18], [0, 1.58, -0.12], [0, 1.5, -0.42], [0.24, 1.46, 0.08], [0.25, 1.46, -0.25], [0.4, 1.28, -0.08], [0.36, 1.26, -0.42]]; // prettier-ignore
  for (const [x, y, z] of epines)
    s.membre(O.bassin, [x, y - 0.1, z], [x * 1.45, y + 0.26, z - 0.08], 0.105, 0.008, OS_CLAIR, {
      miroir: x > 0,
      rigide: true,
      matiere: 'laque',
    });
  for (const [x, z] of [
    [0.12, 0.1],
    [0.13, -0.28],
    [0.33, -0.1],
    [0.3, 0.2],
  ] as const)
    // prettier-ignore
    s.boule(O.bassin, [x, 1.42 - x * 0.35, z], [0.03, 0.12, 0.13], 0xff6a1a, { mode: 'peint', miroir: true, matiere: 'lueur' });
  s.ruban(O.tete, [[0.16, 1.42, 0.78], [0.33, 1.6, 0.66], [0.36, 1.84, 0.62], [0.28, 2.02, 0.7]], 0.085, 0.01, OS_CLAIR, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
  s.membre(O.tete, [0, 1.36, 1.05], [0, 1.6, 1.12], 0.055, 0.008, OS_CLAIR, {
    rigide: true,
    matiere: 'laque',
  });
  s.boule(O.tete, [0, 1.12, 1.05], [0.09, 0.03, 0.16], 0xff7a1f, { rigide: true, matiere: 'lueur' });
  s.ruban(O.traine, [[0, 0.98, -0.72], [0, 0.9, -1.1], [0, 0.95, -1.5], [0, 1.2, -1.85]], 0.2, 0.05, peau, { fond: 0.05, matiere: 'pierre' }); // prettier-ignore
  for (const [y, z] of [
    [1.12, -0.95],
    [1.08, -1.25],
    [1.15, -1.55],
  ] as const)
    // prettier-ignore
    s.membre(O.traine, [0, y - 0.05, z], [0, y + 0.2, z - 0.08], 0.06, 0.006, OS_CLAIR, { rigide: true, matiere: 'laque' });
  s.boule(O.traine, [0, 1.25, -1.93], 0.15, 0xff6a1a, { rigide: true, matiere: 'lueur' });
  return s;
}

export function taureau(): Sculpture {
  const s = bete({ peau: 0xa5702f, ventre: 0x6b4420, matiere: 'metal', masse: 1.35 });
  s.boule(O.tete, [0, 1.2, 0.8], [0.2, 0.22, 0.23], 0xa5702f, { fond: 0.05, matiere: 'metal' });
  s.boule(O.tete, [0, 1.06, 0.99], [0.13, 0.12, 0.14], 0x6b4420, { fond: 0.04, matiere: 'metal' });
  s.anneau(O.tete, [0, 0.99, 1.12], 0.07, 0.016, 0xf3d27a, {
    rot: [1.2, 0, 0],
    matiere: 'metal',
    rigide: true,
  });
  s.boule(O.tete, [0.13, 1.27, 0.95], [0.035, 0.026, 0.04], 0xff4a2a, {
    miroir: true,
    matiere: 'lueur',
    rigide: true,
  });
  s.ruban(O.tete, [[0.16, 1.35, 0.78], [0.42, 1.4, 0.8], [0.58, 1.56, 0.92], [0.56, 1.78, 1.06]], 0.085, 0.012, 0xf3e6c8, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
  s.boule(O.torse, [0, 1.3, 0.2], [0.27, 0.2, 0.32], 0x4a2a1c, { fond: 0.05, matiere: 'cuir' });
  for (const z of [0.38, 0.08])
    s.anneau(O.torse, [0, 1.0, z], 0.42, 0.04, BRONZE, { rot: [1.57, 0, 0], rigide: true, matiere: 'metal' });
  for (const [x, z] of [[0.2, 0.25], [0.3, 0.0]] as const) s.cristal(O.torse, [x, 1.42, z], [0.06, 0.2, 0.06], 0xff4a2a, { miroir: true, rot: [0, 0, -0.6] }); // prettier-ignore
  s.ruban(O.traine, [[0, 1.05, -0.68], [0, 1.0, -0.95], [0, 0.62, -1.08]], 0.045, 0.03, 0x6b4420, { fond: 0.02 }); // prettier-ignore
  s.boule(O.traine, [0, 0.52, -1.1], [0.07, 0.13, 0.07], 0xff4a2a, { rigide: true, matiere: 'lueur' });
  return s;
}

export function phenix(): Sculpture {
  const s = new Sculpture(osMiroir);
  const feu = 0xf2552c;
  const or = 0xffb43a;
  const o = { fond: 0.08 };
  s.boule(O.bassin, [0, 1.0, -0.08], [0.2, 0.22, 0.28], feu, o);
  s.boule(O.torse, [0, 1.17, 0.06], [0.22, 0.25, 0.24], or, o);
  s.ruban(O.tete, [[0, 1.32, 0.12], [0, 1.52, 0.2], [0, 1.7, 0.2]], 0.12, 0.09, feu, o); // prettier-ignore
  s.boule(O.tete, [0, 1.76, 0.24], [0.115, 0.115, 0.14], feu, o);
  s.ruban(O.tete, [[0, 1.75, 0.35], [0, 1.72, 0.48], [0, 1.64, 0.54]], 0.05, 0.01, 0x2a2633, { rigide: true, matiere: 'laque' }); // prettier-ignore
  s.boule(O.tete, [0.075, 1.79, 0.31], 0.024, 0xffffff, { miroir: true, matiere: 'lueur', rigide: true });
  for (const [x, h] of [
    [0, 0.32],
    [0.05, 0.25],
    [0.09, 0.18],
  ] as const)
    // prettier-ignore
    s.membre(O.tete, [x, 1.84, 0.16], [x * 2.4, 1.86 + h, -0.05], 0.03, 0.006, 0xffd86a, { miroir: x > 0, matiere: 'lueur' });
  // ailes : bras puis longues plumes
  s.membre(O.brasG, [0.16, 1.3, 0], [0.75, 1.5, -0.08], 0.1, 0.07, feu, { ...o, miroir: true });
  s.membre(O.avantG, [0.75, 1.5, -0.08], [1.35, 1.52, -0.2], 0.07, 0.04, feu, { ...o, miroir: true });
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const os = t < 0.45 ? O.brasG : O.avantG;
    const [x, y] = [0.28 + t * 1.05, 1.36 + Math.min(t * 0.4, 0.16)];
    s.boule(
      os,
      [x + 0.1 * t, y - 0.03, -0.32 - t * 0.12],
      [0.075, 0.022, 0.32 + t * 0.12],
      i % 2 ? or : feu,
      { miroir: true, rot: [0, -0.5 * t, 0], fond: 0.02 },
    );
    s.boule(os, [x + 0.2 * t, y - 0.03, -0.6 - t * 0.2], [0.04, 0.018, 0.12], 0xffe08a, {
      miroir: true,
      rot: [0, -0.5 * t, 0],
      matiere: 'lueur',
    });
  }
  s.membre(O.cuisseG, [0.11, 0.9, -0.05], [0.14, 0.46, 0.03], 0.09, 0.04, or, { ...o, miroir: true });
  s.membre(O.molletG, [0.14, 0.46, 0.03], [0.14, 0.06, 0.0], 0.034, 0.03, 0x4a3022, { miroir: true });
  for (const dx of [-0.07, 0, 0.07])
    s.membre(O.molletG, [0.14, 0.04, 0], [0.14 + dx, 0.025, 0.17], 0.028, 0.01, 0x4a3022, { miroir: true });
  for (const x of [0, 0.12, 0.24]) {
    s.ruban(O.traine, [[x * 0.4, 1.0, -0.3], [x, 0.9, -0.75], [x * 1.8, 1.0, -1.25]], 0.07, 0.035, x ? feu : or, { miroir: x > 0, fond: 0.03 }); // prettier-ignore
    s.boule(O.traine, [x * 1.85, 1.02, -1.32], [0.075, 0.075, 0.1], 0xffe08a, {
      miroir: x > 0,
      matiere: 'lueur',
      rigide: true,
    });
  }
  return s;
}

export function cigale(): Sculpture {
  const s = new Sculpture(osMiroir);
  const carapace = 0x2f4a3a;
  const or = 0xc9a13a;
  const o = { fond: 0.05, matiere: 'laque' as const };
  s.boule(O.bassin, [0, 0.92, -0.35], [0.25, 0.23, 0.48], carapace, o);
  for (const z of [-0.15, -0.35, -0.55])
    s.anneau(O.bassin, [0, 0.92, z], 0.225 - Math.abs(z + 0.25) * 0.12, 0.024, or, {
      rot: [1.57, 0, 0],
      matiere: 'metal',
    });
  s.boule(O.torse, [0, 1.15, 0.05], [0.29, 0.27, 0.27], carapace, o);
  s.boule(O.torse, [0, 1.22, 0.02], [0.2, 0.23, 0.22], or, { matiere: 'metal' });
  s.boule(O.tete, [0, 1.36, 0.32], [0.25, 0.16, 0.17], carapace, o);
  s.boule(O.tete, [0.21, 1.41, 0.38], [0.09, 0.095, 0.09], 0x66f0ff, {
    miroir: true,
    matiere: 'lueur',
    rigide: true,
  });
  s.ruban(O.tete, [[0.07, 1.48, 0.38], [0.17, 1.72, 0.48], [0.31, 1.88, 0.62]], 0.022, 0.01, or, { miroir: true, matiere: 'metal' }); // prettier-ignore
  s.membre(O.tete, [0, 1.27, 0.44], [0, 1.02, 0.52], 0.05, 0.012, 0x20242e, { matiere: 'laque' });
  // ailes nervurées
  s.boule(O.brasG, [0.62, 1.42, -0.42], [0.5, 0.045, 0.2], 0x9fe8ef, {
    miroir: true,
    rot: [0.12, 0.55, 0.12],
    matiere: 'laque',
    rigide: true,
  });
  s.boule(O.avantG, [1.05, 1.47, -0.72], [0.52, 0.042, 0.21], 0x66f0ff, {
    miroir: true,
    rot: [0.12, 0.62, 0.05],
    matiere: 'laque',
    rigide: true,
  });
  s.boule(O.brasG, [0.45, 1.32, -0.68], [0.42, 0.042, 0.16], 0x9fe8ef, {
    miroir: true,
    rot: [0.1, 0.95, 0.05],
    matiere: 'laque',
    rigide: true,
  });
  s.ruban(O.brasG, [[0.18, 1.36, -0.08], [0.75, 1.49, -0.32]], 0.032, 0.02, or, { miroir: true, matiere: 'metal' }); // prettier-ignore
  s.ruban(O.avantG, [[0.75, 1.49, -0.32], [1.42, 1.5, -0.84]], 0.022, 0.01, or, { miroir: true, matiere: 'metal' }); // prettier-ignore
  s.membre(O.cuisseG, [0.18, 0.95, 0.05], [0.42, 0.62, 0.12], 0.06, 0.045, carapace, { ...o, miroir: true });
  s.membre(O.molletG, [0.42, 0.62, 0.12], [0.36, 0.04, 0.2], 0.045, 0.018, carapace, { ...o, miroir: true });
  for (const z of [-0.2, 0.3]) s.ruban(z < 0 ? O.bassin : O.torse, [[0.2, 0.92, z], [0.5, 0.72, z * 1.5], [0.52, 0.04, z * 1.9]], 0.05, 0.015, carapace, { miroir: true, matiere: 'laque' }); // prettier-ignore
  return s;
}
