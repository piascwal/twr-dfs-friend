/* Le héros d'une IA : il accompagne ses recrues sur son avenue, se bat, va libérer un camp neutre ou
   ramasser un colis quand c'est près, et rentre se soigner quand il faiblit. */
import { FONTAINES } from '../donnees/creatures';
import { familleDe } from '../donnees/heros';
import { HEROS } from '../donnees/reglages';
import { capaciteDe } from './capacites';
import { cibleDeRoute, distance, NB_ROUTES, pointSurRoute, positionQg } from './carte';
import { prochainPas } from './chemins';
import { devantQg } from './marche';
import { plusProche } from './combat';
import { meneur, reglageDifficulte } from './difficulte';
import { siegesVivants } from './etat';
import type { Commande, Etat, Heros, Siege, SorteCamp, Vec } from './types';

/** Distance à laquelle le héros de l'IA va chercher la bagarre. */
const AGRESSIVITE = 12;
/** Part de vie sous laquelle il rentre se soigner, et au-dessus de laquelle il repart. */
const REPLI = 0.3;
/** Distance max pour faire un détour vers un colis ou un camp. */
const DETOUR = 26;

/** Niveau du héros à partir duquel une IA s'attaque à chaque sorte de camp. */
const NIVEAU_CAMP: Record<SorteCamp, number> = { meute: 2, toile: 3, givre: 5, repaire: 6 };
/** Part de vie qu'une IA attend de retrouver à une fontaine, et distance où elle fait halte. */
const REPRISE = 0.85;

const vers = (de: Vec, a: Vec): Vec => ({ x: a.x - de.x, y: a.y - de.y });

/** Avenue habituelle : les sièges pairs vont vers leur voisin suivant, les impairs vers le précédent,
    pour que chaque quartier ait un héros adverse en face. */
const routeHabituelle = (siege: Siege): number => (siege % 2 === 0 ? 0 : NB_ROUTES - 1);

/** Avenue suivie par le héros de l'IA : celle qui mène au meneur quand les IA se liguent contre lui,
    sinon l'habituelle. */
function routeDe(etat: Etat, siege: Siege): number {
  const habituelle = routeHabituelle(siege);
  const cible = reglageDifficulte(etat).ligue ? meneur(etat) : null;
  if (cible === null || cible === siege) return habituelle;
  const vivants = siegesVivants(etat);
  for (let r = 0; r < NB_ROUTES; r++) if (cibleDeRoute(siege, r, vivants) === cible) return r;
  return habituelle;
}

/** La recrue alliée la plus avancée sur son avenue, sinon sa tour extérieure. */
function front(etat: Etat, siege: Siege): Vec {
  const route = routeDe(etat, siege);
  const maison = positionQg(siege);
  let meilleur: Vec | null = null;
  for (const u of etat.unites)
    if (
      u.camp === siege &&
      u.route === route &&
      (!meilleur || distance(u.pos, maison) > distance(meilleur, maison))
    )
      meilleur = u.pos;
  return meilleur ?? pointSurRoute(siege, route, 46);
}

/** Un colis ou un camp occupé pas trop loin (chaque sorte de camp à partir d'un certain niveau). */
function detour(etat: Etat, h: Heros): Vec | null {
  const colis = etat.coffres.find((c) => distance(c.pos, h.pos) < DETOUR);
  if (colis) return colis.pos;
  if (h.pv < h.pvMax * 0.7) return null;
  const camp = etat.camps.find(
    (c) => c.retour === 0 && h.niveau >= NIVEAU_CAMP[c.sorte] && distance(c.pos, h.pos) < DETOUR,
  );
  return camp ? camp.pos : null;
}

function porteeCapacite(h: Heros, numero: number): number {
  const c = capaciteDe(h, numero);
  if (c.genre === 'projectile') return c.portee * 0.7;
  if (c.genre === 'ruee') return c.distance;
  if (c.genre === 'soin') return 0;
  return c.rayon;
}

const marche = (h: Heros, but: Vec): Commande => {
  const pas = prochainPas(h.pos, but);
  const d = vers(h.pos, pas);
  return { type: 'deplace', siege: h.siege, ...(Math.hypot(d.x, d.y) < 0.8 ? { x: 0, y: 0 } : d) };
};

function combat(etat: Etat, h: Heros): Commande[] | null {
  const ennemi = plusProche(etat, h.siege, h.pos, AGRESSIVITE, false);
  if (!ennemi) return null;
  const ecart = distance(h.pos, ennemi.pos) - ennemi.rayon;
  const commandes: Commande[] = [];
  for (const numero of [0, 1, 2] as const) {
    if (numero === 2 && h.niveau < HEROS.niveauUltime) continue;
    const c = capaciteDe(h, numero);
    const utile = c.genre === 'soin' ? h.pv < h.pvMax * 0.6 : ecart <= porteeCapacite(h, numero);
    if (h.recharges[numero] === 0 && utile) commandes.push({ type: 'capacite', siege: h.siege, numero });
  }
  // un héros à distance s'arrête à portée de tir, un héros de mêlée va au contact
  const garde = Math.max(1.5, familleDe(h.perso).portee * 0.8);
  commandes.push(ecart > garde ? marche(h, ennemi.pos) : { type: 'deplace', siege: h.siege, x: 0, y: 0 });
  return commandes;
}

/** La fontaine qui coule la plus proche, si elle est moins loin que la base. */
function fontaineProche(etat: Etat, h: Heros): Vec | null {
  let mieux: Vec | null = null;
  let ecart = distance(h.pos, positionQg(h.siege));
  for (const f of etat.fontaines) {
    const d = distance(h.pos, f.pos);
    if (f.retour <= 0 && d < ecart) [mieux, ecart] = [f.pos, d];
  }
  return mieux;
}

/** Ce que fait le héros de l'IA ; `travaux` : il a de quoi bâtir et doit repasser par sa base. */
export function decisionHeros(etat: Etat, h: Heros, travaux = false): Commande[] {
  if (h.reapparition > 0) return [];
  const source = fontaineProche(etat, h);
  if (h.pv < h.pvMax * REPLI) return [marche(h, source ?? devantQg(h.siege))];
  // déjà au bord de l'eau : il finit de se soigner
  if (source && h.pv < h.pvMax * REPRISE && distance(h.pos, source) < FONTAINES.rayon)
    return [{ type: 'deplace', siege: h.siege, x: 0, y: 0 }];
  const bagarre = combat(etat, h);
  if (bagarre) return bagarre;
  if (travaux) return [marche(h, devantQg(h.siege))];
  const neutre = detour(etat, h);
  if (neutre) {
    const proche = plusProche(etat, h.siege, h.pos, familleDe(h.perso).portee + 3);
    if (proche && proche.camp === -1)
      return [{ type: 'deplace', siege: h.siege, ...vers(h.pos, proche.pos) }];
    return [marche(h, neutre)];
  }
  return [marche(h, front(etat, h.siege))];
}
