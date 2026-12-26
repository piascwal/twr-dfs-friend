/* La partie en 3D : terrain, eau, forêt, bâtiments, troupes, effets et brouillard, réunis dans une scène
   qui suit l'état de la simulation. Aucune règle ici : on ne fait que montrer. */
import { Scene } from 'three';
import { COULEURS } from '../donnees/equipes';
import { cachePour } from '../simulation/lieux';
import { herosDe } from '../simulation/etat';
import type { Etat, Heros, Siege, Vec } from '../simulation/types';
import { Figurants, palierDe } from './acteurs/figurants';
import { cibleDe, Troupe } from './acteurs/troupe';
import { ambiance } from './ambiance';
import { Base } from './base';
import { Brume } from './brume';
import { CameraJeu } from './camera';
import { Eclats } from './effets/eclats';
import { Effets } from './effets/palette';
import { Tirs } from './effets/tirs';
import { creeEau } from './eau';
import { poseTexturePierre } from './foule';
import { eclaire, type Lumieres, type Moteur } from './moteur';
import { SOLEIL } from './soleil';
import { Reperes } from './reperes';
import { hauteurMarche, hauteurSol } from './relief';
import type { RessourcesMonde } from './ressources';
import { creeTerrain } from './terrain';
import { UNIFORMES } from './uniformes';
import { creeVegetation, placePlants } from './vegetation';

/** Perte de PV du héros du joueur (part de ses PV) qui fait trembler la vue. */
const GROS_COUP = 0.08;
const PIEDESTAL = 1.7;

/** Décor fixe, bâti une seule fois et repris d'une partie à l'autre. */
let decor: Scene['children'] | null = null;
function decorDe(r: RessourcesMonde): Scene['children'] {
  poseTexturePierre(r.mur);
  const leger = matchMedia('(pointer: coarse)').matches;
  return (decor ??= [creeTerrain(r), creeEau(SOLEIL), creeVegetation(r, placePlants(leger ? 0.55 : 1))]);
}

export class Monde {
  readonly camera: CameraJeu;
  readonly brume = new Brume();
  readonly troupe = new Troupe();
  readonly base: Base;
  readonly effets = new Effets();
  readonly reperes: Reperes;
  /** Où regarde la caméra quand elle ne suit pas le héros. */
  vueLibre: Vec | null = null;
  /** Endroit montré malgré la brume (la citadelle qui tombe). */
  devoile: Vec | null = null;
  temps = 0;
  private readonly scene = new Scene();
  private readonly lumieres: Lumieres;
  private readonly eclats = new Eclats();
  private readonly tirs = new Tirs();
  private place = false;

  constructor(
    private readonly moteur: Moteur,
    r: RessourcesMonde,
    readonly siege: Siege,
  ) {
    this.camera = new CameraJeu(siege);
    this.base = new Base(this.camera.versNous);
    this.reperes = new Reperes(this.effets, siege);
    this.lumieres = eclaire(this.scene, moteur);
    const e = this.effets;
    this.scene.add(...decorDe(r), this.troupe.groupe, this.base.figurants.groupe);
    this.scene.add(e.particules.mesh, e.marques.mesh, e.faisceaux.mesh, e.solides.groupe);
    UNIFORMES.uVoile.value = 1;
  }

  /** Sculpte tout ce qu'il faut à la partie ; `avance` reçoit la part faite (0 à 1). */
  async prepare(heros: readonly string[], avance: (part: number) => void): Promise<void> {
    const figurants = this.base.figurants;
    const total = Troupe.nombre(heros) + Figurants.essentiels.length + 1;
    let faits = 0;
    const un = (): void => avance(++faits / total);
    await Promise.all([
      this.troupe.prepare(heros, un),
      figurants.prepare(un),
      this.effets.solides.prepare(['pic', 'roc']).then(un),
    ]);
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
    const but = this.vueLibre ?? (moi && (this.troupe.posDe(moi.id) ?? moi.pos));
    if (but) this.camera.suit(but, this.place ? dt : 0);
    this.place = true;
    const c = this.camera;
    this.lumieres.suit(c.centre);
    UNIFORMES.uOeil.value.copy(c.camera.position);
    const p = moi?.pos ?? c.centre;
    UNIFORMES.uHeros.value.set(p.x, hauteurMarche(p.x, p.y) + 1, p.y);
  }

  private statues(etat: Etat): void {
    this.troupe.statues = etat.batiments
      .filter((b) => b.type === 'monument' && (b.siege === this.siege || this.brume.estExplore(b.pos)))
      .map((b) => ({
        perso: herosDe(etat, b.siege)?.perso ?? 'mat',
        pos: b.pos,
        hauteur: hauteurSol(b.pos.x, b.pos.y) + PIEDESTAL,
        cap: this.camera.versNous,
        taille: 1.15 + palierDe(b.niveau) * 0.25,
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
    this.brume.tour(etat, this.siege, this.devoile, this.temps < 0.3 ? 1 : dt);
    this.statues(etat);
    this.troupe.tour(etat, this.temps, dt, (id, pos, camp) => this.voit(etat, id, pos, camp));
    this.suitHeros(moi, dt);
    this.base.tour(etat, this.siege, this.brume, this.camera, this.temps);
    this.tirs.tour(etat, this.brume, this.effets, dt);
    this.secoue(etat, moi, this.eclats.tour(etat, this.brume, this.effets, this.camera.centre));
    const cible = moi?.cible == null ? undefined : (this.troupe.posDe(moi.cible) ?? cibleDe(etat, moi.cible));
    this.reperes.tour(etat, moi, cible, this.temps, (h) =>
      this.seVoit(etat, h) ? (this.troupe.posDe(h.id) ?? h.pos) : null,
    );
    ambiance(etat, this.brume, this.effets, this.camera, dt);
    this.effets.tour(dt, this.temps);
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
  }
}
