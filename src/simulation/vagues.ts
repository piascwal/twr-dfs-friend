/* Les vagues : toutes les 30 secondes (20 à l'heure de pointe), chaque quartier envoie des recrues sur
   ses trois avenues. Leur nombre dépend des vestiaires et stands de tir ; leur force monte avec le temps. */
import { recruesEnPlus } from '../donnees/batiments';
import { ENTRAINEMENT } from '../donnees/progression';
import { MONTEE, VAGUES } from '../donnees/reglages';
import { bonusJoueur } from './bonus';
import { eclat } from './combat';
import { cheminRoute, cibleDeRoute, distance, NB_ROUTES, positionQg } from './carte';
import { oublieCibles } from './combat';
import { annonce, creeUnite, siegesVivants } from './etat';
import type { Etat, GenreUnite, Joueur, Vec } from './types';

export const heureDePointe = (etat: Etat): boolean => etat.temps >= MONTEE.heureDePointe;
export const finale = (etat: Etat): boolean => etat.temps >= MONTEE.finale;

/** Multiplicateur des dégâts des recrues contre les bâtiments (heure de pointe, puis finale qui monte). */
export function degatsContreBatiments(etat: Etat): number {
  if (!heureDePointe(etat)) return 1;
  if (!finale(etat)) return MONTEE.degatsBatimentsPointe;
  const paliers = 1 + Math.floor((etat.temps - MONTEE.finale) / MONTEE.periodeFinale);
  return MONTEE.degatsBatimentsPointe + MONTEE.gainFinale * paliers;
}

/** Multiplicateur de force des recrues à ce moment de la partie. */
export const montee = (temps: number): number => 1 + MONTEE.gain * Math.floor(temps / MONTEE.periode);

export interface CompositionVague {
  melee: number;
  distance: number;
  super: number;
}

export function compositionVague(etat: Etat, j: Joueur, route: number): CompositionVague {
  const b = bonusJoueur(etat, j);
  let melee = VAGUES.melee + b.recruesEnPlus;
  let tireurs = 0;
  for (const bat of etat.batiments) {
    if (bat.siege !== j.siege) continue;
    if (bat.type === 'caserne') melee += recruesEnPlus(bat.type, bat.niveau);
    if (bat.type === 'stand-de-tir') tireurs += recruesEnPlus(bat.type, bat.niveau);
  }
  if (heureDePointe(etat)) melee++;
  return {
    melee: Math.min(VAGUES.maxMelee, melee),
    distance: Math.min(VAGUES.maxDistance, tireurs),
    super: (j.superRoutes[route] || b.superPartout > 0 ? 1 : 0) + (heureDePointe(etat) ? 1 : 0),
  };
}

function place(depart: Vec, premier: Vec, recul: number): Vec {
  const d = distance(depart, premier) || 1;
  return {
    x: depart.x + ((premier.x - depart.x) / d) * recul,
    y: depart.y + ((premier.y - depart.y) / d) * recul,
  };
}

function envoieSurRoute(etat: Etat, j: Joueur, route: number): void {
  const cible = cibleDeRoute(j.siege, route, siegesVivants(etat));
  if (cible === null) return;
  const c = compositionVague(etat, j, route);
  const genres: GenreUnite[] = [
    ...Array<GenreUnite>(c.super).fill('super'),
    ...Array<GenreUnite>(c.melee).fill('melee'),
    ...Array<GenreUnite>(c.distance).fill('distance'),
  ];
  const b = bonusJoueur(etat, j);
  const f = montee(etat.temps) * (1 + ENTRAINEMENT.gain * j.entrainement);
  const depart = positionQg(j.siege);
  const chemin = cheminRoute(j.siege, route, cible);
  genres.forEach((genre, rang) => {
    const u = creeUnite(etat, j.siege, genre, place(depart, chemin[0] ?? depart, 4 - rang * VAGUES.ecart));
    u.route = route;
    u.chemin = chemin.map((p) => ({ ...p }));
    u.pv = u.pvMax = Math.round(u.pvMax * f * (1 + b.recruesPv));
    u.degats *= f * (1 + b.recruesDegats);
    u.vitesse *= 1 + b.recruesVitesse;
    etat.unites.push(u);
    if (rang === 0) eclat(etat, 'poussiere', u.pos, 1.6, '#ffffff', 0.6);
  });
}

export function envoieVague(etat: Etat): void {
  for (const j of etat.joueurs) {
    if (!j.vivant) continue;
    for (let route = 0; route < NB_ROUTES; route++) envoieSurRoute(etat, j, route);
  }
  oublieCibles(etat);
  etat.sons.push('vague');
}

/** Annonce l'entrée dans l'heure de pointe puis dans la finale. */
function annonceMoments(etat: Etat, dt: number): void {
  const passe = (seuil: number): boolean => etat.temps >= seuil && etat.temps - dt < seuil;
  if (passe(MONTEE.heureDePointe)) annonce(etat, 'L’heure sombre : les troupes déferlent !');
  if (passe(MONTEE.finale)) annonce(etat, 'Dernier assaut : les murs tombent de plus en plus vite !');
}

export function decompteVague(etat: Etat, dt: number): void {
  annonceMoments(etat, dt);
  etat.vague -= dt;
  if (etat.vague > 0) return;
  etat.vague += heureDePointe(etat) ? VAGUES.intervallePointe : VAGUES.intervalle;
  envoieVague(etat);
}
