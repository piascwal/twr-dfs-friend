/* La vitrine des menus : un héros en pied sur son socle de pierre, dans une salle sombre traversée de
   rayons, avec des étincelles à ses couleurs. Sert aussi à tirer le portrait de chacun. */
import { AmbientLight, Color, Fog, Group, PerspectiveCamera, PointLight, Scene, SpotLight } from 'three';
import { COULEURS_3D } from '../donnees/equipes';
import { ciel } from './ciel';
import { modeleHeros } from './acteurs/modeles';
import { Pose } from './acteurs/pose';
import { attaque, invoque, repos, victoire } from './acteurs/gestes';
import { Effets } from './effets/palette';
import { recetteDe } from './effets/recettes';
import { Foule } from './foule';
import { eclaire, type Moteur } from './moteur';
import { sculpte } from './sculpture/atelier';
import { DEBOUT, FIGURINE } from './sculpture/os';
import { UNIFORMES } from './uniformes';

/** Hauteur du dessus du socle, et place des héros secondaires (titre) de part et d'autre. */
const SOCLE = 0.02;
const EQUIPE = new Color(COULEURS_3D[0]);
/** Secondes entre deux gestes du héros montré. */
const PERIODE_GESTE = 6;

export interface Cadre {
  /** Décalage du héros à l'écran (part de la largeur, vers la droite). */
  decalage: number;
  /** Recul de la caméra, en mètres. */
  recul: number;
}

export class Vitrine {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(26, 1, 0.1, 60);
  cadre: Cadre = { decalage: 0, recul: 6.6 };
  private readonly foules = new Map<string, Foule>();
  private readonly socles: Foule[] = [];
  private readonly heros = new Group();
  private readonly effets = new Effets();
  private readonly pose = new Pose();
  private readonly geste = new Pose();
  private readonly halo = new PointLight(0xffffff, 26, 9, 1.6);
  private temps = 0;
  private montres: string[] = [];
  /** Instant où le héros montré a changé (il apparaît dans une gerbe de lumière). */
  private depuis = 0;

  constructor(private readonly moteur: Moteur) {
    eclaire(this.scene, moteur, 4).suit({ x: 0, y: 0 });
    this.scene.background = new Color(0x070b16);
    this.scene.fog = new Fog(0x1a1520, 7, 22);
    this.scene.add(ciel());
    const contre = new SpotLight(0x6fa8ff, 160, 20, 0.7, 0.8);
    contre.position.set(-3.5, 4.5, -5);
    contre.target.position.set(0, 1.2, 0);
    this.halo.position.set(1.6, 0.7, -1.4);
    this.scene.add(contre, contre.target, this.halo, new AmbientLight(0x4a5a8a, 0.5), this.heros);
    const e = this.effets;
    this.scene.add(e.particules.mesh, e.marques.mesh, e.faisceaux.mesh, e.solides.groupe);
    void this.dresse('emplacement', 0.05);
    void this.dresse('obelisque', 0.06);
  }

  private async dresse(nom: string, pas: number): Promise<void> {
    const f = new Foule(await sculpte(nom, pas), 6);
    f.commence();
    const places = nom === 'obelisque' ? [[-3.3, -3.6], [3.3, -3.6], [-5.4, -1.4], [5.4, -1.4]] : [[0, 0]]; // prettier-ignore
    for (const [x = 0, z = 0] of places) {
      this.pose.efface();
      const socle = nom === 'emplacement';
      this.pose.calcule(DEBOUT, x, socle ? -0.3 : -0.5, z, socle ? 0 : -x * 0.1, socle ? 0.9 : 1.1);
      f.ajoute(this.pose.matrices, { couleur: EQUIPE });
    }
    f.finit();
    this.socles.push(f);
    this.scene.add(f.mesh);
  }

  /** Prépare un héros ; aboutit quand il est sculpté. */
  async charge(id: string): Promise<void> {
    if (this.foules.has(id)) return;
    const m = modeleHeros(id);
    const f = new Foule(await sculpte(m.id, m.pas), 2);
    if (this.foules.has(id)) return;
    this.foules.set(id, f);
    this.heros.add(f.mesh);
  }

  /** Montre ce héros (au centre), et les suivants en retrait sur les côtés. */
  montre(...ids: string[]): void {
    if (ids[0] !== this.montres[0]) this.depuis = this.temps + 0.001;
    this.montres = ids;
    for (const id of ids) void this.charge(id);
  }

  private place(id: string, rang: number, cap: number): void {
    const f = this.foules.get(id);
    if (!f) return;
    const m = modeleHeros(id);
    const cote = rang % 2 ? -1 : 1;
    const x = rang ? cote * (0.75 + Math.ceil(rang / 2) * 0.8) : 0;
    const z = rang ? -0.5 - Math.ceil(rang / 2) * 0.55 : 0;
    this.pose.efface();
    repos(this.pose, m.style, this.temps + rang * 1.7);
    const t = ((this.temps - this.depuis) % PERIODE_GESTE) / 1.1;
    if (rang === 0 && t < 1) {
      this.geste.efface();
      const tour = Math.floor((this.temps - this.depuis) / PERIODE_GESTE) % 3;
      if (tour === 0) victoire(this.geste, t);
      else if (tour === 1) attaque(this.geste, m.style, t, false);
      else invoque(this.geste, t);
      this.pose.melange(this.geste, Math.min(1, Math.sin(t * Math.PI) * 2.2));
    }
    this.pose.calcule(m.squelette, x, rang ? -0.28 : SOCLE, z, cap - x * 0.12, m.taille / 1.45, m.tete);
    f.ajoute(this.pose.matrices, { couleur: EQUIPE });
  }

  private anime(dt: number): void {
    const id = this.montres[0];
    if (!id) return;
    const t = recetteDe(id).theme;
    this.halo.color.set(t.forte);
    if (Math.random() < dt * 16) {
      const a = Math.random() * 6.28;
      const r = 0.7 + Math.random() * 1.6;
      this.effets.particules.ajoute({
        motif: Math.random() < 0.3 ? t.motif : 'lueur',
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: 0,
        vz: 0.35 + Math.random() * 0.7,
        vie: 2.6,
        taille: 0.05 + Math.random() * 0.07,
        couleur: t.forte,
        tourne: 1,
      });
    }
    if (this.depuis > 0 && this.temps - this.depuis < dt * 1.5 && this.foules.has(id)) {
      this.effets.marques.ajoute({
        forme: 'onde',
        x: 0,
        y: 0,
        rayon: 1.6,
        couleur: t.forte,
        coeur: t.claire,
        duree: 0.7,
      });
      this.effets.faisceaux.ajoute({
        sorte: 'colonne',
        de: [0, 0, 0],
        a: [0, 4, 0],
        largeur: 0.9,
        couleur: t.forte,
        duree: 0.7,
        opacite: 0.6,
      });
    }
  }

  image(dt: number): void {
    this.temps += dt;
    const { largeur, hauteur } = this.moteur;
    this.prepare();
    for (const f of this.foules.values()) f.commence();
    this.montres.forEach((id, i) => this.place(id, i, 0.32 + Math.sin(this.temps * 0.35) * 0.22));
    for (const f of this.foules.values()) f.finit();
    this.anime(dt);
    this.effets.tour(dt, this.temps);
    const c = this.camera;
    c.aspect = largeur / hauteur;
    c.position.set(0, 1.55, this.cadre.recul);
    c.lookAt(0, 0.98, 0);
    c.setViewOffset(largeur, hauteur, -this.cadre.decalage * largeur, 0, largeur, hauteur);
    this.moteur.dessine(this.scene, c, dt);
  }

  private prepare(): void {
    UNIFORMES.uVoile.value = 0;
    UNIFORMES.uTemps.value = this.temps;
    UNIFORMES.uHeros.value.set(0, -50, 0);
  }

  /** Portrait en buste d'un héros déjà chargé, en image compressée. */
  portrait(id: string, cote: number): string | null {
    const f = this.foules.get(id);
    if (!f) return null;
    this.prepare();
    const m = modeleHeros(id);
    for (const g of this.foules.values()) g.commence();
    this.pose.efface();
    repos(this.pose, m.style, 0.6);
    this.pose.calcule(m.squelette, 0, 0, 0, 0.42, m.taille / 1.45, m.tete);
    f.ajoute(this.pose.matrices, { couleur: EQUIPE });
    for (const g of this.foules.values()) g.finit();
    this.effets.tour(0, this.temps);
    this.halo.color.set(recetteDe(id).theme.forte);
    const tete = (m.squelette === FIGURINE ? 1.3 : 1.5) * (m.taille / 1.45);
    const c = new PerspectiveCamera(m.squelette === FIGURINE ? 20 : 19, 1, 0.1, 60);
    c.position.set(0, tete + 0.2, 3.1);
    c.lookAt(0, tete + 0.08, 0);
    return this.moteur.photo(this.scene, c, cote);
  }
}
