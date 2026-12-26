/* Ce qui est sculpté et posé sur la carte avant de la peindre : bâtiments, objets et petit patrimoine. */
import { Color, Group } from 'three';
import { COULEURS_3D } from '../src/donnees/equipes';
import type { Vec } from '../src/simulation/types';
import { Foule } from './foule';
import { Pose } from './pose';
import { sculpte } from './sculpture/atelier';
import { DEBOUT, O } from './sculpture/os';

const NEUTRE = new Color(0xb9c2d4);
const EQUIPES = Object.values(COULEURS_3D).map((c) => new Color(c));
export const couleurCamp = (camp: number | null): Color =>
  camp === null ? NEUTRE : (EQUIPES[camp] ?? NEUTRE);

/** Finesse de la sculpture (mètres) des plus petits objets ; `PAS` pour les autres. */
const FINS: Record<string, number> = {
  coffre: 0.03,
  floraison: 0.03,
  phare: 0.03,
  epineux: 0.03,
  lanterne: 0.035,
  cloture: 0.04,
  vestige: 0.035,
  nenuphars: 0.04,
  pic: 0.04,
};
const PAS = 0.055;
/** Exemplaires d'un même objet, au plus. */
const MAX = 80;

export interface Allure {
  cap: number;
  taille: number;
  couleur: Color;
}

export class Figurants {
  readonly groupe = new Group();
  private readonly foules = new Map<string, Foule>();
  private readonly pose = new Pose();

  async prepare(ids: Iterable<string>): Promise<void> {
    await Promise.all(
      [...new Set(ids)].map(async (id) => {
        if (this.foules.has(id)) return;
        const f = new Foule(await sculpte(id, FINS[id] ?? PAS), MAX);
        this.foules.set(id, f);
        this.groupe.add(f.mesh);
      }),
    );
  }

  commence(): void {
    for (const f of this.foules.values()) f.commence();
  }

  finit(): void {
    for (const f of this.foules.values()) f.finit();
  }

  montre(id: string, pos: Vec, hauteur: number, a: Allure): void {
    const p = this.pose;
    p.efface();
    p.tourne(O.flotte, 0, pos.x * 0.6);
    p.calcule(DEBOUT, pos.x, hauteur, pos.y, a.cap, a.taille);
    this.foules.get(id)?.ajoute(p.matrices, { couleur: a.couleur });
  }
}
