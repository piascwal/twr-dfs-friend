/* Les motifs des tissus, des cheveux et de la peau, dessinés par la carte graphique : ils restent nets même
   quand le maillage est grossier. Le numéro du motif et sa seconde teinte voyagent avec chaque sommet. */

import { GLSL_BOUILLE } from './traits-cartoon';

export const MOTIFS = {
  aucun: 0,
  /** Mèches dont la couleur vire à la seconde teinte en descendant. */
  degrade: 2,
  /** Fleurs à cinq pétales semées sur le tissu. */
  fleurs: 3,
  /** Poils ras mêlés : barbe poivre et sel, tempes rasées. */
  ras: 5,
  /** Paillettes qui accrochent la lumière. */
  paillettes: 6,
  /** Encre sous la peau. */
  tatouage: 7,
  /** Frises brodées. */
  frises: 8,
  /** Pelage. */
  pelage: 9,
  /** Yeux et bouche peints sur la tête (traits-cartoon.ts). */
  bouille: 11,
} as const;

export type Motif = keyof typeof MOTIFS;

const BRUIT = /* glsl */ `
float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hasard(i), hasard(i + vec2(1.0, 0.0)), f.x), mix(hasard(i + vec2(0.0, 1.0)), hasard(i + vec2(1.0)), f.x), f.y);
}
/* Bruit lisse dans l'espace, sans couture d'une face à l'autre. */
float bruit3(vec3 p) {
  float h = floor(p.z), f = p.z - h;
  f = f * f * (3.0 - 2.0 * f);
  return mix(bruit(p.xy + h * 17.3), bruit(p.xy + (h + 1.0) * 17.3), f);
}
vec2 aPlat(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.z > a.x && a.z > a.y ? p.xy : a.x > a.y ? p.zy : p.xz;
}
/* Déroule le tissu autour du corps ; les manches se lisent à plat. */
vec2 autour(vec3 p, vec3 n) {
  if (abs(p.x) > 0.21 && p.y > 0.98) return aPlat(p, n) + 3.0;
  return vec2(atan(p.x, p.z) * (p.y > 0.95 ? 0.17 : 0.28), p.y);
}
`;

const FLEURS = /* glsl */ `
vec3 fleur(vec3 fond, vec3 vive, vec2 uv) {
  vec2 q = uv / 0.074;
  q.x += mod(floor(q.y), 2.0) * 0.5;
  vec2 c = floor(q);
  float h = hasard(c);
  vec2 d = fract(q) - 0.5 - (vec2(h, hasard(c + 7.0)) - 0.5) * 0.26;
  float r = length(d);
  float a = atan(d.y, d.x) + h * 6.28;
  float petale = (0.27 + 0.1 * h) * (0.78 + 0.22 * cos(a * 5.0));
  float feuille = (0.42 + 0.06 * h) * pow(abs(cos(a * 1.5 + 0.5)), 6.0);
  vec3 t = h < 0.4 ? vive : h < 0.72 ? vec3(0.86, 0.62, 0.42) : vive * vec3(0.72, 0.5, 0.5);
  vec3 col = mix(fond, vec3(0.13, 0.12, 0.035), 1.0 - smoothstep(feuille - 0.03, feuille + 0.02, r));
  col = mix(col, t * (0.65 + 0.9 * r / petale * 0.55), 1.0 - smoothstep(petale - 0.03, petale + 0.03, r));
  return mix(col, vec3(0.55, 0.07, 0.03), 1.0 - smoothstep(0.05, 0.08, r));
}
`;

/** À placer avant le programme : le bruit et les fonctions de motif. */
export const GLSL_MOTIFS = `${BRUIT}${FLEURS}${GLSL_BOUILLE}`;

/** Change `diffuseColor` et donne à `relief` la hauteur (mètres) des fibres et des plis. */
export const GLSL_MOTIF_COULEUR = /* glsl */ `
float relief = 0.0;
int motif = int(vMotif.x * 255.0 + 0.5);
vec3 teinte2 = vMotif.yzw * vMotif.yzw;
vec3 pb = vBase;
if (motif == 2) {
  // grandes mèches franches, plus claires vers les pointes
  float a = atan(pb.x, pb.z + 0.05);
  float onde = a * 7.0 + sin(pb.y * 5.0 + a * 3.0) * 0.35;
  float dehors = smoothstep(0.45, 0.8, abs(dot(normalize(vNormaleLocale.xz + 1e-4), normalize(pb.xz + vec2(0.0, 0.05)))));
  float dent = abs(fract(onde) - 0.5) * 2.0 * dehors;
  float vire = pb.y + dent * 0.2 + sin(floor(onde) * 2.4) * 0.09;
  vec3 mi = mix(diffuseColor.rgb, teinte2, 0.42);
  float fl = max(fwidth(vire), 0.004);
  diffuseColor.rgb = mix(diffuseColor.rgb, mi, smoothstep(1.36 + fl, 1.36 - fl, vire));
  diffuseColor.rgb = mix(diffuseColor.rgb, teinte2, smoothstep(1.09 + fl, 1.09 - fl, vire));
  float sillon = smoothstep(0.75, 1.0, dent);
  relief = -sillon * 0.012;
  diffuseColor.rgb *= 1.0 - 0.35 * sillon;
} else if (motif == 3) {
  diffuseColor.rgb = fleur(diffuseColor.rgb, teinte2, autour(pb, vNormaleLocale) * 0.6);
} else if (motif == 5) {
  float net = 1.0 - smoothstep(0.25, 1.0, fwidth(pb.y) * 300.0);
  float g = mix(0.5, bruit3(pb * vec3(420.0, 170.0, 420.0)), net) * 0.6 + bruit3(pb * vec3(80.0, 45.0, 80.0)) * 0.4;
  diffuseColor.rgb = mix(diffuseColor.rgb, teinte2, smoothstep(0.3, 0.8, g));
  relief = g * 0.0015;
} else if (motif == 6) {
  vec2 q = autour(pb, vNormaleLocale) / 0.0125;
  q.x += mod(floor(q.y), 2.0) * 0.5;
  float h = hasard(floor(q));
  float net = 1.0 - smoothstep(0.2, 0.9, fwidth(q.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, teinte2, smoothstep(0.5, 1.0, h)) * mix(1.0, 0.7 + 0.6 * h * h + (1.0 - length(fract(q) - 0.5)) * 0.3, net);
} else if (motif == 7) {
  vec2 uv = pb.xy + vec2(pb.z, 0.0);
  float n = abs(bruit(uv * 34.0) - 0.5) + abs(bruit(uv * 62.0 + 9.0) - 0.5) * 0.5;
  diffuseColor.rgb = mix(teinte2, diffuseColor.rgb, 0.28 + 0.72 * smoothstep(0.1, 0.2, n));
} else if (motif == 8) {
  vec2 uv = autour(pb, vNormaleLocale);
  float bande = fract(uv.y / 0.13);
  float dents = abs(fract(uv.x / 0.05) - 0.5) * 2.0;
  float trait1 = step(0.12, bande) * step(bande, 0.18) + step(0.72, bande) * step(bande, 0.78);
  float losange = 1.0 - smoothstep(0.42, 0.5, abs(bande - 0.45) * 3.4 + dents * 0.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, teinte2, clamp(trait1 + losange, 0.0, 1.0));
} else if (motif == 9) {
  float n = bruit(pb.xz * 70.0 + pb.y * 30.0) * 0.5 + bruit(vec2(pb.y * 60.0, pb.z * 25.0 + pb.x * 40.0)) * 0.5;
  diffuseColor.rgb = mix(diffuseColor.rgb, teinte2, smoothstep(0.5, 0.9, n));
  relief = n * 0.012;
} else if (motif == 11) {
  diffuseColor.rgb = bouille(diffuseColor.rgb, pb);
}
`;

/** Penche la lumière selon le relief du motif. */
export const GLSL_MOTIF_RELIEF = /* glsl */ `
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  vec3 pli = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2);
  normal = normalize(abs(det) * normal - pli);
}
`;
