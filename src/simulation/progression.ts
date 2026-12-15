/* Progression : XP et niveau du joueur, points de niveau placés sur le héros (niveau de puissance,
   paliers de talents) ou sur le QG (âges), et caractéristiques du moment du héros
   (base × niveau × talents × objets × recherches). */
import { familleDe } from '../donnees/heros';
import { AGE_MAX, CHOIX_PAR_PALIER, PALIERS_TALENTS } from '../donnees/progression';
import { EFFETS, HEROS, PROGRESSION } from '../donnees/reglages';
import { bonusHeros } from './bonus';
import { eclat } from './combat';
import { facteurXp } from './difficulte';
import { avanceAge } from './economie';
import { joueurDe } from './etat';
import type { Etat, Heros, Siege, VoiePoint } from './types';

export interface StatsHeros {
  pvMax: number;
  /** Dégâts de l'attaque de base (famille comprise). */
  degats: number;
  /** Mètres jusqu'où porte l'attaque de base, et secondes entre deux attaques. */
  portee: number;
  cadence: number;
  /** Multiplicateur des capacités (niveau, talents, objets ; la famille n'y entre pas). */
  puissance: number;
  vitesse: number;
  /** Multiplicateur des recharges (1 = normal). */
  recharge: number;
  rechargeUltime: number;
  regen: number;
  vol: number;
  contreBatiments: number;
  reapparition: number;
}

export function statsHeros(etat: Etat, h: Heros): StatsHeros {
  const b = bonusHeros(etat, h);
  const niveau = 1 + HEROS.parNiveau * (h.niveau - 1);
  const f = familleDe(h.perso);
  const puissance = niveau * (1 + b.herosDegats);
  return {
    pvMax: Math.round(HEROS.pvMax * f.pv * niveau * (1 + b.herosPv)),
    degats: HEROS.degats * f.degats * puissance,
    portee: f.portee,
    cadence: f.cadence,
    puissance,
    vitesse: HEROS.vitesse * (1 + b.herosVitesse),
    recharge: Math.max(0.4, 1 - b.herosRecharge),
    rechargeUltime: Math.max(0.3, 1 - b.herosRecharge - b.ultimeRecharge),
    regen: b.herosRegen,
    vol: b.herosVol,
    contreBatiments: 1 + b.herosContreBatiments,
    reapparition:
      (HEROS.reapparitionBase + HEROS.reapparitionParNiveau * h.niveau) * Math.max(0.3, 1 - b.reapparition),
  };
}

/** XP à gagner pour passer au niveau de joueur suivant. */
export const xpPourNiveau = (niveau: number): number =>
  PROGRESSION.xpBase + PROGRESSION.xpPente * (niveau - 1);

/** Recalcule les PV max en gardant la même part de vie. */
export function ajustePv(etat: Etat, h: Heros): void {
  const avant = h.pvMax;
  h.pvMax = statsHeros(etat, h).pvMax;
  if (h.pvMax > avant) h.pv += h.pvMax - avant;
  h.pv = Math.min(h.pv, h.pvMax);
}

/** Colonne de lumière qui suit le héros de ce joueur (montée de niveau). */
function aura(etat: Etat, siege: Siege): void {
  const h = etat.heros.find((x) => x.siege === siege);
  if (!h) return;
  eclat(etat, 'niveau', h.pos, 2.4, '#ffd23d', EFFETS.dureeNiveau);
  const e = etat.eclats[etat.eclats.length - 1];
  if (e) e.suit = h.id;
}

/** XP pour le joueur : chaque niveau gagné donne un point à placer. */
export function gagneXp(etat: Etat, siege: Siege, xp: number): void {
  const j = joueurDe(etat, siege);
  if (!j || !j.vivant || j.niveau >= PROGRESSION.niveauMax) return;
  j.xp += xp * facteurXp(etat, j);
  while (j.niveau < PROGRESSION.niveauMax && j.xp >= xpPourNiveau(j.niveau)) {
    j.xp -= xpPourNiveau(j.niveau);
    j.niveau++;
    j.points++;
    aura(etat, siege);
    etat.sons.push('niveau');
  }
  if (j.niveau >= PROGRESSION.niveauMax) j.xp = 0;
}

/** Peut-on encore placer un point de ce côté ? */
export function voieOuverte(etat: Etat, siege: Siege, voie: VoiePoint): boolean {
  const j = joueurDe(etat, siege);
  if (!j) return false;
  if (voie === 'qg') return j.age < AGE_MAX;
  const h = etat.heros.find((x) => x.siege === siege);
  return !!h && h.niveau < HEROS.niveauMax;
}

/** Place un point de niveau : le héros monte d'un niveau, ou le QG avance vers l'âge suivant. */
export function placePoint(etat: Etat, siege: Siege, voie: VoiePoint): void {
  const j = joueurDe(etat, siege);
  if (!j || j.points <= 0 || !voieOuverte(etat, siege, voie)) return;
  j.points--;
  if (voie === 'qg') {
    j.pointsQg++;
    etat.sons.push('construction');
    if (j.pointsQg >= PROGRESSION.pointsParAge) {
      j.pointsQg = 0;
      avanceAge(etat, siege);
    }
    return;
  }
  const h = etat.heros.find((x) => x.siege === siege);
  if (!h) return;
  h.niveau++;
  if (PALIERS_TALENTS.includes(h.niveau)) h.talents.push(-1);
  ajustePv(etat, h);
  aura(etat, siege);
  etat.sons.push('niveau');
}

/** Choix d'un talent en attente. */
export function choisitTalent(etat: Etat, h: Heros, palier: number, choix: number): void {
  if (h.talents[palier] !== -1 || !Number.isInteger(choix) || choix < 0 || choix >= CHOIX_PAR_PALIER) return;
  h.talents[palier] = choix;
  ajustePv(etat, h);
}
