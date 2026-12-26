/* Ce qui ne marche pas : bâtiments, ruines, obélisques, tanières, coffres, plantes, autels. Chaque modèle
   est une foule ; les bannières ondulent et les cristaux tournent. */
import { Color, Group } from 'three';
import { COULEURS_3D } from '../../donnees/equipes';
import type { TypeBatiment, Vec } from '../../simulation/types';
import { Foule } from '../foule';
import { sculpte } from '../sculpture/atelier';
import { DEBOUT, O } from '../sculpture/os';
import { Pose } from './pose';

const NEUTRE = new Color(0xb9c2d4);
const EQUIPES = Object.values(COULEURS_3D).map((c) => new Color(c));
export const couleurCamp = (camp: number | null): Color =>
  camp === null || camp < 0 ? NEUTRE : (EQUIPES[camp] ?? NEUTRE);

/** Sculpture de chaque bâtiment, et hauteur de son toit (pour sa barre de vie). */
export const ALLURES: Record<TypeBatiment, { id: string; haut: number }> = {
  qg: { id: 'citadelle', haut: 9.5 },
  atelier: { id: 'forge', haut: 5.4 },
  commerce: { id: 'tresor', haut: 4.6 },
  caserne: { id: 'halle', haut: 5 },
  'tour-de-garde': { id: 'vigie', haut: 6 },
  'stand-de-tir': { id: 'portail', haut: 4.8 },
  laboratoire: { id: 'observatoire', haut: 5.6 },
  monument: { id: 'piedestal', haut: 6.4 },
  tour: { id: 'tour', haut: 8.2 },
};

/** Niveau 1, puis 2 et 3, puis 4 et 5. */
export const palierDe = (niveau: number): 0 | 1 | 2 => (niveau >= 4 ? 2 : niveau >= 2 ? 1 : 0);
export const sculptureDe = (type: TypeBatiment, niveau: number): string =>
  type === 'tour' ? 'tour' : `${ALLURES[type].id}-${palierDe(niveau)}`;

/** Modèles à préparer avant la partie : finesse (mètres) et nombre au plus. */
const OBJETS: Record<string, { pas: number; max: number }> = {
  tour: { pas: 0.075, max: 12 },
  obelisque: { pas: 0.06, max: 8 },
  taniere: { pas: 0.08, max: 10 },
  coffre: { pas: 0.04, max: 4 },
  floraison: { pas: 0.04, max: 6 },
  phare: { pas: 0.04, max: 6 },
  epineux: { pas: 0.04, max: 6 },
  autel: { pas: 0.08, max: 4 },
  emplacement: { pas: 0.06, max: 36 },
  gravats: { pas: 0.08, max: 30 },
  pont: { pas: 0.075, max: 2 },
  rosace: { pas: 0.07, max: 1 },
  lanterne: { pas: 0.042, max: 24 },
  cloture: { pas: 0.045, max: 60 },
  chargement: { pas: 0.05, max: 24 },
  colonne: { pas: 0.06, max: 30 },
  arche: { pas: 0.07, max: 12 },
  tente: { pas: 0.06, max: 6 },
  foyer: { pas: 0.05, max: 6 },
  souche: { pas: 0.055, max: 30 },
  vestige: { pas: 0.042, max: 16 },
  fanion: { pas: 0.05, max: 24 },
  vasque: { pas: 0.055, max: 8 },
  nenuphars: { pas: 0.042, max: 40 },
  'citadelle-0': { pas: 0.08, max: 4 },
};
const BATIMENT = { pas: 0.07, max: 12 };

export interface Allure {
  camp: number | null;
  cap?: number;
  taille?: number;
  /** Enfoncement dans le sol (mètres) : bâtiment qui sort de terre. */
  enfonce?: number;
  eclair?: number;
  opacite?: number;
}

export class Figurants {
  readonly groupe = new Group();
  private readonly foules = new Map<string, Foule | null>();
  private readonly pose = new Pose();

  static readonly essentiels: readonly string[] = Object.keys(OBJETS);

  prepare(avance: () => void): Promise<void[]> {
    return Promise.all(Figurants.essentiels.map((id) => this.charge(id).then(avance)));
  }

  private async charge(id: string): Promise<void> {
    if (this.foules.has(id)) return;
    this.foules.set(id, null);
    const { pas, max } = OBJETS[id] ?? BATIMENT;
    const f = new Foule(await sculpte(id, pas), max);
    f.commence();
    f.finit();
    this.foules.set(id, f);
    this.groupe.add(f.mesh);
  }

  commence(): void {
    for (const f of this.foules.values()) f?.commence();
  }

  finit(): void {
    for (const f of this.foules.values()) f?.finit();
  }

  /** Pose un figurant ; un modèle pas encore sculpté est demandé et `sinon` le remplace en attendant. */
  montre(id: string, pos: Vec, hauteur: number, temps: number, a: Allure, sinon?: string): void {
    if (!this.foules.has(id)) void this.charge(id);
    const f = this.foules.get(id) ?? (sinon ? this.foules.get(sinon) : null);
    if (!f) return;
    const p = this.pose;
    p.efface();
    const t = temps + pos.x;
    p.tourne(O.traine, Math.sin(t * 1.3) * 0.014, 0, Math.sin(t * 1.9) * 0.01);
    p.tourne(O.flotte, 0, t * 0.6);
    p.calcule(DEBOUT, pos.x, hauteur - (a.enfonce ?? 0), pos.y, a.cap ?? 0, a.taille ?? 1);
    const flotte = p.matrices[O.flotte];
    if (flotte) flotte.elements[13] = (flotte.elements[13] ?? 0) + Math.sin(t * 1.4) * 0.1;
    f.ajoute(p.matrices, { couleur: couleurCamp(a.camp), eclair: a.eclair ?? 0, opacite: a.opacite ?? 1 });
  }
}
