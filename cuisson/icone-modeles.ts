/* Les deux adversaires de l'icône, photographiés seuls et détourés : la tour au cristal et le grand dragon. */
import {
  ACESFilmicToneMapping,
  Color,
  PerspectiveCamera,
  Scene,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import { axesDe, versNous } from '../src/monde/projection';
import { Figurants } from './figurants';
import { Foule } from './foule';
import * as gestes from './gestes';
import { eclaire } from './lumiere';
import { Pose } from './pose';
import { sculpte } from './sculpture/atelier';
import { DRAGON, O } from './sculpture/os';

const TOUR = { modele: 'vigie-n5', couleur: 0x2f8bff };
/** Finesse de la sculpture du dragon (mètres). */
const PAS = 0.022;
/** La tête, grossie : c'est elle qu'on doit voir en tout petit. */
const GROSSE_TETE = 1.35;
const AXES = axesDe(0);
const M = TAILLE_CARTE / 2;

/** Où se place l'œil, et le point visé (mètres). */
interface Oeil {
  recul: number;
  haut: number;
  vise: number;
  cote: number;
  angle: number;
}

function photographie(
  rendu: WebGLRenderer,
  env: Texture,
  sujet: Object3D,
  o: Oeil,
  cote: number,
): HTMLCanvasElement {
  const scene = new Scene();
  eclaire(scene, env, 16)({ x: M, y: M }, AXES);
  scene.add(sujet);
  const camera = new PerspectiveCamera(o.angle, 1, 0.1, 200);
  const [x, z] = [M + AXES.droite.x * o.cote, M + AXES.droite.y * o.cote];
  camera.position.set(x - AXES.devant.x * o.recul, o.haut, z - AXES.devant.y * o.recul);
  camera.lookAt(x, o.vise, z);
  rendu.toneMapping = ACESFilmicToneMapping;
  rendu.setRenderTarget(null);
  rendu.setSize(cote * 2, cote * 2, false);
  rendu.clear();
  rendu.render(scene, camera);
  const t = document.createElement('canvas');
  t.width = t.height = cote;
  const c = t.getContext('2d');
  if (c) c.imageSmoothingQuality = 'high';
  c?.drawImage(rendu.domElement, 0, 0, cote, cote);
  return t;
}

export async function photoTour(
  rendu: WebGLRenderer,
  env: Texture,
  cote: number,
): Promise<HTMLCanvasElement> {
  const tour = new Figurants();
  await tour.prepare([TOUR.modele]);
  tour.commence();
  tour.montre(TOUR.modele, { x: M, y: M }, 0, {
    cap: versNous(AXES),
    taille: 1,
    couleur: new Color(TOUR.couleur),
  });
  tour.finit();
  return photographie(rendu, env, tour.groupe, { recul: 11, haut: 2.6, vise: 4, cote: 0, angle: 38 }, cote);
}

/** Le dragon fond sur la tour, à notre gauche : ailes dressées, cou tendu, gueule ouverte. */
export async function photoDragon(
  rendu: WebGLRenderer,
  env: Texture,
  cote: number,
): Promise<HTMLCanvasElement> {
  const pose = new Pose();
  gestes.dragon(pose, 'Attaque', 0.58);
  pose.tourne(O.brasG, 0, 0.1, 0.75);
  pose.tourne(O.brasD, 0, -0.1, -0.75);
  pose.tourne(O.tete, -0.2, -0.15);
  pose.tourne(O.cuisseG, 0.6);
  pose.tourne(O.cuisseD, 0.8);
  pose.calcule(DRAGON, M, 0, M, versNous(AXES) - 0.8, 1, GROSSE_TETE);
  const foule = new Foule(await sculpte('dragon', PAS), 1);
  foule.commence();
  foule.ajoute(pose.matrices, { couleur: new Color(0xffffff) });
  foule.finit();
  return photographie(
    rendu,
    env,
    foule.mesh,
    { recul: 5.4, haut: 1.3, vise: 1.9, cote: 0.35, angle: 62 },
    cote,
  );
}
