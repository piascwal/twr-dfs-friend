/* MAR-1 : le petit gardien des Vipers, avec son casque blanc à grille, son maillot marine et orange, ses
   gants, ses jambières et ses patins. */
import { crosse } from './armes';
import { enMain, figurine } from './figurine/corps';
import { cape, epauliere, type Alliage } from './figurine/parures';
import { bouille } from './figurine/tete';
import { IMPRIME } from './figurine/vetements';
import type { V3 } from './formes';
import { O } from './os';
import type { Options, Sculpture } from './sculpture';

const [MARINE, ORANGE, BLANC] = [0x20366e, 0xf0621f, 0xeceff2];
const GIVRE: Alliage = { plaque: 0x20366e, bord: 0xcfe6f6, cristal: 0x7fe4ff };

export function marin(): Sculpture {
  const peau = 0xf2b78e;
  const s = figurine({ peau, carrure: 1.1, haut: MARINE, manches: 2, bas: MARINE, jambes: 2, chaussures: 0x1d1f26, semelle: 0xdfe8f2 }); // prettier-ignore
  bouille(s, { peau, yeux: 0x4a2c18, sourcils: 0x5a3622, epais: 0.7, fronce: 0.55 });
  maillot(s);
  casque(s);
  const cuir: Options = { miroir: true, matiere: 'cuir' };
  // gros gants, jambières de gardien et lames
  s.boule(O.mainG, [0.53, 0.5, 0.075], [0.115, 0.115, 0.125], MARINE, cuir);
  s.boule(O.mainG, [0.535, 0.505, 0.125], [0.085, 0.105, 0.085], MARINE, { ...cuir, fond: 0.02 });
  s.membre(O.avantG, [0.45, 0.63, 0.02], [0.51, 0.55, 0.05], 0.105, 0.11, MARINE, cuir);
  s.anneau(O.avantG, [0.45, 0.635, 0.02], 0.1, 0.022, ORANGE, { ...cuir, rot: [0.2, 0, 0.7] });
  s.bloc(O.molletG, [0.15, 0.24, 0.1], [0.1, 0.125, 0.055], 0.04, BLANC, { miroir: true, matiere: 'laque' });
  s.bloc(O.molletG, [0.15, 0.25, 0.15], [0.105, 0.03, 0.02], 0.015, ORANGE, {
    miroir: true,
    matiere: 'laque',
  });
  epauliere(s, GIVRE, 1.12);
  cape(s, 'equipe', GIVRE, 0.42, 0.3);
  enMain(s, crosse);
  return s;
}

function maillot(s: Sculpture): void {
  const p: Options = { mode: 'peint', miroir: true };
  s.ruban(O.torse, [[0, 0.875, 0.2], [0.09, 0.95, 0.16], [0.14, 1.0, 0.05]], 0.032, 0.032, ORANGE, { ...p, imprime: true }); // prettier-ignore
  for (const [y, c] of [
    [0.645, BLANC],
    [0.615, ORANGE],
    [0.585, BLANC],
  ] as const)
    s.disque(O.torse, [0, y, 0], 0.4, 0.4, 0.014, c, { mode: 'peint' });
  s.boule(O.torse, [0, 0.78, 0.2], [0.115, 0.075, 0.05], BLANC, IMPRIME);
  s.boule(O.torse, [0, 0.783, 0.2], [0.095, 0.058, 0.05], MARINE, IMPRIME);
  s.ruban(O.torse, [[-0.055, 0.765, 0.2], [-0.015, 0.805, 0.2], [0.02, 0.77, 0.2], [0.06, 0.81, 0.2]], 0.015, 0.012, ORANGE, IMPRIME); // prettier-ignore
}

function casque(s: Sculpture): void {
  const T = O.tete;
  const dur: Options = { rigide: true, matiere: 'laque' };
  s.boule(T, [0, 1.45, -0.02], [0.37, 0.35, 0.37], BLANC, {
    ...dur,
    sans: { c: [0, 1.22, 0.34], r: [0.265, 0.3, 0.33], bloc: true },
  });
  s.boule(T, [0.335, 1.33, 0.01], [0.06, 0.1, 0.09], 0x2a2d36, { ...dur, miroir: true });
  s.membre(T, [0.09, 1.775, 0.12], [0.09, 1.79, -0.16], 0.02, 0.02, 0x9aa4b0, { ...dur, miroir: true });
  // numéro 31 sur le front, au ras de la coque
  const p = (x: number, y: number): V3 => [x, y, 0.37 * Math.sqrt(1 - ((y - 1.45) / 0.35) ** 2 - (x / 0.37) ** 2) - 0.02]; // prettier-ignore
  const trait = (a: V3, b: V3): unknown =>
    s.membre(T, a, b, 0.019, 0.019, MARINE, { mode: 'peint', rigide: true });
  for (const y of [1.71, 1.655, 1.6]) trait(p(-0.1, y), p(-0.03, y));
  trait(p(-0.03, 1.71), p(-0.03, 1.6));
  trait(p(0.06, 1.71), p(0.06, 1.6));
  // grille
  const fil: Options = { rigide: true, matiere: 'metal' };
  for (const y of [1.51, 1.43, 1.3, 1.215, 1.13])
    s.ruban(
      T,
      [
        [-0.29, y, 0.2],
        [-0.15, y, 0.355],
        [0.15, y, 0.355],
        [0.29, y, 0.2],
      ],
      0.012,
      0.012,
      0xc4cedb,
      fil,
    );
  for (const x of [0, 0.2])
    s.ruban(T, [[x, 1.54, 0.35 - x * 0.35], [x, 1.3, 0.362 - x * 0.35], [x * 0.9, 1.1, 0.34 - x * 0.35]], 0.012, 0.012, 0xc4cedb, { ...fil, miroir: x > 0 }); // prettier-ignore
}
