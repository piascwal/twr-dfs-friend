/* La vie autour des combats : lucioles, braises des tours, étincelles des coffres, bulles des plantes mûres,
   auras des héros sous bonus. Quelques particules par seconde, seulement là où l'on regarde. */
import { COULEURS } from '../donnees/equipes';
import { sceneDe } from '../simulation/lieux';
import type { Etat, SortePlante, Vec } from '../simulation/types';
import type { Motif } from './effets/atlas';
import type { Effets } from './effets/palette';
import type { Brume } from './brume';
import type { CameraJeu } from './camera';
import { feux } from './decor';
import { hauteurMarche } from './relief';

const PLANTES: Record<SortePlante, { motif: Motif; couleur: number }> = {
  soin: { motif: 'petale', couleur: 0xff8fc4 },
  phare: { motif: 'lueur', couleur: 0xffd257 },
  petard: { motif: 'etincelle', couleur: 0xff7a3a },
};
const hex = (c: string): number => parseInt(c.slice(1), 16);
const { random } = Math;

export function ambiance(etat: Etat, brume: Brume, e: Effets, cam: CameraJeu, dt: number): void {
  /** Vrai `n` fois par seconde en moyenne. */
  const parfois = (n: number): boolean => random() < n * dt;
  const monte = (p: Vec, motif: Motif, couleur: number, r: number, z = 0.3, taille = 0.22): void => {
    const a = random() * 6.28;
    const d = Math.sqrt(random()) * r;
    const [x, y] = [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d];
    e.particules.ajoute({
      motif,
      x,
      y,
      z: hauteurMarche(x, y) + z,
      vz: 0.5 + random(),
      vx: random() - 0.5,
      vy: random() - 0.5,
      vie: 1.2 + random(),
      taille,
      fin: 0.02,
      couleur,
      tourne: random() * 2,
    });
  };
  const vu = (p: Vec): boolean => cam.visible(p, 3) && brume.estVisible(p);

  if (parfois(9))
    monte(
      { x: cam.centre.x, y: cam.centre.y - 2 },
      'lueur',
      random() < 0.6 ? 0xffd98a : 0x8fe3ff,
      20,
      0.4 + random() * 2.5,
      0.12,
    );
  for (const f of feux()) {
    if (!vu(f.pos)) continue;
    const z = f.id === 'vasque' ? 1.9 : 0.5;
    if (parfois(7)) monte(f.pos, 'flamme', 0xff9a35, 0.22, z, 0.55);
    if (parfois(3)) monte(f.pos, 'etincelle', 0xffc46a, 0.3, z + 0.3, 0.14);
  }
  for (const c of etat.coffres) if (vu(c.pos) && parfois(9)) monte(c.pos, 'etoile', 0xffd257, 0.9, 0.4, 0.3);
  for (const p of etat.plantes)
    if (p.repousse <= 0 && vu(p.pos) && parfois(5))
      monte(p.pos, PLANTES[p.sorte].motif, PLANTES[p.sorte].couleur, 0.7, 0.5, 0.26);
  for (const f of etat.fontaines)
    if (f.retour <= 0 && vu(f.pos) && parfois(9)) monte(f.pos, 'croix', 0x7dffc0, 1.6, 0.6, 0.3);
  for (const b of etat.batiments) {
    if (!vu(b.pos)) continue;
    const abime = 1 - b.pv / b.pvMax;
    if (abime > 0.45 && parfois(abime * 9))
      e.particules.ajoute({
        motif: 'fumee',
        x: b.pos.x + random() - 0.5,
        y: b.pos.y + random() - 0.5,
        z: 3 + random() * 2,
        vz: 1.6,
        vie: 1.8,
        taille: 1,
        fin: 2.6,
        couleur: 0x2a2622,
        opacite: 0.45,
        lumiere: 0,
      });
    if (abime > 0.6 && parfois(abime * 10)) monte(b.pos, 'flamme', 0xff8a2b, 1.8, 2, 0.8);
    if (b.type === 'atelier' && parfois(4)) monte(b.pos, 'etincelle', 0xffa040, 1, 1.6, 0.25);
  }
  for (const h of etat.heros) {
    if (h.reapparition > 0 || !vu(h.pos)) continue;
    const j = etat.joueurs.find((x) => x.siege === h.siege);
    if (j && (j.bonusBoss > 0 || j.bonusCamp > 0) && parfois(14))
      monte(h.pos, 'flamme', j.bonusBoss > 0 ? 0xb26bff : 0xff8b3a, 0.6, 0.1, 0.42);
    if (h.niveau >= 6 && parfois(h.niveau)) monte(h.pos, 'lueur', hex(COULEURS[h.siege]), 0.6, 0.2, 0.2);
  }
  const s = sceneDe(etat);
  if (vu(s) && parfois(8)) monte(s, 'lueur', 0xc9a2ff, 2.4, 0.6, 0.28);
}
