/* Point d'entrée : prépare le moteur 3D et les polices, puis ouvre l'écran titre. */
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-900.css';
import { App } from './jeu/app';
import { Moteur } from './monde/moteur';
import { affiche, el } from './ui/dom';

function toile(id: string): HTMLCanvasElement {
  const canvas = document.getElementById(id);
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error(`#${id} absent`);
  return canvas;
}

function demarre(): void {
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  let moteur: Moteur;
  try {
    moteur = new Moteur(toile('jeu'));
  } catch {
    affiche(
      el('div', { class: 'ecran' }, el('p', {}, 'Ce navigateur n’a pas la 3D (WebGL 2) qu’il faut au jeu.')),
    );
    return;
  }
  new App(moteur, toile('dessus')).titre();
}

demarre();
