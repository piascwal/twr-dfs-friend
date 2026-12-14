/* L'hôte d'une partie Wi-Fi : s'annonce sur le réseau, accepte les invités, puis fait tourner
   la simulation et leur envoie l'état. */
import { Annuaire, Liaison, nettoiePseudo, salonsDuReseau, Veille, type Signal } from '@piascwal/lan-kit';
import { SessionLocale } from '../jeu/session';
import type { JoueurPartie } from '../simulation/etat';
import type { Siege, Son, Annonce } from '../simulation/types';
import { compacte } from './instantane';
import {
  APP,
  JOUEURS_MAX,
  valideAnnonce,
  valideMessageInvite,
  type ContenuAnnonce,
  type PlaceSalon,
} from './protocole';

/** Ordre des sièges : le deuxième joueur en face du premier, comme sur une carte de LoL. */
const ORDRE_SIEGES: readonly Siege[] = [0, 2, 1, 3];
/** Un instantané tous les N pas de simulation (20 pas par seconde). */
const PAS_PAR_INSTANTANE = 2;

interface Invite {
  liaison: Liaison;
  veille: Veille;
  place: PlaceSalon | null;
  /** Siège figé au lancement de la partie. */
  siege: Siege | null;
}

export class Hote {
  private annuaire: Annuaire<ContenuAnnonce> | null = null;
  private readonly invites: Invite[] = [];
  private readonly ia: PlaceSalon[] = [];
  private session: SessionHote | null = null;
  onChange: () => void = () => {};

  constructor(private readonly moi: PlaceSalon) {}

  async ouvre(): Promise<void> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    this.annuaire = new Annuaire<ContenuAnnonce>({
      app: APP,
      salons,
      valideContenu: valideAnnonce,
      testament: true,
    });
    this.annuaire.onSignal = (de, salon, s) => void this.recoitSignal(de, salon, s, ipsPubliques);
    await this.annuaire.ouvre();
    this.annonce();
  }

  /** Les places du salon, dans l'ordre des sièges. */
  places(): PlaceSalon[] {
    return [this.moi, ...this.invites.flatMap((i) => (i.place ? [i.place] : [])), ...this.ia];
  }

  private annonce(): void {
    this.annuaire?.annonce({ nom: this.moi.nom, joueurs: this.places().length, version: __VERSION__ });
  }

  private async recoitSignal(de: string, salon: number, s: Signal, ips: string[]): Promise<void> {
    if (s.type !== 'offre' || !this.annuaire) return;
    if (this.session || this.places().length >= JOUEURS_MAX) {
      await this.annuaire.signale(de, salon, { type: 'refus', raison: 'complet' });
      return;
    }
    const liaison = new Liaison(true, ips);
    const sdp = await liaison.accepteOffre(s.sdp);
    await this.annuaire.signale(de, salon, { type: 'reponse', sdp });
    await liaison.ouverte().catch(() => liaison.ferme());
    if (!liaison.ouverteMaintenant) return;
    this.accueille(liaison);
  }

  private accueille(liaison: Liaison): void {
    const invite: Invite = {
      liaison,
      veille: new Veille(liaison, () => liaison.ferme()),
      place: null,
      siege: null,
    };
    this.invites.push(invite);
    liaison.onCtrl = (brut) => {
      const m = brut as { t: string; k?: number };
      if (invite.veille.recu(m)) return;
      const siege = this.siegeDe(invite);
      const msg = valideMessageInvite(brut, siege);
      if (msg?.t === 'salut' && !invite.place) {
        invite.place = { nom: nettoiePseudo(msg.nom), heros: msg.heros, ia: false, version: msg.version };
        this.diffuseSalon();
      } else if (msg?.t === 'cmd') this.session?.envoie(msg.c);
    };
    liaison.onFerme = () => this.depart(invite);
  }

  private siegeDe(invite: Invite): Siege {
    if (invite.siege !== null) return invite.siege;
    const rang = 1 + this.invites.filter((i) => i.place).indexOf(invite);
    return ORDRE_SIEGES[rang < 1 ? this.places().length : rang] ?? 3;
  }

  private depart(invite: Invite): void {
    invite.veille.arrete();
    const siege = this.siegeDe(invite);
    this.invites.splice(this.invites.indexOf(invite), 1);
    if (this.session) this.session.devientIA(siege);
    else this.diffuseSalon();
  }

  ajouteIA(place: PlaceSalon): void {
    if (this.places().length >= JOUEURS_MAX || this.session) return;
    this.ia.push(place);
    this.diffuseSalon();
  }

  retireIA(): void {
    this.ia.pop();
    this.diffuseSalon();
  }

  private diffuseSalon(): void {
    const places = this.places();
    for (const i of this.invites)
      if (i.place) i.liaison.envoieCtrl({ t: 'salon', places, siege: this.siegeDe(i) });
    this.annonce();
    this.onChange();
  }

  /** Lance la partie ; renvoie la session de l'hôte. */
  lance(): SessionHote {
    const joueurs: JoueurPartie[] = this.places().map((p, i) => ({
      siege: ORDRE_SIEGES[i] ?? 3,
      nom: p.nom,
      heros: p.heros,
      ia: p.ia,
    }));
    this.annuaire?.retireAnnonce();
    for (const i of this.invites) if (i.place) i.siege = this.siegeDe(i);
    for (const i of this.invites) if (i.place) i.liaison.envoieCtrl({ t: 'debut', siege: this.siegeDe(i) });
    this.session = new SessionHote(
      joueurs,
      (texte) => {
        for (const i of this.invites)
          if (i.place && i.liaison.ctrl.readyState === 'open') i.liaison.ctrl.send(texte);
      },
      () => this.ferme(),
    );
    return this.session;
  }

  ferme(): void {
    this.annuaire?.ferme();
    for (const i of [...this.invites]) i.liaison.ferme();
  }
}

/** Simulation de l'hôte : comme en solo, sans pause, et avec envoi régulier de l'état. */
export class SessionHote extends SessionLocale {
  private compteur = 0;
  private sonsEnAttente: Son[] = [];
  private annoncesEnAttente: Annonce[] = [];

  constructor(
    joueurs: readonly JoueurPartie[],
    private readonly diffuse: (texte: string) => void,
    private readonly fermeture: () => void,
  ) {
    super(0, joueurs, false);
  }

  devientIA(siege: Siege): void {
    const j = this.partie.joueurs.find((x) => x.siege === siege);
    if (j) j.ia = true;
  }

  protected override apresPas(): void {
    this.sonsEnAttente.push(...this.partie.sons);
    this.annoncesEnAttente.push(...this.partie.annonces);
    if (++this.compteur % PAS_PAR_INSTANTANE !== 0) return;
    this.diffuse(compacte(this.partie, [...new Set(this.sonsEnAttente)], this.annoncesEnAttente));
    this.sonsEnAttente = [];
    this.annoncesEnAttente = [];
  }

  override quitte(): void {
    this.fermeture();
  }
}
