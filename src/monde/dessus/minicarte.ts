/* La minicarte : le terrain vu du ciel, tourné comme la caméra, brume comprise, avec ce que le joueur voit
   et le cadre de l'écran. Dessinée dans sa propre toile, posée par le HUD. */
import { COULEURS } from '../../donnees/equipes';
import { CASE } from '../../donnees/reglages';
import { cabaneCamp } from '../../simulation/carte';
import { sceneDe } from '../../simulation/lieux';
import { CASES, SOL, TERRAIN } from '../../simulation/terrain';
import type { Etat, Siege, Vec } from '../../simulation/types';
import type { Ping } from './alertes';
import type { Monde } from '../monde';

type Rvb = readonly [number, number, number];
const TEINTES: Record<number, Rvb> = {
  [SOL.herbe]: [62, 88, 58],
  [SOL.fleurs]: [70, 96, 62],
  [SOL.route]: [156, 134, 98],
  [SOL.eau]: [44, 104, 138],
  [SOL.mare]: [44, 104, 138],
  [SOL.marais]: [56, 80, 66],
  [SOL.pont]: [156, 134, 98],
  [SOL.place]: [172, 158, 130],
  [SOL.roche]: [70, 74, 88],
  [SOL.arbre]: [36, 58, 42],
};
/** Lumière sur la minicarte : jamais vu, déjà exploré, visible. */
const JOUR = [0.36, 0.66, 1] as const;
/** Images par seconde de la minicarte. */
const CADENCE = 1 / 12;

export class Minicarte {
  readonly toile = document.createElement('canvas');
  private readonly fond = document.createElement('canvas');
  private readonly image = new ImageData(CASES, CASES);
  private attente = 0;

  constructor(
    private readonly monde: Monde,
    private readonly siege: Siege,
  ) {
    this.toile.width = this.toile.height = 360;
    this.fond.width = this.fond.height = CASES;
  }

  tour(etat: Etat, pings: readonly Ping[], temps: number, dt: number): void {
    this.attente -= dt;
    if (this.attente > 0) return;
    this.attente = CADENCE;
    const c = this.toile.getContext('2d');
    if (!c) return;
    const t = this.toile.width;
    c.clearRect(0, 0, t, t);
    this.terrain(c, t);
    const point = (p: Vec, r: number, couleur: string, bord = true): void => {
      const e = this.monde.camera.surMinicarte(p);
      c.beginPath();
      c.arc(e.x * t, e.y * t, r, 0, 7);
      if (bord) {
        c.lineWidth = 3;
        c.strokeStyle = '#0a0e17';
        c.stroke();
      }
      c.fillStyle = couleur;
      c.fill();
    };
    this.lieux(etat, point);
    this.troupes(etat, point);
    for (const p of pings) {
      const age = (temps - p.depuis) % 1;
      point(p.pos, 6 + age * 22, `rgba(255,70,50,${(1 - age).toFixed(2)})`, false);
    }
    this.cadre(c, t);
  }

  private terrain(c: CanvasRenderingContext2D, t: number): void {
    const { visible, explore } = this.monde.brume;
    const d = this.image.data;
    for (let i = 0; i < CASES * CASES; i++) {
      const l = visible[i] ? JOUR[2] : explore[i] ? JOUR[1] : JOUR[0];
      const [r, v, b] = TEINTES[TERRAIN[i] ?? 0] ?? [0, 0, 0];
      d.set([r * l, v * l, b * l + (1 - l) * 14, 255], i * 4);
    }
    this.fond.getContext('2d')?.putImageData(this.image, 0, 0);
    const cam = this.monde.camera;
    const [o, x, y] = [
      { x: 0, y: 0 },
      { x: CASE, y: 0 },
      { x: 0, y: CASE },
    ].map((p) => cam.surMinicarte(p)) as [Vec, Vec, Vec];
    c.save();
    c.setTransform((x.x - o.x) * t, (x.y - o.y) * t, (y.x - o.x) * t, (y.y - o.y) * t, o.x * t, o.y * t);
    c.imageSmoothingEnabled = true;
    c.drawImage(this.fond, 0, 0);
    c.restore();
  }

  private lieux(etat: Etat, point: (p: Vec, r: number, c: string, bord?: boolean) => void): void {
    const b = this.monde.brume;
    for (const k of etat.camps)
      if (b.estExplore(k.pos)) point(cabaneCamp(k.pos), 5, k.retour > 0 ? '#6c7486' : '#e79a3a');
    // les fontaines se voient toujours : on sait où aller se soigner
    for (const f of etat.fontaines) point(f.pos, 4.5, f.retour > 0 ? '#4d6a62' : '#7dffc0');
    for (const a of etat.antennes)
      if (b.estExplore(a.pos)) point(a.pos, 5, a.proprio === null ? '#cfd6e4' : COULEURS[a.proprio]);
    const s = sceneDe(etat);
    if (b.estExplore(s)) point(s, 7, etat.mascotte.retour > 0 ? '#5b4a78' : '#c08bff');
    for (const k of etat.coffres) if (b.estExplore(k.pos)) point(k.pos, 5, '#ffd257');
  }

  private troupes(etat: Etat, point: (p: Vec, r: number, c: string, bord?: boolean) => void): void {
    const b = this.monde.brume;
    for (const x of etat.batiments)
      if (x.siege === this.siege || b.estExplore(x.pos))
        point(x.pos, x.type === 'qg' ? 13 : x.type === 'tour' ? 8 : 4.5, COULEURS[x.siege]);
    for (const u of etat.unites)
      if (u.camp >= 0 && (u.camp === this.siege || b.estVisible(u.pos)))
        point(u.pos, 3, COULEURS[u.camp as Siege], false);
    for (const h of etat.heros) {
      if (h.reapparition > 0 || !this.monde.seVoit(etat, h)) continue;
      point(h.pos, 11, '#ffffff');
      point(h.pos, 8, COULEURS[h.siege], false);
    }
  }

  private cadre(c: CanvasRenderingContext2D, t: number): void {
    const cam = this.monde.camera;
    const coins = [
      [0, 0],
      [cam.largeur, 0],
      [cam.largeur, cam.hauteur],
      [0, cam.hauteur],
    ].map(([x, y]) => cam.surMinicarte(cam.versSol(x ?? 0, y ?? 0)));
    c.beginPath();
    for (const p of coins) c.lineTo(p.x * t, p.y * t);
    c.closePath();
    c.lineWidth = 2.5;
    c.strokeStyle = 'rgba(255,240,205,0.9)';
    c.stroke();
  }
}
