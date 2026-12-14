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
      c('Chaîne logistique', 'Production +25 %', { production: 0.25 }),
      c('Bons plans', 'Tous les coûts −20 %', { couts: 0.2 }),
    ],
  },
  {
    age: 2,
    domaine: 'Attaque',
    choix: [
      c('Échauffement', 'Recrues : dégâts +25 %', { recruesDegats: 0.25 }),
      c('Recrutement', '+1 recrue par avenue', { recruesEnPlus: 1 }),
    ],
  },
  {
    age: 2,
    domaine: 'Défense',
    choix: [
      c('Béton armé', 'Bâtiments : PV +30 %', { batimentsPv: 0.3 }),
      c('Projecteurs', 'Tours : portée +25 %', { toursPortee: 0.25 }),
    ],
  },
  {
    age: 3,
    domaine: 'Économie',
    choix: [
      c('Sponsor', '+3 argent/s', { argentFixe: 3 }),
      c('Recyclage', '+3 matériaux/s', { materiauxFixe: 3 }),
    ],
  },
  {
    age: 3,
    domaine: 'Attaque',
    choix: [
      c('Coaching', 'Recrues : PV +30 %', { recruesPv: 0.3 }),
      c('Baskets neuves', 'Recrues : vitesse +30 %', { recruesVitesse: 0.3 }),
    ],
  },
  {
    age: 3,
    domaine: 'Défense',
    choix: [
      c('Sono puissante', 'Tours : dégâts +35 %', { toursDegats: 0.35 }),
      c('Réparations', 'Bâtiments : +1 % PV/s', { reparation: 0.01 }),
    ],
  },
  {
    age: 4,
    domaine: 'Économie',
    choix: [
      c('Influence', 'Réputation ×2', { reputation: 1 }),
      c('Franchise', 'Production +40 %', { production: 0.4 }),
    ],
  },
  {
    age: 4,
    domaine: 'Attaque',
    choix: [
      c('Star du quartier', 'Héros : dégâts +30 %', { herosDegats: 0.3 }),
      c('Fanfare', 'Super-recrues sur toutes les avenues', { superPartout: 1 }),
    ],
  },
  {
    age: 4,
    domaine: 'Défense',
    choix: [
      c('Forteresse', 'QG : tire 2× plus vite', { qgCadence: 1 }),
      c('Hotline', 'Héros : réapparition 2× plus rapide', { reapparition: 0.5 }),
    ],
  },
];

/** Coût d'une recherche selon l'âge de sa paire (avant la remise du laboratoire). */
export const coutRecherche = (age: number): Stock => ({
  materiaux: 120 * age,
  argent: 140 * age,
  reputation: 0,
});

/** Coût pour passer à l'âge suivant (index = âge visé). */
export const COUTS_AGE: Record<number, Stock> = {
  2: { materiaux: 350, argent: 250, reputation: 0 },
  3: { materiaux: 700, argent: 600, reputation: 30 },
  4: { materiaux: 1300, argent: 1100, reputation: 90 },
};

/** Entraînement des recrues : achat sans limite, de plus en plus cher. */
export const ENTRAINEMENT = { gain: 0.08, base: 150, hausse: 1.3 };
export const coutEntrainement = (fait: number): Stock => {
  const v = Math.round(ENTRAINEMENT.base * ENTRAINEMENT.hausse ** fait);
  return { materiaux: Math.round(v * 0.5), argent: Math.round(v * 1.3), reputation: 0 };
};

export const NOMS_AGES = ['', 'Quartier', 'Ville', 'Métropole', 'Capitale'];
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
    t('attaque', 'degats', 'Cogneur', 'Dégâts +15 %', { herosDegats: 0.15 }),
    t('defense', 'pv', 'Costaud', 'PV +15 %', { herosPv: 0.15 }),
    t('equipe', 'caserne', 'Supporters', 'Recrues : PV +15 %', { recruesPv: 0.15 }),
  ],
  [
    t('attaque', 'vitesse', 'Rapide', 'Vitesse +15 %', { herosVitesse: 0.15 }),
    t('defense', 'soin', 'Récup', 'Régénère 1 % PV/s', { herosRegen: 0.01 }),
    t('equipe', 'tour', 'Tours gonflées', 'Tours : dégâts +20 %', { toursDegats: 0.2 }),
  ],
  [
    t('attaque', 'recharge', 'Concentré', 'Recharges −20 %', { herosRecharge: 0.2 }),
    t('defense', 'gants', 'Vampire', 'Soigne 15 % des dégâts', { herosVol: 0.15 }),
    t('equipe', 'caserne', 'Meneur', 'Recrues : dégâts +15 %', { recruesDegats: 0.15 }),
  ],
  [
    t('attaque', 'qg', 'Démolisseur', 'Dégâts aux bâtiments +40 %', { herosContreBatiments: 0.4 }),
    t('defense', 'horloge', 'Retour express', 'Réapparition −30 %', { reapparition: 0.3 }),
    t('equipe', 'ameliorer', 'Chantier rapide', 'Bâtiments : PV +20 %', { batimentsPv: 0.2 }),
  ],
  [
    t('attaque', 'etoile', 'Ultime chargé', 'Ultime : recharge −40 %', { ultimeRecharge: 0.4 }),
    t('defense', 'pv', 'Increvable', 'PV +30 %', { herosPv: 0.3 }),
    t('equipe', 'caserne', 'Bande de potes', '+1 recrue par avenue', { recruesEnPlus: 1 }),
  ],
];

export interface Objet {
  id: string;
  nom: string;
  texte: string;
  /** Prix en argent à la boutique du QG. */
  prix: number;
  bonus: Partial<Bonus>;
}

/** Objets du héros, dans l'ordre des images de la banque (quartiers/objets-boutique). */
export const OBJETS: readonly Objet[] = [
  { id: 'baskets', nom: 'Baskets', texte: 'Vitesse +20 %', prix: 300, bonus: { herosVitesse: 0.2 } },
  { id: 'gants', nom: 'Gants', texte: 'Dégâts +20 %', prix: 400, bonus: { herosDegats: 0.2 } },
  { id: 'casque', nom: 'Casque', texte: 'PV +20 %', prix: 350, bonus: { herosPv: 0.2 } },
  { id: 'montre', nom: 'Montre', texte: 'Recharges −15 %', prix: 400, bonus: { herosRecharge: 0.15 } },
  { id: 'gourde', nom: 'Gourde', texte: 'Régénère 1,5 % PV/s', prix: 300, bonus: { herosRegen: 0.015 } },
  {
    id: 'sono',
    nom: 'Sono portable',
    texte: 'Recrues : dégâts +15 %',
    prix: 450,
    bonus: { recruesDegats: 0.15 },
  },
  {
    id: 'megaphone',
    nom: 'Mégaphone',
    texte: 'Contre les bâtiments +40 %',
    prix: 400,
    bonus: { herosContreBatiments: 0.4 },
  },
  { id: 'banane', nom: 'Sac banane', texte: '+1,5 argent/s', prix: 350, bonus: { argentFixe: 1.5 } },
  {
    id: 'lunettes',
    nom: 'Lunettes de soleil',
    texte: 'Vol de vie 12 %',
    prix: 450,
    bonus: { herosVol: 0.12 },
  },
  {
    id: 'trottinette',
    nom: 'Trottinette',
    texte: 'Réapparition −30 %',
    prix: 300,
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
