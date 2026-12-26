/* Tous les personnages de la partie : fait vivre un acteur par héros et par unité, et les dessine par
   foules d'un même modèle. Les modèles se sculptent en arrière-plan et apparaissent dès qu'ils sont prêts. */
import { Color, Group } from 'three';
import { COULEURS_3D } from '../../donnees/equipes';
import { herosParId } from '../../donnees/heros';
import type { Capacite } from '../../donnees/capacites';
import { DUREE_FRAPPE } from '../../donnees/reglages';
import type { Etat, Heros, Unite, Vec } from '../../simulation/types';
import { Foule } from '../foule';
import { hauteurMarche } from '../relief';
import { sculpte } from '../sculpture/atelier';
import { Acteur, prepareCopie, type Vu } from './acteur';
import { modeleHeros, modeleUnite, MODELES_UNITES, type Modele } from './modeles';
import { victoire } from './gestes';
import { Pose } from './pose';
import { DEBOUT } from '../sculpture/os';

const NEUTRE = new Color(0xffffff);
const OR = new Color(0xffc861);
const EQUIPES = Object.values(COULEURS_3D).map((c) => new Color(c));
/** Secondes pendant lesquelles un personnage tombé reste à terre avant de disparaître. */
const DEPOUILLE = 0.9;

/** Perte de PV d'un personnage, à montrer en chiffres. */
export interface Coup {
  id: number;
  pos: Vec;
  perte: number;
  hauteur: number;
}

/** Statue d'un héros, coulée dans l'or, sur son piédestal. */
export interface Statue {
  perso: string;
  pos: Vec;
  hauteur: number;
  cap: number;
  taille: number;
}

interface Suivi {
  acteur: Acteur;
  modele: Modele;
  vu: Vu;
  camp: number;
}

function sortDe(c: Capacite, ultime: boolean): 'ecrase' | 'tourbillon' | 'fonce' | 'invoque' {
  if (c.genre === 'ruee') return 'fonce';
  if (c.genre === 'soin' || c.genre === 'projectile') return 'invoque';
  if (ultime) return 'ecrase';
  return c.icone === 'tourbillon' ? 'tourbillon' : c.icone === 'etoile' ? 'invoque' : 'ecrase';
}

const SORTS = new Map<string, Vu['sorts']>();
function sortsDe(perso: string): Vu['sorts'] {
  const connus = SORTS.get(perso);
  if (connus) return connus;
  const k = herosParId(perso);
  const s = [sortDe(k.capacites[0], false), sortDe(k.capacites[1], false), sortDe(k.ultime, true)];
  SORTS.set(perso, s);
  return s;
}

export class Troupe {
  readonly groupe = new Group();
  readonly coups: Coup[] = [];
  /** Statues à dresser à chaque image (monuments debout). */
  statues: Statue[] = [];
  private readonly foules = new Map<string, Foule>();
  private readonly suivis = new Map<number, Suivi>();
  private readonly tombes: (Suivi & { depuis: number })[] = [];
  private readonly pose = new Pose();
  private readonly regards = new Map<number, Vec>();

  constructor() {
    prepareCopie(new Pose());
  }

  /** Lance la sculpture des modèles de la partie ; la promesse aboutit quand ils sont tous là. */
  async prepare(heros: readonly string[], avance: () => void): Promise<void> {
    const modeles = [...[...new Set(heros)].map(modeleHeros), ...MODELES_UNITES];
    await Promise.all(modeles.map((m) => this.foule(m).then(avance)));
  }

  static nombre(heros: readonly string[]): number {
    return new Set(heros).size + MODELES_UNITES.length;
  }

  private async foule(m: Modele): Promise<void> {
    if (this.foules.has(m.id)) return;
    const f = new Foule(await sculpte(m.id, m.pas), m.max);
    this.foules.set(m.id, f);
    this.groupe.add(f.mesh);
  }

  /** La position à l'écran d'un personnage (adoucie), s'il est suivi. */
  posDe(id: number): Vec | undefined {
    return this.suivis.get(id)?.acteur.pos;
  }

  tour(
    etat: Etat,
    temps: number,
    dt: number,
    visible: (id: number, pos: Vec, camp: number) => boolean,
  ): void {
    this.coups.length = 0;
    for (const f of this.foules.values()) f.commence();
    for (const h of etat.heros) this.heros(h, temps, dt, visible);
    for (const u of etat.unites) this.unite(u, etat, temps, dt, visible);
    this.oublie(temps, visible);
    for (const s of this.statues) this.statue(s);
    for (const f of this.foules.values()) f.finit();
  }

  private heros(
    h: Heros,
    temps: number,
    dt: number,
    visible: (i: number, p: Vec, c: number) => boolean,
  ): void {
    if (h.reapparition > 0 && h.pose !== 'ko') {
      this.suivis.delete(h.id);
      return;
    }
    const sorts = sortsDe(h.perso);
    const vu: Vu = {
      id: h.id,
      pos: h.pos,
      regard: h.regard,
      pv: h.pv,
      geste: h.pose,
      reste: h.dureePose,
      sorts,
    };
    this.montre(vu, modeleHeros(h.perso), h.siege, temps, dt, visible(h.id, h.pos, h.siege));
  }

  private unite(
    u: Unite,
    etat: Etat,
    temps: number,
    dt: number,
    visible: (i: number, p: Vec, c: number) => boolean,
  ): void {
    const m = modeleUnite(u.genre, etat.mascotte.sorte);
    const frappe = u.frappe > 0 ? 'frappe' : null;
    const reste = Math.min(u.frappe, DUREE_FRAPPE);
    const vu: Vu = { id: u.id, pos: u.pos, regard: this.regardDe(u, etat), pv: u.pv, geste: frappe, reste };
    this.montre(vu, m, u.camp, temps, dt, visible(u.id, u.pos, u.camp));
  }

  /** Une unité regarde sa cible, sinon là où elle allait. */
  private regardDe(u: Unite, etat: Etat): Vec {
    const c = u.cible === null ? undefined : cibleDe(etat, u.cible);
    const r = c ? { x: c.x - u.pos.x, y: c.y - u.pos.y } : (this.regards.get(u.id) ?? { x: 1, y: 1 });
    this.regards.set(u.id, r);
    return r;
  }

  private montre(vu: Vu, m: Modele, camp: number, temps: number, dt: number, visible: boolean): void {
    let s = this.suivis.get(vu.id);
    if (!s || s.modele !== m) {
      s = { acteur: new Acteur(vu), modele: m, vu, camp };
      this.suivis.set(vu.id, s);
    }
    s.vu = vu;
    const perte = s.acteur.suit(vu, m, temps, dt);
    if (!visible) return;
    if (perte >= 1) this.coups.push({ id: vu.id, pos: { ...s.acteur.pos }, perte, hauteur: m.taille * 2.1 });
    this.pousse(s, temps, 1);
  }

  /** Bras levé, arme au ciel : la pose de la victoire, figée. */
  private statue(s: Statue): void {
    const m = modeleHeros(s.perso);
    this.pose.efface();
    victoire(this.pose, 0.5);
    this.pose.calcule(DEBOUT, s.pos.x, s.hauteur, s.pos.y, s.cap, m.taille * s.taille, m.tete);
    this.foules.get(m.id)?.ajoute(this.pose.matrices, { couleur: OR, statue: true });
  }

  private pousse(s: Suivi, temps: number, opacite: number): void {
    const p = s.acteur.pos;
    s.acteur.dessine(this.pose, s.modele, s.vu, temps, hauteurMarche(p.x, p.y));
    this.foules.get(s.modele.id)?.ajoute(this.pose.matrices, {
      couleur: s.camp < 0 ? NEUTRE : (EQUIPES[s.camp] ?? NEUTRE),
      eclair: s.acteur.eclair(temps),
      opacite: Math.min(opacite, s.acteur.opacite(temps)),
    });
  }

  /** Une unité disparue de l'état vient de tomber : elle s'écroule avant de s'effacer. */
  private oublie(temps: number, visible: (i: number, p: Vec, c: number) => boolean): void {
    for (const [id, s] of this.suivis) {
      if (s.acteur.vuLe === temps) continue;
      this.suivis.delete(id);
      this.regards.delete(id);
      if (s.vu.sorts || !visible(id, s.acteur.pos, s.camp)) continue;
      s.vu = { ...s.vu, geste: 'ko', reste: 9 };
      s.acteur.suit(s.vu, s.modele, temps, 0);
      this.tombes.push({ ...s, depuis: temps });
    }
    while (this.tombes[0] && temps - this.tombes[0].depuis > DEPOUILLE) this.tombes.shift();
    for (const s of this.tombes) this.pousse(s, temps, Math.min(1, (DEPOUILLE - (temps - s.depuis)) * 3));
  }
}

export const cibleDe = (etat: Etat, id: number): Vec | undefined =>
  etat.unites.find((x) => x.id === id)?.pos ??
  etat.heros.find((x) => x.id === id)?.pos ??
  etat.batiments.find((x) => x.id === id)?.pos;
