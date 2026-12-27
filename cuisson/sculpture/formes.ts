/* Formes de base d'une sculpture : chacune sait dire à quelle distance se trouve un point (négatif dedans).
   Les fondre entre elles donne des corps continus, sans modèle 3D ni image. */

export type V3 = readonly [number, number, number];

export interface Forme {
  distance: (x: number, y: number, z: number) => number;
  /** Boule qui contient toute la forme : centre et rayon. */
  centre: V3;
  portee: number;
}

const { hypot, max, min, sqrt, abs } = Math;

/** Rotation inverse (radians, ordre XYZ) autour d'un centre : ramène un point dans le repère de la forme. */
function repere(c: V3, r: V3): (x: number, y: number, z: number) => V3 {
  const [cx, sx] = [Math.cos(-r[0]), Math.sin(-r[0])];
  const [cy, sy] = [Math.cos(-r[1]), Math.sin(-r[1])];
  const [cz, sz] = [Math.cos(-r[2]), Math.sin(-r[2])];
  return (px, py, pz) => {
    const x = px - c[0];
    const y = py - c[1];
    const z = pz - c[2];
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cy + z1 * sy;
    const z2 = -x * sy + z1 * cy;
    return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
  };
}

const NUL: V3 = [0, 0, 0];

export function ellipse(c: V3, r: V3, rot: V3 = NUL): Forme {
  const vers = repere(c, rot);
  const petit = min(r[0], r[1], r[2]);
  return {
    centre: c,
    portee: max(r[0], r[1], r[2]),
    distance: (x, y, z) => {
      const p = vers(x, y, z);
      const k0 = hypot(p[0] / r[0], p[1] / r[1], p[2] / r[2]);
      const k1 = hypot(p[0] / (r[0] * r[0]), p[1] / (r[1] * r[1]), p[2] / (r[2] * r[2]));
      return k1 < 1e-6 ? -petit : (k0 * (k0 - 1)) / k1;
    },
  };
}

/** Membre : deux boules de rayons différents reliées (bras, corne, mèche, manche d'arme). */
export function membre(a: V3, b: V3, ra: number, rb: number): Forme {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
  return {
    centre: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    portee: sqrt(l2) / 2 + max(ra, rb),
    distance: (x, y, z) => {
      const px = x - a[0];
      const py = y - a[1];
      const pz = z - a[2];
      const t = max(0, min(1, (px * d[0] + py * d[1] + pz * d[2]) / l2));
      return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - ra - (rb - ra) * t;
    },
  };
}

export function bloc(c: V3, demi: V3, arrondi: number, rot: V3 = NUL): Forme {
  const vers = repere(c, rot);
  return {
    centre: c,
    portee: hypot(demi[0], demi[1], demi[2]),
    distance: (x, y, z) => {
      const p = vers(x, y, z);
      const qx = abs(p[0]) - demi[0] + arrondi;
      const qy = abs(p[1]) - demi[1] + arrondi;
      const qz = abs(p[2]) - demi[2] + arrondi;
      return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - arrondi;
    },
  };
}

/** Disque épais (axe Y avant rotation), évasé si les deux rayons diffèrent. */
export function disque(
  c: V3,
  bas: number,
  haut: number,
  demi: number,
  arrondi: number,
  rot: V3 = NUL,
): Forme {
  const vers = repere(c, rot);
  return {
    centre: c,
    portee: hypot(max(bas, haut), demi),
    distance: (x, y, z) => {
      const p = vers(x, y, z);
      const t = max(0, min(1, (p[1] + demi) / (2 * demi)));
      const dx = hypot(p[0], p[2]) - (bas + (haut - bas) * t) + arrondi;
      const dy = abs(p[1]) - demi + arrondi;
      return hypot(max(dx, 0), max(dy, 0)) + min(max(dx, dy), 0) - arrondi;
    },
  };
}

/** Anneau (axe Y avant rotation), que l'on peut aplatir (`plat` : demi-hauteur ajoutée). */
export function anneau(c: V3, rayon: number, tube: number, rot: V3 = NUL, plat = 0): Forme {
  const vers = repere(c, rot);
  return {
    centre: c,
    portee: rayon + tube + plat,
    distance: (x, y, z) => {
      const p = vers(x, y, z);
      const dy = max(0, abs(p[1]) - plat);
      return hypot(hypot(p[0], p[2]) - rayon, dy) - tube;
    },
  };
}

/** Cristal taillé : un octaèdre étiré, aux faces nettes. */
export function cristal(c: V3, r: V3, rot: V3 = NUL): Forme {
  const vers = repere(c, rot);
  const n = 1 / hypot(1 / r[0], 1 / r[1], 1 / r[2]);
  return {
    centre: c,
    portee: max(r[0], r[1], r[2]),
    distance: (x, y, z) => {
      const p = vers(x, y, z);
      return (abs(p[0]) / r[0] + abs(p[1]) / r[1] + abs(p[2]) / r[2] - 1) * n;
    },
  };
}

const moins = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const point = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const croix = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Plaque mince tendue entre trois points, aux bords arrondis. */
export function triangle(a: V3, b: V3, c: V3, epais: number): Forme {
  const normale = croix(moins(b, a), moins(c, a));
  const n2 = point(normale, normale);
  const cotes = ([[a, b], [b, c], [c, a]] as const).map(([p, q]) => {
    const d = moins(q, p);
    return { p, d, l2: point(d, d), dehors: croix(d, normale) };
  }); // prettier-ignore
  const centre: V3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  return {
    centre,
    portee: epais + max(...[a, b, c].map((p) => sqrt(point(moins(p, centre), moins(p, centre))))),
    distance: (x, y, z) => {
      const m: V3 = [x, y, z];
      let bord = Infinity;
      let dedans = true;
      for (const { p, d, l2, dehors } of cotes) {
        const v = moins(m, p);
        if (point(v, dehors) > 0) dedans = false;
        const t = max(0, min(1, point(v, d) / l2));
        bord = min(bord, hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t));
      }
      return (dedans ? abs(point(moins(m, a), normale)) / sqrt(n2) : bord) - epais;
    },
  };
}

/** Une forme évidée par une autre. */
export const evide = (f: Forme, trou: Forme): Forme => ({
  centre: f.centre,
  portee: f.portee,
  distance: (x, y, z) => max(f.distance(x, y, z), -trou.distance(x, y, z)),
});
