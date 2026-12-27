/* Pastilles au-dessus du monde : chevron des bâtiments qu'on peut améliorer, « + » des emplacements libres quand le héros est à sa base, comptes à
   rebours (gravats, camps vidés, mascotte, boss) et flèche sur la cible désignée. */
import { CAMPS_SORTES, FONTAINES } from '../../donnees/creatures';
import { MASCOTTES, RUINES } from '../../donnees/reglages';
import { cabaneCamp, CENTRE, LIEUX_BOSS, positionsEmplacements } from '../../simulation/carte';
import { ameliorable, heroALaBase } from '../../simulation/economie';
import { batimentSur, joueurDe } from '../../simulation/etat';
import { sceneDe } from '../../simulation/lieux';
import type { Etat, Siege, Vec } from '../../simulation/types';
import { cibleDe } from '../personnages/troupe';
import type { Monde } from '../monde';
import { hauteurSol } from '../relief';
import { toitDe } from '../vignettes';

type C = CanvasRenderingContext2D;
/** Rayon d'une pastille « + » en pixels (sert aussi à la viser). */
export const RAYON_PASTILLE = 19;
/** Le boss s'annonce une minute avant son arrivée. */
const ANNONCE_BOSS = 60;

function losange(c: C, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
}

export class Pastilles {
  constructor(
    private readonly monde: Monde,
    private readonly siege: Siege,
  ) {}

  private ecran(p: Vec, z: number): Vec {
    return this.monde.camera.versEcran(p, hauteurSol(p.x, p.y) + z);
  }

  dessine(c: C, etat: Etat, temps: number): void {
    const j = joueurDe(etat, this.siege);
    const ici = heroALaBase(etat, this.siege);
    positionsEmplacements(this.siege).forEach((p, i) => {
      if (!j?.vivant || batimentSur(etat, this.siege, i) || !this.monde.camera.visible(p, 1)) return;
      const reste = j.deblaiement[i] ?? 0;
      if (reste > 0) this.rebours(c, p, 1.5, reste, RUINES.deblaiement);
      else if (ici) this.plus(c, this.ecran(p, 0.9), temps + i);
    });
    if (j?.vivant)
      for (const b of etat.batiments)
        if (this.monde.camera.visible(b.pos, 1) && ameliorable(etat, j, b))
          this.monte(c, this.ecran(b.pos, toitDe(b.type, b.niveau) + 1.3), temps + b.id);
    this.minuteurs(c, etat);
    this.fleche(c, etat, temps);
  }

  private plus(c: C, e: Vec, temps: number): void {
    const y = e.y + Math.sin(temps * 2.4) * 2.5;
    losange(c, e.x, y, RAYON_PASTILLE);
    const g = c.createLinearGradient(0, y - RAYON_PASTILLE, 0, y + RAYON_PASTILLE);
    g.addColorStop(0, '#2a3a55');
    g.addColorStop(1, '#101726');
    c.fillStyle = g;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#d9b36a';
    c.stroke();
    c.fillStyle = '#ffe9b0';
    c.fillRect(e.x - 7, y - 1.5, 14, 3);
    c.fillRect(e.x - 1.5, y - 7, 3, 14);
  }

  /** Chevron vert au-dessus d'un bâtiment qu'on a les moyens d'améliorer. */
  private monte(c: C, e: Vec, temps: number): void {
    const y = e.y + Math.sin(temps * 2.4) * 2;
    c.beginPath();
    c.moveTo(e.x, y - 9);
    c.lineTo(e.x + 10, y + 1);
    c.lineTo(e.x + 4, y + 1);
    c.lineTo(e.x + 4, y + 8);
    c.lineTo(e.x - 4, y + 8);
    c.lineTo(e.x - 4, y + 1);
    c.lineTo(e.x - 10, y + 1);
    c.closePath();
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(10,14,23,0.9)';
    c.stroke();
    c.fillStyle = '#7df09a';
    c.fill();
  }

  private rebours(c: C, p: Vec, z: number, reste: number, total: number): void {
    if (reste <= 0 || !this.monde.brume.estExplore(p) || !this.monde.camera.visible(p, 2)) return;
    const e = this.ecran(p, z);
    const r = 17;
    c.beginPath();
    c.arc(e.x, e.y, r, 0, Math.PI * 2);
    c.fillStyle = 'rgba(10,14,23,0.85)';
    c.fill();
    c.beginPath();
    c.arc(e.x, e.y, r, -Math.PI / 2, -Math.PI / 2 + (1 - reste / total) * Math.PI * 2);
    c.lineWidth = 2.5;
    c.strokeStyle = '#d9b36a';
    c.stroke();
    c.fillStyle = '#f3ead6';
    c.textAlign = 'center';
    c.font = '700 12px "Barlow Condensed", system-ui, sans-serif';
    const s = Math.ceil(reste);
    c.fillText(
      s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s),
      e.x,
      e.y + 4,
    );
  }

  private minuteurs(c: C, etat: Etat): void {
    for (const k of etat.camps)
      this.rebours(c, cabaneCamp(k.pos), 3.4, k.retour, CAMPS_SORTES[k.sorte].retour);
    for (const f of etat.fontaines) this.rebours(c, f.pos, 1.6, f.retour, FONTAINES.remplissage);
    const m = etat.mascotte.retour;
    this.rebours(c, sceneDe(etat), 3, m, Math.max(MASCOTTES.retour, m));
    if (etat.boss < ANNONCE_BOSS && !etat.unites.some((u) => u.genre === 'boss'))
      this.rebours(c, LIEUX_BOSS[etat.lieuBoss] ?? CENTRE, 2, etat.boss, ANNONCE_BOSS);
  }

  private fleche(c: C, etat: Etat, temps: number): void {
    const id = etat.heros.find((h) => h.siege === this.siege)?.cible;
    if (id === null || id === undefined) return;
    const p = this.monde.troupe.posDe(id) ?? cibleDe(etat, id);
    if (!p || !this.monde.brume.estVisible(p)) return;
    const haut = etat.batiments.some((b) => b.id === id) ? 9.6 : 4.6;
    const e = this.ecran(p, haut + Math.sin(temps * 6) * 0.15);
    c.beginPath();
    c.moveTo(e.x - 11, e.y - 13);
    c.lineTo(e.x, e.y - 8);
    c.lineTo(e.x + 11, e.y - 13);
    c.lineTo(e.x, e.y + 3);
    c.closePath();
    c.fillStyle = '#ff5140';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(20,6,6,0.85)';
    c.stroke();
  }
}
