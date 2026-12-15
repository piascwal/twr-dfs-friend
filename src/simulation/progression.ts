/* Progression du héros : XP, niveaux, paliers de talents, et ses caractéristiques du moment
   (base × niveau × talents × objets × recherches). */
import { CHOIX_PAR_PALIER, PALIERS_TALENTS } from '../donnees/progression';
import { EFFETS, HEROS } from '../donnees/reglages';
import { bonusHeros } from './bonus';
import { eclat } from './combat';
import type { Etat, Heros } from './types';

export interface StatsHeros {
  pvMax: number;
  degats: number;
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
  return {
    pvMax: Math.round(HEROS.pvMax * niveau * (1 + b.herosPv)),
    degats: HEROS.degats * niveau * (1 + b.herosDegats),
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

/** XP à gagner pour passer au niveau suivant. */
export const xpPourNiveau = (niveau: number): number => HEROS.xpBase + HEROS.xpPente * (niveau - 1);

/** Recalcule les PV max en gardant la même part de vie. */
export function ajustePv(etat: Etat, h: Heros): void {
  const avant = h.pvMax;
  h.pvMax = statsHeros(etat, h).pvMax;
  if (h.pvMax > avant) h.pv += h.pvMax - avant;
  h.pv = Math.min(h.pv, h.pvMax);
}

export function gagneXp(etat: Etat, h: Heros, xp: number): void {
  if (h.niveau >= HEROS.niveauMax) return;
  h.xp += xp;
  while (h.niveau < HEROS.niveauMax && h.xp >= xpPourNiveau(h.niveau)) {
    h.xp -= xpPourNiveau(h.niveau);
    h.niveau++;
    if (PALIERS_TALENTS.includes(h.niveau)) h.talents.push(-1);
    ajustePv(etat, h);
    eclat(etat, 'niveau', h.pos, 2.4, '#ffd23d', EFFETS.dureeNiveau);
    const aura = etat.eclats[etat.eclats.length - 1];
    if (aura) aura.suit = h.id;
    etat.sons.push('niveau');
  }
  if (h.niveau >= HEROS.niveauMax) h.xp = 0;
}

/** Choix d'un talent en attente. */
export function choisitTalent(etat: Etat, h: Heros, palier: number, choix: number): void {
  if (h.talents[palier] !== -1 || !Number.isInteger(choix) || choix < 0 || choix >= CHOIX_PAR_PALIER) return;
  h.talents[palier] = choix;
  ajustePv(etat, h);
}
