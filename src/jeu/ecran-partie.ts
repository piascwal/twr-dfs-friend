/* L'écran de jeu : fait avancer la session, dessine la scène, tient le HUD, gère pause et fin. */
import type { Audio } from '../moteur/audio';
import { Boucle } from '../moteur/boucle';
import type { Ecran } from '../moteur/ecran';
import type { Camera } from '../rendu/iso';
import { solSousMinicarte } from '../rendu/minicarte';
import { dessineScene, type Vue } from '../rendu/scene';
import { joueurDe } from '../simulation/etat';
import type { Sujet } from '../ui/fiche';
import { Hud } from '../ui/hud';
import type { Session } from './session';
import { SON_CLIC, SONS } from './sons';
import { cibleSous } from './visee';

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
      cibleSous: (x, y) => cibleSous(this.camera, this.session, vue.brouillard, x, y),
      surChoix: (s) => this.choisit(s),
      portrait: (perso) => vue.ressources.personnages.get(perso)?.poses.get('portrait')?.src ?? null,
      nom: (perso) => vue.ressources.personnages.get(perso)?.fiche.name ?? perso.toUpperCase(),
      regarde: (x, y) => this.regarde(x, y),
      vueLibre: () => vue.vueLibre !== null,
      recentre: () => (vue.vueLibre = null),
    });
    this.boucle = new Boucle((dt) => this.image(dt));
    this.boucle.demarre();
  }

  /** Fiche ouverte ou fermée : mise en avant sur la carte et petit clic sonore. */
  private choisit(s: Sujet | null): void {
    const sel = this.vue.selection;
    const avant = `${sel.emplacement}/${sel.batiment}`;
    sel.emplacement = s?.genre === 'emplacement' ? s.ou : null;
    sel.batiment = s?.genre === 'batiment' ? s.id : null;
    if (s && `${sel.emplacement}/${sel.batiment}` !== avant) {
      sel.depuis = this.vue.temps;
      this.audio.joue('clic', SON_CLIC);
    }
  }

  /** Un toucher sur la minicarte y emmène la vue. */
  private regarde(x: number, y: number): boolean {
    const p = this.camera && solSousMinicarte(this.camera, x, y);
    if (!p) return false;
    this.vue.vueLibre = p;
    return true;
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
