/* Le relief de la carte, lu par la carte graphique (marques au sol, eau, peinture de la carte). */
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat } from 'three';
import { POINTS, relief } from './relief';

let commune: DataTexture | null = null;

export function textureSol(): DataTexture {
  if (commune) return commune;
  const hauteurs = Uint16Array.from(relief().hauteur, (h) => DataUtils.toHalfFloat(h));
  commune = new DataTexture(hauteurs, POINTS, POINTS, RedFormat, HalfFloatType);
  commune.minFilter = commune.magFilter = LinearFilter;
  commune.needsUpdate = true;
  return commune;
}
