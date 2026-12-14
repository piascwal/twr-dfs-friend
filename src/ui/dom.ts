/* Petits outils pour construire l'interface sans framework. */
import { icone } from './icones';

type Enfant = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  balise: K,
  attributs: Partial<{ class: string; style: string; title: string; disabled: boolean }> = {},
  ...enfants: Enfant[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(balise);
  if (attributs.class) e.className = attributs.class;
  if (attributs.style) e.setAttribute('style', attributs.style);
  if (attributs.title) e.title = attributs.title;
  if (attributs.disabled && e instanceof HTMLButtonElement) e.disabled = true;
  for (const enfant of enfants) if (enfant) e.append(enfant);
  return e;
}

export function bouton(texte: string, action: () => void, classe = 'btn', titre?: string): HTMLButtonElement {
  const b = el('button', { class: classe, ...(titre ? { title: titre } : {}) }, texte);
  b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    action();
  });
  return b;
}

/** Bouton avec une icône (et un texte éventuel). */
export function boutonIcone(
  cle: string,
  texte: string,
  action: () => void,
  classe = 'btn',
  titre?: string,
): HTMLButtonElement {
  const b = bouton('', action, classe, titre ?? (texte || undefined));
  b.innerHTML = icone(cle) + (texte ? `<span>${texte}</span>` : '');
  return b;
}

/** La couche d'interface, au-dessus du canvas. */
export const couche = (): HTMLElement => {
  const ui = document.getElementById('ui');
  if (!ui) throw new Error('#ui absent');
  return ui;
};

/** Remplace tout l'écran d'interface par `contenu`. */
export function affiche(...contenu: HTMLElement[]): void {
  couche().replaceChildren(...contenu);
}
