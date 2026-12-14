/* Assemble une image de la partie : sol, emplacements libres, tout ce qui a de la hauteur trié par
   profondeur, effets, barres de vie, brouillard puis minicarte. */
import { COULEURS } from '../donnees/equipes';
import { TAILLE_CARTE } from '../donnees/reglages';
import { cabaneCamp, positionQg, positionsEmplacements } from '../simulation/carte';
import { cachePour, HERBES, SCENE_MASCOTTE } from '../simulation/lieux';
import { batimentSur, herosDe } from '../simulation/etat';
import type { Etat, Siege, Vec } from '../simulation/types';
import { trace } from '../ui/icones';
import { dessineBatiment, dessineRuine, sommet } from './batiments';
import {
  creeBrouillard,
  dessineBrouillard,
  estExplore,
  estVisible,
  metAJour,
  type Brouillard,
} from './brouillard';
import { dessineDecor, placeDecor, type ElementDecor } from './decor';
import { dessineObjet, placeObjets, type ObjetDecor } from './objets-decor';
import {
  barreDeVie,
  dessineAntenne,
  dessineCamp,
  dessineCoffre,
  dessineEclat,
  dessineProjectile,
} from './effets';
import { echellePour, profondeur, tourPour, versEcran, visible, type Camera, type Tour } from './iso';
import { dessineHerbe, dessinePlante, dessineSceneMascotte } from './jungle';
import { dessineMinicarte, prepareMinicarte } from './minicarte';
import { ruinesDe } from './ruines';
import type { Ressources } from './ressources';
import { dessineSol, prepareSol } from './sol';
import { texturesSol } from './textures-sol';
import { dessineHeros, dessineUnite } from './unites';

export interface Vue {
  ressources: Ressources;
  sol: HTMLCanvasElement;
  /** Quart de tour pour lequel le sol a été préparé. */
  tourSol: Tour;
  /** Le sol préparé a-t-il déjà ses textures (sinon on le refait dès qu'elles sont chargées) ? */
  solTexture: boolean;
  minicarte: HTMLCanvasElement;
  brouillard: Brouillard;
  decor: ElementDecor[];
  objets: ObjetDecor[];
  /** Emplacement mis en avant (panneau du quartier ouvert). */
  emplacementChoisi: number | null;
  /** Dernière position suivie par la caméra (garde la vue quand le héros est à terre). */
  suivi: Vec;
  /** Point regardé quand le joueur a touché la minicarte (null : la caméra suit le héros). */
  vueLibre: Vec | null;
  temps: number;
}

export const creeVue = (ressources: Ressources): Vue => ({
  ressources,
  sol: prepareSol(0),
  tourSol: 0,
  solTexture: false,
  minicarte: prepareMinicarte(),
  brouillard: creeBrouillard(),
  decor: placeDecor(),
  objets: placeObjets(),
  emplacementChoisi: null,
  suivi: { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 },
  vueLibre: null,
  temps: 0,
});

interface Dessinable {
  p: number;
  dessine: () => void;
}

function emplacements(ctx: CanvasRenderingContext2D, cam: Camera, etat: Etat, siege: Siege, vue: Vue): void {
  positionsEmplacements(siege).forEach((p, i) => {
    if (batimentSur(etat, siege, i)) return;
    const choisi = vue.emplacementChoisi === i;
    const r = 1.8;
    const coins = [
      { x: p.x - r, y: p.y - r },
      { x: p.x + r, y: p.y - r },
      { x: p.x + r, y: p.y + r },
      { x: p.x - r, y: p.y + r },
    ].map((q) => versEcran(cam, q));
    ctx.beginPath();
    coins.forEach((c, k) => (k ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
    ctx.closePath();
    ctx.fillStyle = choisi ? 'rgba(111,217,74,0.4)' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = choisi ? '#a6f265' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    // pastille « + » : on touche l'emplacement pour y construire
    const c = versEcran(cam, p);
    const t = cam.echelle * 1.4;
    pastillePlus(ctx, c, t, choisi);
  });
}

/** Pastille « + » d'un emplacement libre : bouton de jeu vert, contour sombre, reflet et tranche. */
function pastillePlus(ctx: CanvasRenderingContext2D, c: Vec, t: number, choisi: boolean): void {
  const r = t * 0.62;
  const chemin = (dy: number): void => {
    ctx.beginPath();
    ctx.roundRect(c.x - r, c.y - r + dy, r * 2, r * 2, r * 0.35);
  };
  ctx.fillStyle = '#140c26';
  chemin(t * 0.12);
  ctx.fill();
  const g = ctx.createLinearGradient(0, c.y - r, 0, c.y + r);
  g.addColorStop(0, choisi ? '#d4ff9e' : '#a6f265');
  g.addColorStop(0.5, '#5fcf45');
  g.addColorStop(0.52, '#45b93c');
  g.addColorStop(1, '#2f9e35');
  chemin(0);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(2, t * 0.1);
  ctx.strokeStyle = '#140c26';
  ctx.stroke();
  ctx.save();
  ctx.translate(c.x - t / 2, c.y - t / 2);
  ctx.scale(t / 24, t / 24);
  ctx.fillStyle = '#140c26';
  ctx.translate(0, 1.5);
  ctx.fill(trace('plus'));
  ctx.translate(0, -1.5);
  ctx.fillStyle = '#fff';
  ctx.fill(trace('plus'));
  ctx.restore();
}

function elements(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  vue: Vue,
): Dessinable[] {
  const r = vue.ressources;
  const b = vue.brouillard;
  const t = vue.temps;
  const liste: Dessinable[] = [];
  const ajoute = (pos: Vec, marge: number, dessine: () => void): void => {
    if (visible(cam, pos, marge)) liste.push({ p: profondeur(cam, pos), dessine });
  };
  for (const d of vue.decor) ajoute(d.pos, 6, () => dessineDecor(ctx, cam, d, r));
  for (const o of vue.objets) ajoute(o.pos, 4, () => dessineObjet(ctx, cam, o, r));
  for (const bat of etat.batiments)
    if (bat.siege === siege || estExplore(b, bat.pos))
      ajoute(bat.pos, 10, () => dessineBatiment(ctx, cam, etat, bat, r));
  for (const ruine of ruinesDe(etat))
    if (estExplore(b, ruine.pos)) ajoute(ruine.pos, 10, () => dessineRuine(ctx, cam, ruine, r));
  for (const c of etat.camps)
    if (estExplore(b, c.pos)) ajoute(cabaneCamp(c.pos), 8, () => dessineCamp(ctx, cam, c, r));
  HERBES.forEach((herbe, i) => {
    if (estExplore(b, herbe.pos)) ajoute(herbe.pos, 5, () => dessineHerbe(ctx, cam, etat, siege, i, r));
  });
  for (const p of etat.plantes)
    if (estExplore(b, p.pos)) ajoute(p.pos, 3, () => dessinePlante(ctx, cam, p, r, t));
  if (estExplore(b, SCENE_MASCOTTE)) ajoute(SCENE_MASCOTTE, 8, () => dessineSceneMascotte(ctx, cam, etat, r));
  for (const a of etat.antennes)
    if (estExplore(b, a.pos)) ajoute(a.pos, 8, () => dessineAntenne(ctx, cam, a, r));
  for (const c of etat.coffres)
    if (estVisible(b, c.pos)) ajoute(c.pos, 4, () => dessineCoffre(ctx, cam, c, r, t));
  for (const u of etat.unites)
    if (u.camp === siege || estVisible(b, u.pos))
      ajoute(u.pos, 4, () => dessineUnite(ctx, cam, etat, u, r, t));
  for (const h of etat.heros)
    if ((h.siege === siege || estVisible(b, h.pos)) && !cachePour(etat, h, siege))
      ajoute(h.pos, 4, () => dessineHeros(ctx, cam, h, r, t));
  for (const p of etat.projectiles)
    if (estVisible(b, p.pos)) ajoute(p.pos, 2, () => dessineProjectile(ctx, cam, p));
  return liste.sort((a, c) => a.p - c.p);
}

function barres(ctx: CanvasRenderingContext2D, cam: Camera, etat: Etat, siege: Siege, b: Brouillard): void {
  for (const bat of etat.batiments)
    if (bat.pv < bat.pvMax && visible(cam, bat.pos, 6) && (bat.siege === siege || estVisible(b, bat.pos)))
      barreDeVie(ctx, cam, bat.pos, sommet(bat), bat.pv / bat.pvMax, COULEURS[bat.siege], 3);
  for (const u of etat.unites)
    if (u.pv < u.pvMax && visible(cam, u.pos, 2) && (u.camp === siege || estVisible(b, u.pos)))
      barreDeVie(
        ctx,
        cam,
        u.pos,
        u.genre === 'boss' ? 6.5 : u.genre === 'chef' ? 4.2 : 2.6,
        u.pv / u.pvMax,
        u.camp === -1 ? '#e0e0e0' : COULEURS[u.camp],
        u.genre === 'boss' ? 4 : u.genre === 'mascotte' ? 3.6 : u.genre === 'chef' ? 2.4 : 1.2,
      );
  for (const h of etat.heros) {
    if (h.reapparition > 0 || !visible(cam, h.pos, 2) || (h.siege !== siege && !estVisible(b, h.pos)))
      continue;
    if (cachePour(etat, h, siege)) continue;
    barreDeVie(ctx, cam, h.pos, 3.8, h.pv / h.pvMax, COULEURS[h.siege], 1.8);
    const c = versEcran(cam, h.pos, 3.8);
    ctx.font = `bold ${Math.round(Math.max(10, cam.echelle * 0.45))}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(String(h.niveau), c.x - cam.echelle * 0.95, c.y + cam.echelle * 0.2);
  }
}

/** Dessine la scène ; renvoie la caméra utilisée (pour viser un emplacement au toucher). */
export function dessineScene(
  ctx: CanvasRenderingContext2D,
  largeur: number,
  hauteur: number,
  etat: Etat,
  siege: Siege,
  vue: Vue,
  dt: number,
): Camera {
  vue.temps += dt;
  const h = herosDe(etat, siege);
  if (h && h.reapparition <= 0) vue.suivi = { ...h.pos };
  const tour = tourPour(positionQg(siege));
  const textures = vue.solTexture ? null : texturesSol(vue.ressources);
  if (vue.tourSol !== tour || textures) {
    vue.sol = prepareSol(tour, textures ?? texturesSol(vue.ressources));
    vue.tourSol = tour;
    vue.solTexture = vue.solTexture || !!textures;
  }
  const cam: Camera = {
    centre: vue.vueLibre ?? vue.suivi,
    echelle: echellePour(largeur, hauteur),
    largeur,
    hauteur,
    tour,
  };
  metAJour(vue.brouillard, etat, siege);
  dessineSol(ctx, cam, vue.sol);
  emplacements(ctx, cam, etat, siege, vue);
  for (const d of elements(ctx, cam, etat, siege, vue)) d.dessine();
  for (const e of etat.eclats)
    if (visible(cam, e.pos, 6) && estVisible(vue.brouillard, e.pos))
      dessineEclat(ctx, cam, e, vue.ressources);
  dessineBrouillard(ctx, cam, vue.brouillard);
  barres(ctx, cam, etat, siege, vue.brouillard);
  dessineMinicarte(ctx, cam, etat, siege, vue.minicarte, vue.brouillard);
  return cam;
}
