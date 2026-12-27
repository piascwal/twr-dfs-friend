/* La partie à l'écran : la carte peinte, les bâtiments, les personnages, les effets et le brouillard, réunis
   dans une scène qui suit l'état de la simulation. Aucune règle ici : on ne fait que montrer. */
import { Scene } from 'three';
import { COULEURS } from '../donnees/equipes';
import { positionQg } from '../simulation/carte';
import { herosDe } from '../simulation/etat';
import { cachePour } from '../simulation/lieux';
import type { Etat, Heros, Siege, Vec } from '../simulation/types';
import { ambiance } from './ambiance';
import { Base } from './base';
import { Brume } from './brume';
import { CameraJeu } from './camera';
import { Eclats } from './effets/eclats';
import { Effets } from './effets/palette';
import { Tirs } from './effets/tirs';
import { json, texture } from './images';
import type { Moteur } from './moteur';
import { CartePeinte } from './peint/carte';
import { Vignettes } from './peint/vignettes';
import type { Animation } from './personnages/planches';
import { cibleDe, Troupe } from './personnages/troupe';
import type { FicheCarte } from './plan';
import { hauteurSol } from './relief';
import { Reperes } from './reperes';
import { UNIFORMES } from './uniformes';
import { ELANS, OBJETS, palierDe } from './vignettes';

/** Perte de PV du héros du joueur (part de ses PV) qui fait trembler la vue. */
const GROS_COUP = 0.08;
/** Le héros est « entré » dans la vue quand il a passé son bord de cette distance (mètres). */
const ENTREE = 3;
/** Hauteur du dessus d'un piédestal, et taille de la statue selon son palier. */
const PIEDESTAL = 1.7;
const STATUE = [2.4, 2.9, 3.4] as const;

let ficheCarte: Promise<FicheCarte | null> | null = null;
/** La fiche de la carte peinte (chargée une seule fois). */
export const chargeCarte = (): Promise<FicheCarte | null> =>
  (ficheCarte ??= json<FicheCarte>('carte/carte.json').then((f) => {
    if (!f) ficheCarte = null;
    return f;
  }));

export class Monde {
  readonly camera: CameraJeu;
  readonly brume = new Brume();
  readonly troupe: Troupe;
  readonly base: Base;
  readonly effets = new Effets();
  readonly reperes: Reperes;
  /** Où regarde la caméra quand elle ne suit pas le héros. */
  vueLibre: Vec | null = null;
  /** Un ordre est parti d'une vue libre : la caméra reprend le héros dès qu'il y entre. */
  attendHeros = false;
  /** Endroit montré malgré la brume (la citadelle qui tombe). */
  devoile: Vec | null = null;
  temps = 0;
  private readonly scene = new Scene();
  private readonly carte: CartePeinte;
  private readonly vignettes: Vignettes;
  private readonly eclats = new Eclats();
  private readonly tirs = new Tirs();
  private place = false;

  constructor(
    private readonly moteur: Moteur,
    private readonly fiche: FicheCarte,
    readonly siege: Siege,
  ) {
    this.camera = new CameraJeu(siege);
    this.camera.taille(moteur.largeur, moteur.hauteur);
    const { axes } = this.camera;
    this.carte = new CartePeinte(siege, this.camera, fiche.cuisson);
    this.vignettes = new Vignettes(axes, fiche);
    this.troupe = new Troupe(axes);
    this.base = new Base(this.vignettes);
    this.reperes = new Reperes(this.effets, siege);
    const e = this.effets;
    this.scene.add(this.carte.groupe, this.vignettes.groupe, this.troupe.figures.groupe);
    this.scene.add(e.particules.mesh, e.marques.mesh, e.faisceaux.mesh);
    UNIFORMES.uVoile.value = 1;
  }

  /** Charge tout ce qu'il faut à la partie ; `avance` reçoit la part faite (0 à 1). */
  async prepare(heros: readonly string[], avance: (part: number) => void): Promise<void> {
    const parts = [0, 0, 0];
    const suis = (i: number) => (part: number) => {
      parts[i] = part;
      avance(parts.reduce((s, p) => s + p, 0) / parts.length);
    };
    const depart = positionQg(this.siege);
    const { largeur, hauteur, echelle } = this.camera;
    await Promise.all([
      this.carte.prepare(depart, largeur / echelle + 8, hauteur / echelle + 8, suis(0)),
      this.vignettes.prepare([...OBJETS, 'citadelle-0'], suis(1)),
      this.troupe.prepare(heros, suis(2)),
    ]);
    await this.prepareSolides();
    void this.carte.toutRecevoir(depart);
  }

  /** Cristaux, rochers et créatures que les capacités font surgir. */
  private async prepareSolides(): Promise<void> {
    const elans = await Promise.all(ELANS.map((id) => this.elan(id)));
    const marche = (id: string): Animation | undefined => this.troupe.animation(id, 'Marche');
    const images = { pic: elans[0], roc: elans[1], rodeur: marche('bestiole'), taureau: marche('mascotte-taureau'), titan: marche('boss') }; // prettier-ignore
    const presentes = Object.fromEntries(Object.entries(images).filter(([, a]) => a));
    this.effets.solides.branche(this.troupe.figures, presentes, this.camera.axes.droite);
  }

  private async elan(id: string): Promise<Animation | undefined> {
    const f = this.fiche.vignettes[id];
    const image = f && (await texture(`carte/vignettes/${id}.webp?c=${this.fiche.cuisson}`, true));
    if (!image) return undefined;
    return { image, u: 0, v: 0, du: 1, dv: 1, parLigne: 1, debut: 0, images: 1, fps: 1, largeur: f.largeur, hauteur: f.hauteur, pied: f.pied[1] }; // prettier-ignore
  }

  /** Ce que le joueur a le droit de voir : ses troupes, et les autres hors de la brume et des cachettes. */
  private voit(etat: Etat, id: number, pos: Vec, camp: number): boolean {
    if (camp === this.siege) return true;
    if (!this.brume.estVisible(pos)) return false;
    const h = etat.heros.find((x) => x.id === id);
    return !h || !cachePour(etat, h, this.siege);
  }

  seVoit(etat: Etat, h: Heros): boolean {
    return this.voit(etat, h.id, h.pos, h.siege);
  }

  private suitHeros(moi: Heros | undefined, dt: number): void {
    const lui = moi && (this.troupe.posDe(moi.id) ?? moi.pos);
    if (this.attendHeros && lui && this.camera.visible(lui, -ENTREE)) this.regarde(null);
    const but = this.vueLibre ?? lui;
    if (but) this.camera.suit(but, this.place ? dt : 0);
    this.place = true;
  }

  /** Regarde là (null : suit le héros). */
  regarde(p: Vec | null): void {
    this.vueLibre = p;
    this.attendHeros = false;
  }

  /** Glisse la vue avec le doigt ou la souris (pixels). */
  glisse(dx: number, dy: number): void {
    this.camera.glisse(dx, dy);
    this.regarde({ ...this.camera.centre });
  }

  /** Rapproche ou éloigne la vue ; en vue libre, le point `ancre` de l'écran reste sous les doigts. */
  zoome(facteur: number, ancre: Vec): void {
    this.camera.zoome(facteur, this.vueLibre && ancre);
    if (this.vueLibre) this.vueLibre = { ...this.camera.centre };
  }

  private statues(etat: Etat): void {
    this.troupe.statues = etat.batiments
      .filter((b) => b.type === 'monument' && (b.siege === this.siege || this.brume.estVisible(b.pos)))
      .map((b) => ({
        perso: herosDe(etat, b.siege)?.perso ?? 'mat',
        pos: b.pos,
        hauteur: hauteurSol(b.pos.x, b.pos.y) + PIEDESTAL,
        taille: STATUE[palierDe(b.niveau)],
      }));
  }

  private secoue(etat: Etat, moi: Heros | undefined, choc: number): void {
    const c = this.camera;
    c.secousse = Math.max(c.secousse, choc);
    const perte = this.troupe.coups.find((x) => x.id === moi?.id)?.perte ?? 0;
    if (moi && perte > moi.pvMax * GROS_COUP) c.secousse = Math.max(c.secousse, 0.25);
    if (etat.gagnant !== null) c.recul += (0.8 - c.recul) * 0.02;
  }

  image(etat: Etat, dt: number): void {
    const { largeur, hauteur } = this.moteur;
    if (largeur !== this.camera.largeur || hauteur !== this.camera.hauteur)
      this.camera.taille(largeur, hauteur);
    this.temps += dt;
    UNIFORMES.uTemps.value = this.temps;
    const moi = herosDe(etat, this.siege);
    const { figures } = this.troupe;
    this.brume.tour(etat, this.siege, this.devoile, this.temps < 0.3 ? 1 : dt);
    this.statues(etat);
    figures.commence();
    this.troupe.tour(etat, this.temps, dt, (id, pos, camp) => this.voit(etat, id, pos, camp));
    this.suitHeros(moi, dt);
    this.base.tour(etat, this.siege, this.brume, this.temps);
    this.tirs.tour(etat, this.brume, this.effets, dt);
    this.secoue(etat, moi, this.eclats.tour(etat, this.brume, this.effets, this.camera.centre));
    const cible = moi?.cible == null ? undefined : (this.troupe.posDe(moi.cible) ?? cibleDe(etat, moi.cible));
    this.reperes.tour(etat, moi, cible, this.temps, (h) =>
      this.seVoit(etat, h) ? (this.troupe.posDe(h.id) ?? h.pos) : null,
    );
    ambiance(etat, this.brume, this.effets, this.camera, dt);
    this.effets.tour(dt, this.temps);
    figures.finit();
    this.carte.image(this.moteur.rendu);
    this.moteur.dessine(this.scene, this.camera.camera, dt);
  }

  /** Marque l'endroit où le joueur vient de cliquer. */
  clic(p: Vec, ennemi: boolean): void {
    this.effets.marques.ajoute({
      forme: 'clic',
      ...p,
      rayon: ennemi ? 1.5 : 1.1,
      couleur: ennemi ? 0xff4b3a : parseInt(COULEURS[this.siege].slice(1), 16),
      coeur: 0xffffff,
      duree: 0.55,
    });
  }

  libere(): void {
    this.scene.clear();
    this.carte.libere();
    this.vignettes.libere();
    this.troupe.libere();
  }
}
