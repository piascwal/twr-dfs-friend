/* Ce qui fait diverger les stratégies : les âges du quartier, les recherches (deux choix exclusifs par
   paire), les talents du héros (un choix sur deux par palier) et les objets trouvés dans les colis. */
import type { Stock } from '../simulation/types';

/** Bonus cumulables, tous exprimés en part (0,2 = +20 %) sauf mention. */
export interface Bonus {
  production: number;
  couts: number;
  argentFixe: number;
  materiauxFixe: number;
  reputation: number;
  recruesDegats: number;
  recruesPv: number;
  recruesVitesse: number;
  /** Recrues en plus par avenue (nombre). */
  recruesEnPlus: number;
  toursDegats: number;
  toursPortee: number;
  batimentsPv: number;
  /** Réparation des bâtiments par seconde (part des PV). */
  reparation: number;
  primeTours: number;
  superPartout: number;
  qgCadence: number;
  herosDegats: number;
  herosPv: number;
  herosVitesse: number;
  herosRegen: number;
  herosRecharge: number;
  herosVol: number;
  herosContreBatiments: number;
  reapparition: number;
  ultimeRecharge: number;
}

export const BONUS_NUL: Bonus = {
  production: 0,
  couts: 0,
  argentFixe: 0,
  materiauxFixe: 0,
  reputation: 0,
  recruesDegats: 0,
  recruesPv: 0,
  recruesVitesse: 0,
  recruesEnPlus: 0,
  toursDegats: 0,
  toursPortee: 0,
  batimentsPv: 0,
  reparation: 0,
  primeTours: 0,
  superPartout: 0,
  qgCadence: 0,
  herosDegats: 0,
  herosPv: 0,
  herosVitesse: 0,
  herosRegen: 0,
  herosRecharge: 0,
  herosVol: 0,
  herosContreBatiments: 0,
  reapparition: 0,
  ultimeRecharge: 0,
};

export interface Choix {
  nom: string;
  texte: string;
  bonus: Partial<Bonus>;
}

export interface Paire {
  /** Âge à partir duquel la paire est proposée. */
  age: number;
  domaine: 'Économie' | 'Attaque' | 'Défense';
  choix: [Choix, Choix];
}

const c = (nom: string, texte: string, bonus: Partial<Bonus>): Choix => ({ nom, texte, bonus });

export const RECHERCHES: readonly Paire[] = [
  {
    age: 2,
    domaine: 'Économie',
    choix: [
      c('Carrières royales', 'Production +25 %', { production: 0.25 }),
      c('Maîtres bâtisseurs', 'Tous les coûts −20 %', { couts: 0.2 }),
    ],
  },
  {
    age: 2,
    domaine: 'Attaque',
    choix: [
      c('Lames affûtées', 'Gardes : dégâts +25 %', { recruesDegats: 0.25 }),
      c('Levée en masse', '+1 garde par avenue', { recruesEnPlus: 1 }),
    ],
  },
  {
    age: 2,
    domaine: 'Défense',
    choix: [
      c('Murs runiques', 'Bâtiments : PV +30 %', { batimentsPv: 0.3 }),
      c('Œil de faucon', 'Tours : portée +25 %', { toursPortee: 0.25 }),
    ],
  },
  {
    age: 3,
    domaine: 'Économie',
    choix: [
      c('Mines d’or', '+3 or/s', { argentFixe: 3 }),
      c('Tailleurs de pierre', '+3 pierre/s', { materiauxFixe: 3 }),
    ],
  },
  {
    age: 3,
    domaine: 'Attaque',
    choix: [
      c('Armures lourdes', 'Gardes : PV +30 %', { recruesPv: 0.3 }),
      c('Marche forcée', 'Gardes : vitesse +30 %', { recruesVitesse: 0.3 }),
    ],
  },
  {
    age: 3,
    domaine: 'Défense',
    choix: [
      c('Cristaux instables', 'Tours : dégâts +35 %', { toursDegats: 0.35 }),
      c('Réparations', 'Bâtiments : +1 % PV/s', { reparation: 0.01 }),
    ],
  },
  {
    age: 4,
    domaine: 'Économie',
    choix: [
      c('Renommée', 'Gloire ×2', { reputation: 1 }),
      c('Âge d’or', 'Production +40 %', { production: 0.4 }),
    ],
  },
  {
    age: 4,
    domaine: 'Attaque',
    choix: [
      c('Héros de légende', 'Héros : dégâts +30 %', { herosDegats: 0.3 }),
      c('Colosses', 'Un colosse par vague sur chaque avenue', { superPartout: 1 }),
    ],
  },
  {
    age: 4,
    domaine: 'Défense',
    choix: [
      c('Forteresse', 'Citadelle : tire 2× plus vite', { qgCadence: 1 }),
      c('Appel des ancêtres', 'Héros : réapparition 2× plus rapide', { reapparition: 0.5 }),
    ],
  },
];

/** Coût d'une recherche selon l'âge de sa paire (avant la remise du laboratoire). */
export const coutRecherche = (age: number): Stock => ({
  materiaux: 120 * age,
  argent: 140 * age,
  reputation: 0,
});

/** Entraînement des recrues : achat sans limite, de plus en plus cher. */
export const ENTRAINEMENT = { gain: 0.08, base: 150, hausse: 1.3 };
export const coutEntrainement = (fait: number): Stock => {
  const v = Math.round(ENTRAINEMENT.base * ENTRAINEMENT.hausse ** fait);
  return { materiaux: Math.round(v * 0.5), argent: Math.round(v * 1.3), reputation: 0 };
};

export const NOMS_AGES = ['', 'Avant-poste', 'Bastion', 'Forteresse', 'Légende'];
export const AGE_MAX = 4;

/** Paliers de talents du héros : au niveau 2, 4, 6, 8 et 10, un choix parmi trois. */
export const PALIERS_TALENTS = [2, 4, 6, 8, 10];

/** Famille d'un talent : sa couleur et son icône sur la carte. */
export type FamilleTalent = 'attaque' | 'defense' | 'equipe';

export interface Talent extends Choix {
  famille: FamilleTalent;
  icone: string;
}

const t = (
  famille: FamilleTalent,
  icone: string,
  nom: string,
  texte: string,
  bonus: Partial<Bonus>,
): Talent => ({
  ...c(nom, texte, bonus),
  famille,
  icone,
});

/** Nombre de cartes proposées à chaque palier. */
export const CHOIX_PAR_PALIER = 3;

export const TALENTS: readonly [Talent, Talent, Talent][] = [
  [
    t('attaque', 'talent-force', 'Force brute', 'Dégâts +15 %', { herosDegats: 0.15 }),
    t('defense', 'talent-colossal', 'Colossal', 'PV +15 %', { herosPv: 0.15 }),
    t('equipe', 'talent-banniere', 'Bannière', 'Gardes : PV +15 %', { recruesPv: 0.15 }),
  ],
  [
    t('attaque', 'talent-foulee', 'Foulée du vent', 'Vitesse +15 %', { herosVitesse: 0.15 }),
    t('defense', 'talent-souffle', 'Second souffle', 'Régénère 1 % PV/s', { herosRegen: 0.01 }),
    t('equipe', 'talent-fleches', 'Tours enflammées', 'Tours : dégâts +20 %', { toursDegats: 0.2 }),
  ],
  [
    t('attaque', 'talent-esprit', 'Esprit clair', 'Recharges −20 %', { herosRecharge: 0.2 }),
    t('defense', 'talent-soif', 'Soif de vie', 'Soigne 15 % des dégâts', { herosVol: 0.15 }),
    t('equipe', 'talent-meneur', 'Meneur', 'Gardes : dégâts +15 %', { recruesDegats: 0.15 }),
  ],
  [
    t('attaque', 'talent-demolisseur', 'Démolisseur', 'Dégâts aux bâtiments +40 %', {
      herosContreBatiments: 0.4,
    }),
    t('defense', 'talent-phenix', 'Phénix', 'Réapparition −30 %', { reapparition: 0.3 }),
    t('equipe', 'talent-remparts', 'Remparts', 'Bâtiments : PV +20 %', { batimentsPv: 0.2 }),
  ],
  [
    t('attaque', 'talent-puissance', 'Puissance absolue', 'Ultime : recharge −40 %', { ultimeRecharge: 0.4 }),
    t('defense', 'talent-immortel', 'Immortel', 'PV +30 %', { herosPv: 0.3 }),
    t('equipe', 'talent-freres', 'Frères d’armes', '+1 garde par avenue', { recruesEnPlus: 1 }),
  ],
];

export interface Objet {
  id: string;
  nom: string;
  texte: string;
  /** Prix en réputation à la boutique du QG (on la gagne en combattant). */
  prix: number;
  bonus: Partial<Bonus>;
}

/** Objets du héros, vendus à la boutique de la citadelle. */
export const OBJETS: readonly Objet[] = [
  { id: 'baskets', nom: 'Bottes ailées', texte: 'Vitesse +20 %', prix: 50, bonus: { herosVitesse: 0.2 } },
  { id: 'gants', nom: 'Gantelets', texte: 'Dégâts +20 %', prix: 65, bonus: { herosDegats: 0.2 } },
  { id: 'casque', nom: 'Heaume', texte: 'PV +20 %', prix: 60, bonus: { herosPv: 0.2 } },
  {
    id: 'montre',
    nom: 'Sablier runique',
    texte: 'Recharges −15 %',
    prix: 65,
    bonus: { herosRecharge: 0.15 },
  },
  {
    id: 'gourde',
    nom: 'Élixir de vie',
    texte: 'Régénère 1,5 % PV/s',
    prix: 50,
    bonus: { herosRegen: 0.015 },
  },
  {
    id: 'sono',
    nom: 'Cor de guerre',
    texte: 'Gardes : dégâts +15 %',
    prix: 75,
    bonus: { recruesDegats: 0.15 },
  },
  {
    id: 'megaphone',
    nom: 'Marteau briseur',
    texte: 'Contre les bâtiments +40 %',
    prix: 65,
    bonus: { herosContreBatiments: 0.4 },
  },
  { id: 'banane', nom: 'Bourse sans fond', texte: '+1,5 or/s', prix: 60, bonus: { argentFixe: 1.5 } },
  {
    id: 'lunettes',
    nom: 'Crocs du titan',
    texte: 'Vol de vie 12 %',
    prix: 75,
    bonus: { herosVol: 0.12 },
  },
  {
    id: 'trottinette',
    nom: 'Plume de phénix',
    texte: 'Réapparition −30 %',
    prix: 50,
    bonus: { reapparition: 0.3 },
  },
];
export const OBJETS_MAX = 3;

export const objetParId = (id: string): Objet | undefined => OBJETS.find((o) => o.id === id);

/** Additionne des bonus. */
export function cumule(liste: readonly Partial<Bonus>[]): Bonus {
  const total: Bonus = { ...BONUS_NUL };
  for (const b of liste)
    for (const [cle, valeur] of Object.entries(b) as [keyof Bonus, number][]) total[cle] += valeur;
  return total;
}
