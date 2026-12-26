/* Le haut du HUD : ressources à gauche ; au centre l'horloge, la prochaine vague et l'état de chaque équipe
   (héros, niveau, vie de sa citadelle) ; dessous les annonces. */
import { COULEURS } from '../donnees/equipes';
import { nomHeros } from '../donnees/noms';
import { MONTEE } from '../donnees/reglages';
import { revenus } from '../simulation/economie';
import { herosDe, joueurDe, qgDe } from '../simulation/etat';
import type { Annonce, Etat, Joueur, Siege } from '../simulation/types';
import { court, NOMS_RESSOURCES, RESSOURCES } from './couts';
import { el } from './dom';
import { html } from './hud-heros';
import { icone } from './icones';

const DUREE_ANNONCE = 4;
const ANNONCES_MAX = 3;
/** La vague est annoncée dans ses dernières secondes. */
const VAGUE_PROCHE = 5;

const minutes = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Infos {
  readonly ressources = el('div', { class: 'ressources' });
  readonly centre = el('div', { class: 'tableau' });
  readonly annonces = el('div', { class: 'annonces' });
  private readonly gauche = el('div', { class: 'equipes' });
  private readonly droite = el('div', { class: 'equipes' });
  private readonly horloge = el('div', { class: 'horloge' });
  private messages: { texte: string; reste: number }[] = [];

  constructor(
    private readonly siege: Siege,
    private readonly portrait: (perso: string) => string | null,
  ) {
    this.centre.append(this.gauche, this.horloge, this.droite);
  }

  annonce(liste: readonly Annonce[]): void {
    for (const a of liste)
      if (a.pour === null || a.pour === this.siege)
        this.messages.push({ texte: a.texte, reste: DUREE_ANNONCE });
    this.messages = this.messages.slice(-ANNONCES_MAX);
  }

  tour(etat: Etat, dt: number): void {
    const moi = joueurDe(etat, this.siege);
    if (moi) this.majRessources(etat, moi);
    this.majHorloge(etat, moi);
    const autres = etat.joueurs.filter((j) => j.siege !== this.siege);
    html(this.gauche, moi ? this.equipe(etat, moi) : '');
    html(this.droite, autres.map((j) => this.equipe(etat, j)).join(''));
    for (const m of this.messages) m.reste -= dt;
    this.messages = this.messages.filter((m) => m.reste > 0);
    html(this.annonces, this.messages.map((m) => `<div class="annonce">${m.texte}</div>`).join(''));
  }

  private majRessources(etat: Etat, j: Joueur): void {
    const r = revenus(etat, j);
    html(
      this.ressources,
      RESSOURCES.map(
        (k) =>
          `<div class="ressource ${k}" title="${NOMS_RESSOURCES[k]}">${icone(k)}<b>${court(j.stock[k])}</b><small>+${r[k].toFixed(1).replace('.', ',')}</small></div>`,
      ).join(''),
    );
  }

  private majHorloge(etat: Etat, j: Joueur | undefined): void {
    const sombre = etat.temps >= MONTEE.heureDePointe;
    const bonus = [
      sombre
        ? `<span class="alerte">${etat.temps >= MONTEE.finale ? 'Dernier assaut' : 'Heure sombre'}</span>`
        : '',
      j && j.bonusCamp > 0 ? `<span>${icone('camp')}${Math.ceil(j.bonusCamp)} s</span>` : '',
      j && j.bonusBoss > 0 ? `<span class="titan">${icone('boss')}${Math.ceil(j.bonusBoss)} s</span>` : '',
    ].join('');
    const proche = etat.vague <= VAGUE_PROCHE ? ' proche' : '';
    html(
      this.horloge,
      `<b>${minutes(etat.temps)}</b><small class="vague${proche}" title="Prochaine vague">${icone('caserne')}${Math.ceil(etat.vague)} s</small>${bonus ? `<div class="bonus">${bonus}</div>` : ''}`,
    );
  }

  private equipe(etat: Etat, j: Joueur): string {
    const h = herosDe(etat, j.siege);
    const qg = qgDe(etat, j.siege);
    const image = this.portrait(j.heros);
    const vie = qg ? Math.round((qg.pv / qg.pvMax) * 50) * 2 : 0;
    const attend = h && h.reapparition > 0 ? `<em>${Math.ceil(h.reapparition)}</em>` : '';
    const classe = `equipe${j.vivant ? '' : ' eliminee'}${attend ? ' tombe' : ''}`;
    return `<div class="${classe}" style="--camp:${COULEURS[j.siege]}" title="${nomHeros(j.heros)} : ${j.abattus} héros abattus, ${j.tours} tours détruites">
      <i class="visage"${image ? ` style='background-image:url("${image}")'` : ''}>${attend}</i><b>${h?.niveau ?? ''}</b><u><i style="width:${vie}%"></i></u></div>`;
  }
}
