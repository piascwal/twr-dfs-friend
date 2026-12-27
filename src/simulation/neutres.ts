/* Ce qu'on trouve hors des avenues : camps neutres qui reviennent, boss du centre, colis surprise
   (un objet pour le héros, ou des ressources), obélisques à capturer et fontaines de soin. */
import { FONTAINES } from '../donnees/creatures';
import { OBJETS, OBJETS_MAX } from '../donnees/progression';
import { NEUTRES } from '../donnees/reglages';
import { entier } from './alea';
import { CENTRE, LIEUX_BOSS, POINTS_COLIS, distance } from './carte';
import { eclat, oublieCibles } from './combat';
import { annonce, creeUnite, joueurDe, nouvelId, peupleCamp } from './etat';
import { ajustePv } from './progression';
import type { Etat, Heros, Siege } from './types';

/** Rayon dans lequel un héros ramasse un colis. */
const RAMASSAGE = 1.8;
/** Ressources d'un colis quand le héros a déjà ses trois objets. */
const COLIS_RESSOURCES = { materiaux: 150, argent: 150 };

function campsQuiReviennent(etat: Etat, dt: number): void {
  for (const c of etat.camps) {
    if (c.retour <= 0) continue;
    c.retour = Math.max(0, c.retour - dt);
    if (c.retour === 0) {
      peupleCamp(etat, c);
      oublieCibles(etat);
    }
  }
}

function boss(etat: Etat, dt: number): void {
  if (etat.unites.some((u) => u.genre === 'boss')) return;
  etat.boss -= dt;
  if (etat.boss > 0) return;
  etat.boss = NEUTRES.retourBoss;
  const lieu = LIEUX_BOSS[etat.lieuBoss] ?? CENTRE;
  etat.unites.push(creeUnite(etat, -1, 'boss', { ...lieu }));
  oublieCibles(etat);
  annonce(
    etat,
    etat.lieuBoss === 0
      ? 'Le grand dragon se pose au centre !'
      : 'Le grand dragon se pose dans une clairière !',
  );
  // le prochain apparaîtra ailleurs, tiré au sort (montré une minute avant sur la carte)
  etat.lieuBoss = (etat.lieuBoss + 1 + entier(etat, LIEUX_BOSS.length - 1)) % LIEUX_BOSS.length;
}

function colis(etat: Etat, dt: number): void {
  etat.coffre -= dt;
  if (etat.coffre > 0) return;
  etat.coffre = NEUTRES.intervalleCoffre;
  if (etat.coffres.length >= NEUTRES.coffresMax) return;
  const libres = POINTS_COLIS.filter((p) => !etat.coffres.some((c) => distance(c.pos, p) < 1));
  const pos = libres[entier(etat, libres.length)];
  if (!pos) return;
  etat.coffres.push({ id: nouvelId(etat), pos: { ...pos } });
  annonce(etat, 'Un coffre ancien est apparu !');
}

/** Ouvre un colis : un objet que le héros n'a pas encore, ou des ressources. */
function ouvre(etat: Etat, h: Heros): void {
  const manquants = OBJETS.filter((o) => !h.objets.includes(o.id));
  const j = joueurDe(etat, h.siege);
  if (h.objets.length < OBJETS_MAX && manquants.length > 0) {
    const objet = manquants[entier(etat, manquants.length)];
    if (objet) {
      h.objets.push(objet.id);
      ajustePv(etat, h);
      annonce(etat, `${objet.nom} : ${objet.texte}`, h.siege);
    }
  } else if (j) {
    j.stock.materiaux += COLIS_RESSOURCES.materiaux;
    j.stock.argent += COLIS_RESSOURCES.argent;
    annonce(etat, 'Coffre : +150 pierre, +150 or', h.siege);
  }
  etat.sons.push('coffre');
}

function ramassage(etat: Etat): void {
  for (const h of etat.heros) {
    if (h.reapparition > 0) continue;
    const c = etat.coffres.find((x) => distance(x.pos, h.pos) < RAMASSAGE);
    if (!c) continue;
    etat.coffres = etat.coffres.filter((x) => x !== c);
    eclat(etat, 'thunes', c.pos, 1.5, '#ffd23d', 0.8);
    ouvre(etat, h);
  }
}

/** Une antenne se prend en restant seul à côté pendant quelques secondes. */
function antennes(etat: Etat, dt: number): void {
  for (const a of etat.antennes) {
    const presents = new Set<Siege>(
      etat.heros
        .filter((h) => h.reapparition <= 0 && distance(h.pos, a.pos) < NEUTRES.rayonAntenne)
        .map((h) => h.siege),
    );
    const seul = presents.size === 1 ? [...presents][0] : undefined;
    if (seul === undefined || seul === a.proprio) {
      a.capture = Math.max(0, a.capture - dt / NEUTRES.dureeCapture);
      continue;
    }
    if (a.preneur !== seul) a.capture = 0;
    a.preneur = seul;
    a.capture += dt / NEUTRES.dureeCapture;
    if (a.capture < 1) continue;
    a.proprio = seul;
    a.capture = 0;
    eclat(etat, 'niveau', a.pos, 2, '#ffffff', 0.8);
    annonce(etat, 'Obélisque capturé !', seul);
  }
}

/** Une fontaine rend des forces à qui s'y tient ; vidée, elle se remplit avant de couler de nouveau. */
function fontaines(etat: Etat, dt: number): void {
  for (const f of etat.fontaines) {
    if (f.retour > 0) {
      f.retour = Math.max(0, f.retour - dt);
      if (f.retour === 0) f.eau = 1;
      continue;
    }
    const blesses = etat.heros.filter(
      (h) => h.reapparition <= 0 && h.pv < h.pvMax && distance(h.pos, f.pos) < FONTAINES.rayon,
    );
    for (const h of blesses) {
      h.pv = Math.min(h.pvMax, h.pv + h.pvMax * FONTAINES.soin * dt);
      if (!etat.eclats.some((e) => e.suit === h.id && e.genre === 'soin'))
        eclat(etat, 'soin', h.pos, 1.3, '#7dffa0', 0.8).suit = h.id;
    }
    f.eau = Math.min(1, f.eau + (blesses.length ? -dt / FONTAINES.reserve : dt / FONTAINES.remplissage));
    if (f.eau <= 0) [f.eau, f.retour] = [0, FONTAINES.remplissage];
  }
}

export function agitNeutres(etat: Etat, dt: number): void {
  campsQuiReviennent(etat, dt);
  boss(etat, dt);
  colis(etat, dt);
  ramassage(etat);
  antennes(etat, dt);
  fontaines(etat, dt);
}
