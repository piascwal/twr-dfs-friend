/* Boutique du QG, dans la fiche du QG : les objets à acheter pour le héros (3 au plus), et la revente
   de ceux qu'il porte pour faire de la place. On n'achète que lorsque le héros est près de son QG. */
import { OBJETS, OBJETS_MAX } from '../donnees/progression';
import { BOUTIQUE } from '../donnees/reglages';
import { demarre } from '../moteur/sprites';
import { herosALaBoutique } from '../simulation/boutique';
import type { Etat, Joueur } from '../simulation/types';
import type { Ressources } from '../rendu/ressources';
import { court } from './couts';
import { icone } from './icones';

/** Les images des objets (quartiers/objets-boutique, dans l'ordre d'OBJETS) rejoignent les icônes. */
export function utiliseImagesObjets(r: Ressources): void {
  const images = r.quartiers.get('objets-boutique') ?? [];
  OBJETS.forEach((o, i) => {
    const img = images[i];
    if (img) r.icones.set(`objet-${o.id}`, demarre(img).src);
  });
}

/** L'icône d'un objet : son image de la banque, sinon une étoile. */
export const iconeObjet = (id: string, classe = 'ico'): string => icone(`objet-${id}`, classe);

function ligneObjet(id: string, j: Joueur, porte: boolean, plein: boolean, ici: boolean): string {
  const o = OBJETS.find((x) => x.id === id);
  if (!o) return '';
  const revente = Math.round(o.prix * BOUTIQUE.revente);
  const bouton = porte
    ? `<button class="btn${ici ? '' : ' grise'}" data-vend="${o.id}"><span>Revendre</span><span class="prix">${icone(BOUTIQUE.monnaie)}${revente}</span></button>`
    : `<button class="btn principal${ici && !plein && j.stock[BOUTIQUE.monnaie] >= o.prix ? '' : ' grise'}" data-achete="${o.id}"><span class="prix${j.stock[BOUTIQUE.monnaie] < o.prix ? ' manque' : ''}">${icone(BOUTIQUE.monnaie)}${court(o.prix)}</span></button>`;
  return `<div class="ligne-objet">${iconeObjet(o.id, 'ico objet-image')}<div><b>${o.nom}</b><small>${o.texte}</small></div>${bouton}</div>`;
}

export function blocBoutique(etat: Etat, j: Joueur): string {
  const h = etat.heros.find((x) => x.siege === j.siege);
  if (!h) return '';
  const ici = herosALaBoutique(etat, j.siege) !== null;
  const plein = h.objets.length >= OBJETS_MAX;
  const portes = h.objets.map((id) => ligneObjet(id, j, true, plein, ici)).join('');
  const aVendre = OBJETS.filter((o) => !h.objets.includes(o.id))
    .map((o) => ligneObjet(o.id, j, false, plein, ici))
    .join('');
  return `<div class="bloc boutique">
      <div class="detail-titre">${icone(BOUTIQUE.monnaie)}<b>Boutique</b><span>${h.objets.length} / ${OBJETS_MAX}</span></div>
      ${ici ? '' : '<p class="raison">Ramène ton héros au QG pour acheter.</p>'}
      ${portes}${aVendre}
    </div>`;
}
