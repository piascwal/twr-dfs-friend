/* Le panneau du héros, au centre du HUD : portrait et anneau d'XP, vie, caractéristiques, objets, et la
   piste d'ascension (12 niveaux, talents et ultime marqués). Les points gagnés s'y placent directement. */
import { NOMS_AGES, OBJETS_MAX, PALIERS_TALENTS, objetParId } from '../donnees/progression';
import { HEROS, PROGRESSION } from '../donnees/reglages';
import { statsHeros, voieOuverte, xpPourNiveau } from '../simulation/progression';
import type { Etat, Heros, Joueur, VoiePoint } from '../simulation/types';
import { el } from './dom';
import { icone } from './icones';
import { palierEnAttente } from './talents';

export interface OptionsPanneau {
  portrait: (perso: string) => string | null;
  ouvreFiche: () => void;
  placePoint: (voie: VoiePoint) => void;
}

/** Change le HTML d'un élément seulement s'il est différent. */
export function html(e: HTMLElement, contenu: string): void {
  if (e.dataset.h === contenu) return;
  e.dataset.h = contenu;
  e.innerHTML = contenu;
}

const virgule = (v: number): string => v.toFixed(1).replace('.', ',');

export class PanneauHeros {
  readonly element = el('div', { class: 'heros' });
  private readonly portrait = el('button', { class: 'heros-portrait', title: 'Fiche du héros' });
  private readonly visage = el('i', { class: 'visage' });
  private readonly niveau = el('b', { class: 'niveau' });
  private readonly attente = el('span', { class: 'attente' });
  private readonly stats = el('div', { class: 'heros-stats' });
  private readonly objets = el('div', { class: 'heros-objets' });
  private readonly pv = el('i');
  private readonly pvTexte = el('span');
  private readonly piste = el('div', { class: 'ascension' });
  private readonly points = el('div', { class: 'heros-points' });

  constructor(private readonly o: OptionsPanneau) {
    this.portrait.append(this.visage, this.niveau, this.attente);
    this.portrait.addEventListener('click', o.ouvreFiche);
    this.points.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (b?.dataset.voie === 'heros' || b?.dataset.voie === 'qg') o.placePoint(b.dataset.voie);
      if (b?.dataset.voie === 'talent') o.ouvreFiche();
    });
    const vie = el('div', { class: 'barre-vie' }, this.pv, this.pvTexte);
    const haut = el('div', { class: 'heros-haut' }, this.stats, this.objets);
    this.element.append(
      this.points,
      this.portrait,
      el('div', { class: 'heros-corps' }, haut, vie, this.piste),
    );
  }

  tour(etat: Etat, h: Heros, j: Joueur): void {
    const fond = this.o.portrait(h.perso);
    const image = fond ? `url("${fond}")` : '';
    if (this.visage.dataset.i !== image) this.visage.style.backgroundImage = this.visage.dataset.i = image;
    const xp = j.niveau >= PROGRESSION.niveauMax ? 1 : j.xp / xpPourNiveau(j.niveau);
    this.portrait.style.setProperty('--xp', xp.toFixed(3));
    html(this.niveau, String(h.niveau));
    html(this.attente, h.reapparition > 0 ? String(Math.ceil(h.reapparition)) : '');
    this.element.classList.toggle('tombe', h.reapparition > 0);
    const part = Math.max(0, h.pv / h.pvMax);
    this.pv.style.width = `${(part * 100).toFixed(1)}%`;
    this.element.classList.toggle('critique', part < 0.3 && h.reapparition <= 0);
    html(this.pvTexte, `${Math.ceil(Math.max(0, h.pv))} / ${h.pvMax}`);
    this.majStats(etat, h);
    html(this.piste, crans(h));
    html(this.points, choixPoints(etat, h, j));
  }

  private majStats(etat: Etat, h: Heros): void {
    const s = statsHeros(etat, h);
    const une = (ico: string, titre: string, v: string): string =>
      `<span title="${titre}">${icone(ico)}${v}</span>`;
    html(
      this.stats,
      une('degats', 'Dégâts par coup', String(Math.round(s.degats))) +
        une('etoile', 'Puissance des capacités', `${Math.round(s.puissance * 100)} %`) +
        une('vitesse', 'Vitesse', virgule(s.vitesse)),
    );
    const cases = Array.from({ length: OBJETS_MAX }, (_, i) => objetParId(h.objets[i] ?? ''));
    html(
      this.objets,
      cases
        .map((o) =>
          o
            ? `<span class="objet" title="${o.nom} : ${o.texte}">${icone(`objet-${o.id}`)}</span>`
            : '<span class="objet"></span>',
        )
        .join(''),
    );
  }
}

/** Les douze crans de l'ascension : losange pour un talent, étoile pour l'ultime. */
function crans(h: Heros): string {
  return Array.from({ length: HEROS.niveauMax }, (_, i) => {
    const n = i + 1;
    const ultime = n === HEROS.niveauUltime;
    const talent = PALIERS_TALENTS.includes(n);
    const titre = ultime ? `Niveau ${n} : ultime et talent` : talent ? `Niveau ${n} : talent` : `Niveau ${n}`;
    const classe = [
      ultime ? 'ultime' : talent ? 'talent' : '',
      n <= h.niveau ? 'fait' : '',
      n === h.niveau ? 'ici' : '',
    ];
    return `<i class="cran ${classe.join(' ')}" title="${titre}"></i>`;
  }).join('');
}

/** Au-dessus du panneau : placer un point gagné, ou aller choisir un talent. */
function choixPoints(etat: Etat, h: Heros, j: Joueur): string {
  const talent =
    palierEnAttente(h) >= 0
      ? `<button class="appel talent" data-voie="talent">${icone('etoile')}<b>Choisir un talent</b></button>`
      : '';
  if (j.points <= 0) return talent;
  const heros = voieOuverte(etat, j.siege, 'heros');
  const qg = voieOuverte(etat, j.siege, 'qg');
  if (!heros && !qg) return talent;
  const suite =
    h.niveau + 1 === HEROS.niveauUltime
      ? 'débloque l’ultime'
      : PALIERS_TALENTS.includes(h.niveau + 1)
        ? 'nouveau talent'
        : 'plus fort';
  const age = `${j.pointsQg + 1} / ${PROGRESSION.pointsParAge} vers « ${NOMS_AGES[j.age + 1] ?? ''} »`;
  return (
    talent +
    (heros
      ? `<button class="appel puissance" data-voie="heros">${icone('degats')}<b>Héros niveau ${h.niveau + 1}</b><small>${suite}</small>${j.points > 1 ? `<em>${j.points}</em>` : ''}</button>`
      : '') +
    (qg
      ? `<button class="appel" data-voie="qg">${icone('qg')}<b>Citadelle</b><small>${age}</small></button>`
      : '')
  );
}
