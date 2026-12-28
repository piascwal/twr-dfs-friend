/* Peint d'avance la carte et les bâtiments du jeu. Cette page est ouverte par cuit.mjs, qui demande chaque
   image et la range dans la banque ; rien de ce dossier n'est livré aux joueurs. */
import { Color, Mesh, PlaneGeometry, Scene, ShadowMaterial, Vector3 } from 'three';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import { ornements } from '../src/monde/decor';
import {
  COTE_TUILE,
  FINESSE,
  LOIN,
  TUILE,
  tuilesDe,
  type FicheCreature,
  type FicheVignette,
} from '../src/monde/plan';
import { axesDe, versNous } from '../src/monde/projection';
import { textureSol } from '../src/monde/sol';
import { UNIFORMES } from '../src/monde/uniformes';
import { ELANS, VIGNETTES } from '../src/monde/vignettes';
import { positionQg } from '../src/simulation/carte';
import type { Siege, Vec } from '../src/simulation/types';
import { dresseBase, peintAccueil } from './accueil';
import { CREATURES, photographieCreature } from './bestiaire';
import { creeEau } from './eau';
import { couleurCamp, Figurants } from './figurants';
import { poseTexturePierre } from './foule';
import { peintIcones } from './icone';
import { eclaire, environnement, versSoleil } from './lumiere';
import { chargeMonde } from './matieres';
import { Peintre, type Cadre } from './peintre';
import { creeTerrain } from './terrain';
import { creeVegetation, placePlants } from './vegetation';

/** Qualité des couleurs (webp) ; 1 : sans perte, pour les hauteurs. */
const QUALITE = 0.74;
/** Tuiles peintes d'un coup, sur un côté. */
const PAR_BLOC = 2;
/** Carré photographié autour d'un bâtiment, et hauteur de son centre à l'écran (mètres). */
const CADRE = 28;
const CENTRE = 6;

type Images = Record<string, string>;
const encode = (t: HTMLCanvasElement, qualite = QUALITE): string => t.toDataURL('image/webp', qualite);

const peintre = new Peintre(document.getElementById('jeu') as HTMLCanvasElement, textureSol());
const env = environnement(peintre.rendu);
UNIFORMES.uVoile.value = 0;

const carte = new Scene();
const eclaireCarte = eclaire(carte, env, 34);
const soleil = new Vector3();
const patrimoine = new Figurants();
const loin = document.createElement('canvas');

async function prepareCarte(): Promise<void> {
  const r = await chargeMonde();
  poseTexturePierre(r.mur);
  carte.add(creeTerrain(r), creeEau(soleil), creeVegetation(r, placePlants(1)), patrimoine.groupe);
  await patrimoine.prepare(ornements().map((o) => o.id));
}

/** Pose le petit patrimoine proche du point regardé. */
function garnit(centre: Vec): void {
  patrimoine.commence();
  for (const o of ornements())
    if (Math.hypot(o.pos.x - centre.x, o.pos.y - centre.y) < 34)
      patrimoine.montre(o.id, o.pos, o.hauteur, { ...o, couleur: couleurCamp(o.camp) });
  patrimoine.finit();
}

/** Blocs à peindre pour ce siège. */
function blocs(siege: Siege): Vec[] {
  const cles = new Set(
    tuilesDe(axesDe(siege)).map((t) => `${Math.floor(t.x / PAR_BLOC)},${Math.floor(t.y / PAR_BLOC)}`),
  );
  return [...cles].map((c) => {
    const [x = 0, y = 0] = c.split(',').map(Number);
    return { x, y };
  });
}

/** Peint un bloc de tuiles : deux images par tuile, et sa part de la vue d'ensemble. */
function bloc(siege: Siege, b: Vec): Images {
  const axes = axesDe(siege);
  const cote = PAR_BLOC * COTE_TUILE;
  const milieu = { x: (b.x + 0.5) * cote, y: (b.y + 0.5) * cote };
  const m = TAILLE_CARTE / 2;
  const g = milieu.y * Math.SQRT2;
  const centre = {
    x: m + axes.droite.x * milieu.x + axes.devant.x * g,
    y: m + axes.droite.y * milieu.x + axes.devant.y * g,
  };
  eclaireCarte(centre, axes);
  soleil.copy(versSoleil(axes)).normalize();
  garnit(centre);
  peintre.photographie(carte, axes, milieu, cote);
  const images: Images = {};
  const utiles = new Set(tuilesDe(axes).map((t) => `${t.x},${t.y}`));
  const k = 1 / PAR_BLOC;
  for (let j = 0; j < PAR_BLOC; j++)
    for (let i = 0; i < PAR_BLOC; i++) {
      const [x, y] = [b.x * PAR_BLOC + i, b.y * PAR_BLOC + j];
      if (!utiles.has(`${x},${y}`)) continue;
      const cadre: Cadre = [i * k, j * k, k, k];
      images[`vue-${siege}/${x}_${y}.webp`] = encode(peintre.prendCouleur(TUILE, TUILE, cadre));
      images[`vue-${siege}/${x}_${y}-h.webp`] = encode(
        peintre.prendHauteur(TUILE / 2, TUILE / 2, true, cadre),
        1,
      );
    }
  const l = cote * LOIN.finesse;
  const x = (milieu.x - cote / 2 + LOIN.largeur / 2) * LOIN.finesse;
  const y = (LOIN.hauteur / 2 - milieu.y - cote / 2) * LOIN.finesse;
  loin.getContext('2d')?.drawImage(peintre.prendCouleur(512, 512), x, y, l, l);
  return images;
}

/** Vide la vue d'ensemble avant de peindre un siège. */
function commenceVue(): void {
  [loin.width, loin.height] = [LOIN.largeur * LOIN.finesse, LOIN.hauteur * LOIN.finesse];
}

const etabli = new Scene();
const eclaireEtabli = eclaire(etabli, env, 16);
const sculptures = new Figurants();
const ombre = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.42, color: 0x0c1420 }));
ombre.rotation.x = -Math.PI / 2;
ombre.position.set(TAILLE_CARTE / 2, 0, TAILLE_CARTE / 2);
ombre.receiveShadow = true;
etabli.add(sculptures.groupe, ombre);

/** Rectangle utile d'une image détourée, arrondi à quatre pixels. */
function contour(t: HTMLCanvasElement): [number, number, number, number] {
  const { width: l, height: h } = t;
  const d = t.getContext('2d')?.getImageData(0, 0, l, h).data ?? new Uint8ClampedArray();
  let [x0, y0, x1, y1] = [l, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++)
      if ((d[(y * l + x) * 4 + 3] ?? 0) > 6)
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
  const bas = (v: number): number => Math.floor(v / 4) * 4;
  const haut = (v: number): number => Math.ceil(v / 4) * 4;
  return [bas(x0), bas(y0), haut(x1), haut(y1)];
}

/** Hauteurs (rouge) et lumière reçue par les étoffes d'équipe (vert), dans une seule image. */
function donnees(hauteur: HTMLCanvasElement, clair: HTMLCanvasElement, sombre: HTMLCanvasElement): string {
  const { width: l, height: h } = hauteur;
  const lis = (t: HTMLCanvasElement): Uint8ClampedArray =>
    t.getContext('2d')?.getImageData(0, 0, l, h).data ?? new Uint8ClampedArray();
  const [a, b] = [lis(clair), lis(sombre)];
  const c = hauteur.getContext('2d');
  const image = c?.getImageData(0, 0, l, h);
  if (!c || !image) return '';
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, ...[0, 1, 2].map((k) => (a[i + k] ?? 0) - (b[i + k] ?? 0)));
    d[i + 1] = v < 12 ? 0 : v;
    d[i + 2] = 0;
  }
  c.putImageData(image, 0, 0);
  return encode(hauteur, 1);
}

/** Peint un bâtiment ou un objet, détouré, avec son ombre. */
async function vignette(id: string): Promise<{ fiche: FicheVignette; images: Images }> {
  const elan = (ELANS as readonly string[]).includes(id);
  const axes = axesDe(0);
  const m = { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 };
  await sculptures.prepare([id]);
  eclaireEtabli(m, axes);
  ombre.visible = !elan;
  const peint = (couleur: number): void => {
    sculptures.commence();
    sculptures.montre(id, m, 0, { cap: versNous(axes), taille: 1, couleur: new Color(couleur) });
    sculptures.finit();
    peintre.photographie(etabli, axes, { x: 0, y: CENTRE }, CADRE);
  };
  const n = CADRE * FINESSE;
  peint(elan ? 0xffffff : 0);
  const [x0, y0, x1, y1] = contour(peintre.prendCouleur(n, n));
  const cadre: Cadre = [x0 / n, 1 - y1 / n, (x1 - x0) / n, (y1 - y0) / n];
  const [l, h] = [x1 - x0, y1 - y0];
  const images: Images = { [`vignettes/${id}.webp`]: encode(peintre.prendCouleur(l, h, cadre), 0.86) };
  if (!elan) {
    const sombre = peintre.prendCouleur(l / 2, h / 2, cadre);
    const hauteur = peintre.prendHauteur(l / 2, h / 2, false, cadre);
    peint(0xffffff);
    images[`vignettes/${id}-h.webp`] = donnees(hauteur, peintre.prendCouleur(l / 2, h / 2, cadre), sombre);
  }
  const pied: [number, number] = [CADRE / 2 - x0 / FINESSE, y1 / FINESSE - (CADRE / 2 + CENTRE)];
  return { fiche: { largeur: l / FINESSE, hauteur: h / FINESSE, pied }, images };
}

/** Le décor des menus : la carte, la base dressée dessus, en perspective. */
async function accueil(): Promise<Images> {
  const base = new Figurants();
  await dresseBase(base, garnit);
  carte.add(base.groupe);
  eclaireCarte(positionQg(0), axesDe(0));
  const image = encode(peintAccueil(peintre.rendu, carte), 0.8);
  carte.remove(base.groupe);
  return { 'accueil.webp': image };
}

/** Les icônes de l'application. */
async function icone(): Promise<Images> {
  eclaireEtabli({ x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 }, axesDe(0));
  ombre.visible = false;
  return peintIcones(peintre.rendu, etabli, sculptures);
}

/** La planche d'une créature. */
async function creature(id: string): Promise<{ fiche: FicheCreature; images: Images }> {
  const { fiche, planche } = await photographieCreature(peintre, env, id);
  return { fiche, images: { [`creatures/${id}.webp`]: encode(planche, 0.86) } };
}

const atelier = {
  accueil,
  icone,
  blocs,
  bloc,
  commenceVue,
  vueLoin: (siege: Siege): Images => ({ [`vue-${siege}/loin.webp`]: encode(loin, 0.8) }),
  vignette,
  creature,
  creatures: Object.keys(CREATURES),
  vignettes: [...VIGNETTES, ...ELANS],
};
export type Atelier = typeof atelier;
(window as unknown as { atelier: Atelier }).atelier = atelier;
void prepareCarte().then(() => (document.title = 'pret'));
