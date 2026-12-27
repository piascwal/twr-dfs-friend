/* La carte peinte, en tuiles : on n'affiche que celles de l'écran, on prépare leurs voisines, et on libère
   les plus anciennes. En attendant une tuile, la vue d'ensemble (floue) tient sa place. */
import { DataTexture, Group, Mesh, PlaneGeometry, type ShaderMaterial, type Texture, type WebGLRenderer } from 'three'; // prettier-ignore
import type { Siege, Vec } from '../../simulation/types';
import type { CameraJeu } from '../camera';
import { fichier, texture } from '../images';
import { BAS, COTE_TUILE, ETENDUE, LOIN, tuilesDe } from '../plan';
import { aPlat } from '../projection';
import { materiauCarte, uniformesAxes } from './programmes';

/** Tuiles gardées sur la carte graphique (environ 1,3 Mo chacune), et chargements menés de front. */
const GARDEES = 72;
const DE_FRONT = 6;
/** Attente avant de redemander une tuile que le réseau n'a pas donnée (ms). */
const REESSAI = 2000;
/** Tuiles préparées autour de l'écran. */
const AUTOUR = 1;

interface Tuile {
  image: Texture;
  hauteurs: Texture;
  vueLe: number;
  /** Déjà envoyée à la carte graphique. */
  prete: boolean;
}

const PLAN = new PlaneGeometry(1, 1);

export class CartePeinte {
  readonly groupe = new Group();
  private readonly tuiles = new Map<string, Tuile>();
  private readonly demandes = new Set<string>();
  private readonly existe: Set<string>;
  private readonly meshs: Mesh[] = [];
  private readonly axes: ReturnType<typeof uniformesAxes>;
  private fond: Mesh | null = null;
  private tour = 0;
  private libre = true;

  constructor(
    private readonly siege: Siege,
    private readonly camera: CameraJeu,
    private readonly cuisson: string,
  ) {
    this.axes = uniformesAxes(camera.axes);
    this.existe = new Set(tuilesDe(camera.axes).map((t) => `${t.x}_${t.y}`));
  }

  private chemin(nom: string): string {
    return `carte/vue-${this.siege}/${nom}.webp?c=${this.cuisson}`;
  }

  /** Charge la vue d'ensemble et ce qui entoure `depart` ; `avance` est appelée à chaque tuile. */
  async prepare(
    depart: Vec,
    largeur: number,
    hauteur: number,
    avance: (part: number) => void,
  ): Promise<void> {
    const p = aPlat(this.camera.axes, depart);
    const cles = this.autour(p.x - largeur / 2, p.x + largeur / 2, p.y - hauteur / 2, p.y + hauteur / 2);
    let faites = 0;
    const une = (): void => avance(++faites / (cles.length + 1));
    await Promise.all([this.ouvreFond().then(une), ...cles.map((c) => this.charge(c).then(une))]);
  }

  private async ouvreFond(): Promise<void> {
    const image = await texture(this.chemin('loin'));
    if (!image) return;
    const plat = new DataTexture(new Uint8Array([(-BAS / ETENDUE) * 255, 0, 0, 255]), 1, 1);
    plat.needsUpdate = true;
    const m = materiauCarte(this.axes);
    m.uniforms.uImage!.value = image;
    m.uniforms.uHauteurs!.value = plat;
    m.uniforms.uLieu!.value = [-LOIN.largeur / 2, -LOIN.hauteur / 2, LOIN.largeur, LOIN.hauteur];
    this.fond = new Mesh(PLAN, m);
    this.fond.frustumCulled = false;
    this.fond.renderOrder = -11;
    this.groupe.add(this.fond);
  }

  /** Clés des tuiles qui touchent ce rectangle. */
  private autour(gauche: number, droite: number, bas: number, haut: number, marge = 0): string[] {
    const i = (v: number): number => Math.floor(v / COTE_TUILE);
    const sortie: string[] = [];
    for (let y = i(bas) - marge; y <= i(haut) + marge; y++)
      for (let x = i(gauche) - marge; x <= i(droite) + marge; x++)
        if (this.existe.has(`${x}_${y}`)) sortie.push(`${x}_${y}`);
    return sortie;
  }

  private async charge(cle: string): Promise<void> {
    if (this.tuiles.has(cle) || this.demandes.has(cle)) return;
    this.demandes.add(cle);
    const [image, hauteurs] = await Promise.all([
      // versions réduites : l'image ne scintille pas quand on dézoome
      texture(this.chemin(cle), false, true),
      texture(this.chemin(`${cle}-h`)),
    ]);
    if (!image || !hauteurs) {
      setTimeout(() => this.demandes.delete(cle), REESSAI);
      return;
    }
    this.demandes.delete(cle);
    if (this.libre) this.tuiles.set(cle, { image, hauteurs, vueLe: this.tour, prete: false });
  }

  /** À chaque image : place les tuiles visibles, envoie une voisine à la carte graphique, demande la suite. */
  image(rendu: WebGLRenderer): void {
    this.tour++;
    const { gauche, droite, bas, haut } = this.camera.cadre;
    const vues = this.autour(gauche, droite, bas, haut);
    let n = 0;
    for (const cle of vues) {
      const t = this.tuiles.get(cle);
      if (!t) continue;
      t.vueLe = this.tour;
      t.prete = true;
      this.pose(n++, cle, t);
    }
    this.meshs.forEach((m, i) => (m.visible = i < n));
    // la vue d'ensemble ne sert que s'il manque une tuile, ou au bord du monde
    if (this.fond) this.fond.visible = n < this.compte(gauche, droite, bas, haut);
    const voisines = this.autour(gauche, droite, bas, haut, AUTOUR);
    for (const cle of [...vues, ...voisines]) if (this.demandes.size < DE_FRONT) void this.charge(cle);
    const attend = voisines.map((c) => this.tuiles.get(c)).find((t) => t && !t.prete);
    if (attend) {
      rendu.initTexture(attend.image);
      rendu.initTexture(attend.hauteurs);
      attend.prete = true;
    }
    for (const c of voisines) this.touche(c);
    this.libereAnciennes();
  }

  private compte(gauche: number, droite: number, bas: number, haut: number): number {
    const i = (v: number): number => Math.floor(v / COTE_TUILE);
    return (i(droite) - i(gauche) + 1) * (i(haut) - i(bas) + 1);
  }

  private touche(cle: string): void {
    const t = this.tuiles.get(cle);
    if (t) t.vueLe = this.tour;
  }

  private pose(rang: number, cle: string, t: Tuile): void {
    let mesh = this.meshs[rang];
    if (!mesh) {
      mesh = new Mesh(PLAN, materiauCarte(this.axes));
      mesh.frustumCulled = false;
      mesh.renderOrder = -10;
      this.meshs.push(mesh);
      this.groupe.add(mesh);
    }
    const u = (mesh.material as ShaderMaterial).uniforms;
    const [x = 0, y = 0] = cle.split('_').map(Number);
    u.uImage!.value = t.image;
    u.uHauteurs!.value = t.hauteurs;
    u.uLieu!.value = [x * COTE_TUILE, y * COTE_TUILE, COTE_TUILE, COTE_TUILE];
  }

  private libereAnciennes(): void {
    if (this.tuiles.size <= GARDEES) return;
    const [cle, t] = [...this.tuiles].reduce((a, b) => (b[1].vueLe < a[1].vueLe ? b : a));
    if (t.vueLe === this.tour) return;
    t.image.dispose();
    t.hauteurs.dispose();
    this.tuiles.delete(cle);
  }

  /** Télécharge le reste de la carte en silence, pour ne plus rien attendre en route. */
  async toutRecevoir(depart: Vec): Promise<void> {
    const p = aPlat(this.camera.axes, depart);
    const loin = (c: string): number => {
      const [x = 0, y = 0] = c.split('_').map(Number);
      return Math.hypot((x + 0.5) * COTE_TUILE - p.x, (y + 0.5) * COTE_TUILE - p.y);
    };
    for (const cle of [...this.existe].sort((a, b) => loin(a) - loin(b))) {
      if (!this.libre) return;
      await Promise.all([fichier(this.chemin(cle), 'low'), fichier(this.chemin(`${cle}-h`), 'low')]);
    }
  }

  libere(): void {
    this.libre = false;
    for (const t of this.tuiles.values()) {
      t.image.dispose();
      t.hauteurs.dispose();
    }
    this.tuiles.clear();
    for (const m of [...this.meshs, ...(this.fond ? [this.fond] : [])])
      (m.material as ShaderMaterial).dispose();
  }
}
