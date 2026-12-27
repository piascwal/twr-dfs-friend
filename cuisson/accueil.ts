/* Le décor des menus : la base au soleil couchant, vue de la place comme si on y était. */
import { ACESFilmicToneMapping, Color, Fog, PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { positionQg, positionsEmplacements } from '../src/simulation/carte';
import { axesDe, versNous } from '../src/monde/projection';
import { hauteurSol } from '../src/monde/relief';
import type { Vec } from '../src/simulation/types';
import { couleurCamp, type Figurants } from './figurants';

const [LARGEUR, HAUTEUR] = [1600, 900];
/** Pixels calculés par pixel gardé, sur un côté. */
const LISSAGE = 2;
const HORIZON = 0xf3b27a;
const BATIMENTS = ['tresor-n4', 'forge-n4', 'halle-n4', 'vigie-n3', 'observatoire-n4', 'portail-n3'];

/** Où se place l'œil : devant la citadelle, à hauteur d'un cavalier. */
const OEIL = { recul: 25, haut: 4.4, vise: 6.6, cote: -3 };

/** Rien de bâti à plus de cette distance devant la citadelle (mètres). */
const DEVANT = 6;

function ciel(c: CanvasRenderingContext2D): void {
  const g = c.createLinearGradient(0, 0, 0, HAUTEUR * 0.75);
  g.addColorStop(0, '#22386f');
  g.addColorStop(0.45, '#7d6f9b');
  g.addColorStop(0.75, '#e8976b');
  g.addColorStop(1, '#ffd595');
  c.fillStyle = g;
  c.fillRect(0, 0, LARGEUR, HAUTEUR);
  const s = c.createRadialGradient(LARGEUR * 0.24, HAUTEUR * 0.42, 0, LARGEUR * 0.24, HAUTEUR * 0.42, 620);
  s.addColorStop(0, 'rgba(255,244,214,0.95)');
  s.addColorStop(0.12, 'rgba(255,220,160,0.55)');
  s.addColorStop(1, 'rgba(255,190,120,0)');
  c.fillStyle = s;
  c.fillRect(0, 0, LARGEUR, HAUTEUR);
}

/** Dresse la base du premier joueur ; les noms de bâtiments sont ceux des vignettes. */
export async function dresseBase(sculptures: Figurants, garnit: (centre: Vec) => void): Promise<void> {
  const qg = positionQg(0);
  await sculptures.prepare(['citadelle-n3', ...BATIMENTS]);
  garnit(qg);
  const cap = versNous(axesDe(0));
  const pose = (id: string, p: Vec): void =>
    sculptures.montre(id, p, hauteurSol(p.x, p.y), { cap, taille: 1, couleur: couleurCamp(0) });
  sculptures.commence();
  pose('citadelle-n3', qg);
  // le devant de la place reste libre : c'est là que se tiennent les héros
  const { devant } = axesDe(0);
  positionsEmplacements(0)
    .filter((p) => (p.x - qg.x) * devant.x + (p.y - qg.y) * devant.y > -DEVANT)
    .forEach((p, i) => pose(BATIMENTS[i % BATIMENTS.length] ?? 'forge-n4', p));
  sculptures.finit();
}

/** Photographie la scène en perspective, sur son ciel. */
export function peintAccueil(rendu: WebGLRenderer, scene: Scene): HTMLCanvasElement {
  const qg = positionQg(0);
  const { droite, devant } = axesDe(0);
  const camera = new PerspectiveCamera(42, LARGEUR / HAUTEUR, 0.5, 260);
  const sol = hauteurSol(qg.x, qg.y);
  const { recul, haut, vise, cote } = OEIL;
  camera.position.set(qg.x - devant.x * recul + droite.x * cote, sol + haut, qg.y - devant.y * recul + droite.y * cote); // prettier-ignore
  camera.lookAt(qg.x, sol + vise, qg.y);
  scene.fog = new Fog(new Color(HORIZON), 30, 130);
  rendu.toneMapping = ACESFilmicToneMapping;
  rendu.setRenderTarget(null);
  rendu.setSize(LARGEUR * LISSAGE, HAUTEUR * LISSAGE, false);
  rendu.clear();
  rendu.render(scene, camera);
  scene.fog = null;
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [LARGEUR, HAUTEUR];
  const c = toile.getContext('2d');
  if (c) {
    ciel(c);
    c.imageSmoothingQuality = 'high';
    c.drawImage(rendu.domElement, 0, 0, LARGEUR, HAUTEUR);
  }
  return toile;
}
