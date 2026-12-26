/* La vie d'un personnage à l'écran, déduite de l'état de la partie : position adoucie entre deux pas de
   simulation, direction, vitesse, geste en cours et éclair quand il est touché. */
import type { Vec } from '../../simulation/types';
import { ailee, quadrupede } from './betes';
import * as gestes from './gestes';
import type { Modele } from './modeles';
import type { Pose } from './pose';
import { FIGURINE, O } from '../sculpture/os';

/** Inclinaison de la tête des figurines vers la caméra (radians). */
const LEVE = -0.34;

/** Durée de chaque geste à l'écran, en secondes (un peu plus long que dans les règles : il se finit). */
const DUREES: Record<string, number> = {
  attaque: 0.46,
  frappe: 0.55,
  capacite_1: 0.75,
  capacite_2: 0.75,
  ultime: 1.05,
  touche: 0.3,
  ko: 1.8,
  victoire: 8,
};

const RATTRAPE = 16;
/** Au-delà, il a été déplacé d'un coup (réapparition) : on ne glisse pas. */
const SAUT = 16;
const TOURNE = 13;
const ECLAIR = 0.13;

export type Geste = keyof typeof gestes | 'attaque';

export interface Vu {
  id: number;
  pos: Vec;
  /** Direction du regard dans le plan de la carte. */
  regard: Vec;
  pv: number;
  /** Geste demandé par la simulation, et son temps restant. */
  geste: string | null;
  reste: number;
  /** Façon de lancer chaque capacité (héros). */
  sorts?: Sorts | undefined;
}

export type Sorts = readonly ('ecrase' | 'tourbillon' | 'fonce' | 'invoque')[];

const angle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Acteur {
  readonly pos: Vec;
  cap: number;
  private pv: number;
  private marche = 0;
  private phase = Math.random() * 6;
  private geste: string | null = null;
  private debut = -9;
  private reste = 0;
  private revers = false;
  private toucheLe = -9;
  vuLe = 0;

  constructor(v: Vu) {
    this.pos = { ...v.pos };
    this.cap = Math.atan2(v.regard.x, v.regard.y);
    this.pv = v.pv;
  }

  /** Suit la simulation ; renvoie les PV perdus depuis la dernière image. */
  suit(v: Vu, m: Modele, temps: number, dt: number): number {
    this.vuLe = temps;
    this.bouge(v, m, dt);
    const nouveau = v.geste !== null && (v.geste !== this.geste || v.reste > this.reste + 1e-3);
    if (nouveau) {
      this.debut = temps;
      this.revers = !this.revers;
    }
    if (v.geste || temps - this.debut > (DUREES[this.geste ?? ''] ?? 0)) this.geste = v.geste;
    this.reste = v.reste;
    const perte = this.pv - v.pv;
    this.pv = v.pv;
    if (perte >= 1) this.toucheLe = temps;
    return perte;
  }

  private bouge(v: Vu, m: Modele, dt: number): void {
    const [dx, dy] = [v.pos.x - this.pos.x, v.pos.y - this.pos.y];
    const loin = Math.hypot(dx, dy);
    const k = loin > SAUT ? 1 : 1 - Math.exp(-RATTRAPE * dt);
    this.pos.x += dx * k;
    this.pos.y += dy * k;
    const fait = loin > SAUT ? 0 : loin * k;
    const vitesse = dt > 0 ? fait / dt : 0;
    this.marche += (Math.min(1, vitesse / 2.6) - this.marche) * Math.min(1, dt * 12);
    this.phase += (fait / (m.foulee * m.taille)) * Math.PI * 2;
    const frappe = v.geste !== null && v.geste !== 'touche';
    const vise = frappe || vitesse < 0.8 ? v.regard : { x: dx, y: dy };
    if (Math.hypot(vise.x, vise.y) > 0.01)
      this.cap += angle(Math.atan2(vise.x, vise.y) - this.cap) * Math.min(1, dt * TOURNE);
  }

  /** Éclair blanc du coup reçu (0 à 1). */
  eclair(temps: number): number {
    return Math.max(0, 1 - (temps - this.toucheLe) / ECLAIR) * 0.75;
  }

  /** Transparence : le corps s'efface à la fin de sa chute. */
  opacite(temps: number): number {
    if (this.geste !== 'ko') return 1;
    return Math.min(1, Math.max(0, (1.8 - (temps - this.debut)) / 0.5));
  }

  dessine(p: Pose, m: Modele, v: Vu, temps: number, hauteur: number): void {
    p.efface();
    const t = (temps - this.debut) / (DUREES[this.geste ?? ''] ?? 1);
    if (m.famille === 'debout') this.debout(p, m, v, temps, t);
    else {
      const a = {
        marche: this.marche,
        phase: this.phase,
        temps: temps + (v.id % 13),
        attaque: this.geste === 'frappe' && t < 1 ? t : -1,
        chute: this.geste === 'ko' ? t : -1,
      };
      if (m.famille === 'aile') ailee(p, a, m.id === 'cigale');
      else quadrupede(p, a);
    }
    // la caméra plonge : les figurines à grosse tête lèvent un peu le menton, qu'on voie leur visage
    if (m.squelette === FIGURINE) p.tourne(O.tete, LEVE);
    p.calcule(m.squelette, this.pos.x, hauteur, this.pos.y, this.cap, m.taille, m.tete);
  }

  private debout(p: Pose, m: Modele, v: Vu, temps: number, t: number): void {
    const local = temps + (v.id % 17) * 0.7;
    if (this.marche > 0.02) {
      gestes.course(p, m.style, this.phase, local);
      if (this.marche < 0.98) {
        const calme = COPIE;
        calme.efface();
        gestes.repos(calme, m.style, local);
        p.melange(calme, 1 - this.marche);
      }
    } else gestes.repos(p, m.style, local);
    if (!this.geste || t > 1) return;
    this.joue(p, m, v, t, temps - this.debut);
  }

  private joue(p: Pose, m: Modele, v: Vu, t: number, ecoule: number): void {
    switch (this.geste) {
      case 'attaque':
      case 'frappe':
        return gestes.attaque(p, m.style, t, this.revers);
      case 'capacite_1':
      case 'capacite_2':
      case 'ultime': {
        const n = this.geste === 'ultime' ? 2 : Number(this.geste.slice(-1)) - 1;
        return gestes[v.sorts?.[n] ?? 'invoque'](p, t);
      }
      case 'touche':
        return gestes.touche(p, t);
      case 'ko':
        return gestes.tombe(p, t);
      case 'victoire':
        return gestes.victoire(p, ecoule);
    }
  }
}

/** Pose de travail du mélange entre repos et course. */
let COPIE: Pose;
export const prepareCopie = (p: Pose): void => {
  COPIE = p;
};
