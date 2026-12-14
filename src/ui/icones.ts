/* Icônes de l'interface, sans aucun emoji : celles de la banque (icones/, blanches sur fond
   transparent) quand elles existent, sinon un dessin vectoriel maison (tracés SVG 24 × 24, utilisables
   aussi sur le canvas avec Path2D). */

const ETOILE = 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z';
const ANNEAU = 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zm0 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14z';
const CIBLE = `${ANNEAU}m0 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z`;
const GROUPE =
  'M8 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6zM16 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6zM2 20c0-4 3-7 6-7s6 3 6 7zM15 20c0-2-.6-4-1.6-5.4C15 13.5 16 13 16 13c3 0 6 3 6 7z';
const FIOLE = 'M9 2h6v2h-1v5l6 10a2 2 0 0 1-1.7 3H5.7A2 2 0 0 1 4 19l6-10V4H9z';
const TROPHEE =
  'M7 3h10v2h4v3a5 5 0 0 1-5 5h-.3A4 4 0 0 1 13 15v3h3v3H8v-3h3v-3a4 4 0 0 1-2.7-2H8a5 5 0 0 1-5-5V5h4zM5 7v1a3 3 0 0 0 2 2.8V7zM19 7h-2v3.8A3 3 0 0 0 19 8z';
const HORLOGE = `${ANNEAU}M11 7h2v4.6l3 3-1.4 1.4-3.6-3.6z`;

const TRACES: Record<string, string> = {
  materiaux: 'M2 14h9v6H2zM13 14h9v6h-9zM7 6h10v6H7z',
  argent: `${ANNEAU}M10.5 7h3v10h-3z`,
  reputation: ETOILE,
  etoile: ETOILE,
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  jouer: 'M7 4l13 8-13 8z',
  rejouer: 'M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l5-4.5L12 1z',
  ia: 'M6 8h12v11H6zM11 3h2v5h-2zM8.5 11h2v2.5h-2zM13.5 11h2v2.5h-2zM9 15.5h6V17H9z',
  plus: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
  moins: 'M4 10h16v4H4z',
  verrou: 'M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zM9.5 10h5V7a2.5 2.5 0 0 0-5 0z',
  construire: 'M5 3h12l3 4H5zM11 8h3v14h-3z',
  ameliorer: 'M12 3l8 9h-5v9H9v-9H4z',
  age: 'M3 21V15h5v-5h5V5h8v16z',
  recherche: FIOLE,
  laboratoire: FIOLE,
  fermer: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
  retour: 'M10 4l-8 8 8 8v-5h11V9H10z',
  valider: 'M3 12l3-3 4 4 8-8 3 3-11 11z',
  son: 'M3 9h4l5-5v16l-5-5H3zM15 7.5a6 6 0 0 1 0 9l-1.6-1.6a3.8 3.8 0 0 0 0-5.8z',
  'son-coupe': 'M3 9h4l5-5v16l-5-5H3zM15 9.5l1.5-1.5 2 2 2-2 1.5 1.5-2 2 2 2-1.5 1.5-2-2-2 2-1.5-1.5 2-2z',
  'plein-ecran': 'M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z',
  reglages:
    'M10 2h4l.6 3 2.4 1 2.6-1.7 2.8 2.8-1.7 2.6 1 2.4 3 .6v4l-3 .6-1 2.4 1.7 2.6-2.8 2.8-2.6-1.7-2.4 1-.6 3h-4l-.6-3-2.4-1-2.6 1.7-2.8-2.8 1.7-2.6-1-2.4-3-.6v-4l3-.6 1-2.4-1.7-2.6 2.8-2.8 2.6 1.7 2.4-1zM12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
  joueurs: GROUPE,
  caserne: GROUPE,
  wifi: 'M12 18a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM6 14a8.5 8.5 0 0 1 12 0l-2 2a5.7 5.7 0 0 0-8 0zM2 10a14 14 0 0 1 20 0l-2 2a11 11 0 0 0-16 0z',
  horloge: HORLOGE,
  carte: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM10 5.6v12.8l4 1.3V7z',
  trophee: TROPHEE,
  monument: TROPHEE,
  pv: 'M12 21l-8.2-8.2a5.2 5.2 0 0 1 8.2-6.3 5.2 5.2 0 0 1 8.2 6.3z',
  gants: 'M3 9h4l10-5v16L7 15H3zM8 16h3l1 5H9zM19 9h3v2h-3zM19 13h3v2h-3z',
  confettis:
    'M4 4h3v3H4zM10 2h2v4h-2zM16 5l3-1 1 3-3 1zM3 12l3-1 1 3-3 1zM9 10h4v3H9zM17 11h3v3h-3zM5 18h3v3H5zM12 17l3-2 2 3-3 2zM18 18h3v2h-3z',
  bulle:
    'M9 3a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM9 5a4 4 0 1 1 0 8a4 4 0 1 1 0-8zM17 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM17 15a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
  'stand-de-tir':
    'M4 4h3v3H4zM10 2h2v4h-2zM16 5l3-1 1 3-3 1zM3 12l3-1 1 3-3 1zM9 10h4v3H9zM17 11h3v3h-3zM5 18h3v3H5zM12 17l3-2 2 3-3 2zM18 18h3v2h-3z',
  note: 'M9 3h11v13a3 3 0 1 1-2-2.8V7h-7v11a3 3 0 1 1-2-2.8z',
  ballon: 'M12 2a7 8 0 1 1 0 16a7 8 0 1 1 0-16zM11 18h2l1 2h-4zM11.5 20h1v2h-1z',
  disco:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 6h3v3H8zM13 6h3v3h-3zM5 11h3v3H5zM10 11h4v3h-4zM16 11h3v3h-3zM8 16h3v3H8zM13 16h3v3h-3z',
  vitesse: 'M13 2L4 14h6l-2 8 9-12h-6z',
  portee: CIBLE,
  recharge: 'M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l5-4.5L12 1z',
  rayon: 'M2 10h13l7-5v14l-7-5H2z',
  onde: 'M2 15a10 6 0 0 1 20 0h-3a7 3.5 0 0 0-14 0zM7.5 15a4.5 2.6 0 0 1 9 0z',
  flocon:
    'M11 2h2v20h-2zM2 11h20v2H2zM4.9 6.3l1.4-1.4 12.8 12.8-1.4 1.4zM17.7 4.9l1.4 1.4L6.3 19.1l-1.4-1.4z',
  ruee: 'M10 5l9 7-9 7v-4H2V9h8zM20 4h2v16h-2z',
  bouclier: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  balle: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z',
  soin: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  tourbillon: 'M12 4a8 8 0 1 1-8 8h3a5 5 0 1 0 5-5zM12 9a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1z',
  qg: 'M3 11l9-8 9 8h-2v10H5V11zM10 15h4v6h-4z',
  atelier: 'M2 21V10l5 3v-3l5 3v-3l5 3V4h4v17z',
  commerce: 'M3 3h18l1 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM4 12h16v9H4zM10 15h4v6h-4z',
  'tour-de-garde': 'M6 2h12v5l-3 2v12H9V9L6 7zM8 3v2h2V3zM14 3v2h2V3z',
  tour: 'M8 22l2-13H8V4h8v5h-2l2 13zM9 1h6v2H9z',
  coffre: 'M3 8l9-4 9 4-9 4zM3 9.5l8 3.6V22l-8-3.6zM21 9.5v8.9L13 22v-8.9z',
  antenne: 'M11 9h2l4 13h-2l-1.2-4h-3.6L9 22H7zM10.8 16h2.4L12 12zM12 2a3 3 0 1 1 0 6a3 3 0 1 1 0-6z',
  camp: 'M12 3l10 18H2zM12 11l-4 10h8z',
  boss: 'M2 7l5 4 5-7 5 7 5-4-2 12H4z',
  baskets: 'M2 15l3-7 4 2 3-1 3 4 7 2v4H2z',
  casque: 'M3 15a9 9 0 0 1 18 0v1H3zM2 17h20v3H2z',
  montre: `M9 0h6v3H9zM9 21h6v3H9z${HORLOGE}`,
  gourde: 'M10 2h4v3h1a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a3 3 0 0 1 3-3h1z',
};

/** Icônes de la banque disponibles (clé → chemin de l'image). */
let banque = new Map<string, string>();

/** Icônes de la banque écartées : trop proches de la bagarre (poing, crâne, cible) pour ce jeu sans violence. */
const ECARTEES = ['balle', 'boss', 'stand-de-tir', 'poing', 'impact', 'degats', 'flamme', 'palet'];

export function utiliseIconesBanque(icones: Map<string, string>): void {
  banque = new Map([...icones].filter(([cle]) => !ECARTEES.includes(cle)));
}

/** L'icône en HTML (image de la banque, sinon dessin vectoriel). */
export function icone(cle: string, classe = 'ico'): string {
  const image = banque.get(cle);
  if (image) return `<img class="${classe}" src="${image}" alt="" draggable="false" />`;
  const d = TRACES[cle] ?? TRACES.etoile;
  return `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`;
}

const chemins = new Map<string, Path2D>();

/** Le tracé vectoriel d'une icône, pour le canvas (24 × 24). */
export function trace(cle: string): Path2D {
  const connu = chemins.get(cle);
  if (connu) return connu;
  const p = new Path2D(TRACES[cle] ?? TRACES.etoile);
  chemins.set(cle, p);
  return p;
}
