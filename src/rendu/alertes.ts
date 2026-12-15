/* Alertes (affichage seulement) : un bâtiment du joueur attaqué hors de l'écran donne un message, un son
   et un point qui pulse sur la minicarte ; les objectifs neutres montrent leur compte à rebours de retour. */
import { MASCOTTES, NEUTRES } from '../donnees/reglages';
import { BATIMENTS } from '../donnees/batiments';
import { cabaneCamp, CENTRE, LIEUX_BOSS } from '../simulation/carte';
import { sceneDe } from '../simulation/lieux';
import type { Annonce, Batiment, Etat, Siege, Vec } from '../simulation/types';
import { estExplore, type Brouillard } from './brouillard';
import { cadran } from './emplacements';
import { versEcran, visible, type Camera } from './iso';

/** Secondes entre deux alertes pour un même genre de bâtiment, et durée d'un point sur la minicarte. */
const ALERTES = { qg: 6, tour: 10, autre: 14, ping: 3 };

export interface Ping {
  pos: Vec;
  depuis: number;
}

export interface Alertes {
  pv: Map<number, number>;
  derniere: Map<string, number>;
  pings: Ping[];
}

export const creeAlertes = (): Alertes => ({ pv: new Map(), derniere: new Map(), pings: [] });

function message(b: Batiment): string {
  if (b.type === 'qg') return 'Ton QG est attaqué !';
  if (b.type === 'tour') return 'Une de tes tours est attaquée';
  return `${BATIMENTS[b.type].nom} attaqué`;
}

/** Repère les bâtiments du joueur qui perdent des PV hors de l'écran ; renvoie les messages à afficher. */
export function suisAlertes(a: Alertes, etat: Etat, siege: Siege, cam: Camera, temps: number): Annonce[] {
  const annonces: Annonce[] = [];
  for (const b of etat.batiments) {
    if (b.siege !== siege) continue;
    const avant = a.pv.get(b.id);
    a.pv.set(b.id, b.pv);
    if (avant === undefined || b.pv >= avant || visible(cam, b.pos, 2)) continue;
    const genre = b.type === 'qg' ? 'qg' : b.type === 'tour' ? 'tour' : 'autre';
    if (temps - (a.derniere.get(genre) ?? -99) < ALERTES[genre]) continue;
    a.derniere.set(genre, temps);
    a.pings.push({ pos: { ...b.pos }, depuis: temps });
    annonces.push({ texte: message(b), pour: siege });
  }
  a.pings = a.pings.filter((p) => temps - p.depuis < ALERTES.ping);
  if (a.pv.size > 400) a.pv.clear();
  return annonces;
}

/** Comptes à rebours au-dessus des camps vidés, de la scène de la mascotte et du centre avant le boss. */
export function dessineMinuteurs(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  b: Brouillard,
): void {
  const t = Math.max(26, cam.echelle * 1.3);
  const montre = (pos: Vec, z: number, reste: number, total: number): void => {
    if (reste <= 0 || !visible(cam, pos, 4) || !estExplore(b, pos)) return;
    cadran(ctx, versEcran(cam, pos, z), t, reste, total);
  };
  ctx.save();
  for (const c of etat.camps) montre(cabaneCamp(c.pos), 5, c.retour, NEUTRES.retourCamp);
  montre(sceneDe(etat), 7, etat.mascotte.retour, Math.max(MASCOTTES.retour, etat.mascotte.retour));
  if (!etat.unites.some((u) => u.genre === 'boss') && etat.boss < 60)
    montre(LIEUX_BOSS[etat.lieuBoss] ?? CENTRE, 3, etat.boss, 60);
  ctx.restore();
}
