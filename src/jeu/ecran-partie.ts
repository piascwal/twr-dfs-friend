/* L'écran de jeu : fait avancer la session, dessine la scène, tient le HUD, gère pause et fin. */
import type { Audio } from '../moteur/audio';
import { MONTEE } from '../donnees/reglages';
import { Boucle } from '../moteur/boucle';
import { Musique, type Intensite } from '../moteur/musique';
import type { Ecran } from '../moteur/ecran';
import { suisAlertes } from '../rendu/alertes';
import type { Camera } from '../rendu/iso';
import { solSousMinicarte } from '../rendu/minicarte';
import { dessineScene, type Vue } from '../rendu/scene';
import { positionQg } from '../simulation/carte';
import { joueurDe } from '../simulation/etat';
import type { Vec } from '../simulation/types';
import type { Sujet } from '../ui/fiche';
import { lignesBilan, retiensHeros, type LigneBilan, type MemoireHeros } from '../ui/bilan';
import { Hud } from '../ui/hud';
import type { Session } from './session';
import { SON_ALERTE, SON_CLIC, SONS } from './sons';
import { cibleSous } from './visee';

/** La musique s'étoffe passé ce temps, puis à l'heure de pointe. */
const MUSIQUE_MONTE = 4 * 60;
const intensite = (temps: number): Intensite =>
  temps < MUSIQUE_MONTE ? 0 : temps < MONTEE.heureDePointe ? 1 : 2;

/** Fin de partie : secondes pour amener la caméra sur le QG qui tombe, et avant l'écran de fin. */
const FIN = { glisse: 0.9, duree: 3.6 };

export interface FinDePartie {
  victoire: boolean;
  bilan: LigneBilan[];
}

export class EcranPartie {
  readonly hud: Hud;
  private readonly boucle: Boucle;
  private camera: Camera | null = null;
  private finie = false;
  private readonly memoire: MemoireHeros = new Map();
  /** Sièges encore en jeu à l'image précédente (pour savoir quel QG vient de tomber). */
  private vivants = new Set<number>();
  private readonly musique = new Musique();
  private fin: { depart: Vec; cible: Vec; ecoule: number; victoire: boolean } | null = null;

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
      apercu: (n) => (vue.apercu = n),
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
    const alertes = suisAlertes(this.vue.alertes, etat, this.session.siege, this.camera, this.vue.temps);
    if (alertes.length) {
      this.hud.annonce(alertes);
      this.audio.joue('alerte', SON_ALERTE);
    }
    this.hud.tour(dt);
    if (!this.session.enPause && !this.finie)
      this.musique.joue(this.audio.busMusique(), intensite(etat.temps));
    this.verifieFin(dt);
  }

  /** Partie finie : la caméra glisse jusqu'au QG qui saute, on regarde l'explosion, puis l'écran de fin. */
  private verifieFin(dt: number): void {
    const etat = this.session.etat();
    retiensHeros(etat, this.memoire);
    if (this.fin) return this.montreFin(dt);
    const moi = joueurDe(etat, this.session.siege);
    const tombes = etat.joueurs.filter((j) => !j.vivant && this.vivants.has(j.siege)).map((j) => j.siege);
    this.vivants = new Set(etat.joueurs.filter((j) => j.vivant).map((j) => j.siege));
    if (this.finie || (etat.gagnant === null && moi?.vivant !== false)) return;
    this.finie = true;
    const victoire = etat.gagnant === this.session.siege;
    const tombe = moi?.vivant === false ? this.session.siege : (tombes[0] ?? null);
    if (tombe === null) return this.termine(victoire);
    const cible = positionQg(tombe);
    this.vue.devoile = cible;
    this.fin = { depart: this.camera?.centre ?? cible, cible, ecoule: 0, victoire };
  }

  private montreFin(dt: number): void {
    const f = this.fin;
    if (!f) return;
    f.ecoule += dt;
    const t = Math.min(1, f.ecoule / FIN.glisse);
    const doux = t * t * (3 - 2 * t);
    this.vue.vueLibre = {
      x: f.depart.x + (f.cible.x - f.depart.x) * doux,
      y: f.depart.y + (f.cible.y - f.depart.y) * doux,
    };
    if (f.ecoule < FIN.duree) return;
    this.fin = null;
    this.termine(f.victoire);
  }

  private termine(victoire: boolean): void {
    const r = this.vue.ressources;
    const fiche = {
      nom: (p: string) => r.personnages.get(p)?.fiche.name ?? p.toUpperCase(),
      portrait: (p: string) => r.personnages.get(p)?.poses.get('portrait')?.src ?? null,
    };
    this.surFin({
      victoire,
      bilan: lignesBilan(this.session.etat(), this.session.siege, this.memoire, fiche),
    });
  }

  arrete(): void {
    this.boucle.arrete();
    this.hud.detache();
    this.session.quitte();
  }
}
