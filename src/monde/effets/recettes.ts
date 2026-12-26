/* Les effets de chaque héros : ses couleurs, ses motifs, et pour chacune de ses quatre attaques les briques
   assemblées. Quatorze héros, cinquante-six effets différents. */
import { arcs, colonne, foudre, fumees, montee, pluie, tourbillon } from './briques-ciel';
import { fantomes, sillage, surgit, taillades } from './briques-elan';
import { choc, gerbe, marque, trace, type Brique, type Theme } from './palette';

export interface Recette {
  theme: Theme;
  /** Coup de base (ou impact du tir), capacité 1, capacité 2, ultime. */
  attaques: readonly [Brique[], Brique[], Brique[], Brique[]];
}

const theme = (
  forte: number,
  seconde: number,
  claire: number,
  motif: Theme['motif'],
  autre: Theme['autre'],
): Theme => ({ forte, seconde, claire, motif, autre });

/** Impact d'un tir : petite onde et éclats. */
const impact = [gerbe(7, 3.2), marque('onde', 0.35, 1.1)];
/** Coup au contact : une taillade et des étincelles. */
const contact = [taillades(1, 1.15), gerbe(6, 3, 'etincelle')];

export const RECETTES: Record<string, Recette> = {
  mat: {
    theme: theme(0x2fe6ff, 0xff7a1f, 0xd6fbff, 'etincelle', 'eclat'),
    attaques: [
      contact,
      [choc(), trace('fissures'), surgit('roc', 6), gerbe(16, 5)],
      [sillage(26), choc(), gerbe(18, 6, 'etincelle')],
      [
        trace('fissures', 4),
        surgit('pic', 12, 0.85, 1.5),
        choc(),
        choc(0.22),
        arcs(8),
        colonne(1, 12),
        gerbe(30, 7),
      ],
    ],
  },
  bubu: {
    theme: theme(0xff5a1f, 0x7a1408, 0xffd27a, 'flamme', 'etincelle'),
    attaques: [
      [taillades(1, 1.25), gerbe(8, 3.4)],
      [sillage(20), fantomes('taureau', 1, 1.5), choc(), fumees(6)],
      [trace('brulure', 4), marque('ondes', 0.8), gerbe(38, 6.5), fumees(9)],
      [
        trace('fissures', 5),
        fantomes('titan', 1, 2.6),
        surgit('roc', 9),
        choc(),
        colonne(5, 8),
        gerbe(40, 7),
        fumees(12),
      ],
    ],
  },
  roulie: {
    theme: theme(0xa56bff, 0x4b2fb8, 0xf0e0ff, 'carte', 'etoile'),
    attaques: [
      impact,
      [marque('runes', 1.3), pluie(12, 1.1), montee(10, 'autre')],
      [marque('ondes', 1.2), tourbillon(20, 'autre'), montee(12, 'note')],
      [
        marque('runes', 2),
        marque('etoile', 1.6, 0.8),
        colonne(1, 14),
        pluie(18, 0.9, 'autre'),
        tourbillon(26),
        choc(0.3),
      ],
    ],
  },
  lolo: {
    theme: theme(0xffb52e, 0xc02a5a, 0xfff2c2, 'goutte', 'etincelle'),
    attaques: [
      impact,
      [tourbillon(28), marque('anneau', 0.7), gerbe(10, 4, 'autre')],
      [sillage(26), gerbe(12, 5, 'autre')],
      [choc(), marque('ondes', 1.2), colonne(7, 7), gerbe(42, 8), choc(0.3)],
    ],
  },
  jbg: {
    theme: theme(0xffc83a, 0x2f5fb8, 0xfff4cf, 'piece', 'etoile'),
    attaques: [
      impact,
      [marque('runes', 1), colonne(1, 10), choc(0.12), trace('fissures'), gerbe(14, 5)],
      [marque('anneau', 1.2), montee(18), montee(12, 'croix'), colonne(1, 5)],
      [marque('runes', 2), pluie(26, 0.8), marque('etoile', 1.4, 0.7), choc(0.3), gerbe(24, 6)],
    ],
  },
  jbm: {
    theme: theme(0x3fb4ff, 0x1a5a9c, 0xe4f8ff, 'goutte', 'trait'),
    attaques: [
      contact,
      [sillage(30), gerbe(14, 5)],
      [pluie(24, 0.55), marque('ondes', 1.4), foudre(4)],
      [gerbe(16, 6), marque('ondes', 0.6, 1.4)],
    ],
  },
  'mar-1': {
    theme: theme(0x7fe4ff, 0x2f7fd0, 0xffffff, 'flocon', 'eclat'),
    attaques: [
      [gerbe(6, 3, 'autre'), marque('givre', 0.7, 1.2)],
      [sillage(24), surgit('pic', 5, 0.9, 0.8), choc()],
      [marque('givre', 3.2), surgit('pic', 9, 0.9, 0.9), montee(20), gerbe(10, 4, 'autre')],
      [marque('givre', 1.6, 1.5), gerbe(16, 6, 'autre'), surgit('pic', 4, 0.8, 0.8)],
    ],
  },
  roro: {
    theme: theme(0x2fe0c8, 0x1577b8, 0xe6fffa, 'goutte', 'lueur'),
    attaques: [
      impact,
      [choc(), gerbe(24, 7), colonne(1, 6), trace('fissures', 2)],
      [gerbe(12, 5), marque('ondes', 0.6, 1.3)],
      [marque('ondes', 1.8), tourbillon(36), colonne(9, 7), gerbe(34, 8), choc(0.35)],
    ],
  },
  roulian: {
    theme: theme(0xffa53a, 0x4f8a3a, 0xfff0cc, 'feuille', 'note'),
    attaques: [
      [gerbe(8, 3.2), marque('onde', 0.35)],
      [marque('ondes', 1.6), montee(16, 'autre'), marque('ondes', 1.2, 0.7, 0.3)],
      [marque('lotus', 1.6), tourbillon(18), montee(16, 'croix')],
      [tourbillon(16), gerbe(12, 5)],
    ],
  },
  soso: {
    theme: theme(0xff5a7a, 0xffb84a, 0xffe6ec, 'plume', 'etoile'),
    attaques: [
      [taillades(2, 0.8), gerbe(5, 3)],
      [sillage(24), taillades(4), gerbe(10, 5)],
      [pluie(20, 0.9), marque('etoile', 1), choc(0.35)],
      [taillades(5), marque('etoile', 0.8, 1.4), gerbe(12, 5, 'autre')],
    ],
  },
  tom: {
    theme: theme(0xff3f9f, 0x5f4bff, 0xffd8f0, 'note', 'etincelle'),
    attaques: [
      impact,
      [marque('ondes', 1.1), choc(), gerbe(18, 5), arcs(6)],
      [choc(), surgit('roc', 7), trace('fissures'), taillades(3)],
      [marque('piste', 1.8), colonne(10, 9), choc(), choc(0.25), choc(0.5), gerbe(30, 7), foudre(4)],
    ],
  },
  clem: {
    theme: theme(0x8dff5a, 0x2f7a3a, 0xf0ffd8, 'feuille', 'etincelle'),
    attaques: [
      contact,
      [sillage(24), fantomes('rodeur', 1, 1.5), gerbe(8, 4)],
      [fantomes('rodeur', 4, 1.35), taillades(4), choc()],
      [
        marque('lotus', 2),
        surgit('pic', 10, 0.8, 1.2),
        tourbillon(34),
        colonne(1, 10),
        fantomes('rodeur', 6, 1.4),
      ],
    ],
  },
  elo: {
    theme: theme(0xff4fd8, 0x3f7bff, 0xffffff, 'etoile', 'etincelle'),
    attaques: [
      contact,
      [marque('piste', 1.6), tourbillon(26), marque('anneau', 1)],
      [marque('etoile', 1.1), arcs(9), colonne(1, 7), gerbe(18, 6, 'autre')],
      [marque('piste', 2.2), colonne(12, 10), foudre(6), tourbillon(30), choc(0.3), gerbe(24, 7)],
    ],
  },
  indianne: {
    theme: theme(0xff8ac8, 0xffc25a, 0xfff0f8, 'petale', 'lueur'),
    attaques: [
      [gerbe(8, 2.8), marque('lotus', 0.5, 1.3)],
      [marque('lotus', 1.8), marque('runes', 1.4, 0.7), tourbillon(24)],
      [marque('lotus', 1.8), montee(24), montee(10, 'croix'), colonne(1, 6)],
      [
        marque('lotus', 2.6),
        marque('lotus', 2, 0.6, 0.3),
        colonne(1, 14),
        tourbillon(34),
        montee(26, 'croix'),
        pluie(14, 0.7),
      ],
    ],
  },
};

export const recetteDe = (perso: string): Recette => RECETTES[perso] ?? (RECETTES.mat as Recette);
