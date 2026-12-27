/* Les projectiles : une tête aux couleurs du héros (carte, palet, note…) et sa queue de comète. Leur
   position avance en douceur entre deux pas de la simulation. */
import type { Etat, Projectile, Vec } from '../../simulation/types';
import type { Brume } from '../brume';
import { hauteurMarche } from '../relief';
import { RECETTES } from './recettes';
import type { Effets, Theme } from './palette';

/** Secondes entre deux grains de la queue. */
const GRAIN = 1 / 60;
const RATTRAPE = 10;

interface Vu {
  pos: Vec;
  z: number;
  attente: number;
}

const NEUTRE: Omit<Theme, 'forte' | 'claire' | 'seconde'> = { motif: 'lueur', autre: 'etincelle' };

export function themeDe(p: Projectile): Theme {
  const heros = p.image?.split('-attaques')[0] ?? '';
  const connu = RECETTES[heros];
  if (connu) return connu.theme;
  const c = parseInt(p.couleur.slice(1), 16) || 0xffffff;
  return { ...NEUTRE, forte: c, seconde: c, claire: 0xffffff };
}

export class Tirs {
  private vus = new Map<number, Vu>();

  tour(etat: Etat, brume: Brume, effets: Effets, dt: number): void {
    const suite = new Map<number, Vu>();
    for (const p of etat.projectiles) {
      const v = this.vus.get(p.id) ?? {
        pos: { ...p.pos },
        z: hauteurMarche(p.pos.x, p.pos.y) + (p.cible === null ? 1.3 : 2.2),
        attente: 0,
      };
      suite.set(p.id, v);
      const k = 1 - Math.exp(-RATTRAPE * dt);
      v.pos.x += p.vitesse.x * dt + (p.pos.x - v.pos.x - p.vitesse.x * dt) * k;
      v.pos.y += p.vitesse.y * dt + (p.pos.y - v.pos.y - p.vitesse.y * dt) * k;
      v.z += (hauteurMarche(v.pos.x, v.pos.y) + 1.3 - v.z) * k * 0.6;
      if (brume.estVisible(p.pos)) this.trace(p, v, effets, dt);
    }
    this.vus = suite;
  }

  private trace(p: Projectile, v: Vu, e: Effets, dt: number): void {
    const t = themeDe(p);
    const grand = Math.min(2.6, 0.55 + p.rayon * 0.45) * (p.perforant ? 1.35 : 1);
    v.attente -= dt;
    if (v.attente > 0) return;
    v.attente = GRAIN;
    const ici = { x: v.pos.x, y: v.pos.y, z: v.z };
    const vol = { vx: p.vitesse.x * 0.9, vy: p.vitesse.y * 0.9 };
    e.particules.ajoute({
      motif: 'lueur',
      ...ici,
      vie: 0.24,
      taille: grand * 0.9,
      fin: 0.1,
      couleur: t.forte,
      vers: t.seconde,
      opacite: 0.5,
    });
    e.particules.ajoute({
      motif: 'lueur',
      ...ici,
      ...vol,
      vie: 0.05,
      taille: grand * 0.75,
      fin: grand * 0.7,
      couleur: t.claire,
    });
    if (t.motif !== 'lueur')
      e.particules.ajoute({
        motif: t.motif,
        ...ici,
        ...vol,
        vie: 0.05,
        taille: grand,
        fin: grand,
        couleur: t.claire,
        angle: ici.x + ici.y,
      });
    if (p.perforant || Math.random() < 0.25)
      e.particules.ajoute({
        motif: t.autre,
        ...ici,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        vz: Math.random() * 2,
        poids: 4,
        vie: 0.45,
        taille: 0.4,
        fin: 0.05,
        couleur: t.forte,
        tourne: 6,
      });
  }
}
