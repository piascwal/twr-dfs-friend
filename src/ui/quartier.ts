/* Panneau du quartier : les emplacements et leurs bâtiments (construire, améliorer avec l'effet
   « avant → après »), les recherches et les âges (onglets dans quartier-onglets.ts). */
import { BATIMENTS, CONSTRUCTIBLES, coutAmelioration, effet, niveauMaxPourAge } from '../donnees/batiments';
import { NB_EMPLACEMENTS } from '../simulation/carte';
import { coutReel } from '../simulation/economie';
import { batimentSur, joueurDe } from '../simulation/etat';
import type { Batiment, Commande, Etat, Joueur, Siege, TypeBatiment } from '../simulation/types';
import { assez, coutHtml } from './couts';
import { icone } from './icones';
import { ongletAge, ongletRecherches } from './quartier-onglets';

export type Onglet = 'batiments' | 'recherches' | 'age';

export interface ContexteQuartier {
  etat: Etat;
  siege: Siege;
  onglet: Onglet;
  choisi: number;
}

const ONGLETS: [Onglet, string, string][] = [
  ['batiments', 'construire', 'Bâtiments'],
  ['recherches', 'recherche', 'Recherches'],
  ['age', 'age', 'Âge'],
];

function case_(etat: Etat, siege: Siege, i: number, choisi: number): string {
  const b = batimentSur(etat, siege, i);
  const classe = `emplacement${i === choisi ? ' choisi' : ''}${b ? '' : ' libre'}`;
  const contenu = b
    ? `${icone(b.type)}<b>${BATIMENTS[b.type].nom}</b><small>Niv. ${b.niveau}</small>`
    : `${icone('plus')}<small>Libre</small>`;
  return `<button class="${classe}" data-emplacement="${i}">${contenu}</button>`;
}

function choixConstruction(etat: Etat, j: Joueur, type: TypeBatiment, emplacement: number): string {
  const def = BATIMENTS[type];
  const cout = coutReel(etat, j.siege, def.cout);
  const bloque = j.age < def.age;
  const pret = !bloque && assez(cout, j.stock);
  const pied = bloque
    ? `<span class="verrou">${icone('verrou')}Âge ${def.age}</span>`
    : coutHtml(cout, j.stock);
  return `<button class="choix-batiment${pret ? '' : ' grise'}" ${bloque ? 'disabled' : ''} data-construit="${type}" data-ou="${emplacement}">
      ${icone(type)}<span class="nom"><b>${def.nom}</b><small>${effet(type, 1)}</small></span><span class="prix">${pied}</span>
    </button>`;
}

function detailBatiment(etat: Etat, j: Joueur, b: Batiment): string {
  const def = BATIMENTS[b.type];
  const max = niveauMaxPourAge(j.age);
  const entete = `<div class="detail-titre">${icone(b.type)}<b>${def.nom}</b><span>Niv. ${b.niveau} / ${max}</span></div>`;
  const pv = `<div class="ligne">${icone('pv')}${Math.round(b.pv)} / ${b.pvMax} d’énergie</div>`;
  if (b.niveau >= max) {
    const raison = max >= 5 ? 'Niveau maximum' : `Passe à l'âge ${j.age + 1} pour monter plus haut`;
    return `${entete}<div class="effet">${effet(b.type, b.niveau)}</div>${pv}<div class="raison">${raison}</div>`;
  }
  const cout = coutReel(etat, j.siege, coutAmelioration(b.type, b.niveau));
  return `${entete}
    <div class="effet">${effet(b.type, b.niveau)} <span class="fleche">${icone('ameliorer')}</span> <b>${effet(b.type, b.niveau + 1)}</b></div>
    ${pv}
    <button class="btn principal${assez(cout, j.stock) ? '' : ' grise'}" data-action="ameliore" data-ou="${b.emplacement}">
      ${icone('ameliorer')}<span>Améliorer</span><span class="prix">${coutHtml(cout, j.stock)}</span>
    </button>`;
}

function ongletBatiments(c: ContexteQuartier, j: Joueur): string {
  const cases = Array.from({ length: NB_EMPLACEMENTS }, (_, i) => case_(c.etat, c.siege, i, c.choisi)).join(
    '',
  );
  const b = batimentSur(c.etat, c.siege, c.choisi);
  const droite = b
    ? detailBatiment(c.etat, j, b)
    : `<div class="liste-batiments">${CONSTRUCTIBLES.map((t) => choixConstruction(c.etat, j, t, c.choisi)).join('')}</div>`;
  return `<div class="grille-emplacements">${cases}</div><div class="detail">${droite}</div>`;
}

export function htmlQuartier(c: ContexteQuartier): string {
  const j = joueurDe(c.etat, c.siege);
  if (!j) return '';
  const onglets = ONGLETS.map(
    ([id, ico, nom]) =>
      `<button class="onglet${id === c.onglet ? ' actif' : ''}" data-onglet="${id}">${icone(ico)}<span>${nom}</span></button>`,
  ).join('');
  const contenu =
    c.onglet === 'batiments'
      ? ongletBatiments(c, j)
      : c.onglet === 'recherches'
        ? ongletRecherches(c.etat, j)
        : ongletAge(c.etat, j);
  return `<div class="onglets">${onglets}<button class="rond fermer" data-action="fermer" title="Fermer">${icone('fermer')}</button></div>
    <div class="contenu onglet-${c.onglet}">${contenu}</div>`;
}

/** Ce qui doit changer l'affichage du panneau (pour ne le reconstruire que si besoin). */
export function signatureQuartier(c: ContexteQuartier): string {
  const j = joueurDe(c.etat, c.siege);
  const batiments = c.etat.batiments
    .filter((b) => b.siege === c.siege && b.emplacement >= 0)
    .map((b) => `${b.emplacement}${b.type}${b.niveau}${Math.round((b.pv / b.pvMax) * 20)}`)
    .join(',');
  const stock = j
    ? [j.stock.materiaux, j.stock.argent, j.stock.reputation].map((v) => Math.floor(v / 5)).join(',')
    : '';
  return `${c.onglet}|${c.choisi}|${j?.age}|${j?.recherches.join('')}|${j?.entrainement}|${batiments}|${stock}`;
}

/** Traduit un appui dans le panneau en commande (ou en changement d'onglet / d'emplacement). */
export function actionQuartier(
  cible: HTMLElement,
  siege: Siege,
): { commande?: Commande; onglet?: Onglet; choisi?: number; fermer?: boolean } {
  const e = cible.closest<HTMLElement>(
    '[data-onglet],[data-emplacement],[data-construit],[data-action],[data-recherche]',
  );
  if (!e) return {};
  const d = e.dataset;
  if (d.onglet) return { onglet: d.onglet as Onglet };
  if (d.emplacement) return { choisi: Number(d.emplacement) };
  if (d.construit)
    return {
      commande: {
        type: 'construit',
        siege,
        emplacement: Number(d.ou),
        batiment: d.construit as TypeBatiment,
      },
    };
  if (d.recherche) {
    const [paire, choix] = d.recherche.split(':').map(Number);
    return { commande: { type: 'recherche', siege, paire: paire ?? 0, choix: choix ?? 0 } };
  }
  if (d.action === 'fermer') return { fermer: true };
  if (d.action === 'ameliore') return { commande: { type: 'ameliore', siege, emplacement: Number(d.ou) } };
  if (d.action === 'age') return { commande: { type: 'age', siege } };
  if (d.action === 'entraine') return { commande: { type: 'entraine', siege } };
  return {};
}
