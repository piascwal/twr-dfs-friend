/* L'écran de chargement : les héros de la partie face à face, et la barre qui se remplit. */
import { COULEURS } from '../donnees/equipes';
import { herosParId } from '../donnees/heros';
import { nomHeros } from '../donnees/noms';
import type { Joueur } from '../simulation/types';
import { el } from './dom';

const CONSEILS = [
  'On construit à la base, mais on améliore ses bâtiments de n’importe où.',
  'Blessé ? Une fontaine (point vert de la minicarte) soigne bien plus vite que de rentrer.',
  'Les loups près de ta base font monter ton héros dès le début. Les monstres du centre valent bien plus.',
  'Le grand dragon se pose à six minutes : le terrasser renforce toute ton armée.',
  'Garde le bouton d’une capacité appuyé pour voir sa zone avant de la lancer.',
  'À chaque niveau, choisis : ton héros plus fort, ou ta citadelle vers l’âge suivant.',
  'Le gardien de l’autel donne un bonus définitif à l’équipe qui le terrasse.',
  'Dans les hautes herbes, les autres héros ne te voient pas.',
  'La gloire gagnée au combat s’échange contre des objets à la citadelle.',
];

export function ecranChargement(
  heros: readonly string[],
  joueurs: readonly Joueur[],
  portrait: (id: string) => string | null,
): { element: HTMLElement; avance: (part: number) => void } {
  const cartes = heros.map((id, i) => {
    const j = joueurs[i];
    const image = portrait(id);
    return el(
      'div',
      { class: 'affiche-heros', style: `--camp:${j ? COULEURS[j.siege] : '#fff'}` },
      el('i', { class: 'visage', ...(image ? { style: `background-image:url("${image}")` } : {}) }),
      el('b', {}, nomHeros(id)),
      el('small', {}, herosParId(id).style),
    );
  });
  const barre = el('i');
  const conseil = CONSEILS[Math.floor(Math.random() * CONSEILS.length)] ?? '';
  const element = el(
    'div',
    { class: 'ecran chargement' },
    el('div', { class: 'affiches' }, ...cartes),
    el('div', { class: 'barre-chargement' }, barre),
    el('p', {}, conseil),
  );
  return { element, avance: (part) => (barre.style.width = `${Math.round(part * 100)}%`) };
}
