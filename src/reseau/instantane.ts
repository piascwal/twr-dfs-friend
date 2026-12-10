/* Instantané de la partie envoyé par l'hôte (une dizaine de fois par seconde) : compacté à l'envoi,
   entièrement revalidé à la réception, champ par champ, avec des bornes. */
import { BATIMENTS } from '../donnees/batiments';
import { TAILLE_CARTE } from '../donnees/reglages';
import type {
  Batiment,
  Eclat,
  Etat,
  Fetard,
  Heros,
  Joueur,
  Projectile,
  Siege,
  Son,
  TypeBatiment,
  Vec,
} from '../simulation/types';

const MAX_ELEMENTS = 400;
const SONS: readonly Son[] = ['coup', 'tir', 'capacite', 'construction', 'effondrement', 'vague', 'chute'];
const TYPES = Object.keys(BATIMENTS) as TypeBatiment[];

/** Arrondit les nombres à 2 décimales et retire les chemins des fêtards (inutiles à l'écran). */
export function compacte(etat: Etat, sons: Son[]): string {
  const sansChemin = { ...etat, sons, fetards: etat.fetards.map((f) => ({ ...f, chemin: [] })) };
  return JSON.stringify({ t: 'etat', e: sansChemin }, (_cle, v: unknown) =>
    typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v,
  );
}

type Brut = Record<string, unknown>;

class Invalide extends Error {}

const o = (v: unknown): Brut => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Invalide();
  return v as Brut;
};
const n = (v: unknown, min = -1e6, max = 1e6): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Invalide();
  return Math.min(max, Math.max(min, v));
};
const b = (v: unknown): boolean => v === true;
const s = (v: unknown, max = 40): string => {
  if (typeof v !== 'string' || v.length > max) throw new Invalide();
  return v;
};
const siege = (v: unknown): Siege => {
  if (v !== 0 && v !== 1 && v !== 2 && v !== 3) throw new Invalide();
  return v;
};
const liste = <T>(v: unknown, f: (x: unknown) => T): T[] => {
  if (!Array.isArray(v) || v.length > MAX_ELEMENTS) throw new Invalide();
  return v.map(f);
};
const vec = (v: unknown): Vec => {
  const x = o(v);
  return { x: n(x.x, -10, TAILLE_CARTE + 10), y: n(x.y, -10, TAILLE_CARTE + 10) };
};
const effets = (v: unknown): { etourdi: number; ralenti: number } => {
  const x = o(v);
  return { etourdi: n(x.etourdi, 0, 60), ralenti: n(x.ralenti, 0, 60) };
};
const typeBatiment = (v: unknown): TypeBatiment => {
  if (!TYPES.includes(v as TypeBatiment)) throw new Invalide();
  return v as TypeBatiment;
};

function joueur(v: unknown): Joueur {
  const x = o(v);
  const st = o(x.stock);
  return {
    siege: siege(x.siege),
    nom: s(x.nom, 14),
    heros: s(x.heros, 20),
    ia: b(x.ia),
    stock: { pizza: n(st.pizza, 0), matos: n(st.matos, 0), thune: n(st.thune, 0) },
    posture: x.posture === 'defense' ? 'defense' : 'attaque',
    vivant: b(x.vivant),
    routeSuivante: n(x.routeSuivante, 0, 2),
  };
}

function batiment(v: unknown): Batiment {
  const x = o(v);
  return {
    id: n(x.id, 0),
    siege: siege(x.siege),
    type: typeBatiment(x.type),
    niveau: n(x.niveau, 1, 3),
    emplacement: n(x.emplacement, -1, 16),
    pos: vec(x.pos),
    pv: n(x.pv),
    pvMax: n(x.pvMax, 1),
    recharge: 0,
  };
}

function fetard(v: unknown): Fetard {
  const x = o(v);
  return {
    id: n(x.id, 0),
    siege: siege(x.siege),
    type: 'fetard',
    route: n(x.route, 0, 2),
    pos: vec(x.pos),
    pv: n(x.pv),
    pvMax: n(x.pvMax, 1),
    chemin: [],
    cible: null,
    recharge: 0,
    frappe: n(x.frappe, 0, 5),
    effets: effets(x.effets),
    gauche: b(x.gauche),
  };
}

function heros(v: unknown): Heros {
  const x = o(v);
  const r = liste(x.recharges, (y) => n(y, 0, 600));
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
    recharges: [r[0] ?? 0, r[1] ?? 0],
    pose: x.pose === null ? null : s(x.pose, 30),
    dureePose: n(x.dureePose, 0, 10),
    reapparition: n(x.reapparition, 0, 600),
    effets: effets(x.effets),
    gauche: b(x.gauche),
  };
}

function projectile(v: unknown): Projectile {
  const x = o(v);
  return {
    id: n(x.id, 0),
    siege: siege(x.siege),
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
  };
}

function eclat(v: unknown): Eclat {
  const x = o(v);
  return {
    pos: vec(x.pos),
    rayon: n(x.rayon, 0, 20),
    couleur: s(x.couleur, 10),
    duree: n(x.duree, 0, 5),
    dureeMax: n(x.dureeMax, 0.01, 5),
  };
}

/** L'état reçu, reconstruit avec seulement des champs connus et bornés, ou null s'il est invalide. */
export function valideInstantane(v: unknown): Etat | null {
  try {
    const x = o(v);
    const gagnant = x.gagnant === null ? null : siege(x.gagnant);
    return {
      temps: n(x.temps, 0),
      prochainId: 0,
      vague: n(x.vague, 0, 600),
      joueurs: liste(x.joueurs, joueur),
      batiments: liste(x.batiments, batiment),
      fetards: liste(x.fetards, fetard),
      heros: liste(x.heros, heros),
      projectiles: liste(x.projectiles, projectile),
      eclats: liste(x.eclats, eclat),
      gagnant,
      sons: liste(x.sons, (y) => (SONS.includes(y as Son) ? (y as Son) : 'coup')),
    };
  } catch {
    return null;
  }
}
