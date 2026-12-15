/* Enchaînement des écrans : titre, choix du héros, partie, pause, fin, réglages, salon Wi-Fi. */
import { LISTE_HEROS } from '../donnees/heros';
import { DIFFICULTES, DIFFICULTE_NORMALE } from '../donnees/reglages';
import { Audio } from '../moteur/audio';
import { passePaysage, type Ecran } from '../moteur/ecran';
import { surveilleMiseAJour } from '../moteur/maj';
import { ecris, lis } from '../moteur/stockage';
import type { Ressources } from '../rendu/ressources';
import { prechargePartie } from '../rendu/prechargement';
import { creeVue } from '../rendu/scene';
import type { JoueurPartie } from '../simulation/etat';
import type { Siege } from '../simulation/types';
import { ecranChoixHeros, type Bascule } from '../ui/choix-heros';
import { affiche, couche, el } from '../ui/dom';
import type { LigneBilan } from '../ui/bilan';
import { ecranFin, ecranPause, ecranTitre } from '../ui/menus';
import { chargePreferences, ecranReglages } from '../ui/reglages';
import { EcranPartie } from './ecran-partie';
import { SessionLocale, type Session } from './session';
import { ouvreSalon } from './salon';

const CLE_HEROS = 'tdf-heros';
const CLE_MODE = 'tdf-mode-solo';
const CLE_DIFFICULTE = 'tdf-difficulte';

export class App {
  private readonly audio = new Audio();
  private readonly prefs = chargePreferences();
  private nouvelleVersion: string | null = null;
  private partie: EcranPartie | null = null;
  private session: Session | null = null;
  private relance: (() => void) | null = null;
  heros = lis(CLE_HEROS, 'mat');

  constructor(
    readonly ecran: Ecran,
    readonly ressources: Ressources,
  ) {
    this.audio.reglages(!this.prefs.son, this.prefs.volume, this.prefs.musique);
    window.addEventListener('pointerdown', () => this.audio.reveille(), { capture: true });
    surveilleMiseAJour(__VERSION__, (v) => {
      this.nouvelleVersion = v;
      if (!this.partie) this.titre();
    });
    const quitteLePremierPlan = (): void => this.arrierePlan();
    document.addEventListener('visibilitychange', () => document.hidden && quitteLePremierPlan());
    window.addEventListener('blur', quitteLePremierPlan);
    window.addEventListener('pagehide', quitteLePremierPlan);
  }

  /** L'appli n'est plus au premier plan : silence, et pause si la partie est en solo. */
  private arrierePlan(): void {
    this.audio.suspend();
    if (this.session && !this.session.enPause && this.partie) this.pause();
  }

  titre(): void {
    this.arretePartie();
    affiche(
      ecranTitre(
        {
          solo: () => {
            void passePaysage();
            this.choixSolo();
          },
          wifi: () => {
            void passePaysage();
            ouvreSalon(this);
          },
          reglages: () => this.reglages(() => this.titre()),
        },
        this.nouvelleVersion,
      ),
    );
  }

  reglages(retour: () => void): void {
    couche().append(
      ecranReglages(
        this.prefs,
        (p) => this.audio.reglages(!p.son, p.volume, p.musique),
        () => {
          couche().lastElementChild?.remove();
          retour();
        },
      ),
    );
  }

  /** Choix du héros ; `valider` reçoit le héros choisi (mémorisé pour la prochaine fois). */
  choixHeros(libelle: string, valider: (heros: string) => void, bascules?: Bascule[]): void {
    affiche(
      ecranChoixHeros({
        personnages: this.ressources.personnages,
        initial: this.heros,
        ...(bascules ? { bascules } : {}),
        valider: {
          libelle,
          action: (h) => {
            this.heros = h;
            ecris(CLE_HEROS, h);
            valider(h);
          },
        },
        retour: () => this.titre(),
      }),
    );
  }

  private choixSolo(): void {
    let mode = lis(CLE_MODE, 0);
    let difficulte = lis<number>(CLE_DIFFICULTE, DIFFICULTE_NORMALE);
    this.choixHeros('Jouer', (h) => this.lanceSolo(h, mode, difficulte), [
      {
        libelles: ['1 contre 1', '4 joueurs'],
        valeur: mode,
        change: (i) => {
          mode = i;
          ecris(CLE_MODE, i);
        },
      },
      {
        libelles: DIFFICULTES.map((d) => d.nom),
        valeur: difficulte,
        change: (i) => {
          difficulte = i;
          ecris(CLE_DIFFICULTE, i);
        },
      },
    ]);
  }

  private lanceSolo(heros: string, mode: number, difficulte: number): void {
    const autres = LISTE_HEROS.map((h) => h.id).filter((id) => id !== heros);
    const melange = [...autres].sort(() => Math.random() - 0.5);
    const sieges: Siege[] = mode === 1 ? [1, 2, 3] : [2];
    const joueurs: JoueurPartie[] = [
      { siege: 0, nom: 'MOI', heros, ia: false },
      ...sieges.map((siege, i) => ({ siege, nom: 'IA', heros: melange[i] ?? 'mat', ia: true })),
    ];
    this.lance(new SessionLocale(0, joueurs, true, difficulte), () =>
      this.lanceSolo(heros, mode, difficulte),
    );
  }

  /** Démarre une partie avec cette session ; `rejouer` relance la même configuration. */
  lance(session: Session, rejouer: (() => void) | null): void {
    this.arretePartie();
    this.session = session;
    this.relance = rejouer;
    const heros = session.etat().joueurs.map((j) => j.heros);
    const barre = el('div', { class: 'barre-chargement' });
    affiche(el('div', { class: 'ecran' }, el('div', { class: 'chargement' }, 'Chargement…'), barre));
    session.pause(true);
    void prechargePartie(this.ressources, heros, (part) => {
      barre.style.setProperty('--part', String(part));
    }).then(() => {
      if (this.session !== session) return;
      session.pause(false);
      this.ouvrePartie(session);
    });
  }

  private ouvrePartie(session: Session): void {
    const vue = creeVue(this.ressources);
    this.partie = new EcranPartie(
      session,
      this.ecran,
      vue,
      this.audio,
      () => this.pause(),
      (f) => this.fin(f.victoire, f.bilan),
    );
    affiche(this.partie.hud.element);
  }

  private pause(): void {
    if (!this.session || couche().querySelector('.ecran')) return;
    this.session.pause(true);
    const ecran = ecranPause(
      () => {
        ecran.remove();
        this.session?.pause(false);
        this.audio.reveille();
      },
      () => this.reglages(() => {}),
      () => this.titre(),
      this.nouvelleVersion,
    );
    couche().append(ecran);
  }

  private fin(victoire: boolean, bilan: LigneBilan[]): void {
    couche().append(ecranFin(victoire, bilan, this.relance, () => this.titre(), this.nouvelleVersion));
  }

  private arretePartie(): void {
    this.partie?.arrete();
    this.partie = null;
    this.session = null;
  }
}
