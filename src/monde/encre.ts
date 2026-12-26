/* Le rendu « dessin animé » : la lumière est ramenée à trois tons francs, et un trait d'encre cerne la
   silhouette. Le trait garde la même épaisseur à l'écran, de loin comme de près. */
import {
  BackSide,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type BufferGeometry,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { habille } from './materiaux';

/** Remplace la sortie du matériau : trois tons (ombre, demi-ton, lumière) et un reflet net. */
export const GLSL_APLATS = /* glsl */ `
{
  vec3 base = max(diffuseColor.rgb, vec3(0.004));
  float recu = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.34)) / dot(base, vec3(0.34));
  float bf = max(fwidth(recu), 0.02);
  float demi = smoothstep(0.42 - bf, 0.42 + bf, recu);
  float clair = smoothstep(0.92 - bf, 0.92 + bf, recu);
  vec3 ton = mix(vec3(0.36, 0.34, 0.5), vec3(0.74, 0.7, 0.74), demi);
  ton = mix(ton, vec3(1.14, 1.08, 0.98), clair);
  float brille = dot(reflectedLight.directSpecular, vec3(0.34));
  vec3 aplat = base * ton + totalEmissiveRadiance;
  aplat += (vec3(0.25) + base * 0.6) * smoothstep(0.35, 0.42, brille) * (1.0 - smoothstep(0.5, 0.75, vMatiere.g) * 0.85);
  outgoingLight = aplat;
}
#include <opaque_fragment>`;

const IDENTITE = new Matrix4();

/** La même foule, vue de l'intérieur et légèrement gonflée : il n'en reste que le tour. */
export function contour(
  g: BufferGeometry,
  max: number,
  plie: (s: WebGLProgramParametersWithUniforms) => void,
): InstancedMesh {
  const m = habille(new MeshBasicMaterial({ color: 0x120b12, side: BackSide }));
  const avant = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (s, r): void => {
    avant(s, r);
    plie(s);
    s.vertexShader = s.vertexShader
      .replace(
        'uniform sampler2D uOs;',
        'uniform sampler2D uOs;\nattribute vec2 aEtat;\nvarying float vOpacite;',
      )
      .replace(
        'vec3 transformed = (pli * vec4(position, 1.0)).xyz;',
        `mat4 pli = osDe(aOs.x) * aPoids.x + osDe(aOs.y) * aPoids.y + osDe(aOs.z) * aPoids.z + osDe(aOs.w) * aPoids.w;
        vec3 transformed = (pli * vec4(position, 1.0)).xyz;
        vOpacite = aEtat.y;
        float loin = -(viewMatrix * vec4(transformed, 1.0)).z;
        transformed += normalize(mat3(pli) * normal) * min(0.005 * loin / projectionMatrix[1][1], 0.03);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOpacite;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (vOpacite < 0.6) discard;');
  };
  m.customProgramCacheKey = (): string => 'foule-encre';
  const mesh = new InstancedMesh(g, m, max);
  for (let i = 0; i < max; i++) mesh.setMatrixAt(i, IDENTITE);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}
