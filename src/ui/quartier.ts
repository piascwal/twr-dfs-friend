/* Gestion du quartier, dans les fiches : construire sur l'emplacement touché, améliorer le bâtiment
   touché (effet « avant → après »). Recherches et âges : quartier-onglets.ts (laboratoire, QG). */
import { texteAvantage } from '../donnees/avantages';
import { BATIMENTS, CONSTRUCTIBLES, coutAmelioration, effet, niveauMaxPourAge } from '../donnees/batiments';
import { meilleursNiveaux } from '../simulation/bonus';
import { coutReel } from '../simulation/economie';
import { joueurDe } from '../simulation/etat';
import type { Batiment, Commande, Etat, Joueur, Siege, TypeBatiment } from '../simulation/types';
import { assez, coutHtml } from './couts';
import { icone } from './icones';

function choixConstruction(etat: Etat, j: Joueur, type: TypeBatiment, emplacement: number): string {
  const def = BATIMENTS[type];
  const cout = coutReel(etat, j.siege, def.cout);
  const bloque = j.age < def.age;
  const pret = !bloque && assez(cout, j.stock);
  const pied = bloque
    ? `<span class="verrou">${icone('verrou')}Âge ${def.age}</span>`
    : coutHtml(cout, j.stock);
  return `<button class="choix-batiment${pret ? '' : ' grise'}" ${bloque ? 'disabled' : ''} data-construit="${type}" data-ou="${emplacement}">
      ${icone(type)}<span class="nom"><b>${def.nom}</b><small>${effet(type, 1)}</small><small class="avantage">Héros : ${texteAvantage(type, 1)}</small></span><span class="prix">${pied}</span>
    </button>`;
}

/** Ce que le héros gagne à ce niveau et au suivant ; un double moins haut ne lui apporte rien. */
function avantageHeros(etat: Etat, b: Batiment): string {
  const texte = texteAvantage(b.type, b.niveau);
  if (!texte) return '';
  const meilleur = meilleursNiveaux(etat, b.siege).get(b.type) ?? 0;
  if (b.niveau < meilleur)
    return `<small class="avantage">Ton héros profite déjà de ton bâtiment de niveau ${meilleur}.</small>`;
  return `<div class="effet avantage">Héros : ${texte} <span class="fleche">${icone('ameliorer')}</span> <b>${texteAvantage(b.type, b.niveau + 1)}</b></div>`;
}

/** Améliorer ce bâtiment : effet « avant → après » et prix, ou pourquoi il ne peut plus monter. */
export function htmlAmelioration(etat: Etat, j: Joueur, b: Batiment): string {
  const max = niveauMaxPourAge(j.age);
  if (b.niveau >= max) {
    const raison = max >= 5 ? 'Niveau maximum' : `Passe à l'âge ${j.age + 1} pour monter plus haut`;
    return `<div class="raison">${raison}</div>`;
  }
  const cout = coutReel(etat, j.siege, coutAmelioration(b.type, b.niveau));
  return `<div class="effet">${effet(b.type, b.niveau)} <span class="fleche">${icone('ameliorer')}</span> <b>${effet(b.type, b.niveau + 1)}</b></div>
    ${avantageHeros(etat, b)}
    <button class="btn principal${assez(cout, j.stock) ? '' : ' grise'}" data-action="ameliore" data-ou="${b.emplacement}">
      ${icone('ameliorer')}<span>Niveau ${b.niveau + 1}</span><span class="prix">${coutHtml(cout, j.stock)}</span>
    </button>`;
}

/** Construire sur CET emplacement : la liste des bâtiments possibles, avec leur prix. */
export function htmlConstruction(etat: Etat, siege: Siege, emplacement: number): string {
  const j = joueurDe(etat, siege);
  if (!j) return '';
  const liste = CONSTRUCTIBLES.map((t) => choixConstruction(etat, j, t, emplacement)).join('');
  return `<div class="fiche-titre">${icone('construire')}<b>Construire ici</b></div>
    <div class="liste-batiments">${liste}</div>`;
}

/** Traduit un appui dans une fiche en commande (construire, améliorer, rechercher, âge, entraîner). */
export function actionQuartier(cible: HTMLElement, siege: Siege): Commande | null {
  const e = cible.closest<HTMLElement>(
    '[data-construit],[data-action],[data-recherche],[data-achete],[data-vend],[data-point]',
  );
  if (!e) return null;
  const d = e.dataset;
  if (d.achete) return { type: 'achete', siege, objet: d.achete };
  if (d.vend) return { type: 'vend', siege, objet: d.vend };
  if (d.construit)
    return {
      type: 'construit',
      siege,
      emplacement: Number(d.ou),
      batiment: d.construit as TypeBatiment,
    };
  if (d.recherche) {
    const [paire, choix] = d.recherche.split(':').map(Number);
    return { type: 'recherche', siege, paire: paire ?? 0, choix: choix ?? 0 };
  }
  if (d.action === 'ameliore') return { type: 'ameliore', siege, emplacement: Number(d.ou) };
  if (d.point === 'heros' || d.point === 'qg') return { type: 'point', siege, voie: d.point };
  if (d.action === 'entraine') return { type: 'entraine', siege };
  return null;
}
