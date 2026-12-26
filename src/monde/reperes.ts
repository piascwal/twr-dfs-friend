/* Les repères au sol : anneau sous chaque héros, cible désignée, destination, zone d'une capacité tenue,
   emplacement ou bâtiment choisi, antenne en cours de capture. Redessinés à chaque image. */
import { BATIMENTS, RAYON_TAILLE } from '../donnees/batiments';
import { COULEURS } from '../donnees/equipes';
import { NEUTRES, TOURS } from '../donnees/reglages';
import { capaciteDe, visee } from '../simulation/capacites';
import { positionsEmplacements } from '../simulation/carte';
import type { Etat, Heros, Siege, Vec } from '../simulation/types';
import type { Effets } from './effets/palette';

const ROUGE = 0xff4b3a;
const GRIS = 0xaab2c4;
const VERT = 0x9dffb0;
export const teinte = (siege: Siege): number => parseInt(COULEURS[siege].slice(1), 16);

export interface Selection {
  emplacement: number | null;
  batiment: number | null;
}

export class Reperes {
  /** Capacité tenue par le joueur, dont on montre la zone. */
  apercu: 0 | 1 | 2 | null = null;
  readonly selection: Selection = { emplacement: null, batiment: null };

  constructor(
    private readonly effets: Effets,
    private readonly siege: Siege,
  ) {}

  tour(
    etat: Etat,
    moi: Heros | undefined,
    cible: Vec | undefined,
    temps: number,
    place: (h: Heros) => Vec | null,
  ): void {
    const m = this.effets.marques;
    for (const h of etat.heros) {
      const p = h.reapparition > 0 ? null : place(h);
      if (p)
        m.montre({
          forme: 'anneau',
          ...p,
          rayon: h === moi ? 1 : 0.9,
          couleur: teinte(h.siege),
          coeur: teinte(h.siege),
          duree: 1,
          opacite: h === moi ? 0.95 : 0.7,
        });
    }
    if (cible)
      m.montre({
        forme: 'anneau',
        ...cible,
        rayon: 1.5 + Math.sin(temps * 6) * 0.1,
        couleur: ROUGE,
        duree: 1,
      });
    const bout = moi?.chemin.at(-1);
    if (bout && !cible)
      m.montre({
        forme: 'anneau',
        ...bout,
        rayon: 0.45 + Math.sin(temps * 8) * 0.06,
        couleur: teinte(this.siege),
        duree: 1,
        opacite: 0.6,
      });
    for (const a of etat.antennes)
      if (a.preneur !== null && a.capture > 0)
        m.montre({
          forme: 'anneau',
          ...a.pos,
          rayon: NEUTRES.rayonAntenne * a.capture,
          couleur: teinte(a.preneur),
          duree: 1,
        });
    this.choisi(etat);
    if (moi && moi.reapparition <= 0 && this.apercu !== null)
      this.zone(etat, moi, place(moi) ?? moi.pos, this.apercu);
  }

  private choisi(etat: Etat): void {
    const { emplacement, batiment } = this.selection;
    const e = emplacement === null ? undefined : positionsEmplacements(this.siege)[emplacement];
    const b = batiment === null ? undefined : etat.batiments.find((x) => x.id === batiment);
    const p = b?.pos ?? e;
    if (!p) return;
    const r = b ? (b.type === 'tour' ? TOURS.rayon : RAYON_TAILLE[BATIMENTS[b.type].taille]) : 1.8;
    this.effets.marques.montre({
      forme: 'runes',
      ...p,
      rayon: r * 1.55,
      couleur: VERT,
      coeur: 0xffffff,
      duree: 1,
      opacite: 0.8,
    });
  }

  /** Zone au sol de la capacité tenue : cercle autour du héros, ou couloir vers l'ennemi visé. */
  private zone(etat: Etat, h: Heros, p: Vec, numero: 0 | 1 | 2): void {
    const c = capaciteDe(h, numero);
    const m = this.effets.marques;
    const couleur = h.recharges[numero] > 0 ? GRIS : teinte(this.siege);
    if (c.genre === 'zone' || c.genre === 'soin')
      return m.montre({ forme: 'anneau', ...p, rayon: c.rayon, couleur, coeur: 0xffffff, duree: 1 });
    const portee = c.genre === 'projectile' ? c.portee : c.distance;
    const d = visee(etat, h, portee);
    const n = Math.hypot(d.x, d.y) || 1;
    const vers = (k: number): Vec => ({ x: p.x + (d.x / n) * portee * k, y: p.y + (d.y / n) * portee * k });
    const angle = Math.atan2(d.x, d.y);
    m.montre({
      forme: 'couloir',
      ...vers(0.5),
      rayon: Math.max(0.7, c.rayon),
      longueur: portee,
      angle,
      couleur,
      coeur: 0xffffff,
      duree: 1,
    });
    if (c.genre === 'ruee') m.montre({ forme: 'anneau', ...vers(1), rayon: c.rayon, couleur, duree: 1 });
  }
}
