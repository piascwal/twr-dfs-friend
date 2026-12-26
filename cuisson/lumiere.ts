/* La lumière de fin d'après-midi sous laquelle tout est peint. Elle tourne avec la vue : chaque joueur a le
   soleil du même côté de son écran, et les bâtiments se peignent une seule fois pour les quatre. */
import {
  DirectionalLight,
  HemisphereLight,
  PMREMGenerator,
  Vector3,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Axes } from '../src/monde/projection';
import type { Vec } from '../src/simulation/types';

/** Le soleil vu de l'écran : part vers la droite, vers le haut du ciel, et vers le fond. */
const SOLEIL = { droite: -0.62, haut: 0.95, devant: -0.18 };

export const versSoleil = ({ droite, devant }: Axes): Vector3 =>
  new Vector3(
    droite.x * SOLEIL.droite + devant.x * SOLEIL.devant,
    SOLEIL.haut,
    droite.y * SOLEIL.droite + devant.y * SOLEIL.devant,
  );

export function environnement(rendu: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(rendu);
  const t = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return t;
}

/** Soleil chaud, ciel bleuté ; la fonction renvoyée tourne le soleil vers la vue et centre ses ombres. */
export function eclaire(scene: Scene, env: Texture, demi: number): (centre: Vec, axes: Axes) => void {
  scene.environment = env;
  scene.environmentIntensity = 0.32;
  scene.add(new HemisphereLight(0x86aeff, 0x4a3b2a, 0.8));
  const soleil = new DirectionalLight(0xffd296, 4.2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(4096, 4096);
  soleil.shadow.radius = 2.5;
  const c = soleil.shadow.camera;
  [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-demi, demi, demi, -demi, 1, 130];
  soleil.shadow.bias = -0.0006;
  soleil.shadow.normalBias = 0.05;
  scene.add(soleil, soleil.target);
  return (centre, axes) => {
    soleil.target.position.set(centre.x, 0, centre.y);
    soleil.position.set(centre.x, 0, centre.y).addScaledVector(versSoleil(axes), 60);
  };
}
