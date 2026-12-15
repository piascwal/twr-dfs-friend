import { describe, expect, it } from 'vitest';
import { peintEquipe } from '../src/rendu/equipe';

describe("couleur d'équipe des éléments par défaut", () => {
  it('peint le blanc pur à la couleur de l’équipe et laisse le reste', () => {
    const px = new Uint8ClampedArray([
      255, 255, 255, 255, 230, 230, 228, 255, 200, 60, 40, 255, 255, 255, 255, 0,
    ]);
    peintEquipe(px, '#3a7bff');
    expect([...px.slice(0, 4)]).toEqual([0x3a, 0x7b, 0xff, 255]);
    expect(px[2]!).toBeGreaterThan(px[0]!); // le blanc ombré devient un bleu plus sombre
    expect(px[6]!).toBeLessThan(255);
    expect([...px.slice(8, 12)]).toEqual([200, 60, 40, 255]); // une couleur franche ne bouge pas
    expect([...px.slice(12, 16)]).toEqual([255, 255, 255, 0]); // le transparent non plus
  });
});
