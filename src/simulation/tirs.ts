/* Projectiles : tirs des sonos et du QG, et capacités à distance des héros. */
import { BATIMENTS } from '../donnees/batiments';
import { VITESSE_TIR } from '../donnees/reglages';
import { borneCarte } from './carte';
import { ciblesEnnemies, eclat, ecart, inflige, plusProche } from './combat';
import { nouvelId } from './etat';
import type { Etat, Projectile, Siege, Vec } from './types';

export interface Tir {
  siege: Siege;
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
}

export function tire(etat: Etat, t: Tir): void {
  const l = Math.hypot(t.direction.x, t.direction.y) || 1;
  const p: Projectile = {
    id: nouvelId(etat),
    siege: t.siege,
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
  };
  etat.projectiles.push(p);
}

/** Les sonos et le QG tirent sur l'ennemi le plus proche à portée. */
export function tirsDesBatiments(etat: Etat, dt: number): void {
  for (const b of etat.batiments) {
    const arme = BATIMENTS[b.type].tir;
    if (!arme) continue;
    b.recharge = Math.max(0, b.recharge - dt);
    if (b.recharge > 0) continue;
    const cible = plusProche(etat, b.siege, b.pos, arme.portee);
    if (!cible || cible.genre === 'batiment') continue;
    tire(etat, {
      siege: b.siege,
      depart: { x: b.pos.x, y: b.pos.y - 2 },
      direction: { x: cible.pos.x - b.pos.x, y: cible.pos.y - (b.pos.y - 2) },
      portee: arme.portee + 3,
      vitesse: VITESSE_TIR,
      degats: arme.degats * b.niveau,
      rayon: 0.8,
      perforant: false,
      etourdit: 0,
      image: null,
      couleur: '#fff3b0',
    });
    b.recharge = arme.cadence;
    etat.sons.push('tir');
  }
}

/** Fait avancer un projectile ; renvoie false quand il doit disparaître. */
function avanceProjectile(etat: Etat, p: Projectile, dt: number): boolean {
  p.pos.x += p.vitesse.x * dt;
  p.pos.y += p.vitesse.y * dt;
  p.reste -= Math.hypot(p.vitesse.x, p.vitesse.y) * dt;
  if (p.reste <= 0 || p.pos.x !== borneCarte(p.pos.x) || p.pos.y !== borneCarte(p.pos.y)) return false;
  for (const c of ciblesEnnemies(etat, p.siege)) {
    if (p.touches.includes(c.id) || ecart(p.pos, c) > p.rayon) continue;
    inflige(etat, c.id, { degats: p.degats, etourdit: p.etourdit });
    p.touches.push(c.id);
    eclat(etat, p.pos, p.rayon + 0.5, p.couleur, 0.25);
    etat.sons.push('coup');
    if (!p.perforant) return false;
  }
  return true;
}

export function avanceProjectiles(etat: Etat, dt: number): void {
  etat.projectiles = etat.projectiles.filter((p) => avanceProjectile(etat, p, dt));
}
