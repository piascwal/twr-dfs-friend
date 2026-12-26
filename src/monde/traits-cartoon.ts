/* Le visage des figurines, peint par la carte graphique : grands yeux ronds, trait de paupière épais,
   bouche simple et joues roses. Mêmes réglages que TraitsVisage. */
export const GLSL_BOUILLE = /* glsl */ `
uniform float uBarbe;
uniform vec3 uRase;
uniform vec3 uIris;
uniform vec3 uLevres;
uniform vec3 uSourcils;
uniform vec4 uTraits;
float dedans(float d, float flou) { return 1.0 - smoothstep(-flou, flou, d); }
/* Poils ras : joues sous une ligne qui monte vers les oreilles, moustache, menton. */
vec3 rase(vec3 c, vec3 p) {
  float x = abs(p.x);
  float joue = 1.225 + smoothstep(0.1, 0.29, x) * 0.13 - p.y;
  float bouche = length(vec2(x / 0.085, (p.y - 1.186) / 0.03)) - 1.0;
  float m = smoothstep(-0.012, 0.012, joue) * smoothstep(-0.1, 0.25, bouche) * smoothstep(1.065, 1.085, p.y) * smoothstep(-0.12, -0.04, p.z);
  float moustache = 1.0 - smoothstep(0.7, 1.0, length(vec2(x / 0.115, (p.y - 1.226 + x * 0.16) / 0.026)));
  float poils = bruit3(p * vec3(170.0, 95.0, 170.0));
  float trous = mix(smoothstep(0.25, 0.7, poils), 1.0, smoothstep(0.5, 1.0, uBarbe));
  float part = max(m * (0.4 + 0.62 * trous), moustache * 0.92 * step(0.1, p.z));
  return mix(c, uRase * (0.82 + 0.3 * poils), clamp(part, 0.0, 0.96));
}
vec3 bouille(vec3 c, vec3 p) {
  if (uBarbe > 0.01) c = rase(c, p);
  if (p.z < 0.06) return c;
  float fin = uTraits.x;
  float flou = max(fwidth(p.x) + fwidth(p.y), 0.0012) * 0.6;
  vec3 encre = vec3(0.022, 0.014, 0.014);
  float x = abs(p.x);
  float joue = length(vec2((x - 0.2) / 0.07, (p.y - 1.265) / 0.04));
  c = mix(c, c * vec3(1.1, 0.72, 0.66), (1.0 - smoothstep(0.2, 1.0, joue)) * mix(0.25, 0.55, fin));
  // œil en amande, plus large que haut, coin externe relevé
  float demi = mix(0.056, 0.06, fin);
  float ex = (x - 0.12) / demi;
  float ey = p.y - 1.362 - ex * mix(0.003, 0.009, fin);
  float arc = max(0.0, 1.0 - ex * ex);
  float ouvre = 1.0 - 0.3 * clamp(uTraits.z, 0.0, 1.0) * smoothstep(0.9, -0.9, ex);
  float haut = mix(0.037, 0.044, fin) * pow(arc, 0.62) * ouvre;
  float bas = mix(0.026, 0.029, fin) * pow(arc, 0.8);
  float oeil = max(max(ey - haut, -bas - ey), (abs(ex) - 1.0) * demi);
  // ombre de la paupière, puis trait de cils épais au-dessus
  float pli = abs(ey - haut - mix(0.021, 0.019, fin)) - 0.0028;
  c = mix(c, c * 0.62, dedans(max(pli, (abs(ex + 0.05) - 0.8) * demi), flou));
  float cil = mix(0.009, 0.0125 + 0.007 * smoothstep(-0.2, 1.0, ex), fin);
  float queue = mix(1.03, 1.0 + 0.24 * fin, step(0.0, ex));
  c = mix(c, encre, dedans(max(max(ey - haut - cil, -ey + haut - 0.004 - max(0.0, ex - 1.0) * 0.03), (abs(ex) - queue) * demi), flou));
  c = mix(c, c * 0.5, dedans(max(abs(ey + bas + 0.001) - 0.0025, (abs(ex) - 0.9) * demi), flou) * 0.8);
  vec3 blanc = vec3(0.84) * (0.62 + 0.38 * smoothstep(haut, haut - 0.026, ey));
  vec2 i = vec2(x - 0.116, p.y - 1.366);
  float r = length(i);
  float rayon = mix(0.03, 0.034, fin);
  vec3 iris = uIris * mix(0.8, 2.4, smoothstep(0.014, -0.026, i.y));
  iris = mix(iris, encre, dedans(r - rayon * 0.46, flou));
  iris = mix(iris, encre, smoothstep(rayon * 0.8, rayon, r) * 0.85);
  blanc = mix(blanc, iris, dedans(r - rayon, flou));
  blanc = mix(blanc, vec3(1.05), dedans(length(vec2(p.x - sign(p.x) * 0.116 - 0.011, p.y - 1.379)) - 0.0075, flou));
  c = mix(c, blanc, dedans(oeil, flou));
  // sourcils fins : trop minces pour être sculptés, ils sont peints
  float sx = (x - 0.125) / 0.082;
  float sy = p.y - 1.459 + sx * sx * 0.013 - sx * 0.004 + uTraits.z * 0.02 * smoothstep(0.4, -1.0, sx);
  float sourcil = max(abs(sy) - 0.0165 * uTraits.y * (1.0 - 0.45 * smoothstep(-0.6, 1.0, sx)), (abs(sx) - 1.0) * 0.07);
  c = mix(c, uSourcils, dedans(sourcil, flou) * fin);
  // bouche : un trait assuré ; lèvres dessinées pour les traits fins, dents quand il rit
  float large = mix(0.066, 0.062, fin);
  float dx = p.x + large * 0.12 * uTraits.w;
  float b = abs(dx) / large;
  float ba = max(0.0, 1.0 - b * b);
  float ligne = 1.188 + b * b * mix(-0.008, 0.016, uTraits.w) + clamp(dx / large, -1.0, 1.0) * -0.005 * uTraits.w;
  float bord = (b - 1.0) * 0.05;
  float levre = max(max(p.y - ligne - 0.017 * ba * (1.0 - 0.3 * exp(-b * b * 30.0)), ligne - 0.024 * ba - p.y), bord);
  c = mix(c, uLevres, dedans(levre, flou) * fin);
  c = mix(c, c * 1.35, dedans(length(vec2(dx / 0.022, (p.y - ligne + 0.013) / 0.005)) - 1.0, 0.3) * 0.5 * fin);
  float rire = smoothstep(0.6, 1.0, uTraits.w) * 0.034 * ba;
  c = mix(c, vec3(0.9), dedans(max(max(p.y - ligne, ligne - rire - p.y), bord), flou) * step(0.6, uTraits.w));
  c = mix(c, encre, dedans(max(abs(p.y - ligne) - mix(0.0065, 0.0042, fin), bord), flou));
  return c;
}
`;
