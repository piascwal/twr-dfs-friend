/* Les détails de tenue communs à plusieurs héros : capuche, col de chemise, écharpe, revers de manche. */
import { O } from '../os';
import type { Options, Sculpture } from '../sculpture';

const T = O.torse;

/** Capuche posée sur les épaules, cordons et poche du sweat. */
export function capuche(s: Sculpture, teinte: number, cordon = 0xd8dbe4): void {
  s.boule(T, [0, 0.99, -0.15], [0.2, 0.11, 0.11], teinte, { fond: 0.05 });
  s.ruban(T, [[0.17, 1.0, -0.1], [0.175, 1.0, 0.04], [0.08, 0.95, 0.185]], 0.055, 0.04, teinte, { miroir: true, fond: 0.03 }); // prettier-ignore
  s.ruban(
    T,
    [
      [0.045, 0.93, 0.2],
      [0.055, 0.78, 0.226],
    ],
    0.013,
    0.013,
    cordon,
    { miroir: true },
  );
  s.bloc(T, [0, 0.66, 0.195], [0.13, 0.05, 0.035], 0.025, teinte, { fond: 0.015 });
}

/** Col ouvert et boutons. */
export function chemise(s: Sculpture, teinte: number): void {
  s.ruban(T, [[0.12, 1.01, -0.06], [0.135, 0.995, 0.07], [0.055, 0.895, 0.2]], 0.036, 0.024, teinte, { miroir: true, fond: 0.008 }); // prettier-ignore
  s.membre(T, [0, 0.89, 0.195], [0, 0.6, 0.215], 0.017, 0.017, teinte, { fond: 0.012 });
  for (const y of [0.84, 0.75, 0.66]) s.boule(T, [0, y, 0.224], 0.017, 0xf0ece2, { matiere: 'laque' });
}

/** Grosse écharpe enroulée, un pan devant. */
export function echarpe(s: Sculpture, teinte: number): void {
  s.anneau(T, [0, 0.99, 0.02], 0.155, 0.068, teinte, { rot: [0.2, 0, 0] });
  s.anneau(T, [0, 1.045, 0.025], 0.145, 0.052, teinte, { rot: [0.05, 0, 0.1], fond: 0.012 });
  s.membre(T, [0.07, 0.95, 0.19], [0.1, 0.68, 0.235], 0.058, 0.06, teinte, { fond: 0.02 });
}

/** Casque audio autour du cou. */
export function casqueAudio(s: Sculpture, teinte: number, lueur: number): void {
  const o: Options = { matiere: 'laque', miroir: true, rot: [1.3, 0, -0.5] };
  s.anneau(T, [0, 1.02, -0.01], 0.19, 0.026, teinte, { rot: [0.35, 0, 0], matiere: 'laque' });
  s.disque(T, [0.165, 0.965, 0.165], 0.08, 0.08, 0.04, teinte, o);
  s.anneau(T, [0.178, 0.972, 0.2], 0.05, 0.012, lueur, { ...o, matiere: 'lueur' });
}

/** Imprimé à plat sur la poitrine. */
export const IMPRIME: Options = { mode: 'peint', imprime: true };
