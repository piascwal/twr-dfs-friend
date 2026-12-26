/* L'atelier : sculpte dans un fil à part, pour que le jeu ne se fige jamais pendant ce temps. */
import { maille } from './maillage';
import { SCULPTURES } from './index';
import type { Commande, Livraison } from './atelier';

self.onmessage = (e: MessageEvent<Commande>): void => {
  const { numero, modele, pas } = e.data;
  const fabrique = SCULPTURES[modele];
  if (!fabrique) throw new Error(`sculpture inconnue : ${modele}`);
  const g = maille(fabrique(), pas);
  const attributs = Object.entries(g.attributes).map(([nom, a]) => ({
    nom,
    valeurs: a.array as Float32Array | Uint8Array,
    taille: a.itemSize,
    normalise: a.normalized,
  }));
  const index = g.getIndex()?.array as Uint32Array;
  const livraison: Livraison = {
    numero,
    attributs,
    index,
    visage: g.userData.visage as Livraison['visage'],
    encre: g.userData.encre === true,
  };
  const tampons = [...attributs.map((a) => a.valeurs.buffer), index.buffer] as ArrayBuffer[];
  (self as unknown as { postMessage: (m: Livraison, t: ArrayBuffer[]) => void }).postMessage(
    livraison,
    tampons,
  );
};
