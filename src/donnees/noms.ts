/* Le nom de chaque héros, tel qu'il s'affiche. */
const NOMS: Record<string, string> = { 'mar-1': 'MAR-1' };
export const nomHeros = (id: string): string => NOMS[id] ?? id.toUpperCase();
