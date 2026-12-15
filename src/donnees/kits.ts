/* Les kits des héros, tirés du thème de chacun : sa famille (mêlée, distance, soutien), son attaque de base,
   ses deux capacités et son ultime (niveau 6). Leurs effets sont sur la planche `<perso>-attaques` de la
   banque, une ligne par attaque dans cet ordre : base, capacité 1, capacité 2, ultime. */
import { ruee, soin, tir, zone, type Capacite } from './capacites';

/** Mêlée : solide, frappe au contact. Distance : tire de loin, fragile. Soutien : soigne et ralentit. */
export type Famille = 'melee' | 'distance' | 'soutien';

export interface Kit {
  id: string;
  /** Ce qu'est le héros, en deux ou trois mots. */
  style: string;
  famille: Famille;
  /** Nom de l'attaque de base (un coup en mêlée, un tir sinon). */
  base: string;
  capacites: [Capacite, Capacite];
  ultime: Capacite;
}

export const KITS: readonly Kit[] = [
  {
    id: 'mat',
    style: 'Rider du festival',
    famille: 'melee',
    base: 'Coup de planche',
    capacites: [
      zone('Ollie écrasant', 'onde', 7, 90, 3.5, { etourdit: 0.5 }),
      ruee('Grind éclair', 'ruee', 9, 110, 10, { etourdit: 0.8 }),
    ],
    ultime: zone('Méga rampe', 'impact', 45, 260, 5, { etourdit: 1.5 }),
  },
  {
    id: 'bubu',
    style: 'Taureau de Tarascon',
    famille: 'melee',
    base: 'Coup de corne',
    capacites: [
      ruee('Charge du taureau', 'ruee', 9, 110, 10, { etourdit: 1 }),
      zone('Souffle de la Tarasque', 'flamme', 8, 100, 4.5, { ralentit: 2 }),
    ],
    ultime: zone('Réveil de la Tarasque', 'onde', 50, 280, 6, { etourdit: 1.5 }),
  },
  {
    id: 'roulie',
    style: 'Voyante des oracles',
    famille: 'distance',
    base: 'Carte oracle',
    capacites: [
      zone('Tirage du destin', 'etoile', 10, 70, 4.5, { etourdit: 1.2 }),
      zone('Accord magique', 'onde', 9, 60, 6, { ralentit: 3 }),
    ],
    ultime: zone('Pleine lune', 'etoile', 50, 220, 7, { ralentit: 3, etourdit: 1 }),
  },
  {
    id: 'lolo',
    style: 'Fêtard du Lez',
    famille: 'distance',
    base: 'Bouchon tiré',
    capacites: [
      zone('Pas de salsa', 'tourbillon', 8, 80, 4, { ralentit: 2 }),
      ruee('Sprint du Lez', 'ruee', 9, 70, 11, { etourdit: 0.5 }),
    ],
    ultime: zone('Tournée générale', 'onde', 50, 240, 6.5, { etourdit: 1 }),
  },
  {
    id: 'jbg',
    style: 'Expert-comptable',
    famille: 'soutien',
    base: 'Agrafe lancée',
    capacites: [
      zone('Contrôle fiscal', 'impact', 10, 80, 4, { etourdit: 1.2 }),
      soin('Bilan équilibré', 'bouclier', 12, 180),
    ],
    ultime: zone("Clôture de l'exercice", 'etoile', 50, 240, 6.5, { ralentit: 3 }),
  },
  {
    id: 'jbm',
    style: 'Cycliste breton',
    famille: 'melee',
    base: 'Coup de pompe',
    capacites: [
      ruee('Échappée', 'ruee', 7, 80, 12, { etourdit: 0.4 }),
      zone('Grain breton', 'onde', 9, 50, 5.5, { ralentit: 3 }),
    ],
    ultime: tir('Grande marée', 'onde', 45, 260, 20, { perforant: true, rayon: 2.5 }),
  },
  {
    id: 'mar-1',
    style: 'Hockeyeur',
    famille: 'distance',
    base: 'Palet frappé',
    capacites: [
      ruee('Mise en échec', 'ruee', 9, 90, 8, { etourdit: 1 }),
      zone('Patinoire', 'flocon', 10, 40, 6, { ralentit: 4 }),
    ],
    ultime: tir('Lancer frappé', 'palet', 40, 320, 24, { perforant: true, rayon: 1.6 }),
  },
  {
    id: 'roro',
    style: 'Joueur de padel',
    famille: 'distance',
    base: 'Balle tendue',
    capacites: [
      zone('Smash', 'impact', 9, 100, 4, { etourdit: 0.5 }),
      tir('Vague de paddle', 'onde', 8, 90, 16, { perforant: true, rayon: 1.6 }),
    ],
    ultime: zone('Tsunami de plage', 'onde', 50, 240, 7, { ralentit: 3 }),
  },
  {
    id: 'roulian',
    style: "Amoureux de l'Estérel",
    famille: 'soutien',
    base: 'Pomme de pin',
    capacites: [
      zone('Chant des cigales', 'onde', 9, 50, 6, { ralentit: 3 }),
      soin("Sieste à l'ombre", 'soin', 14, 250),
    ],
    ultime: tir('Coup de mistral', 'tourbillon', 45, 260, 24, { perforant: true, rayon: 2.5 }),
  },
  {
    id: 'soso',
    style: 'Reine du shopping',
    famille: 'distance',
    base: 'Cintre boomerang',
    capacites: [
      ruee('Valise roulante', 'ruee', 8, 80, 11, { etourdit: 0.6 }),
      zone('Pluie de sacs', 'impact', 9, 90, 4.5),
    ],
    ultime: tir('Tour du monde', 'etoile', 45, 280, 26, { perforant: true, rayon: 2 }),
  },
  {
    id: 'tom',
    style: 'Fêtard des festivals',
    famille: 'distance',
    base: 'Gobelet lancé',
    capacites: [
      zone('Drop de basses', 'onde', 8, 80, 5),
      zone('Pogo', 'impact', 9, 90, 3.5, { etourdit: 0.8 }),
    ],
    ultime: zone('Main stage', 'flamme', 50, 260, 6.5, { etourdit: 1 }),
  },
  {
    id: 'clem',
    style: 'Randonneuse et ses chiens',
    famille: 'melee',
    base: 'Morsure du chien',
    capacites: [
      ruee('Va chercher !', 'ruee', 7, 90, 10),
      zone('La meute', 'impact', 10, 70, 4, { etourdit: 1.2 }),
    ],
    ultime: zone('Appel de la forêt', 'etoile', 50, 200, 7, { etourdit: 2 }),
  },
  {
    id: 'elo',
    style: 'Reine du dance floor',
    famille: 'melee',
    base: 'Coup de talon',
    capacites: [
      zone('Dance floor', 'tourbillon', 8, 50, 6, { ralentit: 3 }),
      zone('Boule à facettes', 'etoile', 10, 70, 4.5, { etourdit: 1 }),
    ],
    ultime: zone('Nuit de folie', 'rayon', 50, 230, 7, { etourdit: 1 }),
  },
  {
    id: 'indianne',
    style: 'Yogi sereine',
    famille: 'soutien',
    base: 'Orbe de lotus',
    capacites: [
      zone('Mandala', 'tourbillon', 9, 50, 6, { ralentit: 3 }),
      soin('Souffle serein', 'soin', 14, 220),
    ],
    ultime: soin('Lotus géant', 'soin', 50, 420, 9),
  },
];
