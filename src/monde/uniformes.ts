/* Valeurs partagées par tous les matériaux du monde : temps, brouillard de guerre, position du héros. */
import { DataTexture, LinearFilter, RGFormat, Vector3, type IUniform } from 'three';
import { CASES } from '../simulation/terrain';
import { TAILLE_CARTE } from '../donnees/reglages';

/** Une valeur par case : visible maintenant (R) et déjà exploré (G), lissés d'une image à l'autre. */
function textureBrume(): DataTexture {
  const t = new DataTexture(new Uint8Array(CASES * CASES * 2), CASES, CASES, RGFormat);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export const UNIFORMES = {
  uTemps: { value: 0 },
  uBrume: { value: textureBrume() },
  /** 0 : pas de brouillard (menus), 1 : brouillard de guerre. */
  uVoile: { value: 1 },
  uTaille: { value: TAILLE_CARTE },
  /** Ce que les arbres ne doivent pas cacher : le héros suivi, et l'œil de la caméra. */
  uHeros: { value: new Vector3() },
  uOeil: { value: new Vector3() },
} satisfies Record<string, IUniform>;

