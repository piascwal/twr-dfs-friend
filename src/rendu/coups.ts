/* Ressenti des coups (affichage seulement, déduit des PV d'une image à l'autre) : chiffres de dégâts qui
   s'envolent, éclair blanc sur ce qui est touché, secousse de la caméra sur les grosses explosions. */
import type { Eclat, Etat, Siege, Vec } from '../simulation/types';
import { versEcran, type Camera } from './iso';

/** Réglages du ressenti. */
const COUPS = {
  /** Autour de son héros, on voit les dégâts infligés aux autres (au-delà : trop de chiffres). */
  rayonChiffres: 13,
  dureeChiffre: 0.85,
  /** Mètres parcourus vers le haut par un chiffre. */
  montee: 1.4,
  chiffresMax: 40,
  dureeFlash: 0.12,
  /** Secousse : durée (s) et amplitude (m) selon la force. */
  dureeSecousse: 0.35,
  forte: 0.35,
  legere: 0.15,
  /** Part des PV de son héros perdue d'un coup qui fait trembler l'écran. */
  gros: 0.08,
};

interface Chiffre {
  pos: Vec;
  texte: string;
  couleur: string;
  depuis: number;
  grand: boolean;
}

export interface Coups {
  pv: Map<number, number>;
  flash: Map<number, number>;
  chiffres: Chiffre[];
  secousse: { depuis: number; force: number };
  vus: Set<string>;
}

export const creeCoups = (): Coups => ({
  pv: new Map(),
  flash: new Map(),
  chiffres: [],
  secousse: { depuis: -9, force: 0 },
  vus: new Set(),
});

const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

function secoue(c: Coups, temps: number, force: number): void {
  const restant = Math.max(0, 1 - (temps - c.secousse.depuis) / COUPS.dureeSecousse) * c.secousse.force;
  if (force >= restant) c.secousse = { depuis: temps, force };
}

/** Une grosse explosion ou un ultime qui vient d'apparaître fait trembler l'écran. */
function eclatsForts(c: Coups, etat: Etat, cam: Camera, temps: number): void {
  for (const e of etat.eclats) {
    const fort = e.genre === 'explosion' || e.genre === 'effondrement' || e.attaque?.ligne === 3;
    if (!fort || e.dureeMax - e.duree > 0.15 || distance(e.pos, cam.centre) > 30) continue;
    const cle = cleEclat(e);
    if (c.vus.has(cle)) continue;
    c.vus.add(cle);
    secoue(c, temps, e.rayon >= 5 || e.attaque ? COUPS.forte : COUPS.legere);
  }
  if (c.vus.size > 300) c.vus.clear();
}

const cleEclat = (e: Eclat): string =>
  `${e.genre}:${Math.round(e.pos.x * 4)}:${Math.round(e.pos.y * 4)}:${e.dureeMax}`;

function chiffre(c: Coups, pos: Vec, perte: number, couleur: string, temps: number, grand: boolean): void {
  c.chiffres.push({ pos: { ...pos }, texte: String(Math.round(perte)), couleur, depuis: temps, grand });
  if (c.chiffres.length > COUPS.chiffresMax) c.chiffres.shift();
}

/** Compare les PV avec l'image précédente : éclairs, chiffres et secousse. */
export function suisCoups(c: Coups, etat: Etat, siege: Siege, cam: Camera, temps: number): void {
  const moi = etat.heros.find((h) => h.siege === siege);
  const vivants = new Set<number>();
  const regarde = (id: number, pos: Vec, pv: number, camp: number, pvMax: number): void => {
    vivants.add(id);
    const avant = c.pv.get(id);
    c.pv.set(id, pv);
    const perte = avant === undefined ? 0 : avant - pv;
    if (perte < 1) return;
    c.flash.set(id, temps);
    if (moi && id === moi.id) {
      chiffre(c, pos, perte, '#ff5a5a', temps, perte > pvMax * COUPS.gros);
      if (perte > pvMax * COUPS.gros) secoue(c, temps, COUPS.legere);
    } else if (moi && camp !== siege && distance(pos, moi.pos) < COUPS.rayonChiffres)
      chiffre(c, pos, perte, perte >= 100 ? '#ffd23d' : '#ffffff', temps, perte >= 100);
  };
  for (const h of etat.heros) if (h.reapparition <= 0) regarde(h.id, h.pos, h.pv, h.siege, h.pvMax);
  for (const u of etat.unites) regarde(u.id, u.pos, u.pv, u.camp, u.pvMax);
  for (const b of etat.batiments) regarde(b.id, b.pos, b.pv, b.siege, b.pvMax);
  for (const id of c.pv.keys()) if (!vivants.has(id)) c.pv.delete(id);
  c.chiffres = c.chiffres.filter((x) => temps - x.depuis < COUPS.dureeChiffre);
  eclatsForts(c, etat, cam, temps);
}

/** Décalage de la caméra (en mètres) pour la secousse en cours. */
export function secousse(c: Coups, temps: number): Vec {
  const t = (temps - c.secousse.depuis) / COUPS.dureeSecousse;
  if (t >= 1) return { x: 0, y: 0 };
  const a = c.secousse.force * (1 - t);
  return { x: Math.sin(temps * 71) * a, y: Math.cos(temps * 53) * a };
}

/** Dessine `dessin` en surbrillance blanche si la chose vient d'être touchée. */
export function avecFlash(
  ctx: CanvasRenderingContext2D,
  c: Coups,
  id: number,
  temps: number,
  dessin: () => void,
): void {
  const depuis = c.flash.get(id);
  if (depuis === undefined || temps - depuis > COUPS.dureeFlash) return dessin();
  ctx.save();
  ctx.filter = 'brightness(2.4) saturate(0.4)';
  dessin();
  ctx.restore();
}

export function dessineChiffres(ctx: CanvasRenderingContext2D, cam: Camera, c: Coups, temps: number): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const x of c.chiffres) {
    const t = (temps - x.depuis) / COUPS.dureeChiffre;
    const p = versEcran(cam, x.pos, 3.4 + t * COUPS.montee);
    const taille =
      Math.max(x.grand ? 24 : 18, cam.echelle * (x.grand ? 1 : 0.75)) * (t < 0.15 ? 0.7 + t * 2 : 1);
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
    ctx.font = `900 ${Math.round(taille)}px system-ui, sans-serif`;
    ctx.lineWidth = Math.max(3, taille * 0.18);
    ctx.strokeStyle = 'rgba(10,10,20,0.9)';
    ctx.strokeText(x.texte, p.x, p.y);
    ctx.fillStyle = x.couleur;
    ctx.fillText(x.texte, p.x, p.y);
  }
  ctx.restore();
}
