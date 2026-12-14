/* Onglets « Recherches » (deux choix exclusifs par paire) et « Âge » (passer à l'âge suivant,
   entraînement des recrues) du panneau du quartier. */
import { BATIMENTS, CONSTRUCTIBLES, niveauMaxPourAge, pvAuNiveau } from '../donnees/batiments';
import {
  AGE_MAX,
  COUTS_AGE,
  ENTRAINEMENT,
  NOMS_AGES,
  RECHERCHES,
  coutEntrainement,
} from '../donnees/progression';
import { coutDeRecherche, coutReel } from '../simulation/economie';
import type { Etat, Joueur } from '../simulation/types';
import { assez, coutHtml } from './couts';
import { icone } from './icones';

const ICONES_DOMAINES = { Économie: 'argent', Ambiance: 'note', Défense: 'bouclier' } as const;

function paire(etat: Etat, j: Joueur, i: number): string {
  const p = RECHERCHES[i]!;
  const fait = j.recherches[i] ?? -1;
  const bloque = j.age < p.age;
  const cout = coutDeRecherche(etat, j.siege, i);
  const choix = p.choix
    .map((c, k) => {
      const etatChoix =
        fait === k
          ? 'pris'
          : fait >= 0
            ? 'ferme'
            : bloque
              ? 'ferme'
              : cout && assez(cout, j.stock)
                ? ''
                : 'grise';
      const actif = fait < 0 && !bloque;
      return `<button class="choix-recherche ${etatChoix}" ${actif ? '' : 'disabled'} data-recherche="${i}:${k}">
          <b>${c.nom}</b><small>${c.texte}</small>${fait === k ? icone('valider') : ''}</button>`;
    })
    .join('<span class="ou">ou</span>');
  const pied = bloque
    ? `<span class="verrou">${icone('verrou')}Âge ${p.age}</span>`
    : fait < 0 && cout
      ? coutHtml(cout, j.stock)
      : '';
  return `<div class="paire">
      <div class="domaine">${icone(ICONES_DOMAINES[p.domaine])}<span>${p.domaine}</span><span class="prix">${pied}</span></div>
      <div class="choix">${choix}</div>
    </div>`;
}

export function ongletRecherches(etat: Etat, j: Joueur): string {
  const labo = etat.batiments.some((b) => b.siege === j.siege && b.type === 'laboratoire');
  if (!labo)
    return `<div class="vide">${icone('laboratoire')}<span>Construis un laboratoire (âge 2) pour débloquer les recherches. Chaque paire propose deux choix : prendre l'un ferme l'autre.</span></div>`;
  return `<div class="liste-paires">${RECHERCHES.map((_, i) => paire(etat, j, i)).join('')}</div>`;
}

function blocAge(etat: Etat, j: Joueur): string {
  const actuel = `<div class="detail-titre">${icone('age')}<b>Âge ${j.age} : ${NOMS_AGES[j.age]}</b></div>`;
  const cout = COUTS_AGE[j.age + 1];
  if (j.age >= AGE_MAX || !cout)
    return `<div class="bloc">${actuel}<div class="raison">Âge maximum atteint</div></div>`;
  const reel = coutReel(etat, j.siege, cout);
  const nouveaux = CONSTRUCTIBLES.filter((t) => BATIMENTS[t].age === j.age + 1).map((t) => BATIMENTS[t].nom);
  const gains = [
    `Niveau max des bâtiments : ${niveauMaxPourAge(j.age)} ${icone('ameliorer')} <b>${niveauMaxPourAge(j.age + 1)}</b>`,
    `Énergie du QG : ${pvAuNiveau('qg', j.age)} ${icone('ameliorer')} <b>${pvAuNiveau('qg', j.age + 1)}</b>`,
    nouveaux.length ? `Nouveau : <b>${nouveaux.join(', ')}</b>` : '',
    RECHERCHES.some((p) => p.age === j.age + 1) ? 'De nouvelles recherches' : '',
  ].filter(Boolean);
  return `<div class="bloc">${actuel}
      <div class="sous-titre">Âge ${j.age + 1} : ${NOMS_AGES[j.age + 1]}</div>
      <ul>${gains.map((g) => `<li>${g}</li>`).join('')}</ul>
      <button class="btn principal${assez(reel, j.stock) ? '' : ' grise'}" data-action="age">
        ${icone('age')}<span>Passer à l'âge ${j.age + 1}</span><span class="prix">${coutHtml(reel, j.stock)}</span>
      </button>
    </div>`;
}

function blocEntrainement(etat: Etat, j: Joueur): string {
  const avant = Math.round(ENTRAINEMENT.gain * j.entrainement * 100);
  const apres = Math.round(ENTRAINEMENT.gain * (j.entrainement + 1) * 100);
  const cout = coutReel(etat, j.siege, coutEntrainement(j.entrainement));
  return `<div class="bloc">
      <div class="detail-titre">${icone('caserne')}<b>Entraînement des recrues</b><span>${j.entrainement} séance${j.entrainement > 1 ? 's' : ''}</span></div>
      <div class="effet">Recrues : énergie et puissance +${avant} % ${icone('ameliorer')} <b>+${apres} %</b></div>
      <button class="btn principal${assez(cout, j.stock) ? '' : ' grise'}" data-action="entraine">
        ${icone('ameliorer')}<span>Entraîner</span><span class="prix">${coutHtml(cout, j.stock)}</span>
      </button>
    </div>`;
}

export function ongletAge(etat: Etat, j: Joueur): string {
  return blocAge(etat, j) + blocEntrainement(etat, j);
}
