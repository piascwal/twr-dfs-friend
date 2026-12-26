/* La maçonnerie commune aux bâtiments : pierres, socles, étendards, contreforts, portes et cristaux. */
import { BRONZE } from './armures';
import { O } from './os';
import { Sculpture, type Teinte } from './sculpture';

export const PIERRE = 0x747d90;
export const CLAIR = 0x9aa3b4;
export const OMBRE = 0x434b5e;
const { PI, cos, sin } = Math;
export const C = O.bassin;

export const metal = { matiere: 'metal' as const, rigide: true };
export const roc = { matiere: 'pierre' as const, rigide: true };

/** Tour d'horizon : appelle `f` en `n` points d'un cercle. */
export function ronde(n: number, r: number, f: (x: number, z: number, a: number) => void, depart = 0): void {
  for (let i = 0; i < n; i++) {
    const a = depart + (i / n) * PI * 2;
    f(sin(a) * r, cos(a) * r, a);
  }
}

/** Soubassement à marches, cerclé de bronze. */
export function socle(s: Sculpture, r: number, h = 0.45): void {
  s.disque(C, [0, h * 0.3, 0], r * 1.12, r * 1.06, h * 0.32, OMBRE, roc);
  s.disque(C, [0, h * 0.8, 0], r, r * 0.96, h * 0.35, PIERRE, roc);
  s.anneau(C, [0, h * 1.12, 0], r * 0.93, 0.07, BRONZE, metal);
}

/** Étendard vertical à la couleur de l'équipe, accroché à une hampe. */
export function etendard(
  s: Sculpture,
  x: number,
  z: number,
  haut: number,
  a: number,
  l = 0.36,
  t = 1.5,
): void {
  s.membre(C, [x, 0.3, z], [x, haut + 0.35, z], 0.06, 0.05, 0x3b2b22, roc);
  s.boule(C, [x, haut + 0.45, z], 0.12, BRONZE, metal);
  const [dx, dz] = [sin(a) * 0.1, cos(a) * 0.1];
  s.bloc(C, [x + dx, haut + 0.1, z + dz], [l + 0.08, 0.05, 0.05], 0.03, BRONZE, { ...metal, rot: [0, a, 0] });
  s.bloc(C, [x + dx, haut - t / 2, z + dz], [l, t / 2, 0.045], 0.03, 'equipe', { rot: [0, a, 0] });
  s.boule(C, [x + dx * 1.4, haut - t * 0.45, z + dz * 1.4], [l * 0.45, l * 0.6, 0.06], BRONZE, {
    rot: [0, a, 0],
    ...metal,
  });
}

/** Contreforts : piliers penchés coiffés de bronze. */
export function contreforts(s: Sculpture, n: number, r: number, h: number, e: number, depart = 0): void {
  ronde(
    n,
    r,
    (x, z, a) => {
      s.membre(C, [x * 1.12, 0.2, z * 1.12], [x * 0.94, h, z * 0.94], e * 1.25, e * 0.85, CLAIR, roc);
      s.boule(C, [x * 0.94, h + e * 0.3, z * 0.94], [e * 1.05, e * 0.8, e * 1.05], BRONZE, metal);
      s.cristal(C, [x * 0.94, h + e * 1.8, z * 0.94], [e * 0.45, e * 1.3, e * 0.45], 'equipe', {
        rot: [0, a, 0],
      });
    },
    depart,
  );
}

/** Porte voûtée qui luit, tournée vers +z. */
export function porte(s: Sculpture, z: number, l: number, h: number, lueur: Teinte): void {
  s.bloc(C, [0, h / 2 + 0.3, z], [l + 0.22, h / 2 + 0.22, 0.28], 0.16, CLAIR, roc);
  s.bloc(C, [0, h / 2 + 0.28, z + 0.2], [l, h / 2, 0.16], 0.14, 0x1a1d28, { mode: 'peint' });
  s.bloc(C, [0, h / 2 + 0.2, z + 0.22], [l * 0.62, h / 2 - 0.12, 0.1], 0.1, lueur, { matiere: 'lueur' });
  s.boule(C, [0, h + 0.58, z + 0.1], [0.24, 0.24, 0.24], BRONZE, metal);
}

/** Cristal géant qui tourne au-dessus, entre des griffes de bronze. */
export function coeur(s: Sculpture, y: number, r: number, h: number): void {
  s.cristal(O.flotte, [0, y + h, 0], [r, h, r], 'equipe');
  s.anneau(O.flotte, [0, y + h, 0], r * 1.75, r * 0.11, BRONZE, { ...metal, rot: [0.35, 0, 0.2] });
  ronde(
    4,
    r * 1.35,
    (x, z) => {
      s.ruban(C, [[x * 0.8, y - h * 0.35, z * 0.8], [x * 1.45, y + h * 0.35, z * 1.45], [x * 1.1, y + h * 0.95, z * 1.1]], r * 0.24, r * 0.06, BRONZE, metal); // prettier-ignore
    },
    PI / 4,
  );
}
