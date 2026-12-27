/* Bâtiments et objets peints d'avance, posés sur la carte : étoffes et cristaux à la couleur de l'équipe,
   éclair quand on les frappe, et bâtiments neufs qui sortent de terre. */
import { Color, Group, Mesh, PlaneGeometry, SRGBColorSpace, type ShaderMaterial, type Texture, type Vector3 } from 'three'; // prettier-ignore
import { COULEURS_3D } from '../../donnees/equipes';
import type { Vec } from '../../simulation/types';
import { texture } from '../images';
import type { FicheCarte, FicheVignette } from '../plan';
import { aPlat, type Axes } from '../projection';
import { materiauVignette, uniformesAxes } from './programmes';

const couleur = (hex: number): [number, number, number] => {
  const c = new Color(hex).getRGB(new Color(), SRGBColorSpace);
  return [c.r, c.g, c.b];
};
const NEUTRE = couleur(0xb9c2d4);
const EQUIPES = Object.values(COULEURS_3D).map(couleur);

export interface Allure {
  camp: number | null;
  taille?: number;
  /** Enfoncement dans le sol (mètres) : bâtiment qui sort de terre. */
  enfonce?: number;
  /** Éclair blanc d'un coup reçu (0 à 1). */
  eclair?: number;
}

interface Image {
  fiche: FicheVignette;
  image: Texture;
  donnees: Texture;
}

const PLAN = new PlaneGeometry(1, 1);

export class Vignettes {
  readonly groupe = new Group();
  private readonly images = new Map<string, Image | null>();
  private readonly meshs: Mesh[] = [];
  private readonly uniformes: ReturnType<typeof uniformesAxes>;
  private n = 0;

  constructor(
    private readonly axes: Axes,
    private readonly fiche: FicheCarte,
  ) {
    this.uniformes = uniformesAxes(axes);
  }

  async prepare(ids: readonly string[], avance: (part: number) => void): Promise<void> {
    let faites = 0;
    await Promise.all(ids.map((id) => this.charge(id).then(() => avance(++faites / ids.length))));
  }

  private async charge(id: string): Promise<void> {
    const fiche = this.fiche.vignettes[id];
    if (this.images.has(id) || !fiche) return;
    this.images.set(id, null);
    const suite = `.webp?c=${this.fiche.cuisson}`;
    const [image, donnees] = await Promise.all([
      texture(`carte/vignettes/${id}${suite}`, true),
      texture(`carte/vignettes/${id}-h${suite}`),
    ]);
    if (image && donnees) this.images.set(id, { fiche, image, donnees });
    // image perdue en route : on la redemandera
    else this.images.delete(id);
  }

  commence(): void {
    this.n = 0;
  }

  finit(): void {
    this.meshs.forEach((m, i) => (m.visible = i < this.n));
  }

  /** Fait venir une image dont on aura bientôt besoin. */
  prevois(id: string): void {
    if (!this.images.has(id)) void this.charge(id);
  }

  /** Pose un objet ; une image pas encore arrivée est demandée et `sinon` la remplace en attendant. */
  montre(id: string, pos: Vec, sol: number, a: Allure, sinon?: string): void {
    this.prevois(id);
    const v = this.images.get(id) ?? (sinon ? this.images.get(sinon) : null);
    if (!v) return;
    const mesh = this.suivant();
    const u = (mesh.material as ShaderMaterial).uniforms;
    const taille = a.taille ?? 1;
    const enfonce = a.enfonce ?? 0;
    const p = aPlat(this.axes, pos, sol - enfonce);
    const { largeur, hauteur, pied } = v.fiche;
    u.uImage!.value = v.image;
    u.uHauteurs!.value = v.donnees;
    u.uLieu!.value = [p.x - pied[0] * taille, p.y - pied[1] * taille, largeur * taille, hauteur * taille];
    (u.uEquipe!.value as Vector3).set(...(a.camp === null ? NEUTRE : (EQUIPES[a.camp] ?? NEUTRE)));
    (u.uPied!.value as Vector3).set(pos.x, sol, pos.y);
    (u.uEtat!.value as Vector3).set(taille, enfonce, a.eclair ?? 0);
    // du fond vers l'avant, pour que les ombres se posent sur ce qui est derrière
    mesh.renderOrder = -1 - (p.y + 200) / 1000;
  }

  private suivant(): Mesh {
    const connu = this.meshs[this.n++];
    if (connu) return connu;
    const mesh = new Mesh(PLAN, materiauVignette(this.uniformes));
    mesh.frustumCulled = false;
    this.meshs.push(mesh);
    this.groupe.add(mesh);
    return mesh;
  }

  libere(): void {
    for (const v of this.images.values()) {
      v?.image.dispose();
      v?.donnees.dispose();
    }
    for (const m of this.meshs) (m.material as ShaderMaterial).dispose();
  }
}
