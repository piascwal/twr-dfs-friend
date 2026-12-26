/* Les réglages d'un visage, transmis à la carte graphique qui le peint (traits-cartoon.ts). */
import { Color } from 'three';

export interface TraitsVisage {
  yeux: number;
  sourcils: number;
  levres: number;
  /** Traits féminins : cils marqués, sourcils fins, lèvres pleines. */
  fin: boolean;
  /** Épaisseur des sourcils (1 : normale), et leur froncement (0 : doux, 1 : combatif). */
  epais: number;
  fronce: number;
  /** Bouche : 0 fermée, 1 souriante. */
  sourire: number;
  /** Couleur de la barbe de trois jours (figurines). */
  rase?: number | undefined;
  /** Densité de cette barbe (0,5 : trois jours ; 1 : pleine). */
  dense?: number;
}

export type UniformesVisage = Record<string, { value: Color | number[] | number }>;

export function uniformesVisage(v: TraitsVisage | undefined): UniformesVisage {
  return {
    uRase: { value: new Color(v?.rase ?? 0) },
    uBarbe: { value: v?.rase === undefined ? 0 : (v.dense ?? 0.5) },
    uIris: { value: new Color(v?.yeux ?? 0x3a2114) },
    uSourcils: { value: new Color(v?.sourcils ?? 0x2a1c16) },
    uLevres: { value: new Color(v?.levres ?? 0x8f5140) },
    uTraits: { value: [v?.fin ? 1 : 0, v?.epais ?? 1, v?.fronce ?? 0.5, v?.sourire ?? 0] },
  };
}
