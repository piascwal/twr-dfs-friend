/* La pose d'un squelette : une rotation et un décalage par os, puis le calcul des matrices que lit la foule. */
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { NOMBRE_OS, O, type Os } from '../sculpture/os';

const UN = new Vector3(1, 1, 1);

export class Pose {
  /** Trois angles par os (radians, ordre XYZ). */
  readonly angles = new Float32Array(NOMBRE_OS * 3);
  /** Décalage du corps entier, en mètres au gabarit de la sculpture. */
  readonly saut = new Vector3();
  /** Rotation du corps entier (tourbillon, chute). */
  readonly corps = new Vector3();
  readonly matrices = Array.from({ length: NOMBRE_OS }, () => new Matrix4());
  private readonly euler = new Euler();
  private readonly quat = new Quaternion();
  private readonly local = new Matrix4();
  private readonly pivot = new Vector3();
  private readonly retour = new Matrix4();
  private readonly racine = new Matrix4();
  private readonly gros = new Vector3();

  efface(): void {
    this.angles.fill(0);
    this.saut.set(0, 0, 0);
    this.corps.set(0, 0, 0);
  }

  /** Ajoute une rotation à un os (les mouvements se superposent). */
  tourne(os: number, x: number, y = 0, z = 0): void {
    const a = this.angles;
    a[os * 3] = (a[os * 3] ?? 0) + x;
    a[os * 3 + 1] = (a[os * 3 + 1] ?? 0) + y;
    a[os * 3 + 2] = (a[os * 3 + 2] ?? 0) + z;
  }

  /** Mélange avec une autre pose (0 : inchangée, 1 : l'autre). */
  melange(b: Pose, k: number): void {
    for (let i = 0; i < this.angles.length; i++)
      this.angles[i] = (this.angles[i] ?? 0) * (1 - k) + (b.angles[i] ?? 0) * k;
    this.saut.lerp(b.saut, k);
    this.corps.lerp(b.corps, k);
  }

  /** Place le personnage dans le monde et calcule la matrice de chaque os. */
  calcule(
    squelette: readonly Os[],
    x: number,
    y: number,
    z: number,
    cap: number,
    taille: number,
    tete = 1,
  ): void {
    this.quat.setFromEuler(this.euler.set(0, cap, 0));
    this.racine.compose(this.pivot.set(x, y, z), this.quat, new Vector3().setScalar(taille));
    this.quat.setFromEuler(this.euler.set(this.corps.x, this.corps.y, this.corps.z));
    // le corps tourne autour du bassin
    this.local.compose(new Vector3(this.saut.x, this.saut.y + 0.95, this.saut.z), this.quat, UN);
    this.racine.multiply(this.local).multiply(this.local.makeTranslation(0, -0.95, 0));
    squelette.forEach((os, i) => {
      const m = this.matrices[i] as Matrix4;
      const a = this.angles;
      this.quat.setFromEuler(this.euler.set(a[i * 3] ?? 0, a[i * 3 + 1] ?? 0, a[i * 3 + 2] ?? 0));
      this.local.compose(
        this.pivot.set(os.pivot[0], os.pivot[1], os.pivot[2]),
        this.quat,
        i === O.tete ? this.gros.setScalar(tete) : UN,
      );
      this.local.multiply(this.retour.makeTranslation(-os.pivot[0], -os.pivot[1], -os.pivot[2]));
      m.multiplyMatrices(os.parent < 0 ? this.racine : (this.matrices[os.parent] as Matrix4), this.local);
    });
  }
}
