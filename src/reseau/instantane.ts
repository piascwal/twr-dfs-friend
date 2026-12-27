/* Instantané de la partie envoyé par l'hôte (une dizaine de fois par seconde) : compacté à l'envoi,
   entièrement revalidé à la réception, champ par champ, avec des bornes (voir champs.ts). */
import { CAMPS_SORTES } from '../donnees/creatures';
import { DIFFICULTES, PROGRESSION, RUINES } from '../donnees/reglages';
import { CAMPS, LIEUX_BOSS, NB_EMPLACEMENTS } from '../simulation/carte';
import { LIEUX_FONTAINES, SCENES_MASCOTTE } from '../simulation/lieux';
import { BATIMENTS } from '../donnees/batiments';
import { RECHERCHES } from '../donnees/progression';
import type {
  Annonce,
  Antenne,
  Batiment,
  CampNeutre,
  Coffre,
  Eclat,
  Etat,
  Fontaine,
  GenreUnite,
  Heros,
  Joueur,
  Mascotte,
  Plante,
  Projectile,
  Revele,
  SortePlante,
  Son,
  SorteCamp,
  TypeBatiment,
  Unite,
} from '../simulation/types';
import { b, camp, effets, liste, n, o, parmi, s, siege, siegeOuNul, vec } from './champs';

const SONS: readonly Son[] = [
  'coup',
  'tir',
  'capacite',
  'construction',
  'effondrement',
  'vague',
  'chute',
  'niveau',
  'coffre',
];
const TYPES = Object.keys(BATIMENTS) as TypeBatiment[];
const GENRES: readonly GenreUnite[] = [
  'melee',
  'distance',
  'super',
  'loup',
  'araignee',
  'dragonnet',
  'chef',
  'boss',
  'mascotte',
];
const ECLATS: readonly Eclat['genre'][] = [
  'impact',
  'explosion',
  'soin',
  'niveau',
  'onde',
  'poussiere',
  'chantier',
  'effondrement',
  'ko',
  'thunes',
  'apparition',
  'mascotte',
  'plante',
  'souffle',
];

const arrondi = (_cle: string, v: unknown): unknown =>
  typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;

/** Arrondit les nombres à 2 décimales et retire ce qui ne sert pas à l'écran (chemins des recrues). */
export function compacte(etat: Etat, sons: Son[], annonces: Annonce[]): string {
  const leger = {
    ...etat,
    sons,
    annonces,
    unites: etat.unites.map((u) => ({ ...u, chemin: [] })),
    // la destination suffit à l'affichage
    heros: etat.heros.map((h) => ({ ...h, chemin: h.chemin.slice(-1) })),
  };
  return JSON.stringify({ t: 'etat', e: leger }, arrondi);
}

function joueur(v: unknown): Joueur {
  const x = o(v);
  const st = o(x.stock);
  return {
    siege: siege(x.siege),
    nom: s(x.nom, 14),
    heros: s(x.heros, 20),
    ia: b(x.ia),
    stock: { materiaux: n(st.materiaux, 0), argent: n(st.argent, 0), reputation: n(st.reputation, 0) },
    vivant: b(x.vivant),
    age: n(x.age, 1, 4),
    recherches: liste(x.recherches, (y) => n(y, -1, 1), RECHERCHES.length),
    bonusCamp: n(x.bonusCamp, 0, 600),
    bonusBoss: n(x.bonusBoss, 0, 600),
    mascottes: liste(x.mascottes, (y) => n(y, 0, 99), 3),
    superRoutes: liste(x.superRoutes, b, 3),
    entrainement: n(x.entrainement, 0, 999),
    niveau: n(x.niveau, 1, PROGRESSION.niveauMax),
    xp: n(x.xp, 0),
    points: n(x.points, 0, PROGRESSION.niveauMax),
    pointsQg: n(x.pointsQg, 0, PROGRESSION.pointsParAge),
    deblaiement: liste(x.deblaiement, (y) => n(y, 0, RUINES.deblaiement), NB_EMPLACEMENTS),
    tours: n(x.tours, 0, 99),
    abattus: n(x.abattus, 0, 9999),
    degats: n(x.degats, 0),
    detruits: n(x.detruits, 0, 999),
    gagne: n(x.gagne, 0),
  };
}

function batiment(v: unknown): Batiment {
  const x = o(v);
  return {
    id: n(x.id, 0),
    siege: siege(x.siege),
    type: parmi(x.type, TYPES),
    niveau: n(x.niveau, 1, 5),
    emplacement: n(x.emplacement, -1, 16),
    pos: vec(x.pos),
    pv: n(x.pv),
    pvMax: n(x.pvMax, 1),
    recharge: 0,
    route: n(x.route, -1, 2),
    rang: n(x.rang, -1, 1),
    dernierCoup: camp(x.dernierCoup),
  };
}

function unite(v: unknown): Unite {
  const x = o(v);
  return {
    id: n(x.id, 0),
    camp: camp(x.camp),
    genre: parmi(x.genre, GENRES),
    route: n(x.route, -1, 2),
    pos: vec(x.pos),
    pv: n(x.pv),
    pvMax: n(x.pvMax, 1),
    degats: 0,
    portee: 0,
    vitesse: 0,
    chemin: [],
    origine: vec(x.origine),
    campNeutre: n(x.campNeutre, -1),
    cible: null,
    recharge: 0,
    frappe: n(x.frappe, 0, 5),
    effets: effets(x.effets),
    gauche: b(x.gauche),
    dernierCoup: -1,
  };
}

function heros(v: unknown): Heros {
  const x = o(v);
  const r = liste(x.recharges, (y) => n(y, 0, 600), 3);
  return {
    id: n(x.id, 0),
    siege: siege(x.siege),
    perso: s(x.perso, 20),
    pos: vec(x.pos),
    pv: n(x.pv),
    pvMax: n(x.pvMax, 1),
    direction: vec(x.direction),
    regard: vec(x.regard),
    recharge: 0,
    recharges: [r[0] ?? 0, r[1] ?? 0, r[2] ?? 0],
    pose: x.pose === null ? null : s(x.pose, 30),
    dureePose: n(x.dureePose, 0, 10),
    reapparition: n(x.reapparition, 0, 600),
    effets: effets(x.effets),
    niveau: n(x.niveau, 1, 12),
    talents: liste(x.talents, (y) => n(y, -1, 1), 5),
    objets: liste(x.objets, (y) => s(y, 20), 3),
    dernierCoup: -1,
    cible: x.cible === null || x.cible === undefined ? null : n(x.cible, 0),
    rentre: x.rentre === true,
    chemin: liste(x.chemin, vec, 1),
    recalcul: 0,
  };
}

function projectile(v: unknown): Projectile {
  const x = o(v);
  return {
    id: n(x.id, 0),
    camp: camp(x.camp),
    pos: vec(x.pos),
    vitesse: { x: n(o(x.vitesse).x, -100, 100), y: n(o(x.vitesse).y, -100, 100) },
    reste: 0,
    degats: 0,
    rayon: n(x.rayon, 0, 10),
    perforant: false,
    etourdit: 0,
    image: x.image === null ? null : s(x.image, 30),
    couleur: s(x.couleur, 10),
    touches: [],
    cible: null,
    contreBatiments: 1,
  };
}

const eclat = (v: unknown): Eclat => {
  const x = o(v);
  const e: Eclat = {
    genre: parmi(x.genre, ECLATS),
    pos: vec(x.pos),
    rayon: n(x.rayon, 0, 20),
    couleur: s(x.couleur, 10),
    duree: n(x.duree, 0, 5),
    dureeMax: n(x.dureeMax, 0.01, 5),
  };
  if (x.depart !== undefined) e.depart = vec(x.depart);
  if (x.suit !== undefined) e.suit = n(x.suit, 0);
  if (x.attaque !== undefined) {
    const a = o(x.attaque);
    e.attaque = { heros: s(a.heros, 20), ligne: Math.round(n(a.ligne, 0, 3)), de: Math.round(n(a.de, 0, 3)) };
  }
  return e;
};

const SORTES_CAMPS = Object.keys(CAMPS_SORTES) as SorteCamp[];
const campNeutre = (v: unknown): CampNeutre => {
  const x = o(v);
  return {
    id: n(x.id, 0),
    pos: vec(x.pos),
    sorte: parmi(x.sorte, SORTES_CAMPS),
    bonus: parmi(x.bonus, ['aucun', 'force', 'vitesse'] as const),
    retour: n(x.retour, 0, 999),
  };
};
const coffre = (v: unknown): Coffre => ({ id: n(o(v).id, 0), pos: vec(o(v).pos) });
const antenne = (v: unknown): Antenne => {
  const x = o(v);
  return {
    id: n(x.id, 0),
    pos: vec(x.pos),
    proprio: siegeOuNul(x.proprio),
    capture: n(x.capture, 0, 1),
    preneur: siegeOuNul(x.preneur),
  };
};
const SORTES_PLANTES: readonly SortePlante[] = ['soin', 'phare', 'petard'];
const plante = (v: unknown): Plante => {
  const x = o(v);
  return {
    id: n(x.id, 0),
    pos: vec(x.pos),
    sorte: parmi(x.sorte, SORTES_PLANTES),
    repousse: n(x.repousse, 0, 999),
  };
};
const fontaine = (v: unknown): Fontaine => {
  const x = o(v);
  return { id: n(x.id, 0), pos: vec(x.pos), eau: n(x.eau, 0, 1), retour: n(x.retour, 0, 999) };
};
const revele = (v: unknown): Revele => {
  const x = o(v);
  return { siege: siege(x.siege), pos: vec(x.pos), duree: n(x.duree, 0, 60) };
};
const mascotte = (v: unknown): Mascotte => ({
  sorte: n(o(v).sorte, 0, 2),
  scene: Math.round(n(o(v).scene, 0, SCENES_MASCOTTE.length - 1)),
  retour: n(o(v).retour, 0, 9999),
});
const annonce = (v: unknown): Annonce => ({ texte: s(o(v).texte, 80), pour: siegeOuNul(o(v).pour) });

/** L'état reçu, reconstruit avec seulement des champs connus et bornés, ou null s'il est invalide. */
export function valideInstantane(v: unknown): Etat | null {
  try {
    const x = o(v);
    return {
      temps: n(x.temps, 0),
      prochainId: 0,
      graine: 0,
      vague: n(x.vague, 0, 600),
      coffre: n(x.coffre, 0, 999),
      boss: n(x.boss, 0, 9999),
      joueurs: liste(x.joueurs, joueur, 4),
      batiments: liste(x.batiments, batiment),
      unites: liste(x.unites, unite),
      heros: liste(x.heros, heros, 4),
      projectiles: liste(x.projectiles, projectile),
      eclats: liste(x.eclats, eclat),
      camps: liste(x.camps, campNeutre, CAMPS.length),
      coffres: liste(x.coffres, coffre, 8),
      antennes: liste(x.antennes, antenne, 8),
      mascotte: mascotte(x.mascotte),
      plantes: liste(x.plantes, plante, 16),
      fontaines: liste(x.fontaines, fontaine, LIEUX_FONTAINES.length),
      reveles: liste(x.reveles, revele, 16),
      gagnant: siegeOuNul(x.gagnant),
      lieuBoss: Math.round(n(x.lieuBoss, 0, LIEUX_BOSS.length - 1)),
      difficulte: Math.round(n(x.difficulte, 0, DIFFICULTES.length - 1)),
      sons: liste(x.sons, (y) => (SONS.includes(y as Son) ? (y as Son) : 'coup')),
      annonces: liste(x.annonces, annonce, 20),
    };
  } catch {
    return null;
  }
}
