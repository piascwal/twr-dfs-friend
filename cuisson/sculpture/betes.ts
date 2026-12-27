/* Les bêtes des tanières : le loup des bois ensorcelés, et la brute cornue qui mène sa bande. */
import { O, osMiroir, REPERES } from './os';
import { Sculpture, type Teinte } from './sculpture';

const OS_CLAIR = 0xe9dcc0;

interface Bete {
  peau: Teinte;
  ventre: Teinte;
  matiere: 'cuir' | 'pierre';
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
function gueule(s: Sculpture, peau: Teinte, oeil: number, m: number, matiere: 'cuir' | 'pierre'): void {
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

/** Loup des bois ensorcelés : échine de cristal, yeux verts. */
export function loup(): Sculpture {
  const peau = 0x56627e;
  const criniere = 0x2e3650;
  const s = bete({ peau, ventre: 0xaab4c4, matiere: 'cuir', masse: 1.2 });
  const poil = { fond: 0.06, matiere: 'cuir' as const };
  s.boule(O.torse, [0, 1.2, 0.34], [0.36, 0.34, 0.34], criniere, poil);
  s.boule(O.tete, [0, 1.26, 0.6], [0.29, 0.28, 0.22], criniere, poil);
  for (const [x, y, z] of [
    [0, 1.52, 0.42],
    [0.2, 1.46, 0.4],
    [0.33, 1.24, 0.36],
    [0.14, 1.5, 0.14],
  ] as const)
    // prettier-ignore
    s.membre(O.torse, [x, y - 0.12, z], [x * 1.35, y + 0.14, z - 0.26], 0.1, 0.012, criniere, { ...poil, miroir: x > 0 });
  gueule(s, peau, 0xa6ff4a, 1.2, 'cuir');
  s.ruban(O.tete, [[0.13, 1.38, 0.76], [0.2, 1.6, 0.68], [0.22, 1.74, 0.6]], 0.085, 0.012, criniere, { miroir: true, rigide: true }); // prettier-ignore
  for (const [y, z, h] of [
    [1.3, 0.35, 0.3],
    [1.29, 0.12, 0.34],
    [1.22, -0.12, 0.28],
    [1.13, -0.36, 0.24],
  ] as const)
    // prettier-ignore
    s.cristal(z > 0 ? O.torse : O.bassin, [0, y, z], [0.055, h, 0.09], 0x8dff5a, { rot: [-0.5, 0, 0] });
  s.ruban(O.traine, [[0, 0.98, -0.66], [0, 0.98, -0.95], [0, 1.08, -1.25], [0, 1.3, -1.45]], 0.17, 0.03, criniere, { fond: 0.04, matiere: 'cuir' }); // prettier-ignore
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
