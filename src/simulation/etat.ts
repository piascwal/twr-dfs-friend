/* Création d'une partie et petits accès à l'état partagés par les systèmes. */
import { CAMPS_SORTES, ENDURCISSEMENT } from '../donnees/creatures';
import { familleDe } from '../donnees/heros';
import { pvAuNiveau } from '../donnees/batiments';
import { RECHERCHES } from '../donnees/progression';
import {
  DIFFICULTE_NORMALE,
  HEROS,
  MASCOTTES,
  NEUTRES,
  RECRUES,
  STOCK_DEPART,
  TOURS,
  VAGUES,
} from '../donnees/reglages';
import {
  ANTENNES,
  CAMPS,
  NB_EMPLACEMENTS,
  NB_ROUTES,
  positionQg,
  positionTour,
  positionsEmplacements,
} from './carte';
import { LIEUX_FONTAINES, LIEUX_PLANTES } from './lieux';
import { devantQg } from './marche';
import type {
  Batiment,
  Camp,
  CampNeutre,
  Effets,
  Etat,
  GenreUnite,
  Heros,
  Joueur,
  Siege,
  TypeBatiment,
  Unite,
  Vec,
} from './types';

export interface JoueurPartie {
  siege: Siege;
  nom: string;
  heros: string;
  ia: boolean;
}

/** Distance des créatures au centre de leur camp. */
const ECART_BANDE = 2;

export const sansEffets = (): Effets => ({ etourdi: 0, ralenti: 0 });

export const nouvelId = (etat: Etat): number => etat.prochainId++;

export function creeBatiment(
  etat: Etat,
  siege: Siege,
  type: TypeBatiment,
  emplacement: number,
  pos: Vec,
): Batiment {
  const pv = pvAuNiveau(type, 1);
  const b: Batiment = {
    id: nouvelId(etat),
    siege,
    type,
    niveau: 1,
    emplacement,
    pos,
    pv,
    pvMax: pv,
    recharge: 0,
    route: -1,
    rang: -1,
    dernierCoup: siege,
  };
  etat.batiments.push(b);
  return b;
}

function creeTours(etat: Etat, siege: Siege): void {
  for (let route = 0; route < NB_ROUTES; route++)
    for (let rang = 0; rang < TOURS.distances.length; rang++) {
      const b = creeBatiment(etat, siege, 'tour', -1, positionTour(siege, route, rang));
      b.pv = b.pvMax = TOURS.pv[rang] ?? 1500;
      b.route = route;
      b.rang = rang;
    }
}

function creeHeros(etat: Etat, j: JoueurPartie): Heros {
  return {
    id: nouvelId(etat),
    siege: j.siege,
    perso: j.heros,
    pos: devantQg(j.siege),
    pv: Math.round(HEROS.pvMax * familleDe(j.heros).pv),
    pvMax: Math.round(HEROS.pvMax * familleDe(j.heros).pv),
    direction: { x: 0, y: 0 },
    regard: { x: 1, y: 1 },
    recharge: 0,
    recharges: [0, 0, 0],
    pose: null,
    dureePose: 0,
    reapparition: 0,
    effets: sansEffets(),
    niveau: 1,
    talents: [],
    objets: [],
    dernierCoup: j.siege,
    cible: null,
    rentre: false,
    chemin: [],
    recalcul: 0,
  };
}

/** Une unité (recrue ou neutre) avec les stats de base de son genre. */
export function creeUnite(etat: Etat, camp: Camp, genre: GenreUnite, pos: Vec): Unite {
  const s = RECRUES[genre];
  return {
    id: nouvelId(etat),
    camp,
    genre,
    route: -1,
    pos: { ...pos },
    pv: s.pv,
    pvMax: s.pv,
    degats: s.degats,
    portee: s.portee,
    vitesse: s.vitesse,
    chemin: [],
    origine: { ...pos },
    campNeutre: -1,
    cible: null,
    recharge: 0,
    frappe: 0,
    effets: sansEffets(),
    gauche: false,
    dernierCoup: camp,
  };
}

/** La bande d'un camp neutre, autour de son centre : plus coriace à mesure que la partie avance. */
export function peupleCamp(etat: Etat, camp: CampNeutre): void {
  const { bande } = CAMPS_SORTES[camp.sorte];
  const force = 1 + (ENDURCISSEMENT * etat.temps) / 60;
  bande.forEach((genre, i) => {
    const seul = bande.filter((g) => g === genre).length === 1;
    const angle = (i / bande.length) * Math.PI * 2;
    const r = seul ? 0 : ECART_BANDE;
    const u = creeUnite(etat, -1, genre, {
      x: camp.pos.x + Math.cos(angle) * r,
      y: camp.pos.y + Math.sin(angle) * r,
    });
    u.pv = u.pvMax = Math.round(u.pvMax * force);
    u.degats *= force;
    u.campNeutre = camp.id;
    etat.unites.push(u);
  });
}

function etatVide(graine: number): Etat {
  return {
    temps: 0,
    prochainId: 1,
    graine,
    vague: VAGUES.premiere,
    coffre: NEUTRES.premierCoffre,
    boss: NEUTRES.apparitionBoss,
    joueurs: [],
    batiments: [],
    unites: [],
    heros: [],
    projectiles: [],
    eclats: [],
    camps: [],
    coffres: [],
    antennes: [],
    mascotte: { sorte: 0, scene: graine % 2, retour: MASCOTTES.premiere },
    plantes: [],
    fontaines: [],
    reveles: [],
    gagnant: null,
    lieuBoss: graine % 3,
    difficulte: DIFFICULTE_NORMALE,
    sons: [],
    annonces: [],
  };
}

/** Un joueur en début de partie. */
function nouveauJoueur(j: JoueurPartie): Joueur {
  return {
    ...j,
    stock: { ...STOCK_DEPART },
    vivant: true,
    age: 1,
    recherches: RECHERCHES.map(() => -1),
    bonusCamp: 0,
    bonusBoss: 0,
    mascottes: [0, 0, 0],
    superRoutes: Array.from({ length: NB_ROUTES }, () => false),
    entrainement: 0,
    deblaiement: Array.from({ length: NB_EMPLACEMENTS }, () => 0),
    niveau: 1,
    xp: 0,
    points: 0,
    pointsQg: 0,
    tours: 0,
    abattus: 0,
    degats: 0,
    detruits: 0,
    gagne: 0,
  };
}

/** Nouvelle partie : un QG, six tours d'avenue et un héros par joueur ; camps et antennes neutres. */
export function creePartie(
  joueurs: readonly JoueurPartie[],
  graine = 1,
  difficulte = DIFFICULTE_NORMALE,
): Etat {
  const etat = etatVide(graine);
  etat.difficulte = difficulte;
  for (const j of joueurs) {
    const joueur = nouveauJoueur(j);
    etat.joueurs.push(joueur);
    creeBatiment(etat, j.siege, 'qg', -1, positionQg(j.siege));
    creeTours(etat, j.siege);
    etat.heros.push(creeHeros(etat, j));
  }
  for (const c of CAMPS) {
    const camp: CampNeutre = {
      id: nouvelId(etat),
      pos: { ...c.pos },
      sorte: c.sorte,
      bonus: c.bonus,
      retour: 0,
    };
    etat.camps.push(camp);
    peupleCamp(etat, camp);
  }
  for (const p of LIEUX_PLANTES)
    etat.plantes.push({ id: nouvelId(etat), pos: { ...p.pos }, sorte: p.sorte, repousse: 0 });
  for (const pos of LIEUX_FONTAINES)
    etat.fontaines.push({ id: nouvelId(etat), pos: { ...pos }, eau: 1, retour: 0 });
  for (const pos of ANTENNES)
    etat.antennes.push({ id: nouvelId(etat), pos: { ...pos }, proprio: null, capture: 0, preneur: null });
  return etat;
}

export const joueurDe = (etat: Etat, siege: Siege): Joueur | undefined =>
  etat.joueurs.find((j) => j.siege === siege);

export const qgDe = (etat: Etat, siege: Siege): Batiment | undefined =>
  etat.batiments.find((b) => b.siege === siege && b.type === 'qg');

export const herosDe = (etat: Etat, siege: Siege): Heros | undefined =>
  etat.heros.find((h) => h.siege === siege);

export const batimentSur = (etat: Etat, siege: Siege, emplacement: number): Batiment | undefined =>
  etat.batiments.find((b) => b.siege === siege && b.emplacement === emplacement);

export const positionEmplacement = (siege: Siege, emplacement: number): Vec | undefined =>
  positionsEmplacements(siege)[emplacement];

export const siegesVivants = (etat: Etat): Siege[] =>
  etat.joueurs.filter((j) => j.vivant).map((j) => j.siege);

export const annonce = (etat: Etat, texte: string, pour: Siege | null = null): void => {
  etat.annonces.push({ texte, pour });
};
