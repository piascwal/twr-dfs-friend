/* Les motifs des particules, dessinés en code une seule fois dans une planche de 4 × 4 : lueur, étincelle,
   fumée, étoile, flamme, flocon, feuille, pétale, note, carte, goutte, éclat, plume, pièce, croix, trait. */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

export const MOTIFS = [
  'lueur',
  'etincelle',
  'fumee',
  'etoile',
  'flamme',
  'flocon',
  'feuille',
  'petale',
  'note',
  'carte',
  'goutte',
  'eclat',
  'plume',
  'piece',
  'croix',
  'trait',
] as const;
export type Motif = (typeof MOTIFS)[number];

const COTE = 128;
type C = CanvasRenderingContext2D;

function degrade(c: C, r: number, arrets: readonly [number, number][]): void {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [o, a] of arrets) g.addColorStop(o, `rgba(255,255,255,${a})`);
  c.fillStyle = g;
  c.fillRect(-64, -64, COTE, COTE);
}

/** Forme pleine avec un cœur clair et un halo doux. */
function forme(c: C, trace: () => void, halo = 10): void {
  c.shadowColor = 'rgba(255,255,255,0.9)';
  c.shadowBlur = halo;
  c.fillStyle = '#fff';
  c.beginPath();
  trace();
  c.fill();
  c.shadowBlur = 0;
}

function branches(c: C, n: number, long: number, court: number): void {
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? court : long;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}

function fumee(c: C): void {
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 16) * 30;
    c.save();
    c.translate(Math.cos(a) * r, Math.sin(a) * r);
    degrade(c, 24, [
      [0, 0.24],
      [0.6, 0.12],
      [1, 0],
    ]);
    c.restore();
  }
}

function flocon(c: C): void {
  c.strokeStyle = '#fff';
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.shadowColor = '#fff';
  c.shadowBlur = 8;
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -48);
    c.moveTo(-13, -40);
    c.lineTo(0, -27);
    c.lineTo(13, -40);
    c.stroke();
  }
}

const DESSINS: Record<Motif, (c: C) => void> = {
  lueur: (c) => degrade(c, 62, [[0, 1], [0.18, 0.75], [0.5, 0.22], [1, 0]]), // prettier-ignore
  etincelle: (c) => {
    degrade(c, 40, [[0, 1], [0.3, 0.35], [1, 0]]); // prettier-ignore
    forme(c, () => branches(c, 2, 60, 5), 6);
  },
  fumee,
  etoile: (c) => forme(c, () => branches(c, 5, 50, 21)),
  flamme: (c) =>
    forme(
      c,
      () => {
        c.moveTo(0, -58);
        c.bezierCurveTo(12, -26, 40, -10, 32, 24);
        c.bezierCurveTo(26, 54, -26, 54, -32, 24);
        c.bezierCurveTo(-36, 4, -14, -4, -16, -28);
        c.bezierCurveTo(-4, -22, 0, -38, 0, -58);
      },
      16,
    ),
  flocon,
  feuille: (c) => {
    forme(
      c,
      () => {
        c.moveTo(0, -52);
        c.bezierCurveTo(36, -22, 30, 26, 0, 52);
        c.bezierCurveTo(-30, 26, -36, -22, 0, -52);
      },
      4,
    );
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -40);
    c.lineTo(0, 46);
    c.stroke();
  },
  petale: (c) =>
    forme(
      c,
      () => {
        c.moveTo(0, 50);
        c.bezierCurveTo(-52, 6, -34, -46, 0, -34);
        c.bezierCurveTo(34, -46, 52, 6, 0, 50);
      },
      8,
    ),
  note: (c) =>
    forme(c, () => {
      c.ellipse(-16, 34, 19, 14, -0.4, 0, 7);
      c.rect(-4, -46, 9, 80);
      c.moveTo(4, -46);
      c.bezierCurveTo(12, -22, 42, -20, 30, 12);
      c.bezierCurveTo(32, -10, 12, -10, 4, -16);
    }),
  carte: (c) => {
    forme(c, () => c.roundRect(-30, -46, 60, 92, 8), 8);
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.beginPath();
    c.roundRect(-23, -39, 46, 78, 5);
    c.fill();
    c.save();
    c.scale(0.5, 0.5);
    forme(c, () => branches(c, 4, 50, 16));
    c.restore();
  },
  goutte: (c) =>
    forme(c, () => {
      c.moveTo(0, -50);
      c.bezierCurveTo(10, -18, 32, 0, 32, 20);
      c.arc(0, 20, 32, 0, Math.PI);
      c.bezierCurveTo(-32, 0, -10, -18, 0, -50);
    }),
  eclat: (c) =>
    forme(c, () => {
      c.moveTo(-6, -52);
      c.lineTo(24, -8);
      c.lineTo(8, 50);
      c.lineTo(-24, 10);
      c.closePath();
    }),
  plume: (c) =>
    forme(c, () => {
      c.moveTo(-10, 56);
      c.bezierCurveTo(-40, 6, -12, -44, 22, -56);
      c.bezierCurveTo(34, -10, 16, 26, -10, 56);
    }),
  piece: (c) => {
    forme(c, () => c.arc(0, 0, 42, 0, 7));
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 29, 0, 7);
    c.stroke();
  },
  croix: (c) => forme(c, () => void (c.roundRect(-13, -44, 26, 88, 8), c.roundRect(-44, -13, 88, 26, 8))),
  trait: (c) => {
    const g = c.createLinearGradient(0, -62, 0, 62);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, '#fff');
    forme(c, () => c.ellipse(0, 0, 9, 60, 0, 0, 7), 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = g;
    c.fillRect(-64, -64, COTE, COTE);
  },
};

export function creeAtlas(): CanvasTexture {
  const toile = document.createElement('canvas');
  toile.width = toile.height = COTE * 4;
  const grand = toile.getContext('2d');
  MOTIFS.forEach((m, i) => {
    const case_ = document.createElement('canvas');
    case_.width = case_.height = COTE;
    const c = case_.getContext('2d');
    if (!c || !grand) return;
    c.translate(COTE / 2, COTE / 2);
    DESSINS[m](c);
    grand.drawImage(case_, (i % 4) * COTE, Math.floor(i / 4) * COTE);
  });
  const t = new CanvasTexture(toile);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.flipY = false;
  return t;
}
