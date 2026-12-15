import { describe, expect, it } from 'vitest';
import { imagesDeLaPartie } from '../src/rendu/prechargement';
import type { Ressources } from '../src/rendu/ressources';

const img = (nom: string): HTMLImageElement => ({ nom }) as unknown as HTMLImageElement;

describe('préchargement', () => {
  it('ne garde que les quartiers des héros en jeu, plus les éléments communs', () => {
    const quartiers = new Map<string, (HTMLImageElement | undefined)[]>([
      ['mat-qg', [img('mat')]],
      ['lolo-qg', [img('lolo')]],
      ['mar-1-recrue-anim', [img('mar-1'), undefined]],
      ['defaut-qg', [img('defaut')]],
      ['bestiole-anim', [img('bestiole')]],
    ]);
    const r = { quartiers } as unknown as Ressources;
    const noms = imagesDeLaPartie(r, ['mat', 'mar-1']).map((i) => (i as unknown as { nom: string }).nom);
    expect(noms.sort()).toEqual(['bestiole', 'defaut', 'mar-1', 'mat']);
  });
});
