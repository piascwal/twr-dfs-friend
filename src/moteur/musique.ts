/* Musique de fond synthétisée, façon épopée : tambours taiko, cordes graves tenues, chœur, puis cors et
   cymbales quand la partie monte. Les notes sont planifiées un peu à l'avance à chaque image : dès qu'on
   cesse d'appeler `joue` (pause, fin) ou que le son est coupé, la musique s'arrête d'elle-même. */
import type { Bus } from './audio';

const TEMPO = 88;
/** Double-croches par mesure, et secondes planifiées d'avance. */
const PAS_PAR_MESURE = 16;
const AVANCE = 0.2;
const DOUBLE = 60 / TEMPO / 4;
const MESURE = DOUBLE * PAS_PAR_MESURE;
/** Grille (notes MIDI) : ré mineur, si bémol, fa, do, puis ré mineur, sol mineur, si bémol, la majeur. */
const ACCORDS = [
  [50, 57, 62, 65],
  [46, 53, 58, 65],
  [41, 53, 57, 60],
  [48, 55, 60, 64],
  [50, 57, 62, 65],
  [43, 55, 58, 62],
  [46, 53, 58, 65],
  [45, 57, 61, 64],
] as const;
/** Frappes des tambours dans la mesure : [double-croche, force]. */
const TAIKO = [
  [0, 1],
  [6, 0.45],
  [8, 0.8],
  [11, 0.4],
  [14, 0.6],
] as const;
/** Galop des cordes graves (une note courte à chaque fois). */
const OSTINATO = [0, 3, 4, 6, 8, 11, 12, 14];
/** Thème des cors, sur huit mesures : [mesure, double-croche, note, durée en double-croches]. */
const THEME = [
  [0, 0, 62, 6],
  [0, 6, 65, 2],
  [0, 8, 69, 8],
  [1, 0, 70, 6],
  [1, 6, 69, 2],
  [1, 8, 65, 8],
  [2, 0, 69, 8],
  [2, 8, 72, 8],
  [3, 0, 67, 16],
  [4, 0, 62, 6],
  [4, 6, 65, 2],
  [4, 8, 69, 8],
  [5, 0, 74, 8],
  [5, 8, 70, 8],
  [6, 0, 69, 6],
  [6, 6, 70, 2],
  [6, 8, 72, 8],
  [7, 0, 69, 16],
] as const;

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export type Intensite = 0 | 1 | 2;

interface Voix {
  note: number;
  vol: number;
  duree: number;
  /** Montée du son et coupure du filtre (Hz). */
  monte: number;
  coupe: number;
  forme?: OscillatorType;
}

export class Musique {
  private prochain = 0;
  private pas = 0;
  private bruit: AudioBuffer | null = null;

  /** À appeler à chaque image tant que la musique doit jouer. */
  joue(bus: Bus | null, intensite: Intensite): void {
    if (!bus) return;
    if (this.prochain < bus.ctx.currentTime) this.prochain = bus.ctx.currentTime + 0.05;
    while (this.prochain < bus.ctx.currentTime + AVANCE) {
      this.double(bus, this.prochain, intensite);
      this.prochain += DOUBLE;
      this.pas = (this.pas + 1) % (PAS_PAR_MESURE * ACCORDS.length);
    }
  }

  private double(bus: Bus, t: number, intensite: Intensite): void {
    const s = this.pas % PAS_PAR_MESURE;
    const mesure = Math.floor(this.pas / PAS_PAR_MESURE);
    const accord = ACCORDS[mesure] ?? ACCORDS[0];
    if (s === 0) this.nappe(bus, t, accord);
    for (const [quand, force] of TAIKO) if (quand === s) this.taiko(bus, t, force * (0.45 + intensite * 0.2));
    if (intensite >= 1) this.cordes(bus, t, s, accord[0]);
    if (intensite >= 1) this.cors(bus, t, mesure, s);
    if (intensite >= 2) {
      if (s === 0 && mesure % 4 === 0) this.souffle(bus, t, 5200, 0.22, 1.8);
      if (s % 2 === 0) this.souffle(bus, t, 1900, s % 8 === 4 ? 0.13 : 0.04, 0.1);
    }
  }

  /** Accord tenu toute la mesure : cordes graves et chœur feutré. */
  private nappe(bus: Bus, t: number, accord: readonly number[]): void {
    accord.forEach((note, i) => {
      const duree = MESURE * 1.15;
      this.voix(bus, t, { note, vol: i ? 0.035 : 0.09, duree, monte: 0.45, coupe: i ? 900 : 420 });
      if (i)
        this.voix(bus, t, { note: note + 12, vol: 0.02, duree, monte: 0.7, coupe: 1500, forme: 'triangle' });
    });
  }

  private cordes(bus: Bus, t: number, s: number, fondamentale: number): void {
    if (!OSTINATO.includes(s)) return;
    const vol = s % 8 === 0 ? 0.13 : 0.08;
    this.voix(bus, t, { note: fondamentale, vol, duree: 0.2, monte: 0.012, coupe: 850 });
  }

  private cors(bus: Bus, t: number, mesure: number, s: number): void {
    for (const [m, quand, note, longueur] of THEME) {
      if (m !== mesure || quand !== s) continue;
      const duree = longueur * DOUBLE * 1.05;
      this.voix(bus, t, { note: note - 12, vol: 0.085, duree, monte: 0.07, coupe: 1100 });
      this.voix(bus, t, { note, vol: 0.04, duree, monte: 0.09, coupe: 1700 });
    }
  }

  /** Une voix : deux oscillateurs légèrement désaccordés, filtrés, qui montent puis s'éteignent. */
  private voix(bus: Bus, t: number, v: Voix): void {
    const g = bus.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v.vol, t + v.monte);
    g.gain.setValueAtTime(v.vol, Math.max(t + v.monte, t + v.duree * 0.6));
    g.gain.linearRampToValueAtTime(0.0001, t + v.duree);
    const filtre = bus.ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = v.coupe;
    filtre.connect(g).connect(bus.sortie);
    for (const ecart of [-5, 5]) {
      const osc = bus.ctx.createOscillator();
      osc.type = v.forme ?? 'sawtooth';
      osc.frequency.value = hz(v.note);
      osc.detune.value = ecart;
      osc.connect(filtre);
      osc.start(t);
      osc.stop(t + v.duree + 0.02);
    }
  }

  /** Grand tambour : une peau qui descend dans le grave, et le claquement des baguettes. */
  private taiko(bus: Bus, t: number, force: number): void {
    const osc = bus.ctx.createOscillator();
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.18);
    osc.connect(this.enveloppe(bus, t, force, 0.55));
    osc.start(t);
    osc.stop(t + 0.57);
    this.souffle(bus, t, 420, force * 0.35, 0.09);
  }

  private enveloppe(bus: Bus, t: number, volume: number, duree: number): GainNode {
    const g = bus.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    g.connect(bus.sortie);
    return g;
  }

  /** Bruit filtré autour d'une fréquence : baguettes, caisse claire, cymbale. */
  private souffle(bus: Bus, t: number, f: number, vol: number, duree: number): void {
    this.bruit ??= bruitBlanc(bus.ctx);
    const src = bus.ctx.createBufferSource();
    src.buffer = this.bruit;
    const filtre = bus.ctx.createBiquadFilter();
    filtre.type = f > 4000 ? 'highpass' : 'bandpass';
    filtre.frequency.value = f;
    src.connect(filtre).connect(this.enveloppe(bus, t, vol, duree));
    src.start(t);
    src.stop(t + duree + 0.02);
  }
}

function bruitBlanc(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const donnees = buffer.getChannelData(0);
  for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1;
  return buffer;
}
