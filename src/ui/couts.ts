/* Affichage des ressources et des coûts : icône + nombre, en rouge s'il en manque. */
import type { Stock } from '../simulation/types';
import { icone } from './icones';

export const RESSOURCES = ['materiaux', 'argent', 'reputation'] as const;

export const NOMS_RESSOURCES: Record<(typeof RESSOURCES)[number], string> = {
  materiaux: 'Matériaux',
  argent: 'Argent',
  reputation: 'Réputation',
};

/** Nombre court : 1234 → « 1,2 k ». */
export function court(v: number): string {
  const n = Math.floor(v);
  return n >= 10000
    ? `${Math.round(n / 1000)} k`
    : n >= 1000
      ? `${(n / 1000).toFixed(1).replace('.', ',')} k`
      : String(n);
}

export function coutHtml(cout: Stock, stock: Stock): string {
  return RESSOURCES.filter((r) => cout[r] > 0)
    .map(
      (r) => `<span class="cout${stock[r] < cout[r] ? ' manque' : ''}">${icone(r)}${court(cout[r])}</span>`,
    )
    .join('');
}

export const assez = (cout: Stock, stock: Stock): boolean => RESSOURCES.every((r) => stock[r] >= cout[r]);
