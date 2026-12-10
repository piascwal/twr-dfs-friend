/* Point d'entrée : prépare l'écran, charge les images de la banque, puis ouvre l'écran titre. */
import { App } from './jeu/app';
import { creeEcran } from './moteur/ecran';
import { chargeRessources } from './rendu/ressources';
import { affiche, el } from './ui/dom';

async function demarre(): Promise<void> {
  const canvas = document.getElementById('jeu');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('#jeu absent');
  const ecran = creeEcran(canvas);
  affiche(el('div', { class: 'ecran' }, el('div', { class: 'titre' }, '⏳')));
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  const app = new App(ecran, await chargeRessources());
  app.titre();
}

void demarre();
