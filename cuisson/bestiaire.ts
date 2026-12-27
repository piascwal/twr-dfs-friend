/* Les créatures de la carte, sculptées puis photographiées image par image : le jeu n'affiche qu'une planche
   d'images, comme pour les héros. Elles regardent vers le bas à droite (la gauche s'obtient en miroir). */
import { Color, Scene, type Texture } from 'three';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import type { FicheCreature } from '../src/monde/plan';
import { axesDe } from '../src/monde/projection';
import { Foule } from './foule';
import * as gestes from './gestes';
import type { Geste, Mouvement } from './gestes';
import { eclaire } from './lumiere';
import type { Peintre } from './peintre';
import { Pose } from './pose';
import { sculpte } from './sculpture/atelier';
import { ARAIGNEE, DEBOUT, DRAGON, QUADRUPEDE, type Os } from './sculpture/os';

interface Creature {
  squelette: readonly Os[];
  geste: Geste;
  /** Grossissement de la sculpture, côté d'une image et hauteur des pieds dans l'image (mètres d'écran). */
  taille: number;
  cote: number;
  pied: number;
  /** Finesse de la sculpture (mètres). */
  pas: number;
}

export const CREATURES: Record<string, Creature> = {
  loup: { squelette: QUADRUPEDE, geste: gestes.quadrupede, taille: 1.35, cote: 4.6, pied: 1.4, pas: 0.024 },
  araignee: { squelette: ARAIGNEE, geste: gestes.araignee, taille: 1.35, cote: 5, pied: 1.75, pas: 0.026 },
  brute: { squelette: DEBOUT, geste: gestes.brute, taille: 1.9, cote: 6, pied: 1.5, pas: 0.026 },
  dragonnet: { squelette: DRAGON, geste: gestes.dragon, taille: 0.95, cote: 5.7, pied: 1.5, pas: 0.032 },
  dragon: { squelette: DRAGON, geste: gestes.dragon, taille: 1.75, cote: 10.4, pied: 2.7, pas: 0.026 },
};

const ANIMATIONS: readonly { nom: Mouvement; images: number; fps: number }[] = [
  { nom: 'Repos', images: 6, fps: 5 },
  { nom: 'Marche', images: 8, fps: 11 },
  { nom: 'Attaque', images: 6, fps: 12 },
  { nom: 'KO', images: 5, fps: 8 },
];
const PAR_LIGNE = 5;
/** Pixels par mètre d'écran. */
const FINESSE = 38;

/** Photographie toutes les images d'une créature, rangées dans une seule planche. */
export async function photographieCreature(
  peintre: Peintre,
  env: Texture,
  id: string,
): Promise<{ fiche: FicheCreature; planche: HTMLCanvasElement }> {
  const c = CREATURES[id];
  if (!c) throw new Error(`créature inconnue : ${id}`);
  const scene = new Scene();
  const axes = axesDe(0);
  const m = TAILLE_CARTE / 2;
  eclaire(scene, env, 10)({ x: m, y: m }, axes);
  const foule = new Foule(await sculpte(id, c.pas), 1);
  scene.add(foule.mesh);
  const px = Math.round(c.cote * FINESSE);
  const total = ANIMATIONS.reduce((s, a) => s + a.images, 0);
  const planche = document.createElement('canvas');
  [planche.width, planche.height] = [px * PAR_LIGNE, px * Math.ceil(total / PAR_LIGNE)];
  const toile = planche.getContext('2d');
  // de trois quarts, vers le bas à droite
  const cap = Math.atan2(-axes.devant.x, -axes.devant.y) + 0.75;
  const pose = new Pose();
  let n = 0;
  for (const a of ANIMATIONS)
    for (let i = 0; i < a.images; i++, n++) {
      const boucle = a.nom === 'Repos' || a.nom === 'Marche';
      pose.efface();
      c.geste(pose, a.nom, i / (boucle ? a.images : a.images - 1));
      pose.calcule(c.squelette, m, 0, m, cap, c.taille);
      foule.commence();
      foule.ajoute(pose.matrices, { couleur: new Color(0xffffff) });
      foule.finit();
      peintre.photographie(scene, axes, { x: 0, y: c.cote / 2 - c.pied }, c.cote);
      toile?.drawImage(peintre.prendCouleur(px, px), (n % PAR_LIGNE) * px, Math.floor(n / PAR_LIGNE) * px);
    }
  return {
    fiche: { cote: c.cote, pied: c.pied, parLigne: PAR_LIGNE, animations: ANIMATIONS.map((a) => ({ ...a })) },
    planche,
  };
}
