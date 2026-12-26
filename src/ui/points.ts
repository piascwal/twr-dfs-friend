/* Points de niveau à placer : chaque niveau du joueur donne un point, à mettre sur le héros (plus fort,
   talents, ultime) ou sur le QG (3 points = l'âge suivant). Le bloc s'affiche dans la fiche du héros et
   dans l'onglet Âge du QG. */
import { NOMS_AGES, PALIERS_TALENTS } from '../donnees/progression';
import { HEROS, PROGRESSION } from '../donnees/reglages';
import { voieOuverte } from '../simulation/progression';
import type { Etat, Heros, Joueur, VoiePoint } from '../simulation/types';
import { icone } from './icones';

function gainHeros(h: Heros): string {
  if (h.niveau >= HEROS.niveauMax) return 'Niveau maximum';
  const suivant = h.niveau + 1;
  const extra =
    suivant === HEROS.niveauUltime ? ' + ultime' : PALIERS_TALENTS.includes(suivant) ? ' + talent' : '';
  return `Niveau ${h.niveau} ${icone('ameliorer')} <b>${suivant}</b>${extra}`;
}

function gainQg(j: Joueur): string {
  if (j.age >= NOMS_AGES.length - 1) return 'Âge maximum';
  const k = j.pointsQg + 1;
  return k >= PROGRESSION.pointsParAge
    ? `<b>Âge ${j.age + 1} : ${NOMS_AGES[j.age + 1]}</b>`
    : `Vers l'âge ${j.age + 1} : ${j.pointsQg} ${icone('ameliorer')} <b>${k} / ${PROGRESSION.pointsParAge}</b>`;
}

function bouton(etat: Etat, j: Joueur, voie: VoiePoint, titre: string, ic: string, gain: string): string {
  const ouvert = voieOuverte(etat, j.siege, voie);
  return `<button class="btn${voie === 'heros' ? ' principal' : ' qg'}" ${ouvert ? '' : 'disabled'} data-point="${voie}">
      ${icone(ic)}<span>${titre}</span><small>${gain}</small>
    </button>`;
}

/** Le choix du point à placer (rien s'il n'y a pas de point en attente). */
export function htmlPoints(etat: Etat, j: Joueur, h: Heros | undefined): string {
  if (j.points <= 0) return '';
  const titre = j.points > 1 ? `${j.points} points à placer` : '1 point à placer';
  return `<div class="points">
      <div class="detail-titre">${icone('etoile')}<b>${titre}</b></div>
      <div class="choix-points">
        ${h ? bouton(etat, j, 'heros', 'Héros', 'poing', gainHeros(h)) : ''}
        ${bouton(etat, j, 'qg', 'Citadelle', 'qg', gainQg(j))}
      </div>
    </div>`;
}
