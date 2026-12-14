/* Bonus en vigueur pour un joueur et son héros : recherches choisies, monument, camps, boss et mascottes battus,
   talents et objets du héros. Recalculés à la demande (peu d'entrées, rien à garder en mémoire). */
import { bonusMonument } from '../donnees/batiments';
import { BONUS_NUL, OBJETS, RECHERCHES, TALENTS, cumule, type Bonus } from '../donnees/progression';
import { MASCOTTES, NEUTRES } from '../donnees/reglages';
import type { Etat, Heros, Joueur, Siege } from './types';

/** Bonus du quartier : recherches, monuments, camp neutre et boss. */
export function bonusJoueur(etat: Etat, j: Joueur | undefined): Bonus {
  if (!j) return { ...BONUS_NUL };
  const liste: Partial<Bonus>[] = [];
  j.recherches.forEach((choix, i) => {
    const b = RECHERCHES[i]?.choix[choix]?.bonus;
    if (b) liste.push(b);
  });
  for (const b of etat.batiments)
    if (b.siege === j.siege && b.type === 'monument') liste.push({ production: bonusMonument(b.niveau) });
  if (j.bonusCamp > 0)
    liste.push({ recruesDegats: NEUTRES.bonusCamp, herosDegats: NEUTRES.bonusCamp, recruesVitesse: 0.1 });
  if (j.bonusBoss > 0) liste.push({ recruesDegats: NEUTRES.bonusBoss, recruesPv: NEUTRES.bonusBoss });
  const [flamants = 0, taureaux = 0, cigales = 0] = j.mascottes.map((n) => n * MASCOTTES.bonus);
  liste.push({
    herosDegats: flamants,
    recruesDegats: flamants,
    herosPv: taureaux,
    recruesPv: taureaux,
    herosVitesse: cigales,
    recruesVitesse: cigales,
  });
  return cumule(liste);
}

/** Bonus du héros : ceux du quartier, plus ses talents et ses objets. */
export function bonusHeros(etat: Etat, h: Heros): Bonus {
  const j = etat.joueurs.find((x) => x.siege === h.siege);
  const liste: Partial<Bonus>[] = [bonusJoueur(etat, j)];
  h.talents.forEach((choix, i) => {
    const b = TALENTS[i]?.[choix]?.bonus;
    if (b) liste.push(b);
  });
  for (const id of h.objets) {
    const o = OBJETS.find((x) => x.id === id);
    if (o) liste.push(o.bonus);
  }
  return cumule(liste);
}

export const bonusDe = (etat: Etat, siege: Siege): Bonus =>
  bonusJoueur(
    etat,
    etat.joueurs.find((j) => j.siege === siege),
  );
