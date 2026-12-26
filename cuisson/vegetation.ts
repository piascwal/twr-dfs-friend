/* La forêt : où pousse chaque plante (arbres du terrain, lisières, sous-bois, herbes, rochers), et leur
   dessin par paquets d'une même espèce, rangés par secteur pour ne dessiner que ce qui est à l'écran. */
import {
  Box3,
  Color,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Texture,
} from 'three';
import { CASE, TAILLE_CARTE } from '../src/donnees/reglages';
import { bruit } from '../src/simulation/alea';
import { HERBES } from '../src/simulation/lieux';
import { CASES, SOL, solEn, TERRAIN } from '../src/simulation/terrain';
import { sansArbre } from '../src/monde/decor';
import { habille } from './materiaux';
import { hauteurSol, MARGE, onde } from '../src/monde/relief';
import type { PieceModele, RessourcesMonde } from './matieres';

export interface Plant {
  modele: string;
  x: number;
  y: number;
  taille: number;
  angle: number;
  /** Teinte multipliée à la couleur du modèle. */
  teinte: number;
}

/** Côté d'un secteur, en mètres. */
const SECTEUR = 28;

const FEUILLUS = ['CommonTree_2', 'CommonTree_3', 'CommonTree_5'];
const PINS = ['Pine_1', 'Pine_4', 'Pine_5'];
const ROCHERS = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
const TOUFFES = ['Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Tall'];
const FLEURS = ['Flower_3_Group', 'Flower_4_Group'];

const VERTS = [0xffffff, 0xd8f0d0, 0xfff0b8, 0xc8e6e0];
const PINEDE = [0xc8e0e6, 0xa8d0d8, 0xe0f0d0];

const un = <T>(liste: readonly T[], v: number): T => liste[Math.floor(v * liste.length) % liste.length]!;

function arbre(x: number, y: number, sel: number, plants: Plant[]): void {
  const a = bruit(sel, 1, 51);
  const b = bruit(sel, 2, 52);
  const pinede = onde(x, y, 30, 53) > 0.52;
  plants.push({
    modele: pinede ? un(PINS, a) : un(FEUILLUS, a),
    x: x + (a - 0.5) * 0.9,
    y: y + (b - 0.5) * 0.9,
    taille: 0.62 + b * 0.3,
    angle: a * 6.28,
    teinte: pinede ? un(PINEDE, b) : un(VERTS, b),
  });
}

/** Ceinture de montagnes boisées autour de la carte. */
function lisiere(plants: Plant[]): void {
  for (let i = 0; i < 620; i++) {
    const x = -MARGE + bruit(i, 3, 54) * (TAILLE_CARTE + 2 * MARGE);
    const y = -MARGE + bruit(i, 4, 55) * (TAILLE_CARTE + 2 * MARGE);
    const dehors = x < 0 || y < 0 || x > TAILLE_CARTE || y > TAILLE_CARTE;
    if (dehors) arbre(x, y, i + 9000, plants);
  }
}

function plante(
  plants: Plant[],
  modele: string,
  x: number,
  y: number,
  sel: number,
  taille: number,
  teinte = 0xffffff,
): void {
  plants.push({
    modele,
    x,
    y,
    taille: taille * (0.75 + bruit(sel, 5, 56) * 0.5),
    angle: bruit(sel, 6, 57) * 6.28,
    teinte,
  });
}

/** Roseaux et grandes feuilles au bord de l'eau. */
function rive(cx: number, cy: number, plants: Plant[], densite: number): void {
  const i = cy * CASES + cx;
  const mouille = [-1, 1, -CASES, CASES].some(
    (d) => TERRAIN[i + d] === SOL.eau || TERRAIN[i + d] === SOL.mare,
  );
  if (!mouille) return;
  const place = (k: number): [number, number] => [
    (cx + bruit(i, k, 78)) * CASE,
    (cy + bruit(i, k, 79)) * CASE,
  ];
  for (let k = 0; k < Math.round(5 * densite); k++)
    plante(plants, 'Grass_Wispy_Tall', ...place(k), i * 3 + k, 1.05, 0x8fa860);
  if (bruit(cx, cy, 80) > 0.6) plante(plants, 'Plant_1_Big', ...place(9), i, 0.5, 0xb4dca0);
}

/** Tapis de fleurs dans les prés, d'une seule espèce par endroit. */
function tapis(cx: number, cy: number, plants: Plant[], densite: number): void {
  const i = cy * CASES + cx;
  if (onde(cx * CASE, cy * CASE, 8, 81) < 0.7) return;
  const modele = onde(cx * CASE, cy * CASE, 20, 82) > 0.5 ? 'Flower_3_Group' : 'Flower_4_Group';
  for (let k = 0; k < Math.round(3 * densite); k++)
    plante(plants, modele, (cx + bruit(i, k, 83)) * CASE, (cy + bruit(i, k, 84)) * CASE, i * 5 + k, 0.4);
}

/** Une case d'herbe : touffes, fleurs, fougères et petits rochers, selon l'endroit. */
function garnit(cx: number, cy: number, plants: Plant[], densite: number): void {
  const i = cy * CASES + cx;
  const place = (k: number): [number, number] => [
    (cx + bruit(i, k, 58)) * CASE,
    (cy + bruit(i, k, 59)) * CASE,
  ];
  const voisin = [-1, 1, -CASES, CASES].some((d) => {
    const s = TERRAIN[i + d];
    return s === SOL.arbre || s === SOL.roche;
  });
  const pre = onde(cx * CASE, cy * CASE, 12, 60);
  const touffes = Math.round((voisin ? 3 : pre > 0.5 ? 2.4 : 0.6) * densite);
  for (let k = 0; k < touffes; k++) {
    const [x, y] = place(k + 10);
    plante(plants, un(TOUFFES, bruit(i, k, 61)), x, y, i * 7 + k, 0.62, pre > 0.6 ? 0x9c9a5c : 0x6f8f58);
  }
  const v = bruit(cx, cy, 62);
  const [x, y] = place(1);
  if (voisin && v > 0.62)
    plante(plants, v > 0.9 ? 'Bush_Common' : 'Bush_Common_Flowers', x, y, i, 0.85, 0xc4dca8);
  else if (voisin && v > 0.42) plante(plants, 'Fern_1', x, y, i, 0.24, 0x9fc58f);
  else if (voisin && v < 0.06) plante(plants, 'Mushroom_Common', x, y, i, 1.4);
  else if (pre > 0.55 && v > 0.8) plante(plants, un(FLEURS, bruit(i, 2, 63)), x, y, i, 0.42);
  else if (v < 0.05)
    plante(plants, un(['Pebble_Round_1', 'Pebble_Square_3'], v * 20), x, y, i, 1.6, 0xb8bcc4);
}

/** Tout ce qui pousse sur la carte ; `densite` allège l'herbe sur les petits appareils. */
export function placePlants(densite: number): Plant[] {
  const plants: Plant[] = [];
  for (let cy = 0; cy < CASES; cy++)
    for (let cx = 0; cx < CASES; cx++) {
      const s = TERRAIN[cy * CASES + cx];
      const x = (cx + 0.5) * CASE;
      const y = (cy + 0.5) * CASE;
      const i = cy * CASES + cx;
      if (s === SOL.arbre && !sansArbre(i)) arbre(x, y, i, plants);
      if (s === SOL.roche && bruit(cx, cy, 64) > 0.62)
        plante(plants, un(ROCHERS, bruit(cx, cy, 65)), x, y, i, 0.95, 0xa9b0bf);
      if (s === SOL.roche && bruit(cx, cy, 66) > 0.72) arbre(x, y, i + 20000, plants);
      if (s !== SOL.herbe && s !== SOL.fleurs && s !== SOL.marais) continue;
      rive(cx, cy, plants, densite);
      if (s === SOL.marais) continue;
      garnit(cx, cy, plants, densite);
      tapis(cx, cy, plants, densite);
    }
  // hautes herbes où les héros se cachent
  for (const [n, h] of HERBES.entries())
    for (let k = 0; k < 46; k++) {
      const a = bruit(n, k, 67) * 6.28;
      const r = Math.sqrt(bruit(n, k, 68)) * h.rayon;
      plante(
        plants,
        'Grass_Wispy_Tall',
        h.pos.x + Math.cos(a) * r,
        h.pos.y + Math.sin(a) * r,
        n * 99 + k,
        1.25,
        0x7d9a4e,
      );
    }
  lisiere(plants);
  return plants.filter((p) => solEn(p.x, p.y) !== SOL.route);
}

const FEUILLAGE = /Leaves|Leaf|Grass|Flowers/;
const HAUTS = /Tree|Pine/;
const TOUFFUS = /Tree|Pine|Bush/;

/** Matériau du monde tiré de celui du modèle : feuillage au vent, tronc et rochers fixes. */
function prepare(m: Material, nom: string, haut: number, mur: Texture): Material {
  const source = m as MeshStandardMaterial;
  const feuillage = FEUILLAGE.test(m.name);
  const arbre = HAUTS.test(nom);
  const pierre = /Rock/.test(m.name);
  const mat = new MeshStandardMaterial({
    name: m.name,
    color: pierre ? 0x9aa0ae : /Bark/.test(m.name) ? 0x9c8578 : 0xffffff,
    map: pierre ? null : source.map,
    normalMap: feuillage || pierre ? null : source.normalMap,
    alphaTest: feuillage ? 0.45 : 0,
    side: source.side,
    roughness: 0.9,
    metalness: 0,
  });
  return habille(mat, {
    vent: feuillage ? (arbre ? 0.05 : 0.16) : 0,
    ...(feuillage && m.name !== 'Flowers' ? { cime: haut } : {}),
    ...(pierre ? { pierre: { texture: mur, taille: 2.2, force: 0.8 } } : {}),
  });
}

/** Feuillage lissé en boule : la lumière tourne autour de la cime au lieu de scintiller sur chaque feuille. */
function arrondit(g: BufferGeometry): BufferGeometry {
  const boule = g.clone();
  boule.computeBoundingBox();
  const boite = boule.boundingBox ?? new Box3();
  const c = boite.getCenter(new Vector3());
  c.y = boite.min.y + (boite.max.y - boite.min.y) * 0.3;
  const p = boule.getAttribute('position');
  const n = boule.getAttribute('normal');
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return boule;
}

interface Espece {
  geometrie: BufferGeometry;
  materiau: Material;
}

function especes(modeles: Map<string, PieceModele[]>, mur: Texture): Map<string, Espece[]> {
  const sortie = new Map<string, Espece[]>();
  for (const [nom, pieces] of modeles) {
    const haut = Math.max(
      ...pieces.map((p) => {
        p.geometrie.computeBoundingBox();
        return p.geometrie.boundingBox?.max.y ?? 1;
      }),
    );
    sortie.set(
      nom,
      pieces.map((p) => ({
        geometrie: TOUFFUS.test(nom) && FEUILLAGE.test(p.materiau.name) ? arrondit(p.geometrie) : p.geometrie,
        materiau: prepare(p.materiau, nom, haut, mur),
      })),
    );
  }
  return sortie;
}

/** Dessine les plants : un paquet par modèle, par matière et par secteur. */
export function creeVegetation({ modeles, mur }: RessourcesMonde, plants: readonly Plant[]): Group {
  const groupe = new Group();
  const paquets = new Map<string, Plant[]>();
  for (const p of plants) {
    const cle = `${p.modele}|${Math.floor(p.x / SECTEUR)}|${Math.floor(p.y / SECTEUR)}`;
    const liste = paquets.get(cle);
    if (liste) liste.push(p);
    else paquets.set(cle, [p]);
  }
  const connues = especes(modeles, mur);
  for (const [cle, liste] of paquets) {
    const nom = cle.split('|')[0] ?? '';
    for (const e of connues.get(nom) ?? []) groupe.add(paquet(e.geometrie, e.materiau, liste, nom));
  }
  return groupe;
}

const HAUT = new Vector3(0, 1, 0);

function paquet(g: BufferGeometry, m: Material, liste: readonly Plant[], nom: string): InstancedMesh {
  const mesh = new InstancedMesh(g, m, liste.length);
  const matrice = new Matrix4();
  const tour = new Quaternion();
  const couleur = new Color();
  const ecorce = /Bark/.test(m.name);
  liste.forEach((p, i) => {
    tour.setFromAxisAngle(HAUT, p.angle);
    const pos = new Vector3(p.x, hauteurSol(p.x, p.y) - 0.08, p.y);
    mesh.setMatrixAt(i, matrice.compose(pos, tour, new Vector3().setScalar(p.taille)));
    mesh.setColorAt(i, ecorce ? couleur.set(0xffffff) : couleur.set(p.teinte));
  });
  const petit = /Grass|Flower|Pebble|Mushroom|Fern/.test(nom);
  mesh.castShadow = !petit;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.computeBoundingSphere();
  return mesh;
}
