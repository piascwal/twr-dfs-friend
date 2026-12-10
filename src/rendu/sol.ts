/* Le sol de la ville : pelouse, avenues entre les QG, grand-place au centre, et décor de nature
   placé une fois pour toutes (même tirage chez tous les joueurs). */
import { TAILLE_CARTE } from '../donnees/reglages';
import { CENTRE, positionQg, SIEGES, siegeSuivant } from '../simulation/carte';
import type { Vec } from '../simulation/types';
import { versEcran, visible, type Camera } from './camera';
import { DECOR_NATURE } from './ressources';

const LARGEUR_AVENUE = 5;
const RAYON_PLACE = 9;
const NB_DECORS = 90;
const COULEUR_PELOUSE = '#5d9a4c';
const COULEUR_AVENUE = '#c9b48a';
const COULEUR_BORD = '#a89167';

export interface ElementDecor {
  pos: Vec;
  id: (typeof DECOR_NATURE)[number];
  variante: number;
}

/** Les segments d'avenue : les quatre bords et les deux diagonales par le centre. */
export function segmentsAvenues(): [Vec, Vec][] {
  const segments: [Vec, Vec][] = [];
  for (const s of SIEGES) {
    segments.push([positionQg(s), positionQg(siegeSuivant(s, 1))]);
    segments.push([positionQg(s), CENTRE]);
  }
  return segments;
}

function distanceSegment(p: Vec, [a, b]: [Vec, Vec]): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function alea(graine: number): () => number {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function placeDecor(): ElementDecor[] {
  const hasard = alea(2026);
  const segments = segmentsAvenues();
  const elements: ElementDecor[] = [];
  for (let essai = 0; essai < NB_DECORS * 10 && elements.length < NB_DECORS; essai++) {
    const pos = { x: 3 + hasard() * (TAILLE_CARTE - 6), y: 3 + hasard() * (TAILLE_CARTE - 6) };
    const id = DECOR_NATURE[Math.floor(hasard() * DECOR_NATURE.length)] ?? 'arbre';
    const variante = Math.floor(hasard() * 4);
    const libre =
      segments.every((s) => distanceSegment(pos, s) > LARGEUR_AVENUE + 1) &&
      SIEGES.every((s) => Math.hypot(pos.x - positionQg(s).x, pos.y - positionQg(s).y) > 16) &&
      Math.hypot(pos.x - CENTRE.x, pos.y - CENTRE.y) > RAYON_PLACE + 3;
    if (libre) elements.push({ pos, id, variante });
  }
  return elements.sort((a, b) => a.pos.y - b.pos.y);
}

export function dessineSol(ctx: CanvasRenderingContext2D, cam: Camera): void {
  ctx.fillStyle = '#3f6e35';
  ctx.fillRect(0, 0, cam.largeur, cam.hauteur);
  const coin = versEcran(cam, { x: 0, y: 0 });
  ctx.fillStyle = COULEUR_PELOUSE;
  ctx.fillRect(coin.x, coin.y, TAILLE_CARTE * cam.echelle, TAILLE_CARTE * cam.echelle);
  ctx.lineCap = 'round';
  for (const [largeur, couleur] of [
    [LARGEUR_AVENUE + 0.6, COULEUR_BORD],
    [LARGEUR_AVENUE, COULEUR_AVENUE],
  ] as const) {
    ctx.strokeStyle = couleur;
    ctx.lineWidth = largeur * cam.echelle;
    ctx.beginPath();
    for (const [a, b] of segmentsAvenues()) {
      const ea = versEcran(cam, a);
      const eb = versEcran(cam, b);
      ctx.moveTo(ea.x, ea.y);
      ctx.lineTo(eb.x, eb.y);
    }
    ctx.stroke();
  }
  const c = versEcran(cam, CENTRE);
  ctx.fillStyle = COULEUR_AVENUE;
  ctx.beginPath();
  ctx.arc(c.x, c.y, RAYON_PLACE * cam.echelle, 0, Math.PI * 2);
  ctx.fill();
  for (const s of SIEGES) {
    const q = versEcran(cam, positionQg(s));
    if (!visible(cam, positionQg(s), 14)) continue;
    ctx.beginPath();
    ctx.arc(q.x, q.y, 13 * cam.echelle, 0, Math.PI * 2);
    ctx.fill();
  }
}
