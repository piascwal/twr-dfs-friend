/* Alertes : un bâtiment du joueur attaqué hors de l'écran donne un message et un point qui pulse sur la
   minicarte. */
import { BATIMENTS } from '../../donnees/batiments';
import type { Annonce, Batiment, Etat, Siege, Vec } from '../../simulation/types';
import type { CameraJeu } from '../camera';

/** Secondes entre deux alertes pour un même genre de bâtiment, et durée d'un point sur la minicarte. */
const ALERTES = { qg: 6, tour: 10, autre: 14, ping: 3 };

export interface Ping {
  pos: Vec;
  depuis: number;
}

function message(b: Batiment): string {
  if (b.type === 'qg') return 'Ta citadelle est attaquée !';
  if (b.type === 'tour') return 'Une de tes tours est attaquée';
  return `${BATIMENTS[b.type].nom} : on t'attaque !`;
}

export class Alertes {
  pings: Ping[] = [];
  private pv = new Map<number, number>();
  private readonly derniere = new Map<string, number>();

  /** Repère les bâtiments du joueur qui perdent des PV hors de l'écran ; renvoie les messages à afficher. */
  tour(etat: Etat, siege: Siege, cam: CameraJeu, temps: number): Annonce[] {
    const annonces: Annonce[] = [];
    const suite = new Map<number, number>();
    for (const b of etat.batiments) {
      if (b.siege !== siege) continue;
      const avant = this.pv.get(b.id);
      suite.set(b.id, b.pv);
      if (avant === undefined || b.pv >= avant || cam.visible(b.pos, 2)) continue;
      const genre = b.type === 'qg' || b.type === 'tour' ? b.type : 'autre';
      if (temps - (this.derniere.get(genre) ?? -99) < ALERTES[genre]) continue;
      this.derniere.set(genre, temps);
      this.pings.push({ pos: { ...b.pos }, depuis: temps });
      annonces.push({ texte: message(b), pour: siege });
    }
    this.pv = suite;
    this.pings = this.pings.filter((p) => temps - p.depuis < ALERTES.ping);
    return annonces;
  }
}
