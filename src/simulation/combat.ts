/* Combat : repérage des ennemis, dégâts et effets. Les récompenses et la disparition de ce qui tombe
   sont dans recompenses.ts. */
import { RAYON_TAILLE, BATIMENTS } from '../donnees/batiments';
import { FACTEUR_RALENTI, HEROS, TOURS } from '../donnees/reglages';
import { distance } from './carte';
import type { Camp, Eclat, Effets, Etat, Heros, Vec } from './types';

/** Tout ce qui peut être frappé, vu de la même façon par les systèmes. */
export interface Cible {
  genre: 'unite' | 'heros' | 'batiment';
  id: number;
  camp: Camp;
  pos: Vec;
  /** Rayon du corps : on frappe un bâtiment dès qu'on touche son bord. */
  rayon: number;
  /** L'objet lui-même, pour savoir s'il est encore debout pendant le pas. */
  ref: { pv: number };
}

/** Cibles du pas en cours (recalculées quand le temps avance) : évite de reconstruire la liste à chaque unité. */
const cache = new WeakMap<Etat, { temps: number; liste: Cible[] }>();

const debout = (c: Cible): boolean =>
  c.ref.pv > 0 && (c.genre !== 'heros' || (c.ref as unknown as { reapparition: number }).reapparition <= 0);

export interface Impact {
  degats: number;
  etourdit?: number;
  ralentit?: number;
}

export const rayonBatiment = (type: keyof typeof BATIMENTS): number =>
  type === 'tour' ? TOURS.rayon : RAYON_TAILLE[BATIMENTS[type].taille];

/** Toutes les cibles encore debout. */
export function toutesCibles(etat: Etat): Cible[] {
  const connu = cache.get(etat);
  if (connu && connu.temps === etat.temps) return connu.liste.filter(debout);
  const liste = construitCibles(etat);
  cache.set(etat, { temps: etat.temps, liste });
  return liste;
}

/** Au-delà, l'ennemi désigné par le joueur est oublié. */
const PERTE_CIBLE = 45;

/**
 * L'ennemi désigné par le joueur s'il est à portée (null sinon). Il est oublié s'il est tombé, s'il est trop
 * loin ou s'il est du même camp.
 */
export function cibleDesignee(etat: Etat, h: Heros, portee: number): Cible | null {
  if (h.cible === null) return null;
  const c = retrouveCible(etat, h.cible);
  if (!c || c.camp === h.siege || distance(c.pos, h.pos) > PERTE_CIBLE) {
    h.cible = null;
    return null;
  }
  return distance(c.pos, h.pos) - c.rayon <= portee ? c : null;
}

/** Oublie les cibles du pas (après une apparition ou une disparition). */
export const oublieCibles = (etat: Etat): boolean => cache.delete(etat);

function construitCibles(etat: Etat): Cible[] {
  const cibles: Cible[] = [];
  for (const u of etat.unites)
    if (u.pv > 0)
      cibles.push({
        genre: 'unite',
        id: u.id,
        camp: u.camp,
        pos: u.pos,
        rayon: u.genre === 'boss' ? 1.6 : u.genre === 'chef' || u.genre === 'dragonnet' ? 1 : 0.5,
        ref: u,
      });
  for (const h of etat.heros)
    if (h.reapparition <= 0)
      cibles.push({ genre: 'heros', id: h.id, camp: h.siege, pos: h.pos, rayon: HEROS.rayon, ref: h });
  for (const b of etat.batiments)
    if (b.pv > 0)
      cibles.push({
        genre: 'batiment',
        id: b.id,
        camp: b.siege,
        pos: b.pos,
        rayon: rayonBatiment(b.type),
        ref: b,
      });
  return cibles;
}

/** Les cibles debout d'un autre camp ; les neutres seulement si `neutres`. */
export const ciblesEnnemies = (etat: Etat, camp: Camp, neutres = true): Cible[] =>
  toutesCibles(etat).filter((c) => c.camp !== camp && (neutres || c.camp !== -1));

/** Écart entre un point et le bord d'une cible. */
export const ecart = (pos: Vec, c: Cible): number => Math.max(0, distance(pos, c.pos) - c.rayon);

/** La cible ennemie la plus proche dans la portée ; les combattants passent avant les bâtiments. */
export function plusProche(etat: Etat, camp: Camp, pos: Vec, portee: number, neutres = true): Cible | null {
  let meilleure: Cible | null = null;
  let meilleurScore = Infinity;
  for (const c of ciblesEnnemies(etat, camp, neutres)) {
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

/** Met le héros dans une pose (attaque, capacité, touché, KO, victoire) pour `duree` secondes. */
export function prendPose(h: Heros, pose: string, duree: number): void {
  h.pose = pose;
  h.dureePose = duree;
}

/** Inflige des dégâts (et effets) à une cible ; renvoie les dégâts faits (pour le vol de vie). */
export function inflige(etat: Etat, id: number, impact: Impact, source: Camp): number {
  const fait = subit(etat, id, impact, source);
  const j = source === -1 ? undefined : etat.joueurs.find((x) => x.siege === source);
  if (j) j.degats += fait;
  return fait;
}

function subit(etat: Etat, id: number, impact: Impact, source: Camp): number {
  const unite = etat.unites.find((u) => u.id === id);
  if (unite) {
    unite.pv -= impact.degats;
    unite.dernierCoup = source;
    appliqueEffets(unite.effets, impact);
    if (unite.camp === -1 && unite.cible === null) unite.cible = attaquantDe(etat, source, unite.pos);
    return impact.degats;
  }
  const heros = etat.heros.find((h) => h.id === id);
  if (heros && heros.reapparition <= 0) {
    heros.pv -= impact.degats;
    heros.dernierCoup = source;
    appliqueEffets(heros.effets, impact);
    if (!heros.pose) prendPose(heros, 'touche', HEROS.dureeTouche);
    return impact.degats;
  }
  const batiment = etat.batiments.find((b) => b.id === id);
  if (batiment) {
    batiment.pv -= impact.degats;
    batiment.dernierCoup = source;
    return impact.degats;
  }
  return 0;
}

/** Un neutre frappé se retourne contre le héros du camp qui l'a frappé, s'il est proche. */
function attaquantDe(etat: Etat, source: Camp, pos: Vec): number | null {
  const h = etat.heros.find((x) => x.siege === source && x.reapparition <= 0);
  return h && distance(h.pos, pos) < 14 ? h.id : null;
}

/** Frappe toutes les cibles ennemies dans un cercle ; renvoie le total des dégâts faits. */
export function frappeZone(etat: Etat, camp: Camp, centre: Vec, rayon: number, impact: Impact): number {
  const touchees = ciblesEnnemies(etat, camp).filter((c) => ecart(centre, c) <= rayon);
  let total = 0;
  for (const c of touchees) total += inflige(etat, c.id, impact, camp);
  return total;
}

export function decompteEffets(effets: Effets, dt: number): void {
  effets.etourdi = Math.max(0, effets.etourdi - dt);
  effets.ralenti = Math.max(0, effets.ralenti - dt);
}

export const facteurVitesse = (effets: Effets): number =>
  effets.etourdi > 0 ? 0 : effets.ralenti > 0 ? FACTEUR_RALENTI : 1;

export function eclat(
  etat: Etat,
  genre: Eclat['genre'],
  pos: Vec,
  rayon: number,
  couleur: string,
  duree = 0.4,
): Eclat {
  const e: Eclat = { genre, pos: { ...pos }, rayon, couleur, duree, dureeMax: duree };
  etat.eclats.push(e);
  return e;
}
