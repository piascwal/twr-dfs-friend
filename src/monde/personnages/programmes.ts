/* Les programmes qui dessinent les personnages : une image dressée face à nous, ou couchée au sol. Le corps garde
   ses couleurs d'origine ; un héros peut seulement s'entourer d'un liseré lumineux. */
import { COS, LOIN, PRES, SIN } from '../projection';

const f = (v: number): string => v.toFixed(6);

/** Le soleil sous lequel la carte est peinte (cuisson/lumiere.ts), vu de l'écran : droite, haut du ciel, fond. */
const SOLEIL = { droite: -0.62, haut: 0.95, devant: -0.18 };

export const SOMMETS = /* glsl */ `
attribute vec4 aPied;    // x, hauteur, y, pose : 0 dressé, 1 à plat, 2 ombre portée
attribute vec4 aTaille;  // largeur, hauteur, pied, élan
attribute vec4 aCase;
attribute vec4 aTeinte;  // couleur, peinture
attribute vec2 aEtat;    // éclair, opacité
attribute vec4 aAllure;  // demi-tour (cosinus, sinus), étirement, penché
uniform vec2 uDroite;
uniform vec2 uDevant;
varying vec2 vUv;
varying vec4 vTeinte;
varying vec2 vEtat;
#ifdef LISERE
attribute vec4 aContour; // couleur, force
varying vec4 vCase;
varying vec4 vContour;
varying float vMiroir;
#endif
void main() {
  float y = (uv.y * aTaille.y - aTaille.z) * aAllure.z;
  float x = position.x * aTaille.x / aAllure.z + aTaille.w * (0.18 * aTaille.y + 0.2 * y) + aAllure.w * y;
  vec3 devant = vec3(uDevant.x, 0.0, uDevant.y);
  vec3 droite = vec3(uDroite.x, 0.0, uDroite.y);
  vec3 haut = mix(vec3(0.0, ${f(1 / COS)}, 0.0), devant * ${f(1 / SIN)}, min(1.0, aPied.w));
  vec3 large = droite * aAllure.x + devant * aAllure.y;
  if (aPied.w > 1.5) {
    // l'ombre a l'épaisseur d'un corps, pas celle d'une feuille : elle s'étale en travers du soleil
    vec3 fuite = droite * ${f(-SOLEIL.droite / SOLEIL.haut)} - devant * ${f(SOLEIL.devant / SOLEIL.haut)};
    haut = fuite * ${f(1 / COS)};
    large = normalize(cross(fuite, vec3(0.0, 1.0, 0.0))) * sign(aAllure.x);
  }
  vec3 p = aPied.xyz + large * x + haut * y;
  vUv = aCase.xy + vec2(uv.x, 1.0 - uv.y) * aCase.zw;
  vTeinte = aTeinte;
  vEtat = aEtat;
  #ifdef LISERE
  vCase = aCase;
  vContour = aContour;
  vMiroir = aAllure.x < 0.0 ? -1.0 : 1.0;
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z -= ${f((2 * 0.55) / (LOIN - PRES))};
}`;

const LISERE = /* glsl */ `
#ifdef LISERE
varying vec4 vCase;
varying vec4 vContour;
varying float vMiroir;
/** Relit l'image à côté, sans déborder sur la case voisine ; \`d\` : vers la droite et le haut, en parts de case. */
vec4 voisin(vec2 d, float flou) {
  vec2 p = vUv + vec2(d.x * vMiroir, -d.y) * vCase.zw;
  return textureLod(uImage, clamp(p, vCase.xy + vCase.zw * 0.02, vCase.xy + vCase.zw * 0.98), flou);
}
float autour() {
  const float P = 0.017;
  float m = max(max(voisin(vec2(P, 0.0), 1.0).a, voisin(vec2(-P, 0.0), 1.0).a), max(voisin(vec2(0.0, P), 1.0).a, voisin(vec2(0.0, -P), 1.0).a));
  const float D = 0.012;
  return max(m, max(max(voisin(vec2(D, D), 1.0).a, voisin(vec2(-D, D), 1.0).a), max(voisin(vec2(D, -D), 1.0).a, voisin(vec2(-D, -D), 1.0).a)));
}
#endif`;

export const FRAGMENTS = /* glsl */ `
uniform sampler2D uImage;
uniform float uCache;
varying vec2 vUv;
varying vec4 vTeinte;
varying vec2 vEtat;
${LISERE}
void main() {
  #ifdef OMBRE
  float ombre = textureLod(uImage, vUv, 2.0).a * vEtat.y;
  if (ombre < 0.02) discard;
  gl_FragColor = vec4(vec3(0.02, 0.035, 0.08) * ombre, ombre);
  #else
  vec4 t = texture2D(uImage, vUv);
  float lisere = 0.0;
  #ifdef LISERE
  if (uCache < 0.5 && vContour.a > 0.0) lisere = autour() * (1.0 - t.a) * vContour.a * vEtat.y;
  #endif
  if (t.a < 0.06 && lisere < 0.06) discard;
  vec3 c = t.rgb / max(t.a, 0.001);
  float haut = max(c.r, max(c.g, c.b));
  float ecart = haut - min(c.r, min(c.g, c.b));
  if (vTeinte.a > 2.5) c *= vTeinte.rgb;
  else if (vTeinte.a > 1.5) c = vec3(1.0, 0.76, 0.33) * (0.22 + 1.05 * dot(c, vec3(0.35, 0.5, 0.15)));
  else if (vTeinte.a > 0.5) c = mix(c, vTeinte.rgb * (0.5 + 0.5 * haut), smoothstep(0.74, 0.82, haut) * (1.0 - smoothstep(0.09, 0.13, ecart)));
  c = mix(c, vec3(1.0), vEtat.x);
  float a = t.a * vEtat.y;
  if (uCache > 0.5) { c = mix(c * 0.5, vTeinte.rgb, 0.45); a *= 0.5; }
  gl_FragColor = vec4(c * a, a);
  #ifdef LISERE
  gl_FragColor += vec4(vContour.rgb, 1.0) * lisere;
  #endif
  #endif
}`;
