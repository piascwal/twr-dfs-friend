/* L'écran de jeu : fait avancer la session, dessine la scène, tient le HUD, gère pause et fin. */
import type { Audio } from '../moteur/audio';
import { Boucle } from '../moteur/boucle';
import type { Ecran } from '../moteur/ecran';
import { versEcran, type Camera } from '../rendu/iso';
import { dessineScene, type Vue } from '../rendu/scene';
import { positionsEmplacements } from '../simulation/carte';
import { batimentSur, joueurDe } from '../simulation/etat';
import { Hud } from '../ui/hud';
import type { Session } from './session';
import { SONS } from './sons';

/** Rayon de toucher d'un emplacement, en mètres. */
const RAYON_TOUCHER = 2;

export interface FinDePartie {
  victoire: boolean;
}

export class EcranPartie {
  readonly hud: Hud;
  private readonly boucle: Boucle;
  private camera: Camera | null = null;
  private finie = false;

  constructor(
    private readonly session: Session,
    private readonly ecran: Ecran,
    private readonly vue: Vue,
    private readonly audio: Audio,
    surPause: () => void,
    private readonly surFin: (f: FinDePartie) => void,
  ) {
    this.hud = new Hud({
      siege: session.siege,
      etat: () => session.etat(),
      envoie: (c) => session.envoie(c),
      pause: surPause,
      emplacementSous: (x, y) => this.emplacementSous(x, y),
      surChoix: (e) => (vue.emplacementChoisi = e),
      portrait: (perso) => vue.ressources.personnages.get(perso)?.poses.get('portrait')?.src ?? null,
    });
    this.boucle = new Boucle((dt) => this.image(dt));
    this.boucle.demarre();
  }

  private emplacementSous(x: number, y: number): number | null {
    const cam = this.camera;
    if (!cam) return null;
    const places = positionsEmplacements(this.session.siege);
    for (let i = 0; i < places.length; i++) {
      const p = places[i];
      if (!p || batimentSur(this.session.etat(), this.session.siege, i)) continue;
      const e = versEcran(cam, p);
      if (Math.hypot(e.x - x, (e.y - y) * 2) < RAYON_TOUCHER * cam.echelle * 2) return i;
    }
    return null;
  }

  private image(dt: number): void {
    const sons = this.session.avance(dt);
    for (const s of new Set(sons)) this.audio.joue(s, SONS[s]);
    const { ctx, densite, largeur, hauteur } = this.ecran;
    ctx.setTransform(densite, 0, 0, densite, 0, 0);
    const etat = this.session.etat();
    this.camera = dessineScene(ctx, largeur, hauteur, etat, this.session.siege, this.vue, dt);
    this.hud.annonce(this.session.annonces());
    this.hud.tour(dt);
    this.verifieFin();
  }

  private verifieFin(): void {
    if (this.finie) return;
    const etat = this.session.etat();
    const moi = joueurDe(etat, this.session.siege);
    if (etat.gagnant === null && moi?.vivant !== false) return;
    this.finie = true;
    this.surFin({ victoire: etat.gagnant === this.session.siege });
  }

  arrete(): void {
    this.boucle.arrete();
    this.hud.detache();
    this.session.quitte();
  }
}
