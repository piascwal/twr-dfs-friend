/* Contenu des fiches : celle d'un bâtiment (son rôle, son niveau, ce qu'il fait) et celle du héros du
   joueur (niveau, caractéristiques du moment, capacités, talents, objets). */
import { BATIMENTS, effet, niveauMaxPourAge, NIVEAU_MAX } from '../donnees/batiments';
import { FAMILLES, herosParId, NOMS_QUARTIERS, type Capacite } from '../donnees/heros';
import { objetParId, PALIERS_TALENTS, TALENTS } from '../donnees/progression';
import { HEROS, PROGRESSION, TOURS } from '../donnees/reglages';
import { capaciteDe } from '../simulation/capacites';
import { joueurDe } from '../simulation/etat';
import { statsHeros, xpPourNiveau } from '../simulation/progression';
import type { Batiment, Etat, Heros, Siege, TypeBatiment } from '../simulation/types';
import { iconeObjet } from './boutique';
import { htmlPoints } from './points';
import { icone } from './icones';
import { htmlAmelioration } from './quartier';
import { blocEntrainement, ongletRecherches } from './quartier-onglets';
import { htmlOngletsQg } from './onglets-qg';
import { htmlTalents, palierEnAttente } from './talents';

/** Ce que fait chaque bâtiment, en une phrase. */
const ROLES: Record<TypeBatiment, string> = {
  qg: "Le cœur du quartier : s'il tombe, la partie est perdue. Il tire sur les ennemis proches.",
  atelier: 'Produit les matériaux.',
  commerce: "Produit l'argent.",
  caserne: 'Ajoute des recrues à chaque vague, sur chaque avenue.',
  'tour-de-garde': 'Défend le quartier : tire sur les ennemis proches.',
  'stand-de-tir': 'Ajoute des tireurs à chaque vague, sur chaque avenue.',
  laboratoire: 'Débloque les recherches et les rend moins chères.',
  monument: 'Produit la réputation et augmente toute la production du quartier.',
  tour: "Garde l'avenue : tire sur les ennemis qui passent. Abattue, elle ouvre la route vers le QG.",
};

const nomBatiment = (b: Batiment): string => (b.type === 'tour' ? "Tour d'avenue" : BATIMENTS[b.type].nom);

const ligne = (ico: string, texte: string): string =>
  `<div class="ligne">${icone(ico)}<span>${texte}</span></div>`;

function jauge(part: number, classe: string): string {
  return `<div class="jauge ${classe}"><i style="width:${Math.round(Math.max(0, Math.min(1, part)) * 100)}%"></i></div>`;
}

function proprietaire(etat: Etat, b: Batiment, siege: Siege, nom: (perso: string) => string): string {
  const j = joueurDe(etat, b.siege);
  const perso = etat.heros.find((h) => h.siege === b.siege)?.perso ?? '';
  const quartier = NOMS_QUARTIERS[perso] ?? 'Quartier';
  const qui = b.siege === siege ? 'Ton quartier' : `Quartier de ${nom(perso)}`;
  return `<small class="qui${b.siege === siege ? '' : ' ennemi'}">${qui} · ${quartier}${j?.vivant === false ? ' (tombé)' : ''}</small>`;
}

function niveauBatiment(etat: Etat, b: Batiment): string {
  if (b.type === 'tour') return '';
  const j = joueurDe(etat, b.siege);
  const max = b.type === 'qg' ? NIVEAU_MAX : niveauMaxPourAge(j?.age ?? 1);
  return ligne('ameliorer', `${b.type === 'qg' ? 'Âge' : 'Niveau'} ${b.niveau} / ${max}`);
}

function ceQuIlFait(b: Batiment, mien: boolean): string {
  if (b.type === 'tour') return ligne('degats', `${TOURS.degats} dégâts, portée ${TOURS.portee} m`);
  const actuel = effet(b.type, b.niveau);
  const suivant = mien && b.niveau < NIVEAU_MAX && b.type !== 'qg' ? effet(b.type, b.niveau + 1) : '';
  return (
    (actuel ? ligne('etoile', actuel) : '') +
    (suivant ? `<div class="suivant">Niveau ${b.niveau + 1} : ${suivant}</div>` : '')
  );
}

/** Ce qu'on fait sur son propre bâtiment : l'améliorer, plus l'âge au QG, les recherches au
    laboratoire et l'entraînement au vestiaire. */
function gestionBatiment(etat: Etat, b: Batiment): string {
  const j = joueurDe(etat, b.siege);
  if (!j || b.type === 'tour') return '';
  const plus =
    b.type === 'laboratoire'
      ? `<div class="sous-titre">Recherches</div>${ongletRecherches(etat, j)}`
      : b.type === 'caserne'
        ? blocEntrainement(etat, j)
        : '';
  return htmlAmelioration(etat, j, b) + plus;
}

/** La fiche d'un bâtiment, vu par le joueur `siege`. */
export function htmlFicheBatiment(
  etat: Etat,
  b: Batiment,
  siege: Siege,
  nom: (perso: string) => string,
): string {
  const mien = b.siege === siege;
  const j = joueurDe(etat, b.siege);
  // au QG, ses onglets (âge, boutique) passent en tête : c'est ce qu'on vient y faire
  const onglets = mien && j && b.type === 'qg' ? htmlOngletsQg(etat, j) : '';
  const gestion = mien && !onglets ? gestionBatiment(etat, b) : '';
  return `<div class="fiche-titre">${icone(b.type)}<b>${nomBatiment(b)}</b></div>
    ${onglets}
    ${proprietaire(etat, b, siege, nom)}
    <p class="role">${ROLES[b.type]}</p>
    ${niveauBatiment(etat, b)}
    ${ceQuIlFait(b, mien && !gestion && !onglets)}
    ${ligne('pv', `${Math.round(b.pv)} / ${b.pvMax} PV`)}${jauge(b.pv / b.pvMax, 'pv')}
    ${gestion}`;
}

const arrondi = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

/** Ce que fait une capacité, avec la puissance du moment du héros. */
function texteCapacite(c: Capacite, f: number): string {
  const stun = 'etourdit' in c && c.etourdit > 0 ? `, étourdit ${arrondi(c.etourdit)} s` : '';
  switch (c.genre) {
    case 'projectile':
      return `${Math.round(c.degats * f)} dégâts, portée ${c.portee} m${c.perforant ? ', traverse' : ''}${stun}`;
    case 'zone':
      return `${Math.round(c.degats * f)} dégâts autour (${arrondi(c.rayon)} m)${c.ralentit > 0 ? ', ralentit' : ''}${stun}`;
    case 'ruee':
      return `ruée de ${c.distance} m, ${Math.round(c.degats * f)} dégâts${stun}`;
    case 'soin':
      return `soigne ${Math.round(c.soin * f)} PV autour (${arrondi(c.rayon)} m)`;
  }
}

function capacites(h: Heros, f: number, recharge: number, rechargeUltime: number): string {
  return [0, 1, 2]
    .map((i) => {
      const c = capaciteDe(h, i);
      const r = c.recharge * (i === 2 ? rechargeUltime : recharge);
      const verrou = i === 2 && h.niveau < HEROS.niveauUltime ? ` <em>niveau ${HEROS.niveauUltime}</em>` : '';
      return `<div class="capacite">${icone(c.icone)}<span><b>${c.nom}</b>${verrou}<small>${texteCapacite(c, f)} · ${arrondi(r)} s</small></span></div>`;
    })
    .join('');
}

function talentsEtObjets(h: Heros): string {
  const talents = h.talents
    .map((choix, palier) => (choix >= 0 ? TALENTS[palier]?.[choix] : undefined))
    .filter((t) => t !== undefined)
    .map((t) => `<span class="pastille" title="${t.texte}">${t.nom}</span>`)
    .join('');
  const objets = h.objets
    .map(objetParId)
    .filter((o) => o !== undefined)
    .map((o) => `<span class="pastille">${iconeObjet(o.id)}${o.nom} · ${o.texte}</span>`)
    .join('');
  const prochain = PALIERS_TALENTS.find((p) => p > h.niveau);
  return (
    `<div class="sous-titre">Talents</div><div class="pastilles">${talents || '<small>Aucun pour l’instant</small>'}</div>` +
    (prochain ? `<small class="suivant">Prochain talent au niveau ${prochain}</small>` : '') +
    `<div class="sous-titre">Objets</div><div class="pastilles">${objets || '<small>Achète-les à la boutique du QG</small>'}</div>`
  );
}

/** La fiche du héros du joueur : niveau, caractéristiques du moment, capacités, talents et objets. */
export function htmlFicheHeros(etat: Etat, h: Heros, nom: string, portrait: string | null): string {
  const s = statsHeros(etat, h);
  const j = joueurDe(etat, h.siege);
  const max = !j || j.niveau >= PROGRESSION.niveauMax;
  const part = j && !max ? j.xp / xpPourNiveau(j.niveau) : 1;
  const xp =
    j && !max
      ? `Joueur niveau ${j.niveau} · ${Math.floor(j.xp)} / ${xpPourNiveau(j.niveau)} XP`
      : 'Joueur au niveau maximum';
  const fond = portrait ? ` style="background-image:url('${portrait}')"` : '';
  const palier = palierEnAttente(h);
  const def = herosParId(h.perso);
  return `<div class="fiche-titre"><i class="mini-portrait"${fond}></i><b>${nom}</b><span>Niveau ${h.niveau}</span></div>
    ${j ? htmlPoints(etat, j, h) : ''}
    ${palier >= 0 ? `<div class="talents">${htmlTalents(palier)}</div>` : ''}
    <small class="qui">${FAMILLES[def.famille].nom} · ${def.style} · ${NOMS_QUARTIERS[h.perso] ?? ''}</small>
    ${ligne('etoile', xp)}${jauge(part, 'xp')}
    ${ligne('pv', `${Math.round(h.pv)} / ${s.pvMax} PV${s.regen > 0 ? `, +${arrondi(s.regen * 100)} %/s` : ''}`)}${jauge(h.pv / h.pvMax, 'pv')}
    <div class="stats">
      ${ligne('degats', `${def.base} : ${Math.round(s.degats)} dégâts${s.portee > 3 ? ` à ${arrondi(s.portee)} m` : ' au contact'}`)}
      ${ligne('vitesse', `${arrondi(s.vitesse)} m/s`)}
      ${ligne('recharge', `Recharges ${s.recharge < 1 ? `−${Math.round((1 - s.recharge) * 100)} %` : 'normales'}`)}
      ${ligne('horloge', `Retour en ${Math.round(s.reapparition)} s s'il tombe`)}
      ${s.contreBatiments > 1 ? ligne('qg', `Bâtiments : dégâts ×${arrondi(s.contreBatiments)}`) : ''}
      ${s.vol > 0 ? ligne('soin', `Vol de vie ${Math.round(s.vol * 100)} %`) : ''}
    </div>
    <div class="sous-titre">Capacités</div>${capacites(h, s.puissance, s.recharge, s.rechargeUltime)}
    ${talentsEtObjets(h)}`;
}
