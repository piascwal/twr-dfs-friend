/* Images et modèles du monde 3D, copiés de la banque (sprites/monde3d) et chargés une seule fois :
   matières peintes du sol et des murs, et la végétation (un seul fichier, un modèle par nom). */
import {
  BufferAttribute,
  BufferGeometry,
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Material,
  Mesh,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const RACINE = './sprites/monde3d';
/** Les matières du sol, dans l'ordre des couches lues par le terrain. */
export const MATIERES = ['herbe', 'sousbois', 'sentier', 'dalles', 'roche'] as const;
const COTE_MATIERE = 512;

export interface PieceModele {
  geometrie: BufferGeometry;
  materiau: Material;
}

export interface RessourcesMonde {
  couleurs: DataArrayTexture;
  normales: DataArrayTexture;
  mur: Texture;
  modeles: Map<string, PieceModele[]>;
}

async function pixels(url: string): Promise<Uint8ClampedArray> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const toile = document.createElement('canvas');
  toile.width = toile.height = COTE_MATIERE;
  const ctx = toile.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas 2D indisponible');
  ctx.drawImage(image, 0, 0, COTE_MATIERE, COTE_MATIERE);
  return ctx.getImageData(0, 0, COTE_MATIERE, COTE_MATIERE).data;
}

/** Empile une image de chaque matière dans une seule texture à plusieurs couches. */
async function empile(suffixe: 'c' | 'n'): Promise<DataArrayTexture> {
  const couches = await Promise.all(MATIERES.map((m) => pixels(`${RACINE}/${m}-${suffixe}.webp`)));
  const taille = COTE_MATIERE * COTE_MATIERE * 4;
  const donnees = new Uint8Array(taille * couches.length);
  couches.forEach((c, i) => donnees.set(c, i * taille));
  const t = new DataArrayTexture(donnees, COTE_MATIERE, COTE_MATIERE, couches.length);
  t.format = RGBAFormat;
  if (suffixe === 'c') t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Les positions du fichier sont compressées entre -1 et 1 : on les repasse en nombres réels. */
function decompresse(source: BufferGeometry): BufferGeometry {
  const g = new BufferGeometry();
  g.setIndex(source.getIndex());
  for (const nom of ['position', 'normal', 'uv']) {
    const a = source.getAttribute(nom);
    if (!a) continue;
    const valeurs = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < a.itemSize; k++) valeurs[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(nom, new BufferAttribute(valeurs, a.itemSize));
  }
  return g;
}

async function chargeModeles(): Promise<Map<string, PieceModele[]>> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${RACINE}/nature.glb`);
  gltf.scene.updateMatrixWorld(true);
  const modeles = new Map<string, PieceModele[]>();
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const nom = modeleDe(o.name) ?? modeleDe(o.parent?.name ?? '') ?? o.name;
    const geometrie = decompresse(o.geometry as BufferGeometry).applyMatrix4(o.matrixWorld);
    if (!geometrie.getAttribute('normal')) geometrie.computeVertexNormals();
    const pieces = modeles.get(nom) ?? [];
    pieces.push({ geometrie, materiau: o.material as Material });
    modeles.set(nom, pieces);
  });
  return modeles;
}

/** « Pine_4_1 » (deuxième matière du pin 4) est une pièce du modèle « Pine_4 ». */
const modeleDe = (nom: string): string | null =>
  /^([A-Z][A-Za-z_]*?_(?:\d|Common(?:_\w+?)?|\w+?_\d)(?:_(?:Group|Big))?)(?:_\d+)?$/.exec(nom)?.[1] ?? null;

let charge: Promise<RessourcesMonde> | null = null;

/** Charge les ressources du monde (une seule fois) ; `avance` reçoit la part chargée. */
export function chargeMonde(avance: (part: number) => void = () => {}): Promise<RessourcesMonde> {
  charge ??= (async (): Promise<RessourcesMonde> => {
    let faits = 0;
    const suis = async <T>(p: Promise<T>): Promise<T> => {
      const v = await p;
      avance(++faits / 4);
      return v;
    };
    const mur = suis(new TextureLoader().loadAsync(`${RACINE}/mur-c.webp`));
    const [couleurs, normales, modeles] = await Promise.all([
      suis(empile('c')),
      suis(empile('n')),
      suis(chargeModeles()),
    ]);
    const m = await mur;
    m.wrapS = m.wrapT = RepeatWrapping;
    m.colorSpace = SRGBColorSpace;
    m.anisotropy = 4;
    return { couleurs, normales, mur: m, modeles };
  })();
  return charge;
}
