/* Le décor vivant de la partie : bâtiments qui sortent de terre, s'effondrent et clignotent quand on les
   frappe, emplacements libres, tanières, obélisques, coffres, plantes et autels. */
import { AGE_MAX } from '../donnees/progression';
import { CAMPS_SORTES } from '../donnees/creatures';
import { cabaneCamp, positionsEmplacements } from '../simulation/carte';
import { batimentSur } from '../simulation/etat';
import { SCENES_MASCOTTE } from '../simulation/lieux';
import { maisonsDe } from '../simulation/village';
import type { Batiment, Etat, Joueur, Siege, Vec } from '../simulation/types';
import type { Brume } from './brume';
import type { Vignettes } from './peint/vignettes';
import type { Coup } from './personnages/troupe';
import { hauteurSol } from './relief';
import { maisonDe, toitDe, vignetteDe } from './vignettes';

/** Secondes pour qu'un bâtiment neuf sorte de terre, et durée de l'éclair d'un coup. */
const CHANTIER = 0.9;
const ECLAIR = 0.12;
/** Écart entre deux maisons quand le village passe à un nouvel âge, et hauteur d'une maison. */
const VAGUE_MAISONS = 0.14;
const TOIT_MAISON = 4;
/** Taille d'une tour avancée à côté de celle qui garde la base. */
const TOUR_AVANCEE = 0.8;
const MEME_PLACE = 1.2;

interface Suivi {
  b: Batiment;
  depuis: number;
  niveau: number;
  pv: number;
  touche: number;
}

const PLANTES = { soin: 'floraison', phare: 'phare', petard: 'epineux' } as const;

export class Base {
  readonly coups: Coup[] = [];
  private readonly suivis = new Map<number, Suivi>();
  private readonly villages = new Map<Siege, { age: number; depuis: number }>();
  private ruines: Batiment[] = [];

  constructor(private readonly vignettes: Vignettes) {}

  tour(etat: Etat, siege: Siege, brume: Brume, temps: number): void {
    const f = this.vignettes;
    this.coups.length = 0;
    f.commence();
    for (const b of etat.batiments) this.batiment(b, siege, brume, temps);
    for (const j of etat.joueurs) this.village(j, siege, brume, temps);
    this.tombes(etat, brume);
    this.emplacements(etat, brume);
    this.lieux(etat, brume);
    f.finit();
  }

  private batiment(b: Batiment, siege: Siege, brume: Brume, temps: number): void {
    let s = this.suivis.get(b.id);
    if (!s) {
      s = { b, depuis: temps < 1 ? -9 : temps, niveau: b.niveau, pv: b.pv, touche: -9 };
      this.suivis.set(b.id, s);
    }
    if (s.niveau !== b.niveau) [s.niveau, s.depuis] = [b.niveau, temps - CHANTIER * 0.55];
    if (b.pv < s.pv - 1 && temps - s.touche > ECLAIR) {
      if (brume.estVisible(b.pos))
        this.coups.push({
          id: b.id,
          pos: b.pos,
          perte: s.pv - b.pv,
          hauteur: toitDe(b.type, b.niveau) * 0.75,
        });
      s.touche = temps;
      s.pv = b.pv;
    } else if (b.pv > s.pv) s.pv = b.pv;
    s.b = b;
    if (b.siege !== siege && !brume.estExplore(b.pos)) return;
    this.vignettes.prevois(vignetteDe(b.type, b.niveau + 1));
    const k = Math.min(1, (temps - s.depuis) / CHANTIER);
    const sorti = 1 - (1 - k) ** 3;
    this.vignettes.montre(vignetteDe(b.type, b.niveau), b.pos, hauteurSol(b.pos.x, b.pos.y), {
      camp: b.siege,
      taille: b.type === 'tour' && b.rang === 0 ? TOUR_AVANCEE : 1,
     
      enfonce: (1 - sorti) * toitDe(b.type, b.niveau),
      eclair: Math.max(0, 1 - (temps - s.touche) / ECLAIR) * 0.3,
    }, b.niveau > 1 ? vignetteDe(b.type, b.niveau - 1) : 'gravats'); // prettier-ignore
  }

  /** Les maisons autour de la citadelle : à chaque âge, elles sortent de terre l'une après l'autre. */
  private village(j: Joueur, siege: Siege, brume: Brume, temps: number): void {
    let v = this.villages.get(j.siege);
    if (v?.age !== j.age) this.villages.set(j.siege, (v = { age: j.age, depuis: temps < 1 ? -9 : temps }));
    const { depuis } = v;
    if (j.age < AGE_MAX) this.vignettes.prevois(maisonDe(j.age + 1));
    maisonsDe(j).forEach((p, i) => {
      if (j.siege !== siege && !brume.estExplore(p)) return;
      const k = Math.min(1, Math.max(0, (temps - depuis - i * VAGUE_MAISONS) / CHANTIER));
      const enfonce = (1 - k) ** 3 * TOIT_MAISON;
      if (k > 0) this.vignettes.montre(maisonDe(j.age), p, hauteurSol(p.x, p.y), { camp: j.siege, enfonce });
    });
  }

  /** Les bâtiments disparus de l'état laissent leurs gravats jusqu'à ce qu'on rebâtisse par-dessus. */
  private tombes(etat: Etat, brume: Brume): void {
    const debout = new Set(etat.batiments.map((b) => b.id));
    for (const [id, s] of this.suivis)
      if (!debout.has(id)) {
        this.ruines.push(s.b);
        this.suivis.delete(id);
      }
    if (this.ruines.length)
      this.ruines = this.ruines.filter(
        (r) => !etat.batiments.some((b) => Math.hypot(b.pos.x - r.pos.x, b.pos.y - r.pos.y) < MEME_PLACE),
      );
    for (const r of this.ruines)
      if (brume.estExplore(r.pos))
        this.vignettes.montre('gravats', r.pos, hauteurSol(r.pos.x, r.pos.y), {
          camp: r.siege,
          taille: r.type === 'qg' ? 1.9 : 1,
        });
  }

  private emplacements(etat: Etat, brume: Brume): void {
    for (const j of etat.joueurs)
      positionsEmplacements(j.siege).forEach((p, i) => {
        if (!brume.estExplore(p) || batimentSur(etat, j.siege, i) || (j.deblaiement[i] ?? 0) > 0) return;
        this.vignettes.montre('emplacement', p, hauteurSol(p.x, p.y), {
          camp: j.siege,
        });
      });
  }

  private lieux(etat: Etat, brume: Brume): void {
    const f = this.vignettes;
    const montre = (id: string, p: Vec, camp: number | null, taille = 1): void => {
      if (brume.estExplore(p)) f.montre(id, p, hauteurSol(p.x, p.y), { camp, taille });
    };
    for (const c of etat.camps) montre('taniere', cabaneCamp(c.pos), null, CAMPS_SORTES[c.sorte].taniere);
    for (const x of etat.fontaines) montre(x.retour > 0 ? 'fontaine-vide' : 'fontaine', x.pos, null);
    for (const a of etat.antennes) montre('obelisque', a.pos, a.proprio);
    for (const p of etat.plantes) montre(PLANTES[p.sorte], p.pos, null, p.repousse > 0 ? 0.45 : 1.15);
    for (const s of SCENES_MASCOTTE) montre('autel', s, null);
    for (const c of etat.coffres) if (brume.estVisible(c.pos)) montre('coffre', c.pos, null, 1.2);
  }
}
