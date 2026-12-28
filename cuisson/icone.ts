/* L'icône de l'application : la citadelle et son cristal, vus d'en bas, devant un soleil d'or dans la nuit. */
import { ACESFilmicToneMapping, Color, PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import { axesDe, versNous } from '../src/monde/projection';
import type { Figurants } from './figurants';

const COTE = 1024;
const MODELE = 'citadelle-n3';
const COULEUR = 0x2f8bff;
/** Où se place l'œil, et le point visé (mètres). */
const OEIL = { recul: 24, haut: 6, vise: 6.9 };
/** Centre du cristal dans l'image détourée (parts du côté). */
const CRISTAL = { x: 0.5, y: 0.29 };

function toile(cote: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const t = document.createElement('canvas');
  t.width = t.height = cote;
  const c = t.getContext('2d');
  if (!c) throw new Error('toile 2D absente');
  c.imageSmoothingQuality = 'high';
  return [t, c];
}

function halo(c: CanvasRenderingContext2D, [x, y, r]: [number, number, number], teintes: string[]): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  teintes.forEach((t, i) => g.addColorStop(i / (teintes.length - 1), t));
  c.fillStyle = g;
  c.fillRect(0, 0, COTE, COTE);
}

/** La nuit, et le soleil dont les rayons partent de derrière la tour. */
function fond(c: CanvasRenderingContext2D): void {
  const m = COTE / 2;
  const y = COTE * 0.5;
  halo(c, [m, y, COTE * 0.75], ['#ffe7ab', '#f0a63c', '#3f4f94', '#1c2c62', '#0d1530']);
  c.save();
  c.translate(m, y);
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8);
    const g = c.createLinearGradient(0, 0, 0, -COTE * 0.72);
    g.addColorStop(0, 'rgba(255,231,171,0.55)');
    g.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-COTE * 0.07, -COTE * 0.75);
    c.lineTo(COTE * 0.07, -COTE * 0.75);
    c.fill();
  }
  c.restore();
}

/** Photographie la citadelle seule, détourée. */
async function citadelle(
  rendu: WebGLRenderer,
  scene: Scene,
  sculptures: Figurants,
): Promise<HTMLCanvasElement> {
  const m = TAILLE_CARTE / 2;
  const axes = axesDe(0);
  await sculptures.prepare([MODELE]);
  sculptures.commence();
  sculptures.montre(MODELE, { x: m, y: m }, 0, {
    cap: versNous(axes),
    taille: 1,
    couleur: new Color(COULEUR),
  });
  sculptures.finit();
  const camera = new PerspectiveCamera(32, 1, 0.5, 200);
  camera.position.set(m - axes.devant.x * OEIL.recul, OEIL.haut, m - axes.devant.y * OEIL.recul);
  camera.lookAt(m, OEIL.vise, m);
  rendu.toneMapping = ACESFilmicToneMapping;
  rendu.setRenderTarget(null);
  rendu.setSize(COTE * 2, COTE * 2, false);
  rendu.clear();
  rendu.render(scene, camera);
  const [t, c] = toile(COTE);
  c.drawImage(rendu.domElement, 0, 0, COTE, COTE);
  return t;
}

/** Assemble l'icône pleine page ; `part` : place prise par la citadelle. */
function assemble(tour: HTMLCanvasElement, part: number): HTMLCanvasElement {
  const [t, c] = toile(COTE);
  fond(c);
  const l = COTE * part;
  const x = (COTE - l) / 2;
  const y = COTE - l; // le pied de la tour touche toujours le bas
  c.shadowColor = 'rgba(8,10,24,0.75)';
  c.shadowBlur = COTE * 0.035;
  c.drawImage(tour, x, y, l, l);
  c.shadowColor = 'transparent';
  c.globalCompositeOperation = 'lighter';
  halo(c, [x + l * CRISTAL.x, y + l * CRISTAL.y, l * 0.2], ['rgba(110,190,255,0.55)', 'rgba(60,140,255,0.2)', 'rgba(40,110,255,0)']); // prettier-ignore
  c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(0, COTE * 0.72, 0, COTE);
  g.addColorStop(0, 'rgba(10,15,28,0)');
  g.addColorStop(1, 'rgba(10,15,28,0.8)');
  c.fillStyle = g;
  c.fillRect(0, 0, COTE, COTE);
  return t;
}

/** Coins arrondis et liseré d'or, pour les systèmes qui montrent l'icône telle quelle. */
function cadree(pleine: HTMLCanvasElement): HTMLCanvasElement {
  const [t, c] = toile(COTE);
  const e = COTE * 0.028;
  c.beginPath();
  c.roundRect(0, 0, COTE, COTE, COTE * 0.2);
  c.clip();
  c.drawImage(pleine, 0, 0);
  const or = c.createLinearGradient(0, 0, 0, COTE);
  or.addColorStop(0, '#ffe7ab');
  or.addColorStop(0.5, '#d2a85a');
  or.addColorStop(1, '#8a6428');
  c.strokeStyle = or;
  c.lineWidth = e * 2;
  c.stroke();
  return t;
}

function png(image: HTMLCanvasElement, cote: number): string {
  const [t, c] = toile(cote);
  c.drawImage(image, 0, 0, cote, cote);
  return t.toDataURL('image/png');
}

/** Les quatre images attendues par les téléphones et les navigateurs (voir outils/manifeste.ts). */
export async function peintIcones(
  rendu: WebGLRenderer,
  scene: Scene,
  sculptures: Figurants,
): Promise<Record<string, string>> {
  const tour = await citadelle(rendu, scene, sculptures);
  const pleine = assemble(tour, 1);
  const encadree = cadree(assemble(tour, 0.98));
  return {
    'icone/icone-512.png': png(encadree, 512),
    'icone/icone-192.png': png(encadree, 192),
    // Android découpe jusqu'à 20 % du bord : la citadelle tient dans le disque central
    'icone/masquable-512.png': png(assemble(tour, 0.92), 512),
    'icone/apple-180.png': png(pleine, 180),
  };
}
