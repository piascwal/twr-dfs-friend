/* Sons synthétisés (Web Audio) : pas de fichier à charger. Le contexte naît au premier geste,
   et tout est coupé dès que le jeu passe en arrière-plan. */

export interface Note {
  /** Fréquence de départ et d'arrivée (glissando), en Hz. */
  de: number;
  a: number;
  duree: number;
  forme: OscillatorType;
  volume: number;
}

export class Audio {
  private ctx: AudioContext | null = null;
  private sortie: GainNode | null = null;
  private coupe = false;
  private volume = 0.7;
  /** Évite qu'un même son se répète des dizaines de fois dans la même image. */
  private derniers = new Map<string, number>();

  /** À appeler sur un geste de l'utilisateur (le navigateur l'exige). */
  reveille(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.sortie = this.ctx.createGain();
      this.sortie.connect(this.ctx.destination);
      this.appliqueVolume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  suspend(): void {
    void this.ctx?.suspend().catch(() => {});
  }

  reglages(coupe: boolean, volume: number): void {
    this.coupe = coupe;
    this.volume = volume;
    this.appliqueVolume();
  }

  private appliqueVolume(): void {
    if (this.sortie) this.sortie.gain.value = this.coupe ? 0 : this.volume;
  }

  joue(nom: string, note: Note, espacementMs = 60): void {
    const ctx = this.ctx;
    if (!ctx || !this.sortie || this.coupe || ctx.state !== 'running') return;
    const maintenant = performance.now();
    if (maintenant - (this.derniers.get(nom) ?? 0) < espacementMs) return;
    this.derniers.set(nom, maintenant);
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.forme;
    osc.frequency.setValueAtTime(note.de, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, note.a), t + note.duree);
    gain.gain.setValueAtTime(note.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + note.duree);
    osc.connect(gain).connect(this.sortie);
    osc.start(t);
    osc.stop(t + note.duree + 0.02);
  }
}
