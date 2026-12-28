/* Le tri des fichiers publiés pour le jeu hors ligne, partagé par la construction (outils/pwa.ts) et le veilleur.
   La « coquille » (page, code, polices) est gardée d'un bloc à chaque version. Les images ont chacune leur
   empreinte : une mise à jour ne retélécharge que celles qui ont changé. */

/** Une image : son chemin, l'empreinte de son contenu, et 1 si une partie en solo peut en avoir besoin. */
export type ImagePubliee = readonly [chemin: string, empreinte: string, solo: 0 | 1];

export interface Inventaire {
  /** Change dès qu'un fichier de la coquille change. */
  empreinte: string;
  coquille: string[];
  images: ImagePubliee[];
}

export type Sorte = 'coquille' | 'solo' | 'autre' | 'ignore';

/** En solo, le joueur est toujours dans le coin 0 : les trois autres vues ne servent qu'aux invités du Wi-Fi. */
const VUE_SOLO = 'sprites/carte/vue-0/';

export function sorteDe(chemin: string): Sorte {
  if (chemin === 'index.html' || chemin.startsWith('assets/')) return 'coquille';
  if (!chemin.startsWith('sprites/') || chemin.startsWith('sprites/carte/icone/')) return 'ignore';
  if (chemin.startsWith('sprites/carte/vue-')) return chemin.startsWith(VUE_SOLO) ? 'solo' : 'autre';
  // des quartiers, le jeu n'affiche plus que les troupes et gardiens animés
  if (/^sprites\/quartiers\/.+\//.test(chemin) && !/^sprites\/quartiers\/[^/]+-anim\//.test(chemin))
    return 'ignore';
  return 'solo';
}

/** Chemin d'une adresse dans le jeu, sans paramètres ; null si elle est ailleurs. */
export function cheminDans(adresse: string, racine: string): string | null {
  const nue = adresse.split(/[?#]/)[0] ?? '';
  return nue.startsWith(racine) ? decodeURIComponent(nue.slice(racine.length)) : null;
}

/** Adresse sous laquelle une image est demandée et gardée : elle change avec son contenu. */
export const adresseGardee = (racine: string, chemin: string, empreinte: string): string =>
  `${racine}${chemin}?e=${empreinte}`;
