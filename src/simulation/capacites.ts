/* Capacités du héros : les deux de son style, et l'ultime à partir du niveau 6. */
import { COULEURS } from '../donnees/equipes';
import { herosParId, imageAttaque, type Capacite } from '../donnees/heros';
import { HEROS } from '../donnees/reglages';
import { distance } from './carte';
import { cibleDesignee, eclat, frappeZone, plusProche } from './combat';
import { prendPose } from './heros';
import { avanceLibre } from './marche';
import { statsHeros, type StatsHeros } from './progression';
import { tire } from './tirs';
import type { Eclat, Etat, Heros, Vec } from './types';

const POSES = ['capacite_1', 'capacite_2', 'ultime'];

/** Capacité n° `numero` (2 = ultime) d'un héros. */
export function capaciteDe(h: Heros, numero: number): Capacite {
  const d = herosParId(h.perso);
  return numero === 2 ? d.ultime : d.capacites[numero === 1 ? 1 : 0];
}

/** Direction de visée : l'ennemi le plus proche à portée, sinon le regard du héros. */
export function visee(etat: Etat, h: Heros, portee: number): Vec {
  const cible =
    cibleDesignee(etat, h, portee) ??
    plusProche(etat, h.siege, h.pos, portee, false) ??
    plusProche(etat, h.siege, h.pos, portee);
  return cible ? { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y } : h.regard;
}

/** Effet de la capacité : sa ligne de la planche d'attaques du héros (1 et 2 capacités, 3 ultime). */
function effet(etat: Etat, h: Heros, ligne: number, genre: 'onde' | 'soin', rayon: number): Eclat {
  const couleur = genre === 'soin' ? '#7dffa0' : COULEURS[h.siege];
  const e = eclat(etat, genre, h.pos, rayon, couleur, DUREE_EFFET);
  e.attaque = { heros: h.perso, ligne, de: 0 };
  return e;
}

const DUREE_EFFET = 0.6;

function soigneAutour(etat: Etat, h: Heros, rayon: number, soin: number, ligne: number): void {
  for (const a of etat.heros)
    if (a.siege === h.siege && distance(a.pos, h.pos) <= rayon) a.pv = Math.min(a.pvMax, a.pv + soin);
  for (const u of etat.unites)
    if (u.camp === h.siege && distance(u.pos, h.pos) <= rayon) u.pv = Math.min(u.pvMax, u.pv + soin);
  effet(etat, h, ligne, 'soin', rayon);
}

function ruee(
  etat: Etat,
  h: Heros,
  c: Extract<Capacite, { genre: 'ruee' }>,
  f: number,
  ligne: number,
): number {
  const cible =
    plusProche(etat, h.siege, h.pos, c.distance, false) ?? plusProche(etat, h.siege, h.pos, c.distance);
  const d = cible ? { x: cible.pos.x - h.pos.x, y: cible.pos.y - h.pos.y } : h.regard;
  const l = Math.hypot(d.x, d.y) || 1;
  const longueur = cible ? Math.max(0, l - 1) : c.distance;
  const depart = { ...h.pos };
  const pas = 0.5;
  for (let fait = 0; fait < longueur; fait += pas)
    h.pos = avanceLibre(
      etat,
      h.pos,
      (d.x / l) * Math.min(pas, longueur - fait),
      (d.y / l) * Math.min(pas, longueur - fait),
    );
  h.regard = d;
  h.chemin = [];
  effet(etat, h, ligne, 'onde', c.rayon).depart = depart;
  return frappeZone(etat, h.siege, h.pos, c.rayon, { degats: c.degats * f, etourdit: c.etourdit });
}

/** Lance l'effet ; renvoie les dégâts faits (pour le vol de vie). */
function execute(etat: Etat, h: Heros, c: Capacite, s: StatsHeros, ligne: number): number {
  const couleur = COULEURS[h.siege];
  const f = s.puissance;
  switch (c.genre) {
    case 'projectile':
      tire(etat, {
        ...c,
        degats: c.degats * f,
        camp: h.siege,
        depart: { ...h.pos },
        direction: visee(etat, h, c.portee),
        couleur,
        image: imageAttaque(h.perso, ligne),
        contreBatiments: s.contreBatiments,
      });
      return 0;
    case 'zone':
      effet(etat, h, ligne, 'onde', c.rayon);
      return frappeZone(etat, h.siege, h.pos, c.rayon, {
        degats: c.degats * f,
        etourdit: c.etourdit,
        ralentit: c.ralentit,
      });
    case 'ruee':
      return ruee(etat, h, c, f, ligne);
    case 'soin':
      soigneAutour(etat, h, c.rayon, c.soin * f, ligne);
      return 0;
  }
}

/** Lance une capacité si elle est prête ; renvoie true si elle part. */
export function lanceCapacite(etat: Etat, h: Heros, numero: 0 | 1 | 2): boolean {
  if (h.reapparition > 0 || h.effets.etourdi > 0 || h.recharges[numero] > 0) return false;
  if (numero === 2 && h.niveau < HEROS.niveauUltime) return false;
  const c = capaciteDe(h, numero);
  const s = statsHeros(etat, h);
  const fait = execute(etat, h, c, s, numero + 1);
  h.pv = Math.min(h.pvMax, h.pv + fait * s.vol);
  h.recharges[numero] = c.recharge * (numero === 2 ? s.rechargeUltime : s.recharge);
  prendPose(h, POSES[numero] ?? 'attaque', HEROS.dureeCapacite);
  etat.sons.push('capacite');
  return true;
}
