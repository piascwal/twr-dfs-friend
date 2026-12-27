/* Ce qui tombe : primes et XP pour celui qui a porté le dernier coup, bonus des camps et du boss,
   super-recrues après une tour intérieure, élimination d'un joueur dont le QG tombe. */
import { CAMPS_SORTES } from '../donnees/creatures';
import { COULEURS } from '../donnees/equipes';
import { EFFETS, PRIMES, NEUTRES, HEROS, PROGRESSION, RUINES, TOURS } from '../donnees/reglages';
import { bonusDe } from './bonus';
import { cibleDeRoute, distance, NB_ROUTES, positionQg } from './carte';
import { eclat, prendPose } from './combat';
import { annonce, joueurDe, siegesVivants } from './etat';
import { mascotteTombee } from './mascottes';
import { gagneXp, statsHeros } from './progression';
import type { Batiment, Camp, Etat, Siege, Stock, Unite, Vec } from './types';

export type Prime = Partial<Stock> & { xp?: number };

/** Donne une prime au joueur `camp` (et l'XP à son héros s'il est assez près de `pos`). */
export function recompense(etat: Etat, camp: Camp, prime: Prime, pos: Vec): void {
  if (camp === -1) return;
  const j = joueurDe(etat, camp);
  if (!j || !j.vivant) return;
  const rep = 1 + bonusDe(etat, camp).reputation;
  j.stock.argent += prime.argent ?? 0;
  if ((prime.argent ?? 0) >= EFFETS.piecesMin) eclat(etat, 'thunes', pos, 1.2, '#ffd23d', 0.8);
  j.stock.materiaux += prime.materiaux ?? 0;
  j.stock.reputation += (prime.reputation ?? 0) * rep;
  j.gagne += (prime.argent ?? 0) + (prime.materiaux ?? 0) + (prime.reputation ?? 0) * rep;
  // toute l'XP si le héros est tout près, une part sinon : le quartier progresse aussi sans lui
  const h = etat.heros.find((x) => x.siege === camp && x.reapparition <= 0);
  const pres = !!h && distance(h.pos, pos) < HEROS.rayonXp;
  if (prime.xp) gagneXp(etat, camp, prime.xp * (pres ? 1 : PROGRESSION.partLoin));
}

function uniteTombee(etat: Etat, u: Unite): void {
  eclat(etat, 'impact', u.pos, u.genre === 'boss' ? 4 : 1, '#ffffff');
  if (u.genre === 'mascotte') return mascotteTombee(etat, u);
  if (u.genre === 'boss') {
    recompense(etat, u.dernierCoup, PRIMES.boss, u.pos);
    const j = u.dernierCoup === -1 ? undefined : joueurDe(etat, u.dernierCoup);
    if (j) {
      j.bonusBoss = NEUTRES.dureeBonusBoss;
      annonce(etat, `${j.nom} a terrassé le grand dragon !`);
    }
    etat.boss = NEUTRES.retourBoss;
    return;
  }
  if (u.genre === 'melee' || u.genre === 'distance' || u.genre === 'super')
    return recompense(etat, u.dernierCoup, PRIMES.recrue, u.pos);
  recompense(etat, u.dernierCoup, PRIMES[u.genre], u.pos);
  campLibere(etat, u);
}

function campLibere(etat: Etat, u: Unite): void {
  const camp = etat.camps.find((c) => c.id === u.campNeutre);
  const restants = etat.unites.some((x) => x.campNeutre === u.campNeutre && x.pv > 0);
  if (!camp || restants) return;
  camp.retour = CAMPS_SORTES[camp.sorte].retour;
  const j = u.dernierCoup === -1 ? undefined : joueurDe(etat, u.dernierCoup);
  if (j && camp.bonus !== 'aucun') {
    j.bonusCamp = NEUTRES.dureeBonusCamp;
    annonce(
      etat,
      camp.bonus === 'force'
        ? 'Rage de la tanière : +25 % de dégâts'
        : 'Souffle de la tanière : +25 % de vitesse',
      j.siege,
    );
  }
}

function batimentTombe(etat: Etat, b: Batiment): void {
  eclat(etat, 'effondrement', b.pos, b.type === 'qg' ? 6 : 3, '#ffb347', 1.2);
  etat.sons.push('effondrement');
  const tueur = b.dernierCoup;
  if (b.type === 'tour') {
    const prime = 1 + (tueur === -1 ? 0 : bonusDe(etat, tueur).primeTours);
    recompense(etat, tueur, { ...PRIMES.tour, argent: PRIMES.tour.argent * prime }, b.pos);
    const j = tueur === -1 ? undefined : joueurDe(etat, tueur);
    if (j) j.tours++;
    if (j && b.rang === TOURS.distances.length - 1) superRecrues(etat, j.siege, b.siege);
  } else recompense(etat, tueur, PRIMES.batiment, b.pos);
  const casseur = tueur === -1 ? undefined : joueurDe(etat, tueur);
  if (casseur) casseur.detruits++;
  const proprio = joueurDe(etat, b.siege);
  if (proprio && b.emplacement >= 0) proprio.deblaiement[b.emplacement] = RUINES.deblaiement;
  if (b.type === 'qg') elimine(etat, b.siege, tueur);
}

/** Après la tour intérieure d'un adversaire, les avenues qui mènent à lui envoient des super-recrues. */
function superRecrues(etat: Etat, siege: Siege, victime: Siege): void {
  const j = joueurDe(etat, siege);
  if (!j) return;
  const vivants = siegesVivants(etat);
  for (let r = 0; r < NB_ROUTES; r++)
    if (cibleDeRoute(siege, r, vivants) === victime) j.superRoutes[r] = true;
  annonce(etat, 'Les colosses marchent avec toi !', siege);
}

function elimine(etat: Etat, siege: Siege, tueur: Camp): void {
  const joueur = joueurDe(etat, siege);
  if (joueur) joueur.vivant = false;
  // le QG saute : grosse explosion que la caméra de fin de partie vient montrer
  const qg = positionQg(siege);
  eclat(etat, 'explosion', qg, 8, COULEURS[siege], 2.4);
  eclat(etat, 'onde', qg, 14, COULEURS[siege], 1.6);
  for (const b of etat.batiments)
    if (b.siege === siege && b.pv > 0) eclat(etat, 'explosion', b.pos, 3, COULEURS[siege], 0.8);
  etat.batiments = etat.batiments.filter((b) => b.siege !== siege);
  etat.unites = etat.unites.filter((u) => u.camp !== siege);
  etat.heros = etat.heros.filter((h) => h.siege !== siege);
  const nomTueur = tueur === -1 ? '' : joueurDe(etat, tueur)?.nom;
  annonce(
    etat,
    nomTueur ? `${joueur?.nom ?? ''} est éliminé par ${nomTueur}` : `${joueur?.nom ?? ''} est éliminé`,
  );
}

/** Retire les unités et bâtiments tombés, met les héros à terre, élimine les joueurs sans QG. */
export function retireLesMorts(etat: Etat): void {
  for (const u of etat.unites) if (u.pv <= 0) uniteTombee(etat, u);
  etat.unites = etat.unites.filter((u) => u.pv > 0);
  for (const h of etat.heros) {
    if (h.pv > 0 || h.reapparition > 0) continue;
    h.reapparition = statsHeros(etat, h).reapparition;
    prendPose(h, 'ko', HEROS.dureeKo);
    eclat(etat, 'ko', h.pos, 1, '#ffd23d', 1.5);
    etat.sons.push('chute');
    recompense(etat, h.dernierCoup, { ...PRIMES.heros, xp: PRIMES.heros.xp + 20 * h.niveau }, h.pos);
    const j = h.dernierCoup === -1 ? undefined : joueurDe(etat, h.dernierCoup);
    if (j) j.abattus++;
  }
  const tombes = etat.batiments.filter((b) => b.pv <= 0);
  etat.batiments = etat.batiments.filter((b) => b.pv > 0);
  for (const b of tombes) batimentTombe(etat, b);
}
