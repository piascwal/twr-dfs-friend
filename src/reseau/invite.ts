/* Côté invité : trouve les parties du Wi-Fi, en rejoint une, puis affiche l'état envoyé par l'hôte. */
import { Annuaire, Liaison, salonsDuReseau, Veille, type Annonce } from '@piascwal/lan-kit';
import { creePartie } from '../simulation/etat';
import type { Session } from '../jeu/session';
import type { Annonce as AnnonceJeu, Commande, Etat, Siege, Son } from '../simulation/types';
import { valideInstantane } from './instantane';
import {
  APP,
  valideAnnonce,
  valideMessageHote,
  type ContenuAnnonce,
  type MessageHote,
  type PlaceSalon,
} from './protocole';

/** Silence toléré avant de considérer l'hôte parti. */
const SILENCE_MAX_MS = 8000;

export class Recherche {
  private annuaire: Annuaire<ContenuAnnonce> | null = null;
  private ips: string[] = [];
  readonly parties = new Map<string, Annonce<ContenuAnnonce>>();
  onChange: () => void = () => {};

  async ouvre(): Promise<void> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    this.ips = ipsPubliques;
    this.annuaire = new Annuaire<ContenuAnnonce>({ app: APP, salons, valideContenu: valideAnnonce });
    this.annuaire.onAnnonce = (a) => {
      this.parties.set(a.id, a);
      this.onChange();
    };
    this.annuaire.onRetrait = (id) => {
      this.parties.delete(id);
      this.onChange();
    };
    await this.annuaire.ouvre();
    this.annuaire.ecouteAnnonces();
  }

  /** Rejoint une partie annoncée ; résout quand la liaison est ouverte. */
  async rejoins(a: Annonce<ContenuAnnonce>, nom: string): Promise<Liaison> {
    const annuaire = this.annuaire;
    if (!annuaire) throw new Error('recherche fermée');
    const liaison = new Liaison(true, this.ips);
    const offre = await liaison.creeOffre();
    const reponse = new Promise<void>((resoudre, rejeter) => {
      annuaire.onSignal = (de, _salon, s) => {
        if (de !== a.id) return;
        if (s.type === 'reponse') void liaison.accepteReponse(s.sdp).then(resoudre, rejeter);
        if (s.type === 'refus') rejeter(new Error(s.raison));
      };
    });
    await annuaire.signale(a.id, a.salon, { type: 'offre', sdp: offre, nom, spect: false });
    await reponse;
    await liaison.ouverte();
    return liaison;
  }

  ferme(): void {
    this.annuaire?.ferme();
  }
}

/** Liaison d'un invité avec l'hôte, du salon jusqu'à la fin de la partie. */
export class LienHote {
  private readonly veille: Veille;
  private session: SessionInvite | null = null;
  onSalon: (places: PlaceSalon[], siege: Siege) => void = () => {};
  onDebut: (session: SessionInvite) => void = () => {};
  onPerdu: () => void = () => {};

  constructor(private readonly liaison: Liaison) {
    this.veille = new Veille(liaison, () => liaison.ferme(), SILENCE_MAX_MS);
    liaison.onCtrl = (brut) => this.recoit(brut);
    liaison.onFerme = () => {
      this.veille.arrete();
      this.onPerdu();
    };
  }

  salue(nom: string, heros: string): void {
    this.liaison.envoieCtrl({ t: 'salut', nom, heros, version: __VERSION__ });
  }

  private recoit(brut: unknown): void {
    const m = brut as { t?: unknown; k?: number; e?: unknown };
    if (
      typeof m?.t === 'string' &&
      this.veille.recu({ t: m.t, ...(typeof m.k === 'number' ? { k: m.k } : {}) })
    )
      return;
    if (m?.t === 'etat') {
      const etat = valideInstantane(m.e);
      if (etat) this.session?.recoit(etat);
      return;
    }
    const msg: MessageHote | null = valideMessageHote(brut);
    if (msg?.t === 'salon') this.onSalon(msg.places, msg.siege);
    if (msg?.t === 'debut') {
      this.session = new SessionInvite(
        msg.siege,
        (c) => this.liaison.envoieCtrl({ t: 'cmd', c }),
        () => this.ferme(),
      );
      this.onDebut(this.session);
    }
  }

  ferme(): void {
    this.veille.arrete();
    this.liaison.ferme();
  }
}

/** Partie vue par un invité : l'état vient de l'hôte, les positions sont lissées entre deux instantanés. */
export class SessionInvite implements Session {
  private actuel: Etat | null = null;
  private sons: Son[] = [];
  private annoncesRecues: AnnonceJeu[] = [];
  readonly enPause = false;

  constructor(
    readonly siege: Siege,
    private readonly envoi: (c: Commande) => void,
    private readonly fermeture: () => void,
  ) {}

  recoit(etat: Etat): void {
    if (this.actuel) lisse(this.actuel, etat);
    this.actuel = etat;
    this.sons.push(...etat.sons);
    this.annoncesRecues.push(...etat.annonces);
  }

  annonces(): AnnonceJeu[] {
    const a = this.annoncesRecues;
    this.annoncesRecues = [];
    return a;
  }

  etat(): Etat {
    return this.actuel ?? VIDE;
  }

  envoie(c: Commande): void {
    this.envoi(c);
  }

  avance(): Son[] {
    const s = this.sons;
    this.sons = [];
    return s;
  }

  pause(): void {}

  quitte(): void {
    this.fermeture();
  }
}

const VIDE: Etat = creePartie([]);

/** Rapproche en douceur les positions des anciennes, pour éviter les sauts à 10 images par seconde. */
function lisse(ancien: Etat, nouveau: Etat): void {
  const positions = new Map<number, { x: number; y: number }>();
  for (const e of [...ancien.unites, ...ancien.heros]) positions.set(e.id, e.pos);
  for (const e of [...nouveau.unites, ...nouveau.heros]) {
    const avant = positions.get(e.id);
    if (!avant || Math.hypot(avant.x - e.pos.x, avant.y - e.pos.y) > 4) continue;
    e.pos = { x: (avant.x + e.pos.x * 2) / 3, y: (avant.y + e.pos.y * 2) / 3 };
  }
}
