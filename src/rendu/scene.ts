/* Assemble une image de la partie : sol, décor, emplacements libres, éléments triés par profondeur, minicarte. */
import { COULEURS } from '../donnees/equipes';
import { TAILLE_CARTE } from '../donnees/reglages';
import { prete, videDuBas } from '../moteur/sprites';
import { positionsEmplacements } from '../simulation/carte';
import { batimentSur, herosDe } from '../simulation/etat';
import type { Etat, Siege, Vec } from '../simulation/types';
import { cadre, METRES_PAR_UNITE, versEcran, visible, type Camera } from './camera';
import { dessineBatiment, dessineEclat, dessineFetard, dessineHeros, dessineProjectile } from './entites';
import type { Ressources } from './ressources';
import { dessineSol, placeDecor, type ElementDecor } from './sol';

export interface Vue {
  ressources: Ressources;
  decor: ElementDecor[];
  /** Emplacement mis en avant (menu de construction ouvert). */
  emplacementChoisi: number | null;
  /** Dernière position connue du héros local, pour garder la caméra quand il est à terre. */
  suivi: Vec;
}

export const creeVue = (ressources: Ressources): Vue => ({
  ressources,
  decor: placeDecor(),
  emplacementChoisi: null,
  suivi: { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 },
});

interface Dessinable {
  y: number;
  dessine: () => void;
}

function decorVisible(ctx: CanvasRenderingContext2D, cam: Camera, vue: Vue): Dessinable[] {
  const liste: Dessinable[] = [];
  for (const d of vue.decor) {
    if (!visible(cam, d.pos, 6)) continue;
    const decor = vue.ressources.decors.get(d.id);
    const img = decor?.images[d.variante % decor.images.length];
    if (!decor || !prete(img)) continue;
    liste.push({
      y: d.pos.y,
      dessine: () => {
        const p = versEcran(cam, d.pos);
        const l = decor.largeur * METRES_PAR_UNITE * cam.echelle;
        const h = (l * img.naturalHeight) / img.naturalWidth;
        ctx.drawImage(img, p.x - l / 2, p.y - h * (1 - videDuBas(img)), l, h);
      },
    });
  }
  return liste;
}

function dessineEmplacements(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  vue: Vue,
): void {
  positionsEmplacements(siege).forEach((pos, i) => {
    if (batimentSur(etat, siege, i) || !visible(cam, pos, 3)) return;
    const p = versEcran(cam, { x: pos.x, y: pos.y + 1.5 });
    const choisi = vue.emplacementChoisi === i;
    ctx.strokeStyle = choisi ? '#ffffff' : 'rgba(255,255,255,0.7)';
    ctx.fillStyle = choisi ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 2.4 * cam.echelle, 1.2 * cam.echelle, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(1.4 * cam.echelle)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', p.x, p.y);
    ctx.textBaseline = 'alphabetic';
  });
}

function dessineMinicarte(ctx: CanvasRenderingContext2D, cam: Camera, etat: Etat): void {
  const taille = Math.round(Math.min(cam.largeur, cam.hauteur) * 0.24);
  const x0 = cam.largeur - taille - 10;
  const y0 = 10;
  const k = taille / TAILLE_CARTE;
  ctx.fillStyle = 'rgba(20,40,20,0.75)';
  ctx.fillRect(x0, y0, taille, taille);
  const point = (p: Vec, r: number, couleur: string): void => {
    ctx.fillStyle = couleur;
    ctx.fillRect(x0 + p.x * k - r / 2, y0 + p.y * k - r / 2, r, r);
  };
  for (const b of etat.batiments) point(b.pos, b.type === 'qg' ? 7 : 4, COULEURS[b.siege]);
  for (const f of etat.fetards) point(f.pos, 2, COULEURS[f.siege]);
  for (const h of etat.heros) if (h.reapparition <= 0) point(h.pos, 5, '#ffffff');
  const demiL = cam.largeur / cam.echelle / 2;
  const demiH = cam.hauteur / cam.echelle / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    x0 + (cam.centre.x - demiL) * k,
    y0 + (cam.centre.y - demiH) * k,
    demiL * 2 * k,
    demiH * 2 * k,
  );
}

/** Dessine toute la partie vue par le joueur `siege` ; renvoie la caméra utilisée. */
export function dessineScene(
  ctx: CanvasRenderingContext2D,
  l: number,
  h: number,
  etat: Etat,
  siege: Siege,
  vue: Vue,
): Camera {
  const heros = herosDe(etat, siege);
  if (heros && heros.reapparition <= 0) vue.suivi = { ...heros.pos };
  const cam = cadre(l, h, vue.suivi);
  dessineSol(ctx, cam);
  dessineEmplacements(ctx, cam, etat, siege, vue);
  const r = vue.ressources;
  const liste = decorVisible(ctx, cam, vue);
  for (const b of etat.batiments)
    if (visible(cam, b.pos, 8))
      liste.push({ y: b.pos.y + 1.5, dessine: () => dessineBatiment(ctx, cam, r, b) });
  for (const f of etat.fetards)
    if (visible(cam, f.pos, 3))
      liste.push({ y: f.pos.y, dessine: () => dessineFetard(ctx, cam, r, f, etat.temps) });
  for (const hr of etat.heros)
    if (hr.reapparition <= 0 && visible(cam, hr.pos, 4))
      liste.push({ y: hr.pos.y, dessine: () => dessineHeros(ctx, cam, r, hr, etat.temps) });
  liste.sort((a, b) => a.y - b.y);
  for (const d of liste) d.dessine();
  for (const p of etat.projectiles) if (visible(cam, p.pos, 3)) dessineProjectile(ctx, cam, r, p);
  for (const e of etat.eclats) if (visible(cam, e.pos, e.rayon)) dessineEclat(ctx, cam, e);
  dessineMinicarte(ctx, cam, etat);
  return cam;
}
