/* Chaque héros est complet : une recette d'effets, trois icônes de capacité et une sculpture à lui. */
import { describe, expect, it } from 'vitest';
import { LISTE_HEROS, NOMS_QUARTIERS } from '../src/donnees/heros';
import { COMMANDES, actionDeTouche } from '../src/jeu/commandes';
import { modeleHeros } from '../src/monde/acteurs/modeles';
import { RECETTES } from '../src/monde/effets/recettes';
import { ICONES_JEU } from '../src/ui/icones-jeu';

describe('habillage des héros', () => {
  it.each(LISTE_HEROS.map((h) => h.id))('%s a ses effets, ses icônes et son modèle', (id) => {
    expect(RECETTES[id]).toBeDefined();
    for (const n of [0, 1, 2]) expect(ICONES_JEU[`${id}-${n}`], `icône ${n}`).toBeTruthy();
    expect(NOMS_QUARTIERS[id]).toBeTruthy();
  });

  it('aucun héros ne partage son modèle', () => {
    expect(new Set(LISTE_HEROS.map((h) => modeleHeros(h.id).id)).size).toBe(LISTE_HEROS.length);
  });
});

describe('commandes', () => {
  it('une touche ne sert qu’à une action', () => {
    const touches = COMMANDES.flatMap((c) => c.touches ?? []);
    expect(new Set(touches).size).toBe(touches.length);
    for (const c of COMMANDES) for (const t of c.touches ?? []) expect(actionDeTouche(t)).toBe(c.action);
  });
});
