/* La vitrine des menus : le héros choisi, en pied devant sa citadelle, dans une lueur à ses couleurs. Que des
   images et du CSS : les menus ne demandent rien à la carte graphique. */
import { recetteDe } from '../monde/effets/recettes';
import { el } from './dom';

const dossier = (id: string): string => `./sprites/personnages/${id}`;
export const portraitDe = (id: string): string => `${dossier(id)}/portrait.webp`;

export class Vitrine {
  private readonly scene = el('div', { class: 'vitrine' });
  private montres = '';

  constructor() {
    this.scene.style.setProperty('--decor', `url("${new URL('./sprites/carte/accueil.webp', document.baseURI).href}")`); // prettier-ignore
    document.body.insertBefore(this.scene, document.getElementById('ui'));
  }

  /** Montre ce héros au centre, et les suivants en retrait de part et d'autre ; `cote` : à droite du menu. */
  montre(ids: readonly string[], cote = false): void {
    this.scene.hidden = false;
    this.scene.classList.toggle('cote', cote);
    const cle = ids.join();
    if (cle === this.montres) return;
    this.montres = cle;
    const [premier = 'mat'] = ids;
    const lueur = `#${recetteDe(premier).theme.forte.toString(16).padStart(6, '0')}`;
    const figures = ids.map((id, i) => {
      const image = el('img');
      image.src = `${dossier(id)}/idle.webp`;
      image.draggable = false;
      return el('div', { class: `figure rang-${i}` }, image);
    });
    this.scene.style.setProperty('--lueur', lueur);
    this.scene.replaceChildren(el('i', { class: 'halo' }), ...figures.reverse());
  }

  cache(): void {
    this.scene.hidden = true;
  }
}
