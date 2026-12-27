/* Intelligence artificielle du quartier : chaque IA a un profil (économie, attaque ou défense) qui
   oriente ses constructions, ses recherches et ses points de niveau (héros ou QG) ; son héros est mené par ia-heros.ts.
   Elle ne triche pas : elle produit les mêmes commandes qu'un joueur. */
import { BATIMENTS, coutAmelioration, niveauMaxPourAge } from '../donnees/batiments';
import { CHOIX_PAR_PALIER, PALIERS_TALENTS, RECHERCHES, coutEntrainement } from '../donnees/progression';
import { NB_EMPLACEMENTS } from './carte';
import { coutDeRecherche, coutReel, emplacementDispo, heroALaBase, peutPayer } from './economie';
import { herosDe, joueurDe } from './etat';
import { decisionHeros } from './ia-heros';
import { voieOuverte } from './progression';
import type { Commande, Etat, Joueur, Siege, TypeBatiment, VoiePoint } from './types';

type Profil = 'economie' | 'attaque' | 'defense';
const PROFILS: readonly Profil[] = ['attaque', 'economie', 'defense'];
/** Profil de l'IA de ce siège, tiré de la graine : il change d'une partie à l'autre. */
const profilDe = (etat: Etat, siege: Siege): Profil =>
  PROFILS[(siege + etat.graine) % PROFILS.length] ?? 'attaque';

const PLANS: Record<Profil, readonly TypeBatiment[]> = {
  economie: [
    'atelier',
    'commerce',
    'atelier',
    'caserne',
    'commerce',
    'laboratoire',
    'stand-de-tir',
    'monument',
    'tour-de-garde',
  ],
  attaque: [
    'atelier',
    'caserne',
    'commerce',
    'stand-de-tir',
    'laboratoire',
    'atelier',
    'caserne',
    'monument',
    'commerce',
  ],
  defense: [
    'atelier',
    'commerce',
    'tour-de-garde',
    'caserne',
    'laboratoire',
    'tour-de-garde',
    'stand-de-tir',
    'monument',
    'atelier',
  ],
};

/** Nombre de bâtiments à avoir avant de viser l'âge suivant. */
const BATIMENTS_AVANT_AGE = [0, 4, 6, 8];

function emplacementLibre(etat: Etat, siege: Siege): number {
  for (let i = 0; i < NB_EMPLACEMENTS; i++) if (emplacementDispo(etat, siege, i)) return i;
  return -1;
}

const peut = (etat: Etat, j: Joueur, cout: Parameters<typeof coutReel>[2]): boolean =>
  peutPayer(j, coutReel(etat, j.siege, cout));

/** Le bâtiment que l'IA veut ensuite, s'il lui reste une place et que son âge le permet. */
function prochainBatiment(etat: Etat, j: Joueur, nb: number): Commande | null {
  const plan = PLANS[profilDe(etat, j.siege)];
  const batiment = plan.find((t, i) => i >= nb && j.age >= BATIMENTS[t].age);
  const emplacement = emplacementLibre(etat, j.siege);
  if (!batiment || emplacement < 0) return null;
  return { type: 'construit', siege: j.siege, emplacement, batiment };
}

/** Point de niveau : vers le QG une fois le quartier assez rempli pour l'âge suivant (le profil attaque
    garde d'abord son héros en avance), sinon sur le héros. */
function point(etat: Etat, j: Joueur, nb: number): Commande | null {
  if (j.points <= 0) return null;
  const h = herosDe(etat, j.siege);
  const qgPret = nb >= (BATIMENTS_AVANT_AGE[j.age] ?? 99) && voieOuverte(etat, j.siege, 'qg');
  const herosDevant = profilDe(etat, j.siege) !== 'attaque' || (h?.niveau ?? 0) >= j.age * 3;
  const voulue: VoiePoint = qgPret && herosDevant ? 'qg' : 'heros';
  const autre: VoiePoint = voulue === 'qg' ? 'heros' : 'qg';
  const voie = voieOuverte(etat, j.siege, voulue) ? voulue : autre;
  return voieOuverte(etat, j.siege, voie) ? { type: 'point', siege: j.siege, voie } : null;
}

function rechercheIA(etat: Etat, j: Joueur): Commande | null {
  const profil = profilDe(etat, j.siege);
  const domaine = profil === 'economie' ? 'Économie' : profil === 'attaque' ? 'Attaque' : 'Défense';
  const paires = RECHERCHES.map((p, i) => ({ p, i }))
    .filter(({ p, i }) => p.age <= j.age && j.recherches[i] === -1)
    .sort((a, b) => Number(b.p.domaine === domaine) - Number(a.p.domaine === domaine));
  const choisie = paires[0];
  if (!choisie) return null;
  const cout = coutDeRecherche(etat, j.siege, choisie.i);
  if (!cout || !peutPayer(j, cout)) return null;
  return { type: 'recherche', siege: j.siege, paire: choisie.i, choix: (j.siege + choisie.i) % 2 };
}

function amelioration(etat: Etat, j: Joueur): Commande | null {
  const max = niveauMaxPourAge(j.age);
  const cible = etat.batiments
    .filter((b) => b.siege === j.siege && b.emplacement >= 0 && b.niveau < max)
    .sort((a, b) => a.niveau - b.niveau)[0];
  if (!cible || !peut(etat, j, coutAmelioration(cible.type, cible.niveau))) return null;
  return { type: 'ameliore', siege: j.siege, emplacement: cible.emplacement };
}

const nbBatiments = (etat: Etat, j: Joueur): number =>
  etat.batiments.filter((b) => b.siege === j.siege && b.emplacement >= 0).length;

/** Ce que l'IA peut lancer de n'importe où, si elle en a les moyens. */
const gestion = (etat: Etat, j: Joueur): Commande | null =>
  rechercheIA(etat, j) ?? amelioration(etat, j) ?? entrainement(etat, j);

/** Le surplus part dans l'entraînement des recrues (une fois le quartier bien lancé). */
function entrainement(etat: Etat, j: Joueur): Commande | null {
  if (j.age < 2 || !peut(etat, j, coutEntrainement(j.entrainement))) return null;
  return { type: 'entraine', siege: j.siege };
}

function talent(etat: Etat, siege: Siege): Commande | null {
  const h = herosDe(etat, siege);
  const palier = h?.talents.indexOf(-1) ?? -1;
  if (!h || palier < 0) return null;
  return {
    type: 'talent',
    siege,
    palier,
    choix: (siege + (PALIERS_TALENTS[palier] ?? 0)) % CHOIX_PAR_PALIER,
  };
}

/** Réserve à partir de laquelle un aller-retour à la base vaut le coup (elle monte avec l'âge). */
const RESERVE_RETOUR = 260;
/** Au-delà, l'IA améliore ce qu'elle a même s'il lui reste à bâtir. */
const SURPLUS = 420;
const assezRiche = (j: Joueur): boolean => j.stock.materiaux + j.stock.argent >= RESERVE_RETOUR * j.age;

/** Commandes de l'IA qui tient ce siège pour ce pas. */
export function decideIA(etat: Etat, siege: Siege): Commande[] {
  const j = joueurDe(etat, siege);
  const h = herosDe(etat, siege);
  if (!j?.vivant) return [];
  const chantier = prochainBatiment(etat, j, nbBatiments(etat, j));
  const base = heroALaBase(etat, siege);
  const pret = chantier?.type === 'construit' && peut(etat, j, BATIMENTS[chantier.batiment].cout);
  const commandes = h ? decisionHeros(etat, h, pret && !base && assezRiche(j)) : [];
  if (chantier && pret && base) commandes.push(chantier);
  // tant qu'il reste à bâtir, l'argent est mis de côté, sauf le surplus
  const autre = !chantier || j.stock.materiaux + j.stock.argent > SURPLUS * j.age ? gestion(etat, j) : null;
  if (autre) commandes.push(autre);
  const p = point(etat, j, nbBatiments(etat, j));
  if (p) commandes.push(p);
  const t = talent(etat, siege);
  if (t) commandes.push(t);
  return commandes;
}
