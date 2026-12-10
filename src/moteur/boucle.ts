/* Boucle d'animation : appelle `image(dt)` à chaque rafraîchissement, avec un dt plafonné
   pour que le jeu garde la même vitesse à 60 ou 120 Hz et ne saute pas après une pause. */

const DT_MAX = 0.1;

export class Boucle {
  private dernier = 0;
  private demande = 0;
  private active = false;

  constructor(private readonly image: (dt: number) => void) {}

  demarre(): void {
    if (this.active) return;
    this.active = true;
    this.dernier = performance.now();
    const tour = (maintenant: number): void => {
      if (!this.active) return;
      const dt = Math.min(DT_MAX, (maintenant - this.dernier) / 1000);
      this.dernier = maintenant;
      this.image(dt);
      this.demande = requestAnimationFrame(tour);
    };
    this.demande = requestAnimationFrame(tour);
  }

  arrete(): void {
    this.active = false;
    cancelAnimationFrame(this.demande);
  }
}
