/* Les images des personnages : planches isométriques et profil des héros, planches des troupes et monstres.
   Chacune devient une seule texture, réduite à la taille utile à l'écran. */
import { CanvasTexture, type Texture } from 'three';
import { bitmap, json, texture, textureDe } from '../images';
import type { FicheCarte } from '../plan';

/** Une animation : sa ligne dans la texture, ses images, son rythme. */
export interface Animation {
  image: Texture;
  /** Case de la première image et taille d'une case, en parts de la texture. */
  u: number;
  v: number;
  du: number;
  dv: number;
  /** Images sur une ligne de la texture (l'animation continue à la ligne suivante). */
  parLigne: number;
  /** Rang de la première image. */
  debut: number;
  images: number;
  fps: number;
  /** Taille de la case et hauteur des pieds depuis le bas, pour un personnage debout d'un mètre. */
  largeur: number;
  hauteur: number;
  pied: number;
}

export type Planche = Map<string, Animation>;

interface FicheAnimations {
  sheets: Record<
    string,
    {
      file: string;
      frameWidth: number;
      frameHeight: number;
      sol?: number;
      hauteurDebout?: number;
      animations: { name: string; row: number; frames: number; fps: number }[];
    }
  >;
}

interface FicheElement {
  variants: { file?: string }[];
  rows?: { name: string; frames: number; fps: number }[];
}

/** Réduction des planches des héros, et hauteur d'une case de troupe ou de monstre, en pixels. */
const REDUCTION = 0.75;
const CASE_TROUPE = 150;
const CASE_MONSTRE = 277;

function reduite(image: ImageBitmap, l: number, h: number): Texture {
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [l, h];
  const c = toile.getContext('2d');
  if (c) c.imageSmoothingQuality = 'high';
  c?.drawImage(image, 0, 0, l, h);
  image.close();
  return textureDe(toile, true);
}

const fiches = new Map<string, Promise<unknown>>();
function fiche<T>(chemin: string): Promise<T | null> {
  const connue = fiches.get(chemin) as Promise<T | null> | undefined;
  if (connue) return connue;
  const p = json<T>(chemin);
  fiches.set(chemin, p);
  return p;
}

const PROFIL = 'profil';

async function profil(id: string, planche: Planche): Promise<void> {
  const f = await fiche<{ files: Record<string, string> }>(`personnages/${id}/character.json`);
  const nom = f?.files.idle;
  const image = nom ? await bitmap(`personnages/${id}/${nom}`, true) : null;
  if (!image) return;
  const [l, h] = [Math.round(image.width * 0.4), Math.round(image.height * 0.4)];
  const largeur = image.width / image.height;
  planche.set(PROFIL, {
    image: reduite(image, l, h),
    u: 0, v: 0, du: 1, dv: 1, parLigne: 1, debut: 0, images: 1, fps: 1, largeur, hauteur: 1, pied: 0,
  }); // prettier-ignore
}

/** Toutes les animations d'un héros ; `profil` est toujours là si la banque a son image. */
export async function plancheHeros(id: string): Promise<Planche> {
  const planche: Planche = new Map();
  const avec = (await fiche<string[]>('animations/index.json')) ?? [];
  const f = avec.includes(id) ? await fiche<FicheAnimations>(`animations/${id}/animations.json`) : null;
  const feuilles = Object.values(f?.sheets ?? {}).filter((s) => s.file.startsWith('iso_'));
  await Promise.all([
    profil(id, planche),
    ...feuilles.map(async (s) => {
      const brute = await bitmap(`animations/${id}/${s.file}`, true);
      if (!brute) return;
      const { width: l, height: h } = brute;
      const image = reduite(brute, l * REDUCTION, h * REDUCTION);
      const debout = s.hauteurDebout ?? s.frameHeight;
      for (const a of s.animations)
        planche.set(a.name, {
          image,
          u: 0,
          v: (a.row * s.frameHeight) / h,
          du: s.frameWidth / l,
          dv: s.frameHeight / h,
          parLigne: Math.round(l / s.frameWidth),
          debut: 0,
          images: a.frames,
          fps: a.fps,
          largeur: s.frameWidth / debout,
          hauteur: s.frameHeight / debout,
          pied: (s.frameHeight - (s.sol ?? s.frameHeight)) / debout,
        });
    }),
  ]);
  return planche;
}

/** Dans les planches de troupes, le personnage occupe 70 % de la case, pieds à 10 % du bas. */
const PART_DEBOUT = 0.7;
const PART_PIED = 0.1;

/** Le premier élément de la liste que la banque a animé, réuni en une planche de 6 images par ligne. */
export async function plancheUnite(ids: readonly string[], monstre: boolean): Promise<Planche> {
  const planche: Planche = new Map();
  const connus = (await fiche<string[]>('quartiers/index.json')) ?? [];
  const id = ids.map((i) => `${i}-anim`).find((i) => connus.includes(i));
  const f = id ? await fiche<FicheElement>(`quartiers/${id}/element.json`) : null;
  if (!id || !f?.rows?.length) return planche;
  const images = await Promise.all(
    f.variants.map((v) => (v.file ? bitmap(`quartiers/${id}/${v.file}`, true) : null)),
  );
  const modele = images.find((i) => i !== null);
  if (!modele) return planche;
  const h = monstre ? CASE_MONSTRE : CASE_TROUPE;
  const l = Math.round((h * modele.width) / modele.height);
  const parLigne = 6;
  const lignes = Math.ceil(images.length / parLigne);
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [l * parLigne, h * lignes];
  const c = toile.getContext('2d');
  if (c) c.imageSmoothingQuality = 'high';
  images.forEach((im, i) => {
    if (im) c?.drawImage(im, (i % parLigne) * l, Math.floor(i / parLigne) * h, l, h);
  });
  for (const im of images) im?.close();
  const image = textureDe(toile, true);
  let debut = 0;
  for (const r of f.rows) {
    planche.set(r.name, {
      image,
      u: 0,
      v: 0,
      du: 1 / parLigne,
      dv: 1 / lignes,
      parLigne,
      debut,
      images: r.frames,
      fps: r.fps,
      largeur: l / h / PART_DEBOUT,
      hauteur: 1 / PART_DEBOUT,
      pied: PART_PIED / PART_DEBOUT,
    });
    debut += r.frames;
  }
  return planche;
}

/** La planche d'une créature sculptée, photographiée avec la carte ; `debout` : sa taille en jeu (mètres). */
export async function plancheCreature(carte: FicheCarte, id: string, debout: number): Promise<Planche> {
  const planche: Planche = new Map();
  const f = carte.creatures?.[id];
  const image = f && (await texture(`carte/creatures/${id}.webp?c=${carte.cuisson}`, true, true));
  if (!f || !image) return planche;
  const lignes = Math.ceil(f.animations.reduce((s, a) => s + a.images, 0) / f.parLigne);
  let debut = 0;
  for (const a of f.animations) {
    planche.set(a.nom, {
      image, u: 0, v: 0, du: 1 / f.parLigne, dv: 1 / lignes, parLigne: f.parLigne, debut,
      images: a.images, fps: a.fps, largeur: f.cote / debout, hauteur: f.cote / debout, pied: f.pied / debout,
    }); // prettier-ignore
    debut += a.images;
  }
  return planche;
}

/** Ombre portée au sol (à gauche), et la même avec un anneau blanc que le jeu teint à l'équipe (à droite). */
export function textureOmbres(): Texture {
  const c = 128;
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [c * 2, c];
  const t = toile.getContext('2d');
  if (t)
    for (const i of [0, 1]) {
      const x = c * (i + 0.5);
      const g = t.createRadialGradient(x, c / 2, 0, x, c / 2, c * 0.46);
      g.addColorStop(0, 'rgba(6,10,20,0.62)');
      g.addColorStop(0.55, 'rgba(6,10,20,0.42)');
      g.addColorStop(1, 'rgba(6,10,20,0)');
      t.fillStyle = g;
      t.fillRect(c * i, 0, c, c);
      if (!i) continue;
      t.beginPath();
      t.arc(x, c / 2, c * 0.4, 0, Math.PI * 2);
      t.lineWidth = 7;
      t.strokeStyle = '#ffffff';
      t.stroke();
    }
  const texture = new CanvasTexture(toile);
  texture.flipY = false;
  return texture;
}
