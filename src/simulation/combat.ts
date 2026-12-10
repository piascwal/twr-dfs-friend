/* Combat : repérage des ennemis, dégâts, effets, et disparition de ce qui tombe. */
import { FACTEUR_RALENTI, HEROS, RAYON_BATIMENT } from '../donnees/reglages';
import { distance } from './carte';
import { joueurDe } from './etat';
import type { Effets, Etat, Siege, Vec } from './types';

/** Tout ce qui peut être frappé, vu de la même façon par les systèmes. */
export interface Cible {
  genre: 'fetard' | 'heros' | 'batiment';
  id: number;
  siege: Siege;
  pos: Vec;
  /** Rayon du corps : on frappe un bâtiment dès qu'on touche son bord. */
  rayon: number;
}

export interface Impact {
  degats: number;
  etourdit?: number;
  ralentit?: number;
}

/** Toutes les cibles encore debout. */
export function toutesCibles(etat: Etat): Cible[] {
  const cibles: Cible[] = [];
  for (const s of etat.fetards)
    if (s.pv > 0) cibles.push({ genre: 'fetard', id: s.id, siege: s.siege, pos: s.pos, rayon: 0.5 });
  for (const h of etat.heros)
    if (h.reapparition <= 0)
      cibles.push({ genre: 'heros', id: h.id, siege: h.siege, pos: h.pos, rayon: 0.6 });
  for (const b of etat.batiments)
    if (b.pv > 0)
      cibles.push({ genre: 'batiment', id: b.id, siege: b.siege, pos: b.pos, rayon: RAYON_BATIMENT });
  return cibles;
}

/** Les cibles debout qui n'appartiennent pas au siège donné. */
export const ciblesEnnemies = (etat: Etat, siege: Siege): Cible[] =>
  toutesCibles(etat).filter((c) => c.siege !== siege);

/** Écart entre un point et le bord d'une cible. */
export const ecart = (pos: Vec, c: Cible): number => Math.max(0, distance(pos, c.pos) - c.rayon);

/** La cible ennemie la plus proche dans la portée donnée ; les combattants avant les bâtiments. */
export function plusProche(etat: Etat, siege: Siege, pos: Vec, portee: number): Cible | null {
  let meilleure: Cible | null = null;
  let meilleurScore = Infinity;
  for (const c of ciblesEnnemies(etat, siege)) {
    const e = ecart(pos, c);
    if (e > portee) continue;
    const score = e + (c.genre === 'batiment' ? portee : 0);
    if (score < meilleurScore) {
      meilleure = c;
      meilleurScore = score;
    }
  }
  return meilleure;
}

export const retrouveCible = (etat: Etat, id: number): Cible | null =>
  toutesCibles(etat).find((c) => c.id === id) ?? null;

function appliqueEffets(effets: Effets, impact: Impact): void {
  effets.etourdi = Math.max(effets.etourdi, impact.etourdit ?? 0);
  effets.ralenti = Math.max(effets.ralenti, impact.ralentit ?? 0);
}

/** Inflige des dégâts (et effets) à une cible désignée par son identifiant. */
export function inflige(etat: Etat, id: number, impact: Impact): void {
  const fetard = etat.fetards.find((s) => s.id === id);
  if (fetard) {
    fetard.pv -= impact.degats;
    appliqueEffets(fetard.effets, impact);
    return;
  }
  const heros = etat.heros.find((h) => h.id === id);
  if (heros && heros.reapparition <= 0) {
    heros.pv -= impact.degats;
    appliqueEffets(heros.effets, impact);
    return;
  }
  const batiment = etat.batiments.find((b) => b.id === id);
  if (batiment) batiment.pv -= impact.degats;
}

/** Frappe toutes les cibles ennemies dans un cercle. */
export function frappeZone(etat: Etat, siege: Siege, centre: Vec, rayon: number, impact: Impact): number {
  const touchees = ciblesEnnemies(etat, siege).filter((c) => ecart(centre, c) <= rayon);
  for (const c of touchees) inflige(etat, c.id, impact);
  return touchees.length;
}

export function decompteEffets(effets: Effets, dt: number): void {
  effets.etourdi = Math.max(0, effets.etourdi - dt);
  effets.ralenti = Math.max(0, effets.ralenti - dt);
}

export const facteurVitesse = (effets: Effets): number =>
  effets.etourdi > 0 ? 0 : effets.ralenti > 0 ? FACTEUR_RALENTI : 1;

/** Retire les fêtards et bâtiments tombés, met les héros à terre, élimine les joueurs sans QG. */
export function retireLesMorts(etat: Etat): void {
  for (const s of etat.fetards) if (s.pv <= 0) eclat(etat, s.pos, 1, '#ffffff');
  etat.fetards = etat.fetards.filter((s) => s.pv > 0);
  for (const h of etat.heros) {
    if (h.pv > 0 || h.reapparition > 0) continue;
    h.reapparition = HEROS.reapparition;
    etat.sons.push('chute');
  }
  for (const b of etat.batiments) {
    if (b.pv > 0) continue;
    eclat(etat, b.pos, 4, '#ffb347');
    etat.sons.push('effondrement');
    if (b.type === 'qg') elimine(etat, b.siege);
  }
  etat.batiments = etat.batiments.filter((b) => b.pv > 0);
}

function elimine(etat: Etat, siege: Siege): void {
  const joueur = joueurDe(etat, siege);
  if (joueur) joueur.vivant = false;
  etat.batiments = etat.batiments.filter((b) => b.siege !== siege);
  etat.fetards = etat.fetards.filter((s) => s.siege !== siege);
  etat.heros = etat.heros.filter((h) => h.siege !== siege);
}

export function eclat(etat: Etat, pos: Vec, rayon: number, couleur: string, duree = 0.4): void {
  etat.eclats.push({ pos: { ...pos }, rayon, couleur, duree, dureeMax: duree });
}
