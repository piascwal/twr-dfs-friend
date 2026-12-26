/* Une foule : tous les personnages d'un même modèle, dessinés d'un coup. Les positions des os de chacun sont
   écrites dans une texture que la carte graphique relit pour plier le maillage. */
import {
  BufferGeometry,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  RGBAFormat,
  type Color,
  type Material,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { SOLEIL } from './soleil';
import { habille } from './materiaux';
import { GLSL_MOTIF_COULEUR, GLSL_MOTIF_RELIEF, GLSL_MOTIFS } from './motifs';
import { uniformesVisage, type TraitsVisage } from './traits-visage';
import { GLSL_APLATS, contour } from './encre';
import { NOMBRE_OS } from './sculpture/os';

const IDENTITE = new Matrix4();
/** Trois lignes de matrice par os. */
const LARGEUR = NOMBRE_OS * 3;

const SOMMETS_ENTETE = /* glsl */ `
#include <common>
uniform sampler2D uOs;
attribute vec4 aOs;
attribute vec4 aPoids;
mat4 osDe(float i) {
  int c = int(i) * 3;
  int l = gl_InstanceID;
  vec4 a = texelFetch(uOs, ivec2(c, l), 0);
  vec4 b = texelFetch(uOs, ivec2(c + 1, l), 0);
  vec4 d = texelFetch(uOs, ivec2(c + 2, l), 0);
  return transpose(mat4(a, b, d, vec4(0.0, 0.0, 0.0, 1.0)));
}
`;
const PLIE = /* glsl */ `
mat4 pli = osDe(aOs.x) * aPoids.x + osDe(aOs.y) * aPoids.y + osDe(aOs.z) * aPoids.z + osDe(aOs.w) * aPoids.w;
`;

/** Ajoute la lecture des os au programme des sommets. */
function plie(s: WebGLProgramParametersWithUniforms, os: DataTexture): void {
  s.uniforms.uOs = { value: os };
  s.vertexShader = s.vertexShader.replace('#include <common>', SOMMETS_ENTETE);
  if (!s.vertexShader.includes('USE_DISPLACEMENTMAP'))
    s.vertexShader = s.vertexShader
      .replace('#include <beginnormal_vertex>', `${PLIE}vec3 objectNormal = mat3(pli) * normal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (pli * vec4(position, 1.0)).xyz;');
  else
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `${PLIE}vec3 transformed = (pli * vec4(position, 1.0)).xyz;`,
    );
}

const FRAGMENTS = /* glsl */ `
varying vec4 vMatiere;
varying vec4 vEquipe;
varying vec2 vEtat;
varying vec4 vMotif;
varying vec3 vBase;
uniform sampler2D uPierre;
${GLSL_MOTIFS}`;

/** Matière des personnages : couleur et matière par sommet, tissu d'équipe, éclair de coup, transparence. */
function matiere(os: DataTexture, visage: TraitsVisage | undefined, encre: boolean): MeshStandardMaterial {
  const m = habille(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), {
    lisere: encre ? 0.22 : 0.5,
  });
  const avant = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (s, r): void => {
    avant(s, r);
    plie(s, os);
    s.uniforms.uPierre = PIERRE;
    Object.assign(s.uniforms, uniformesVisage(visage));
    s.vertexShader = s.vertexShader
      .replace(
        'uniform sampler2D uOs;',
        'uniform sampler2D uOs;\nattribute vec4 aMatiere;\nattribute vec4 aEquipe;\nattribute vec2 aEtat;\nattribute vec4 aMotif;\nvarying vec4 vMotif;\nvarying vec3 vBase;\nvarying vec4 vMatiere;\nvarying vec4 vEquipe;\nvarying vec2 vEtat;',
      )
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvMatiere = aMatiere;\nvEquipe = aEquipe;\nvEtat = aEtat;\nvMotif = aMotif;\nvBase = position;',
      );
    if (visage) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', SANS_OMBRE_PROPRE);
    if (encre) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', GLSL_APLATS);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENTS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${GLSL_MOTIF_COULEUR}
        diffuseColor.rgb *= mix(vec3(1.0), vEquipe.rgb, vMatiere.a);
        if (vMatiere.g > 0.88) {
          vec3 nl = pow(abs(vNormaleLocale), vec3(4.0));
          nl /= nl.x + nl.y + nl.z;
          vec3 pl = vLocal / 2.6;
          vec3 pierre = texture2D(uPierre, pl.zy).rgb * nl.x + texture2D(uPierre, pl.xz).rgb * nl.y + texture2D(uPierre, pl.xy).rgb * nl.z;
          diffuseColor.rgb *= mix(vec3(1.0), pierre * 2.7, 0.75) * 0.8;
        }
        float or = 1.0 - vEquipe.a;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.62, 0.2) * (0.3 + 1.05 * sqrt(dot(diffuseColor.rgb, vec3(0.34)))), or);
        float grainT = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        if (vEtat.y < 0.99 && grainT > vEtat.y) discard;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = mix(0.34, vMatiere.g, vEquipe.a);',
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${GLSL_MOTIF_RELIEF}`)
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nfloat mat1 = mix(1.0, 0.22, smoothstep(0.42, 0.7, vMatiere.g) * (1.0 - vMatiere.r) * vEquipe.a);\nmaterial.specularColor *= mat1;\nmaterial.specularColorBlended *= mat1;\nmaterial.specularF90 *= mat1;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        'float metalnessFactor = mix(0.95, vMatiere.r, vEquipe.a);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance = diffuseColor.rgb * vMatiere.b * (1.5 + 0.3 * sin(uTemps * 3.0)) + diffuseColor.rgb * 0.07;
        totalEmissiveRadiance += mix(vec3(0.0), vec3(1.6, 1.4, 1.2), vEtat.x);`,
      );
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = (): string =>
    `foule/${encre ? 'encre' : ''}/${visage ? 'figurine' : ''}/${cle()}`;
  return m;
}

function profondeur(os: DataTexture): Material {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.onBeforeCompile = (s): void => plie(s, os);
  m.customProgramCacheKey = (): string => 'foule-ombre';
  return m;
}

/** Une figurine lit l'ombre un pas plus près du soleil : celle des murs l'atteint, jamais celle de sa coiffure. */
const [SX, SY, SZ] = SOLEIL.clone().normalize().toArray();
const SANS_OMBRE_PROPRE = `worldPosition.xyz += vec3(${SX.toFixed(3)}, ${SY.toFixed(3)}, ${SZ.toFixed(3)}) * 1.1;
#include <shadowmap_vertex>`;

/** Texture des pierres, partagée par toutes les foules (donnée une fois les images chargées). */
const PIERRE: { value: Texture | null } = { value: null };
export const poseTexturePierre = (t: Texture): void => {
  PIERRE.value = t;
};

export interface EtatInstance {
  couleur: Color;
  /** Éclair blanc quand il est touché (0 à 1). */
  eclair?: number;
  opacite?: number;
  /** Coulé dans l'or (statue du héros). */
  statue?: boolean;
}

export class Foule {
  readonly mesh: InstancedMesh;
  private readonly os: DataTexture;
  private readonly donnees: Float32Array;
  private readonly equipe: InstancedBufferAttribute;
  private readonly etat: InstancedBufferAttribute;
  /** Trait d'encre autour des personnages dessinés. */
  private readonly trait: InstancedMesh | null = null;
  private n = 0;

  constructor(
    geometrie: BufferGeometry,
    private readonly max: number,
  ) {
    this.donnees = new Float32Array(LARGEUR * max * 4);
    this.os = new DataTexture(this.donnees, LARGEUR, max, RGBAFormat, FloatType);
    this.equipe = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.etat = new InstancedBufferAttribute(new Float32Array(max * 2), 2);
    const visage = geometrie.userData.visage as TraitsVisage | undefined;
    const encre = geometrie.userData.encre === true;
    const g = geometrie.clone();
    g.setAttribute('aEquipe', this.equipe);
    g.setAttribute('aEtat', this.etat);
    this.mesh = new InstancedMesh(g, matiere(this.os, visage, encre), max);
    for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, IDENTITE);
    this.mesh.customDepthMaterial = profondeur(this.os);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    if (encre) {
      this.trait = contour(g, max, (s) => plie(s, this.os));
      this.mesh.add(this.trait);
    }
  }

  commence(): void {
    this.n = 0;
  }

  /** Ajoute un personnage : ses matrices d'os (déjà placées dans le monde) et son apparence. */
  ajoute(os: readonly Matrix4[], e: EtatInstance): void {
    if (this.n >= this.max) return;
    let o = this.n * LARGEUR * 4;
    for (let i = 0; i < NOMBRE_OS; i++) {
      const m = (os[i] ?? IDENTITE).elements;
      for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) this.donnees[o++] = m[c * 4 + l] ?? 0;
    }
    this.equipe.setXYZW(this.n, e.couleur.r, e.couleur.g, e.couleur.b, e.statue ? 0 : 1);
    this.etat.setXY(this.n, e.eclair ?? 0, e.opacite ?? 1);
    this.n++;
  }

  finit(): void {
    this.mesh.count = this.n;
    if (this.trait) this.trait.count = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    this.os.needsUpdate = this.equipe.needsUpdate = this.etat.needsUpdate = true;
  }
}
