/* Le décor vivant de la partie : bâtiments qui sortent de terre, s'effondrent et clignotent quand on les
   frappe, emplacements libres, tanières, obélisques, coffres, plantes et autels, ponts de pierre. */
import { cabaneCamp, positionsEmplacements } from '../simulation/carte';
import { batimentSur } from '../simulation/etat';
import { SCENES_MASCOTTE } from '../simulation/lieux';
import { CASES, SOL, TERRAIN } from '../simulation/terrain';
import { CASE } from '../donnees/reglages';
import type { Batiment, Etat, Siege, Vec } from '../simulation/types';
import { ALLURES, Figurants, sculptureDe } from './acteurs/figurants';
import type { Coup } from './acteurs/troupe';
import type { Brume } from './brume';
import { hauteurSol } from './relief';

/** Secondes pour qu'un bâtiment neuf sorte de terre, et durée de l'éclair d'un coup. */
const CHANTIER = 0.9;
const ECLAIR = 0.12;
const MEME_PLACE = 1.2;

interface Suivi {
  b: Batiment;
  depuis: number;
  niveau: number;
  pv: number;
  touche: number;
}

const ponts: Vec[] = [];
for (let i = 0; i < CASES * CASES; i++)
  if (TERRAIN[i] === SOL.pont)
    ponts.push({ x: ((i % CASES) + 0.5) * CASE, y: (Math.floor(i / CASES) + 0.5) * CASE });

const PLANTES = { soin: 'floraison', phare: 'phare', petard: 'epineux' } as const;

export class Base {
  readonly figurants = new Figurants();
  readonly coups: Coup[] = [];
  private readonly suivis = new Map<number, Suivi>();
  private ruines: Batiment[] = [];

  /** `cap` : direction qui fait face au joueur local, pour que portes et foyers se voient. */
  constructor(private readonly cap: number) {}

  tour(etat: Etat, siege: Siege, brume: Brume, temps: number): void {
    const f = this.figurants;
    this.coups.length = 0;
    f.commence();
    for (const b of etat.batiments) this.batiment(b, siege, brume, temps);
    this.tombes(etat, brume, temps);
    this.emplacements(etat, brume, temps);
    this.lieux(etat, brume, temps);
    for (const p of ponts) f.montre('dalle', p, 0, 0, { camp: null });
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
        this.coups.push({ id: b.id, pos: b.pos, perte: s.pv - b.pv, hauteur: ALLURES[b.type].haut * 0.75 });
      s.touche = temps;
      s.pv = b.pv;
    } else if (b.pv > s.pv) s.pv = b.pv;
    s.b = b;
    if (b.siege !== siege && !brume.estExplore(b.pos)) return;
    const k = Math.min(1, (temps - s.depuis) / CHANTIER);
    const sorti = 1 - (1 - k) ** 3;
    this.figurants.montre(sculptureDe(b.type, b.niveau), b.pos, hauteurSol(b.pos.x, b.pos.y), temps, {
      camp: b.siege,
      cap: this.cap,
      enfonce: (1 - sorti) * ALLURES[b.type].haut,
      eclair: Math.max(0, 1 - (temps - s.touche) / ECLAIR) * 0.3,
    }, b.type === 'qg' ? 'citadelle-0' : 'gravats'); // prettier-ignore
  }

  /** Les bâtiments disparus de l'état laissent leurs gravats jusqu'à ce qu'on rebâtisse par-dessus. */
  private tombes(etat: Etat, brume: Brume, temps: number): void {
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
        this.figurants.montre('gravats', r.pos, hauteurSol(r.pos.x, r.pos.y), temps, {
          camp: r.siege,
          cap: r.id,
          taille: r.type === 'qg' ? 1.9 : 1,
        });
  }

  private emplacements(etat: Etat, brume: Brume, temps: number): void {
    for (const j of etat.joueurs)
      positionsEmplacements(j.siege).forEach((p, i) => {
        if (!brume.estExplore(p) || batimentSur(etat, j.siege, i) || (j.deblaiement[i] ?? 0) > 0) return;
        this.figurants.montre('emplacement', p, hauteurSol(p.x, p.y), temps, {
          camp: j.siege,
          cap: this.cap,
        });
      });
  }

  private lieux(etat: Etat, brume: Brume, temps: number): void {
    const f = this.figurants;
    const montre = (id: string, p: Vec, camp: number | null, taille = 1): void => {
      if (brume.estExplore(p)) f.montre(id, p, hauteurSol(p.x, p.y), temps, { camp, cap: this.cap, taille });
    };
    for (const c of etat.camps) montre('taniere', cabaneCamp(c.pos), null, c.chef ? 1.25 : 1);
    for (const a of etat.antennes) montre('obelisque', a.pos, a.proprio);
    for (const p of etat.plantes) montre(PLANTES[p.sorte], p.pos, null, p.repousse > 0 ? 0.45 : 1.15);
    for (const s of SCENES_MASCOTTE) montre('autel', s, null);
    for (const c of etat.coffres) if (brume.estVisible(c.pos)) montre('coffre', c.pos, null, 1.2);
  }
}
