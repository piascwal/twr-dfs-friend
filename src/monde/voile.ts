/* Le brouillard de guerre, tel que le lisent les programmes de la carte graphique. */

/** Couleurs éteintes hors de vue, presque nuit sur ce qui n'est pas exploré. */
export const GLSL_BRUME = /* glsl */ `
uniform sampler2D uBrume;
uniform float uVoile;
uniform float uTaille;
uniform float uTemps;
vec3 voile(vec3 c, vec3 p) {
  if (uVoile < 0.5) return c;
  vec2 b = texture2D(uBrume, clamp(p.xz / uTaille, 0.004, 0.996)).rg;
  float bord = max(max(-p.x, p.x - uTaille), max(-p.z, p.z - uTaille));
  b *= 1.0 - smoothstep(0.0, 14.0, bord) * 0.75;
  float gris = dot(c, vec3(0.3, 0.55, 0.15));
  vec3 memoire = mix(vec3(gris), c, 0.45) * vec3(0.27, 0.33, 0.48);
  float nuee = 0.5 + 0.5 * sin(p.x * 0.09 + uTemps * 0.13) * sin(p.z * 0.11 - uTemps * 0.1);
  vec3 inconnu = c * vec3(0.045, 0.06, 0.1) + vec3(0.006, 0.01, 0.02) * (0.6 + nuee);
  return mix(mix(inconnu, memoire, smoothstep(0.05, 0.9, b.g)), c, smoothstep(0.1, 0.85, b.r));
}
`;
