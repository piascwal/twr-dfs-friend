/* Les traits du visage, peints par la carte graphique sur la tête sculptée : yeux, cils, sourcils et lèvres
   restent nets de près comme de loin, sans alourdir le maillage. */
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
}

export type UniformesVisage = Record<string, { value: Color | number[] }>;

export function uniformesVisage(v: TraitsVisage | undefined): UniformesVisage {
  return {
    uIris: { value: new Color(v?.yeux ?? 0x3a2114) },
    uSourcils: { value: new Color(v?.sourcils ?? 0x2a1c16) },
    uLevres: { value: new Color(v?.levres ?? 0x8f5140) },
    uTraits: { value: [v?.fin ? 1 : 0, v?.epais ?? 1, v?.fronce ?? 0.5, v?.sourire ?? 0] },
  };
}

export const GLSL_VISAGE = /* glsl */ `
uniform vec3 uIris;
uniform vec3 uSourcils;
uniform vec3 uLevres;
uniform vec4 uTraits;
float dedans(float d, float flou) { return 1.0 - smoothstep(-flou, flou, d); }
vec3 visage(vec3 c, vec3 p) {
  if (p.z < 0.05 || p.y > 1.84 || p.y < 1.6) return c;
  float fin = uTraits.x;
  float flou = max(fwidth(p.x) + fwidth(p.y), 0.0006) * 0.6;
  vec3 encre = vec3(0.012, 0.008, 0.007);
  float x = abs(p.x);
  // joues et tour des yeux plus chauds
  float joue = exp(-(pow((x - 0.08) / 0.035, 2.0) + pow((p.y - 1.705) / 0.026, 2.0)));
  c = mix(c, c * vec3(1.12, 0.78, 0.72), joue * mix(0.3, 0.55, fin));
  vec2 e = vec2((x - 0.054) / mix(0.0275, 0.031, fin), p.y - 1.757 - (x - 0.054) * mix(0.02, 0.14, fin));
  float arc = max(0.0, 1.0 - e.x * e.x);
  float haut = mix(0.0098, 0.0145, fin) * pow(arc, 0.62) * mix(1.0, 0.86 + 0.16 * smoothstep(-0.6, 0.5, e.x), uTraits.z);
  float bas = mix(0.0082, 0.0105, fin) * pow(arc, 0.75);
  float creux = exp(-(e.x * e.x * 0.9 + pow((e.y - 0.004) / 0.021, 2.0)));
  c = mix(c, c * mix(vec3(0.62, 0.5, 0.46), vec3(0.6, 0.44, 0.42), fin), creux * 0.75);
  float oeil = max(max(e.y - haut, -bas - e.y), (abs(e.x) - 1.0) * 0.03);
  vec3 blanc = vec3(0.78, 0.75, 0.72) * (0.55 + 0.45 * smoothstep(haut, haut - 0.013, e.y));
  vec2 i = vec2(x - 0.0535, p.y - 1.7585);
  float r = length(i);
  float rayon = mix(0.0108, 0.0128, fin);
  vec3 iris = uIris * (0.7 + 1.9 * smoothstep(0.006, -0.01, i.y) * smoothstep(rayon * 0.3, rayon, r));
  iris = mix(iris, encre, smoothstep(rayon * 0.8, rayon, r) * 0.8);
  iris = mix(iris, encre, dedans(r - rayon * 0.47, flou));
  blanc = mix(blanc, iris, dedans(r - rayon, flou));
  blanc = mix(blanc, vec3(1.6), dedans(length(vec2(p.x, p.y) - vec2(sign(p.x) * 0.0535 + 0.0042, 1.7632)) - 0.0026, flou));
  c = mix(c, blanc, dedans(oeil, flou));
  // cils
  float cil = mix(0.0022, 0.0042 + 0.0035 * smoothstep(-0.2, 1.0, e.x), fin);
  float trait = max(abs(e.y - haut - cil * 0.4) - cil * 0.6, (abs(e.x + fin * -0.12) - mix(0.98, 1.16, fin)) * 0.03);
  c = mix(c, encre, dedans(trait, flou));
  c = mix(c, c * 0.45, dedans(max(abs(e.y + bas + 0.0006) - 0.0011, (abs(e.x) - 0.95) * 0.03), flou) * 0.75);
  // sourcils : queue relevée, tête baissée quand il fronce
  float s = (x - 0.018) / mix(0.086, 0.08, fin);
  float ligne = 1.789 + 0.017 * sin(clamp(s, 0.0, 1.0) * 2.3) - (1.0 - clamp(s * 1.6, 0.0, 1.0)) * 0.008 * uTraits.z + fin * 0.003;
  float large = mix(0.0088, 0.0052, fin) * uTraits.y * smoothstep(1.02, 0.45, s) * (0.75 + 0.25 * smoothstep(0.0, 0.2, s));
  float poils = 0.8 + 0.4 * bruit(vec2(x * 500.0 + p.y * 300.0, p.y * 120.0));
  c = mix(c, uSourcils * poils, dedans(max(abs(p.y - ligne) - large, (abs(s - 0.5) - 0.52) * 0.08), flou + 0.0012) * 0.95);
  // bouche
  float b = x / mix(0.037, 0.036, fin);
  float ba = max(0.0, 1.0 - b * b);
  float fente = 1.653 + b * b * mix(-0.002, 0.007, uTraits.w);
  float supp = mix(0.0048, 0.0105, fin) * ba * (1.0 - 0.25 * exp(-b * b * 40.0));
  float infe = mix(0.006, 0.0145, fin) * pow(ba, 0.8);
  float levre = max(max(p.y - fente - supp, fente - infe - p.y), (b - 1.0) * 0.03);
  c = mix(c, uLevres * (0.85 + 0.5 * exp(-pow((p.y - fente + infe * 0.5) / 0.003, 2.0)) * fin), dedans(levre, flou + 0.0008) * mix(0.55, 0.95, fin));
  float dents = uTraits.w * 0.0065 * ba;
  c = mix(c, vec3(0.85, 0.83, 0.8), dedans(max(abs(p.y - fente + dents * 0.4) - dents, (b - 0.86) * 0.03), flou) * step(0.3, uTraits.w));
  c = mix(c, encre * 3.0, dedans(max(abs(p.y - fente - dents * 0.6) - 0.0013, (b - 1.02) * 0.03), flou) * 0.85);
  return c;
}
`;
