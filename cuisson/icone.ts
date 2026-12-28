/* L'icône de l'application : la tour tient tête au grand dragon, le tir du cristal contre le souffle de feu. */
import type { Texture, WebGLRenderer } from 'three';
import { photoDragon, photoTour } from './icone-modeles';

const COTE = 1024;
/** Place des adversaires dans l'image (coin et côté), puis des points d'où part chaque tir. */
const TOUR = { x: -270, y: 415, cote: 1060 };
const DRAGON = { x: 336, y: -299, cote: 1358 };
const CRISTAL: Point = [260, 575];
const GUEULE: Point = [590, 418];
/** Là où les deux tirs se heurtent. */
const CHOC: Point = [398, 500];

type Point = readonly [x: number, y: number];

function toile(cote: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const t = document.createElement('canvas');
  t.width = t.height = cote;
  const c = t.getContext('2d');
  if (!c) throw new Error('toile 2D absente');
  c.imageSmoothingQuality = 'high';
  return [t, c];
}

function halo(c: CanvasRenderingContext2D, [x, y]: Point, r: number, teintes: string[]): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  teintes.forEach((t, i) => g.addColorStop(i / (teintes.length - 1), t));
  c.fillStyle = g;
  c.fillRect(x - COTE * 2, y - COTE * 2, COTE * 4, COTE * 4);
}

/** Pointes qui partent d'un centre : les rayons du ciel, puis l'éclat du choc. */
function pointes(c: CanvasRenderingContext2D, [x, y]: Point, n: number, r: number, teinte: string): void {
  c.fillStyle = teinte;
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI + 0.2;
    // longueurs inégales, toujours les mêmes d'une cuisson à l'autre
    const l = i % 2 ? r * 0.36 : r * (0.7 + 0.3 * Math.sin(i * 2.4));
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  c.fill();
}

function ciel(c: CanvasRenderingContext2D): void {
  halo(c, CHOC, COTE * 0.95, ['#ffb24a', '#c2477a', '#4a3aa8', '#1d2a70', '#0a1030']);
  c.save();
  c.translate(...CHOC);
  for (let i = 0; i < 14; i++) {
    c.rotate((Math.PI * 2) / 14);
    const g = c.createLinearGradient(0, 0, COTE, 0);
    g.addColorStop(0, 'rgba(255,220,150,0.4)');
    g.addColorStop(1, 'rgba(130,150,255,0.06)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(COTE * 1.2, -COTE * 0.13);
    c.lineTo(COTE * 1.2, COTE * 0.13);
    c.fill();
  }
  c.restore();
}

/** Un tir en fuseau, de sa source jusqu'au choc : large et coloré dehors, blanc au cœur. */
function tir(
  c: CanvasRenderingContext2D,
  de: Point,
  large: readonly [number, number],
  teintes: string[],
): void {
  const [dx, dy] = [CHOC[0] - de[0], CHOC[1] - de[1]];
  const l = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / l, dx / l];
  teintes.forEach((teinte, i) => {
    const k = 1 - i / teintes.length;
    const [a, b] = [large[0] * k, large[1] * k];
    c.fillStyle = teinte;
    c.shadowColor = teintes[0] ?? teinte;
    c.shadowBlur = i ? 0 : 50;
    c.beginPath();
    c.moveTo(de[0] + nx * a, de[1] + ny * a);
    c.lineTo(CHOC[0] + nx * b, CHOC[1] + ny * b);
    c.lineTo(CHOC[0] - nx * b, CHOC[1] - ny * b);
    c.lineTo(de[0] - nx * a, de[1] - ny * a);
    c.fill();
  });
  c.shadowBlur = 0;
}

/** Un adversaire, cerné de nuit pour rester lisible en tout petit. */
function campe(c: CanvasRenderingContext2D, image: HTMLCanvasElement, p: typeof TOUR): void {
  c.shadowColor = '#080b1e';
  c.shadowBlur = 16;
  for (let i = 0; i < 3; i++) c.drawImage(image, p.x, p.y, p.cote, p.cote);
  c.shadowBlur = 0;
}

/** Assemble l'icône pleine page ; `part` : réduction de la scène, pour les découpes d'Android. */
function assemble(tour: HTMLCanvasElement, dragon: HTMLCanvasElement, part = 1): HTMLCanvasElement {
  const [t, c] = toile(COTE);
  const bord = (COTE * (1 - part)) / 2;
  c.setTransform(part, 0, 0, part, bord, bord);
  ciel(c);
  campe(c, dragon, DRAGON);
  campe(c, tour, TOUR);
  tir(c, GUEULE, [22, 74], ['#ff5a14', '#ff9a1f', '#ffd84a', '#fff6c8']);
  tir(c, CRISTAL, [26, 60], ['#1668ff', '#3fa9ff', '#a5e6ff', '#ffffff']);
  c.globalCompositeOperation = 'lighter';
  halo(c, CHOC, 200, ['rgba(255,240,200,0.9)', 'rgba(255,170,70,0.35)', 'rgba(255,110,40,0)']);
  halo(c, CRISTAL, 150, ['rgba(120,200,255,0.8)', 'rgba(50,130,255,0.25)', 'rgba(40,110,255,0)']);
  c.globalCompositeOperation = 'source-over';
  pointes(c, CHOC, 11, 165, '#ff9d2e');
  pointes(c, CHOC, 11, 130, '#ffe68a');
  pointes(c, CHOC, 11, 90, '#ffffff');
  return t;
}

/** Coins arrondis et liseré d'or, pour les systèmes qui montrent l'icône telle quelle. */
function cadree(pleine: HTMLCanvasElement): HTMLCanvasElement {
  const [t, c] = toile(COTE);
  c.beginPath();
  c.roundRect(0, 0, COTE, COTE, COTE * 0.2);
  c.clip();
  c.drawImage(pleine, 0, 0);
  const or = c.createLinearGradient(0, 0, 0, COTE);
  or.addColorStop(0, '#ffe7ab');
  or.addColorStop(0.5, '#d2a85a');
  or.addColorStop(1, '#8a6428');
  c.strokeStyle = or;
  c.lineWidth = COTE * 0.05;
  c.stroke();
  return t;
}

function png(image: HTMLCanvasElement, cote: number): string {
  const [t, c] = toile(cote);
  c.drawImage(image, 0, 0, cote, cote);
  return t.toDataURL('image/png');
}

/** Les quatre images attendues par les téléphones et les navigateurs (voir outils/pwa.ts). */
export async function peintIcones(rendu: WebGLRenderer, env: Texture): Promise<Record<string, string>> {
  const tour = await photoTour(rendu, env, COTE);
  const dragon = await photoDragon(rendu, env, DRAGON.cote);
  const pleine = assemble(tour, dragon);
  const encadree = cadree(pleine);
  return {
    'icone/icone-512.png': png(encadree, 512),
    'icone/icone-192.png': png(encadree, 192),
    // Android découpe jusqu'à 20 % du bord : les adversaires tiennent dans le disque central
    'icone/masquable-512.png': png(assemble(tour, dragon, 0.86), 512),
    'icone/apple-180.png': png(pleine, 180),
  };
}
