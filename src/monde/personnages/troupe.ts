/* Tous les personnages de la partie, en images : héros, troupes et créatures. Leur place glisse en douceur
   entre deux pas de la simulation ; une troupe vaincue s'écroule avant de disparaître. */
import { COULEURS } from '../../donnees/equipes';
import type { FicheCarte } from '../plan';
import type { Etat, GenreUnite, Heros, Siege, Unite, Vec } from '../../simulation/types';
import { COS, type Axes } from '../projection';
import { hauteurMarche } from '../relief';
import { allure, EN_RELIEF, pivote } from './allure';
import { Figures, PEINTURES } from './figures';
import {
  GARDIENS,
  imageNeutre,
  imagesTroupe,
  SCULPTEES,
  sommet,
  TAILLE_HEROS,
  tailleUnite,
} from './gabarits';
import { contourDe, lampePour } from './lueurs';
import {
  plancheCreature,
  plancheHeros,
  plancheUnite,
  textureOmbres,
  type Animation,
  type Planche,
} from './planches';
import { enAction, imageHeros, imageUnite, type Image } from './poses';

type Couleur = readonly [number, number, number];
const rvb = (c: string): Couleur => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as Couleur; // prettier-ignore
const EQUIPES = Object.values(COULEURS).map(rvb);
const NEUTRE: Couleur = [1, 0.85, 0.6];

const RATTRAPE = 16;
/** Au-delà, il a été déplacé d'un coup (réapparition) : on ne glisse pas. */
const SAUT = 16;
const ECLAIR = 0.13;
/** Noirceur de l'ombre portée d'un héros en relief. */
const OMBRE = 0.5;
/** Secondes entre deux flashs blancs. */
const REPIT_BLANC = 0.6;
/** Une troupe continue sa marche ce temps après son dernier pas : l'image ne tressaute pas. */
const ELAN_MARCHE = 0.18;
/** Secondes de chute d'une troupe vaincue. */
const CHUTE = 0.9;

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
  taille: number;
}

interface Suivi {
  pos: Vec;
  gauche: boolean;
  /** Demi-tour en cours (personnages en relief). */
  tour: number;
  pv: number;
  bougeLe: number;
  toucheLe: number;
  /** Dernier coup qui l'a fait blanchir (personnages en relief). */
  blancLe: number;
  vuLe: number;
  pose: string | null;
  poseLe: number;
  /** Troupe seulement : ce qu'il faut pour la montrer tomber. */
  unite: { planche: Planche; taille: number; camp: number } | null;
}

export type Visible = (id: number, pos: Vec, camp: number) => boolean;

export class Troupe {
  readonly figures: Figures;
  readonly coups: Coup[] = [];
  /** Statues à dresser à chaque image (monuments debout). */
  statues: Statue[] = [];
  private readonly heros = new Map<string, Planche>();
  private readonly troupes = new Map<string, Planche>();
  private readonly suivis = new Map<number, Suivi>();
  private readonly tombes: (Suivi & { id: number; depuis: number })[] = [];
  private readonly ombre: Animation;

  constructor(
    private readonly axes: Axes,
    private readonly carte: FicheCarte,
  ) {
    this.figures = new Figures(axes);
    const image = textureOmbres();
    this.ombre = { image, u: 0, v: 0, du: 0.5, dv: 1, parLigne: 2, debut: 0, images: 2, fps: 1, largeur: 1, hauteur: 1, pied: 0.5 }; // prettier-ignore
    this.figures.declare(image, 400, 'sol');
  }

  /** Charge les images des héros de la partie, de leurs troupes et des créatures. */
  async prepare(heros: readonly string[], avance: (part: number) => void): Promise<void> {
    const uniques = [...new Set(heros)];
    const taches = [
      ...uniques.map(async (h) => this.heros.set(h, await plancheHeros(h))),
      ...uniques.flatMap((h) =>
        (['melee', 'distance'] as const).map(async (g) =>
          this.troupes.set(`${h}/${g}`, await plancheUnite(imagesTroupe(h, g), false)),
        ),
      ),
      ...GARDIENS.map(async (id) => this.troupes.set(id, await plancheUnite([id], true))),
      ...(Object.entries(SCULPTEES) as [GenreUnite, string][]).map(async ([genre, id]) =>
        this.troupes.set(id, await plancheCreature(this.carte, id, tailleUnite(genre))),
      ),
    ];
    let faites = 0;
    await Promise.all(taches.map((t) => t.then(() => avance(++faites / taches.length))));
    for (const id of EN_RELIEF)
      for (const a of this.heros.get(id)?.values() ?? []) this.figures.declare(a.image, 8, 'relief');
    for (const p of [...this.heros.values(), ...this.troupes.values()])
      for (const a of p.values()) this.figures.declare(a.image);
  }

  /** Une animation d'une créature chargée. */
  animation(id: string, nom: string): Animation | undefined {
    return this.troupes.get(id)?.get(nom);
  }

  /** La position à l'écran d'un personnage (adoucie), s'il est suivi. */
  posDe(id: number): Vec | undefined {
    return this.suivis.get(id)?.pos;
  }

  tour(etat: Etat, temps: number, dt: number, visible: Visible): void {
    this.coups.length = 0;
    for (const h of etat.heros) this.unHeros(h, etat, temps, dt, visible);
    for (const u of etat.unites) this.uneUnite(u, etat, temps, dt, visible);
    this.oublie(temps, visible);
    for (const s of this.statues) this.statue(s);
  }

  /** Fait avancer un personnage ; renvoie son suivi à jour. */
  private suit(id: number, pos: Vec, pv: number, temps: number, dt: number, taille: number): Suivi {
    let s = this.suivis.get(id);
    if (!s) {
      s = { pos: { ...pos }, gauche: false, tour: 0, pv, bougeLe: -9, toucheLe: -9, blancLe: -9, vuLe: temps, pose: null, poseLe: temps, unite: null }; // prettier-ignore
      this.suivis.set(id, s);
    }
    const [dx, dy] = [pos.x - s.pos.x, pos.y - s.pos.y];
    const loin = Math.hypot(dx, dy);
    const k = loin > SAUT ? 1 : 1 - Math.exp(-RATTRAPE * dt);
    s.pos.x += dx * k;
    s.pos.y += dy * k;
    if (loin > 0.05) s.bougeLe = temps;
    s.vuLe = temps;
    const perte = s.pv - pv;
    s.pv = pv;
    if (perte >= 1) {
      s.toucheLe = temps;
      this.coups.push({ id, pos: { ...s.pos }, perte, hauteur: sommet(taille) * 0.9 });
    }
    return s;
  }

  /** Se tourne vers cette direction du sol, si elle penche assez d'un côté de l'écran. */
  private tourne(s: Suivi, vers: Vec): void {
    const cote = vers.x * this.axes.droite.x + vers.y * this.axes.droite.y;
    if (Math.abs(cote) > 0.08 * Math.hypot(vers.x, vers.y)) s.gauche = cote < 0;
  }

  private unHeros(h: Heros, etat: Etat, temps: number, dt: number, visible: Visible): void {
    if (h.reapparition > 0 && h.pose !== 'ko') {
      this.suivis.delete(h.id);
      return;
    }
    const s = this.suit(h.id, h.pos, h.pv, temps, dt, TAILLE_HEROS);
    if (h.pose !== s.pose) [s.pose, s.poseLe] = [h.pose, temps];
    this.tourne(s, h.regard);
    if (!visible(h.id, h.pos, h.siege)) return this.tais(h.id);
    const { devant } = this.axes;
    const haut = h.regard.x * devant.x + h.regard.y * devant.y > 0.05;
    const bouge = temps - s.bougeLe < ELAN_MARCHE;
    const i = imageHeros(this.heros.get(h.perso) ?? new Map(), h, haut, bouge, temps, temps - s.poseLe);
    if (!i) return;
    if (EN_RELIEF.has(h.perso)) this.enRelief(s, i, h, etat, bouge, temps, dt);
    else this.pose(s, i, TAILLE_HEROS, h.siege, temps, 0);
  }

  /** Un héros de papier dans un monde en relief : il pivote, rebondit, s'étire, et la lumière le modèle. */
  private enRelief(
    s: Suivi,
    i: Image,
    h: Heros,
    etat: Etat,
    bouge: boolean,
    temps: number,
    dt: number,
  ): void {
    s.tour = pivote(s.tour, s.gauche, dt);
    // sous une pluie de coups, il ne clignote pas
    if (s.toucheLe - s.blancLe > REPIT_BLANC) s.blancLe = s.toucheLe;
    const agit = enAction(h.pose);
    const a = allure({
      tour: s.tour,
      marche: bouge && !agit ? ((temps * i.anim.fps) / i.anim.images) % 1 : null,
      frappe: agit ? { depuis: temps - s.poseLe, force: h.pose === 'attaque' ? 1 : 1.3 } : null,
      touche: temps - s.blancLe,
      aTerre: h.pose === 'ko',
    });
    const { x, y } = s.pos;
    const z = hauteurMarche(x, y);
    const teinte = EQUIPES[h.siege] ?? NEUTRE;
    const commun = { x, y, taille: TAILLE_HEROS, image: i.image, teinte, tour: a.tour, etirement: a.etirement, penche: a.penche }; // prettier-ignore
    const pres = 1 - a.saut * 4;
    this.figures.montre(this.ombre, { x, y, z: z + 0.04, plat: true, taille: TAILLE_HEROS * 0.5 * pres, image: 0, opacite: i.opacite * 0.9 }); // prettier-ignore
    this.figures.porte(i.anim, { ...commun, z: z + 0.05, opacite: i.opacite * OMBRE });
    this.figures.montre(i.anim, {
      ...commun,
      z: z + (a.saut * TAILLE_HEROS) / COS,
      eclair: a.eclair,
      opacite: i.opacite,
      contour: contourDe(h, teinte),
      lampe: lampePour(etat, s.pos, this.axes),
    });
  }

  private uneUnite(u: Unite, etat: Etat, temps: number, dt: number, visible: Visible): void {
    const taille = tailleUnite(u.genre);
    const planche = this.plancheDe(u, etat);
    const avant = this.suivis.get(u.id)?.pos;
    const vers = avant ? { x: u.pos.x - avant.x, y: u.pos.y - avant.y } : null;
    const s = this.suit(u.id, u.pos, u.pv, temps, dt, taille);
    s.unite = { planche, taille, camp: u.camp };
    const cible = u.cible === null ? undefined : cibleDe(etat, u.cible);
    if (cible) this.tourne(s, { x: cible.x - u.pos.x, y: cible.y - u.pos.y });
    else if (vers && Math.hypot(vers.x, vers.y) > 0.05) this.tourne(s, vers);
    if (!visible(u.id, u.pos, u.camp)) return this.tais(u.id);
    const bouge = temps - s.bougeLe < ELAN_MARCHE;
    const i = imageUnite(planche, temps + u.id * 0.37, bouge, u.frappe, null);
    if (i) this.pose(s, i, taille, u.camp, temps, 1);
  }

  /** On ne montre pas les coups de ce qu'on ne voit pas. */
  private tais(id: number): void {
    const i = this.coups.findIndex((c) => c.id === id);
    if (i >= 0) this.coups.splice(i, 1);
  }

  private plancheDe(u: Unite, etat: Etat): Planche {
    if (u.camp < 0) return this.troupes.get(imageNeutre(u.genre, etat.mascotte.sorte)) ?? new Map();
    const perso = etat.joueurs.find((j) => j.siege === (u.camp as Siege))?.heros ?? '';
    const genre = u.genre === 'distance' ? 'distance' : 'melee';
    return this.troupes.get(`${perso}/${genre}`) ?? new Map();
  }

  /** Dessine un personnage et son ombre (`anneau` : cerclée à la couleur de son équipe). */
  private pose(s: Suivi, i: Image, taille: number, camp: number, temps: number, anneau: 0 | 1): void {
    const { x, y } = s.pos;
    const z = hauteurMarche(x, y);
    const teinte = EQUIPES[camp] ?? NEUTRE;
    const cercle = anneau && camp >= 0;
    this.figures.montre(this.ombre, {
      x, y, z: z + 0.04, plat: true, taille: taille * 0.72, image: cercle ? 1 : 0,
      teinte, peinture: cercle ? PEINTURES.equipe : PEINTURES.aucune, opacite: i.opacite,
    }); // prettier-ignore
    this.figures.montre(i.anim, {
      x, y, z, taille, image: i.image, gauche: s.gauche, teinte,
      peinture: s.unite && camp >= 0 ? PEINTURES.equipe : PEINTURES.aucune,
      eclair: Math.max(0, 1 - (temps - s.toucheLe) / ECLAIR) * 0.4, opacite: i.opacite, elan: i.elan,
    }); // prettier-ignore
  }

  private statue(s: Statue): void {
    const anim = this.heros.get(s.perso)?.get('profil');
    if (!anim) return;
    const { x, y } = s.pos;
    this.figures.montre(anim, { x, y, z: s.hauteur, taille: s.taille, image: 0, teinte: NEUTRE, peinture: PEINTURES.or }); // prettier-ignore
  }

  /** Une troupe disparue de l'état vient de tomber : elle s'écroule avant de s'effacer. */
  private oublie(temps: number, visible: Visible): void {
    for (const [id, s] of this.suivis) {
      if (s.vuLe === temps) continue;
      this.suivis.delete(id);
      if (s.unite && visible(id, s.pos, s.unite.camp)) this.tombes.push({ ...s, id, depuis: temps });
    }
    while (this.tombes[0] && temps - this.tombes[0].depuis > CHUTE) this.tombes.shift();
    for (const t of this.tombes) {
      if (!t.unite) continue;
      const i = imageUnite(t.unite.planche, temps, false, 0, (temps - t.depuis) / CHUTE);
      if (i) this.pose(t, i, t.unite.taille, t.unite.camp, temps, 0);
    }
  }

  libere(): void {
    this.figures.libere();
  }
}

export const cibleDe = (etat: Etat, id: number): Vec | undefined =>
  etat.unites.find((x) => x.id === id)?.pos ??
  etat.heros.find((x) => x.id === id)?.pos ??
  etat.batiments.find((x) => x.id === id)?.pos;
