/* Fait le lien entre les éclats de la simulation et les effets : chaque nouvel éclat joue sa recette une
   seule fois, aux couleurs du héros qui l'a déclenché. */
import type { Eclat, Etat, Vec } from '../../simulation/types';
import type { Brume } from '../brume';
import { colonne, fumees, montee } from './briques-ciel';
import { sillage, surgit } from './briques-elan';
import { choc, gerbe, marque, trace, type Brique, type Effets, type Theme } from './palette';
import { recetteDe } from './recettes';

const cle = (e: Eclat): string =>
  `${e.genre}/${e.attaque ? `${e.attaque.heros}${e.attaque.ligne}${e.attaque.de}` : ''}/${e.suit ?? `${e.pos.x.toFixed(2)},${e.pos.y.toFixed(2)}`}/${e.dureeMax}`;

const ORDINAIRES: Record<Eclat['genre'], readonly Brique[]> = {
  impact: [gerbe(6, 3, 'etincelle'), marque('onde', 0.3, 1.1)],
  explosion: [choc(), gerbe(20, 6), trace('brulure', 3)],
  soin: [montee(16, 'croix'), marque('anneau', 1)],
  niveau: [
    colonne(1, 13),
    marque('etoile', 1.5, 1.3),
    marque('ondes', 1.2),
    montee(26, 'etoile'),
    gerbe(16, 5, 'etincelle'),
  ],
  onde: [marque('onde', 0.6), gerbe(10, 4)],
  poussiere: [fumees(3, 0x9a8a74)],
  chantier: [fumees(7, 0xa89880), gerbe(14, 4, 'etincelle'), marque('onde', 0.6), colonne(1, 6)],
  effondrement: [
    choc(),
    choc(0.25),
    fumees(14, 0x5a5048),
    surgit('roc', 6, 0.7, 0.9),
    trace('brulure', 6),
    gerbe(26, 7, 'flamme'),
  ],
  ko: [gerbe(12, 4), marque('onde', 0.5), montee(8, 'lueur')],
  thunes: [gerbe(7, 3, 'piece', 1.2)],
  apparition: [colonne(1, 9), marque('runes', 1), montee(12, 'lueur')],
  mascotte: [colonne(5, 14), choc(), marque('runes', 2.4), gerbe(30, 8)],
  souffle: [sillage(34), choc(0.1), gerbe(24, 5, 'flamme'), trace('brulure', 2.5)],
  plante: [marque('ondes', 0.8), montee(14, 'feuille'), gerbe(8, 3, 'petale')],
};
/** Secousse de la caméra selon l'éclat, en mètres. */
const SECOUSSES: Partial<Record<Eclat['genre'], number>> = {
  explosion: 0.3,
  souffle: 0.2,
  effondrement: 0.55,
  mascotte: 0.5,
};

const theme = (couleur: string): Theme => {
  const c = couleur.startsWith('#') ? parseInt(couleur.slice(1, 7), 16) : 0xffd27a;
  return { forte: c, seconde: c, claire: 0xffffff, motif: 'etincelle', autre: 'eclat' };
};

export class Eclats {
  private connus = new Set<string>();

  /** Joue les nouveaux éclats ; renvoie la secousse la plus forte (près de `centre`). */
  tour(etat: Etat, brume: Brume, effets: Effets, centre: Vec): number {
    const presents = new Set<string>();
    let secousse = 0;
    for (const e of etat.eclats) {
      const k = cle(e);
      presents.add(k);
      if (this.connus.has(k) || !brume.estVisible(e.pos)) continue;
      this.joue(e, etat, effets);
      if (Math.hypot(e.pos.x - centre.x, e.pos.y - centre.y) > 26) continue;
      secousse = Math.max(secousse, e.attaque?.ligne === 3 ? 0.55 : (SECOUSSES[e.genre] ?? 0));
    }
    this.connus = presents;
    return secousse;
  }

  private joue(e: Eclat, etat: Etat, effets: Effets): void {
    const suivi = e.suit === undefined ? undefined : etat.heros.find((h) => h.id === e.suit);
    const pos = { ...(suivi?.pos ?? e.pos) };
    if (!e.attaque) {
      for (const b of ORDINAIRES[e.genre])
        b(effets, { pos, rayon: Math.max(1, e.rayon), depart: e.depart ?? pos, theme: theme(e.couleur) });
      return;
    }
    const r = recetteDe(e.attaque.heros);
    const lanceur = etat.heros.find((h) => h.perso === e.attaque?.heros);
    const depart = e.depart ?? lanceur?.pos ?? pos;
    for (const b of r.attaques[e.attaque.ligne] ?? r.attaques[0])
      b(effets, { pos, rayon: Math.max(1, e.rayon), depart, theme: r.theme });
  }
}
