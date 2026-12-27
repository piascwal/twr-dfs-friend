/* Projectiles : tirs guidés des tours, du QG et des tireurs, et capacités à distance des héros. */
import { tirDe } from '../donnees/batiments';
import { lisImageAttaque } from '../donnees/heros';
import { TOURS, VITESSE_TIR } from '../donnees/reglages';
import { COULEURS } from '../donnees/equipes';
import { bonusDe } from './bonus';
import { borneCarte } from './carte';
import { ciblesEnnemies, eclat, ecart, inflige, plusProche, retrouveCible, type Cible } from './combat';
import { nouvelId } from './etat';
import type { Batiment, Camp, Etat, Projectile, Vec } from './types';

export interface Tir {
  camp: Camp;
  depart: Vec;
  direction: Vec;
  portee: number;
  vitesse: number;
  degats: number;
  rayon: number;
  perforant: boolean;
  etourdit: number;
  image: string | null;
  couleur: string;
  cible?: number;
  contreBatiments?: number;
}

export function tire(etat: Etat, t: Tir): void {
  const l = Math.hypot(t.direction.x, t.direction.y) || 1;
  const p: Projectile = {
    id: nouvelId(etat),
    camp: t.camp,
    pos: { ...t.depart },
    vitesse: { x: (t.direction.x / l) * t.vitesse, y: (t.direction.y / l) * t.vitesse },
    reste: t.portee,
    degats: t.degats,
    rayon: t.rayon,
    perforant: t.perforant,
    etourdit: t.etourdit,
    image: t.image,
    couleur: t.couleur,
    touches: [],
    cible: t.cible ?? null,
    contreBatiments: t.contreBatiments ?? 1,
  };
  etat.projectiles.push(p);
}

/** Tir guidé vers une cible. */
export function tireSur(
  etat: Etat,
  camp: Camp,
  depart: Vec,
  cible: Cible,
  degats: number,
  couleur: string,
  contreBatiments = 1,
): void {
  tire(etat, {
    camp,
    depart,
    direction: { x: cible.pos.x - depart.x, y: cible.pos.y - depart.y },
    portee: 40,
    vitesse: VITESSE_TIR,
    degats,
    rayon: 0.5,
    perforant: false,
    etourdit: 0,
    image: null,
    couleur,
    cible: cible.id,
    contreBatiments,
  });
}

/** Arme d'un bâtiment avec les bonus du joueur (tours d'avenue, QG, tours de garde). */
function armeDe(etat: Etat, b: Batiment): { degats: number; portee: number; cadence: number } | null {
  const base =
    b.type === 'tour'
      ? { degats: TOURS.degats[b.rang] ?? 0, portee: TOURS.portee, cadence: TOURS.cadence }
      : tirDe(b.type, b.niveau);
  if (!base) return null;
  const bonus = bonusDe(etat, b.siege);
  return {
    degats: base.degats * (1 + bonus.toursDegats),
    portee: base.portee * (1 + bonus.toursPortee),
    cadence: base.cadence / (b.type === 'qg' ? 1 + bonus.qgCadence : 1),
  };
}

/** Tours, QG et tours de garde tirent sur l'ennemi le plus proche à portée (jamais sur les neutres). */
export function tirsDesBatiments(etat: Etat, dt: number): void {
  for (const b of etat.batiments) {
    b.recharge = Math.max(0, b.recharge - dt);
    if (b.recharge > 0) continue;
    const arme = armeDe(etat, b);
    if (!arme) continue;
    const cible = plusProche(etat, b.siege, b.pos, arme.portee, false);
    if (!cible || cible.genre === 'batiment') continue;
    tireSur(etat, b.siege, { x: b.pos.x, y: b.pos.y }, cible, arme.degats, COULEURS[b.siege]);
    b.recharge = arme.cadence;
    etat.sons.push('tir');
  }
}

function frappe(etat: Etat, p: Projectile, c: Cible): void {
  const degats = p.degats * (c.genre === 'batiment' ? p.contreBatiments : 1);
  inflige(etat, c.id, { degats, etourdit: p.etourdit }, p.camp);
  p.touches.push(c.id);
  const planche = lisImageAttaque(p.image);
  const e = eclat(etat, 'impact', p.pos, p.rayon + 0.4, p.couleur, planche ? 0.3 : 0.25);
  if (planche) e.attaque = { ...planche, de: 2 };
}

/** Un tir guidé rejoint sa cible ; renvoie false quand il a touché ou que la cible a disparu. */
function avanceGuide(etat: Etat, p: Projectile, dt: number): boolean {
  const c = p.cible === null ? null : retrouveCible(etat, p.cible);
  if (!c) return false;
  const dx = c.pos.x - p.pos.x;
  const dy = c.pos.y - p.pos.y;
  const d = Math.hypot(dx, dy);
  const pas = VITESSE_TIR * dt;
  if (d - c.rayon <= pas) {
    frappe(etat, p, c);
    return false;
  }
  p.pos.x += (dx / d) * pas;
  p.pos.y += (dy / d) * pas;
  p.vitesse = { x: (dx / d) * VITESSE_TIR, y: (dy / d) * VITESSE_TIR };
  return true;
}

/** Fait avancer un projectile ; renvoie false quand il doit disparaître. */
function avanceProjectile(etat: Etat, p: Projectile, dt: number): boolean {
  if (p.cible !== null) return avanceGuide(etat, p, dt);
  p.pos.x += p.vitesse.x * dt;
  p.pos.y += p.vitesse.y * dt;
  p.reste -= Math.hypot(p.vitesse.x, p.vitesse.y) * dt;
  if (p.reste <= 0 || p.pos.x !== borneCarte(p.pos.x) || p.pos.y !== borneCarte(p.pos.y)) return false;
  for (const c of ciblesEnnemies(etat, p.camp)) {
    if (p.touches.includes(c.id) || ecart(p.pos, c) > p.rayon) continue;
    frappe(etat, p, c);
    etat.sons.push('coup');
    if (!p.perforant) return false;
  }
  return true;
}

export function avanceProjectiles(etat: Etat, dt: number): void {
  etat.projectiles = etat.projectiles.filter((p) => avanceProjectile(etat, p, dt));
}
