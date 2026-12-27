/* L'écran de jeu : fait avancer la session, montre le monde, tient le HUD, gère la musique et la fin. */
import { MONTEE } from '../donnees/reglages';
import { nomHeros } from '../donnees/noms';
import type { Audio } from '../moteur/audio';
import { Boucle } from '../moteur/boucle';
import { Musique, type Intensite } from '../moteur/musique';
import { ecris, lis } from '../moteur/stockage';
import { Alertes } from '../monde/dessus/alertes';
import { Dessus } from '../monde/dessus/dessus';
import { Minicarte } from '../monde/dessus/minicarte';
import type { Monde } from '../monde/monde';
import { lignesBilan, retiensHeros, type LigneBilan, type MemoireHeros } from '../ui/bilan';
import type { Sujet } from '../ui/fiche';
import { Hud } from '../ui/hud';
import { FinPartie } from './fin-partie';
import type { Session } from './session';
import { SON_ALERTE, SON_CLIC, SON_ORDRE, SONS } from './sons';
import { cibleSous, solSous } from './visee';

/** La musique s'étoffe passé ce temps, puis à l'heure sombre. */
const MUSIQUE_MONTE = 4 * 60;
const intensite = (temps: number): Intensite =>
  temps < MUSIQUE_MONTE ? 0 : temps < MONTEE.heureDePointe ? 1 : 2;

/** Sur un petit écran tactile, on part d'un peu plus loin. */
const ZOOM_TACTILE = 1.2;

export interface FinDePartie {
  victoire: boolean;
  bilan: LigneBilan[];
}

export interface OptionsPartie {
  session: Session;
  monde: Monde;
  dessus: HTMLCanvasElement;
  audio: Audio;
  portrait: (perso: string) => string | null;
  surPause: () => void;
  surFin: (f: FinDePartie) => void;
}

export class EcranPartie {
  readonly hud: Hud;
  private readonly boucle: Boucle;
  private readonly dessus: Dessus;
  private readonly minicarte: Minicarte;
  private readonly alertes = new Alertes();
  private readonly memoire: MemoireHeros = new Map();
  private readonly musique = new Musique();
  private readonly fin: FinPartie;
  /** Zoom choisi par le joueur, retrouvé à la partie suivante. */
  private zoom: number;

  constructor(private readonly o: OptionsPartie) {
    const { session, monde } = o;
    monde.camera.recul = lis('zoom', matchMedia('(pointer: coarse)').matches ? ZOOM_TACTILE : 1);
    this.zoom = monde.camera.recul;
    this.dessus = new Dessus(o.dessus, monde, session.siege, nomHeros);
    this.minicarte = new Minicarte(monde, session.siege);
    this.fin = new FinPartie(session.siege, monde, (victoire) =>
      o.surFin({ victoire, bilan: lignesBilan(session.etat(), session.siege, this.memoire, o.portrait) }),
    );
    this.hud = new Hud({
      siege: session.siege,
      etat: () => session.etat(),
      envoie: (c) => session.envoie(c),
      pause: o.surPause,
      vise: (x, y) => cibleSous(monde, session.etat(), x, y),
      sol: (x, y) => solSous(monde, x, y),
      marque: (p, ennemi) => {
        monde.clic(p, ennemi);
        o.audio.joue('ordre', SON_ORDRE);
      },
      minicarte: this.minicarte.toile,
      depuisMinicarte: (u, v) => monde.camera.depuisMinicarte(u, v),
      regarde: (p) => {
        if (!this.fin.finie) monde.regarde(p);
      },
      glisse: (dx, dy) => {
        if (!this.fin.finie) monde.glisse(dx, dy);
      },
      zoome: (facteur, ancre) => {
        if (this.fin.finie) return;
        monde.zoome(facteur, ancre);
        this.zoom = monde.camera.recul;
      },
      attendHeros: () => (monde.attendHeros = monde.vueLibre !== null),
      vueLibre: () => monde.vueLibre !== null,
      surChoix: (s) => this.choisit(s),
      portrait: o.portrait,
      apercu: (n) => (monde.reperes.apercu = n),
    });
    this.boucle = new Boucle((dt) => this.image(dt));
    this.boucle.demarre();
  }

  /** Fiche ouverte ou fermée : mise en avant dans le monde et petit clic sonore. */
  private choisit(s: Sujet | null): void {
    const sel = this.o.monde.reperes.selection;
    const avant = `${sel.emplacement}/${sel.batiment}`;
    sel.emplacement = s?.genre === 'emplacement' ? s.ou : null;
    sel.batiment = s?.genre === 'batiment' ? s.id : null;
    if (s && `${sel.emplacement}/${sel.batiment}` !== avant) this.o.audio.joue('clic', SON_CLIC);
  }

  private image(dt: number): void {
    const { session, monde, audio } = this.o;
    for (const s of new Set(session.avance(dt))) audio.joue(s, SONS[s]);
    const etat = session.etat();
    const pas = session.enPause ? 0 : dt;
    monde.image(etat, pas);
    this.dessus.image(etat, pas);
    this.minicarte.tour(etat, this.alertes.pings, monde.temps, dt);
    this.hud.annonce(session.annonces());
    const alertes = this.alertes.tour(etat, session.siege, monde.camera, monde.temps);
    if (alertes.length) {
      this.hud.annonce(alertes);
      audio.joue('alerte', SON_ALERTE);
    }
    this.hud.tour(pas);
    if (!session.enPause && !this.fin.finie) this.musique.joue(audio.busMusique(), intensite(etat.temps));
    retiensHeros(etat, this.memoire);
    this.fin.tour(etat, dt);
  }

  arrete(): void {
    ecris('zoom', this.zoom);
    this.boucle.arrete();
    this.hud.detache();
    this.dessus.efface();
    this.o.monde.libere();
    this.o.session.quitte();
  }
}
