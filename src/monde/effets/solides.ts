/* Ce que les capacités font surgir en vrai volume : cristaux, rochers et créatures fantômes. */
import { Color, Group } from 'three';
import { quadrupede } from '../acteurs/betes';
import { Pose } from '../acteurs/pose';
import { Foule } from '../foule';
import { hauteurMarche } from '../relief';
import { sculpte } from '../sculpture/atelier';
import { DEBOUT, QUADRUPEDE } from '../sculpture/os';

const MODELES = {
  pic: { pas: 0.045, max: 60 },
  roc: { pas: 0.06, max: 40 },
  rodeur: { pas: 0.036, max: 10 },
  taureau: { pas: 0.028, max: 4 },
  titan: { pas: 0.028, max: 4 },
} as const;
export type ModeleSolide = keyof typeof MODELES;

export interface Solide {
  modele: ModeleSolide;
  x: number;
  y: number;
  delai: number;
  duree: number;
  taille: number;
  cap: number;
  couleur: number;
  /** Mètres parcourus vers l'avant pendant sa vie (créatures). */
  avance?: number;
}

export class Solides {
  readonly groupe = new Group();
  private readonly foules = new Map<ModeleSolide, Foule>();
  private readonly demandes = new Set<ModeleSolide>();
  private liste: (Solide & { age: number })[] = [];
  private readonly pose = new Pose();
  private readonly couleur = new Color();

  /** Prépare les modèles d'avance, pour que la première capacité soit déjà belle. */
  prepare(noms: readonly ModeleSolide[]): Promise<void[]> {
    return Promise.all(noms.map((n) => this.charge(n)));
  }

  private async charge(nom: ModeleSolide): Promise<void> {
    if (this.demandes.has(nom)) return;
    this.demandes.add(nom);
    const { pas, max } = MODELES[nom];
    const f = new Foule(await sculpte(nom, pas), max);
    this.foules.set(nom, f);
    this.groupe.add(f.mesh);
  }

  ajoute(s: Solide): void {
    void this.charge(s.modele);
    this.liste.push({ ...s, age: -s.delai });
  }

  tour(dt: number): void {
    for (const f of this.foules.values()) f.commence();
    for (const s of this.liste) {
      s.age += dt;
      const f = this.foules.get(s.modele);
      if (f && s.age > 0) this.dessine(f, s, s.age / s.duree);
    }
    this.liste = this.liste.filter((s) => s.age < s.duree);
    for (const f of this.foules.values()) f.finit();
  }

  private dessine(f: Foule, s: Solide & { age: number }, t: number): void {
    const p = this.pose;
    p.efface();
    const vivant = s.modele !== 'pic' && s.modele !== 'roc';
    const pousse = Math.min(1, t * 7);
    const rebond = 1 + Math.sin(Math.min(1, t * 5) * Math.PI) * 0.16;
    let [x, y] = [s.x, s.y];
    let z = 0;
    if (vivant) {
      quadrupede(p, {
        marche: s.avance ? 1 : 0,
        phase: s.age * 15,
        temps: s.age,
        attaque: s.avance ? -1 : t,
        chute: -1,
      });
      x += Math.sin(s.cap) * (s.avance ?? 0) * t;
      y += Math.cos(s.cap) * (s.avance ?? 0) * t;
    } else z = (pousse - 1) * 1.6 * s.taille - Math.max(0, t - 0.75) * 5 * s.taille;
    p.calcule(
      vivant ? QUADRUPEDE : DEBOUT,
      x,
      hauteurMarche(x, y) + z,
      y,
      s.cap,
      s.taille * (vivant ? 1 : rebond),
    );
    f.ajoute(p.matrices, {
      couleur: this.couleur.set(s.couleur),
      eclair: vivant ? 0.08 : Math.max(0, 0.5 - t * 2),
      opacite: vivant ? Math.min(0.75, (1 - t) * 1.5) : 1,
    });
  }
}
