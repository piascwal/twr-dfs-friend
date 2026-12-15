/* Musique de fond synthétisée : une boucle de fête (grosse caisse, basse, accords en contretemps, arpège)
   qui s'étoffe avec l'intensité de la partie. Les notes sont planifiées un peu à l'avance à chaque image :
   dès qu'on cesse d'appeler `joue` (pause, fin) ou que le son est coupé, la musique s'arrête d'elle-même. */
import type { Bus } from './audio';

const TEMPO = 120;
/** Double-croches par mesure, et secondes planifiées d'avance. */
const PAS_PAR_MESURE = 16;
const AVANCE = 0.2;
/** Grille d'accords (notes MIDI) : la mineur, fa, do, sol, une mesure chacun. */
const ACCORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
] as const;
const BASSE = [0, 3, 6, 8, 11, 14];
/** Ordre de l'arpège dans l'accord (octave du dessus). */
const ARPEGE = [0, 1, 2, 1];

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export type Intensite = 0 | 1 | 2;

export class Musique {
  private prochain = 0;
  private pas = 0;
  private bruit: AudioBuffer | null = null;

  /** À appeler à chaque image tant que la musique doit jouer. */
  joue(bus: Bus | null, intensite: Intensite): void {
    if (!bus) return;
    const duree = 60 / TEMPO / 4;
    if (this.prochain < bus.ctx.currentTime) this.prochain = bus.ctx.currentTime + 0.05;
    while (this.prochain < bus.ctx.currentTime + AVANCE) {
      this.double(bus, this.prochain, intensite);
      this.prochain += duree;
      this.pas = (this.pas + 1) % (PAS_PAR_MESURE * ACCORDS.length);
    }
  }

  private double(bus: Bus, t: number, intensite: Intensite): void {
    const s = this.pas % PAS_PAR_MESURE;
    const accord = ACCORDS[Math.floor(this.pas / PAS_PAR_MESURE)] ?? ACCORDS[0];
    if (s % 4 === 0) this.grosseCaisse(bus, t);
    if (BASSE.includes(s)) this.note(bus, t, hz(accord[0] - 24), 'sawtooth', 0.2, 0.18, 700);
    if (intensite >= 1) {
      if (s % 2 === 0) this.charleston(bus, t, s % 4 === 2 ? 0.12 : 0.05);
      if (s === 4 || s === 12) this.claque(bus, t);
      if (s % 4 === 2) for (const n of accord) this.note(bus, t, hz(n), 'square', 0.035, 0.12, 2400);
    }
    if (intensite >= 2) {
      if (s % 2 === 1) this.charleston(bus, t, 0.04);
      const n = accord[ARPEGE[s % ARPEGE.length] ?? 0] ?? accord[0];
      this.note(bus, t, hz(n + 12), 'triangle', 0.07, 0.1, 5000);
    }
  }

  private enveloppe(bus: Bus, t: number, volume: number, duree: number): GainNode {
    const g = bus.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    g.connect(bus.sortie);
    return g;
  }

  private note(
    bus: Bus,
    t: number,
    f: number,
    forme: OscillatorType,
    vol: number,
    duree: number,
    coupe: number,
  ): void {
    const osc = bus.ctx.createOscillator();
    osc.type = forme;
    osc.frequency.setValueAtTime(f, t);
    const filtre = bus.ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = coupe;
    osc.connect(filtre).connect(this.enveloppe(bus, t, vol, duree));
    osc.start(t);
    osc.stop(t + duree + 0.02);
  }

  private grosseCaisse(bus: Bus, t: number): void {
    const osc = bus.ctx.createOscillator();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    osc.connect(this.enveloppe(bus, t, 0.8, 0.25));
    osc.start(t);
    osc.stop(t + 0.27);
  }

  private souffle(bus: Bus, t: number, type: BiquadFilterType, f: number, vol: number, duree: number): void {
    this.bruit ??= bruitBlanc(bus.ctx);
    const src = bus.ctx.createBufferSource();
    src.buffer = this.bruit;
    const filtre = bus.ctx.createBiquadFilter();
    filtre.type = type;
    filtre.frequency.value = f;
    src.connect(filtre).connect(this.enveloppe(bus, t, vol, duree));
    src.start(t);
    src.stop(t + duree + 0.02);
  }

  private charleston(bus: Bus, t: number, vol: number): void {
    this.souffle(bus, t, 'highpass', 7000, vol, 0.05);
  }

  private claque(bus: Bus, t: number): void {
    this.souffle(bus, t, 'bandpass', 1500, 0.3, 0.14);
  }
}

function bruitBlanc(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
  const donnees = buffer.getChannelData(0);
  for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1;
  return buffer;
}
