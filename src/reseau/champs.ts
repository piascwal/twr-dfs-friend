/* Validation champ par champ de ce qui arrive de l'hôte : chaque nombre est borné, chaque texte limité,
   chaque liste plafonnée. Une valeur inattendue rend tout l'instantané invalide. */
import { TAILLE_CARTE } from '../donnees/reglages';
import type { Camp, Siege, Vec } from '../simulation/types';

export const MAX_ELEMENTS = 600;

export type Brut = Record<string, unknown>;

export class Invalide extends Error {}

export const o = (v: unknown): Brut => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Invalide();
  return v as Brut;
};
export const n = (v: unknown, min = -1e7, max = 1e7): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Invalide();
  return Math.min(max, Math.max(min, v));
};
export const b = (v: unknown): boolean => v === true;
export const s = (v: unknown, max = 40): string => {
  if (typeof v !== 'string' || v.length > max) throw new Invalide();
  return v;
};
export const siege = (v: unknown): Siege => {
  if (v !== 0 && v !== 1 && v !== 2 && v !== 3) throw new Invalide();
  return v;
};
export const siegeOuNul = (v: unknown): Siege | null => (v === null ? null : siege(v));
export const camp = (v: unknown): Camp => (v === -1 ? -1 : siege(v));
export const liste = <T>(v: unknown, f: (x: unknown) => T, max = MAX_ELEMENTS): T[] => {
  if (!Array.isArray(v) || v.length > max) throw new Invalide();
  return v.map(f);
};
export const parmi = <T extends string>(v: unknown, valeurs: readonly T[]): T => {
  if (!valeurs.includes(v as T)) throw new Invalide();
  return v as T;
};
export const vec = (v: unknown): Vec => {
  const x = o(v);
  return { x: n(x.x, -10, TAILLE_CARTE + 10), y: n(x.y, -10, TAILLE_CARTE + 10) };
};
export const effets = (v: unknown): { etourdi: number; ralenti: number } => {
  const x = o(v);
  return { etourdi: n(x.etourdi, 0, 60), ralenti: n(x.ralenti, 0, 60) };
};
