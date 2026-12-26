/* Barres de vie au-dessus des têtes et des toits : fines pour les troupes, larges et graduées pour les
   héros (un trait tous les 100 PV, niveau à gauche), avec une traînée claire quand la vie baisse. */
import { COULEURS } from '../../donnees/equipes';
import type { Batiment, Etat, Heros, Siege, Unite, Vec } from '../../simulation/types';
import { ALLURES } from '../acteurs/figurants';
import { sommetModele, modeleHeros, modeleUnite } from '../acteurs/modeles';
import type { Monde } from '../monde';
import { hauteurMarche, hauteurSol } from '../relief';

type C = CanvasRenderingContext2D;
const NEUTRE = '#d9a24a';
const MOI = '#5fe07a';
const FOND = 'rgba(8,11,18,0.88)';
/** Rattrapage de la traînée (part par seconde). */
const TRAINEE = 2.2;

export class Barres {
  private readonly trainees = new Map<number, number>();

  constructor(
    private readonly monde: Monde,
    private readonly siege: Siege,
    private readonly nom: (perso: string) => string,
  ) {}

  dessine(c: C, etat: Etat, dt: number): void {
    const m = this.monde;
    if (this.trainees.size > 300) this.trainees.clear();
    for (const b of etat.batiments)
      if (b.siege === this.siege || m.brume.estVisible(b.pos)) this.batiment(c, b, dt);
    for (const u of etat.unites)
      if (u.camp === this.siege || m.brume.estVisible(u.pos)) this.unite(c, u, etat, dt);
    for (const h of etat.heros) if (h.reapparition <= 0 && m.seVoit(etat, h)) this.heros(c, h, dt);
  }

  private ecran(p: Vec, z: number, sol: number): Vec {
    return this.monde.camera.versEcran(p, sol + z);
  }

  /** Part de vie qui s'efface en douceur derrière la barre. */
  private trainee(id: number, part: number, dt: number): number {
    const t = Math.max(part, (this.trainees.get(id) ?? part) - TRAINEE * dt * 0.35);
    this.trainees.set(id, t);
    return t;
  }

  private jauge(
    c: C,
    x: number,
    y: number,
    l: number,
    h: number,
    id: number,
    part: number,
    couleur: string,
    dt: number,
  ): void {
    const t = this.trainee(id, part, dt);
    c.fillStyle = FOND;
    c.fillRect(x - 1.5, y - 1.5, l + 3, h + 3);
    c.fillStyle = 'rgba(255,240,220,0.85)';
    c.fillRect(x, y, l * t, h);
    c.fillStyle = couleur;
    c.fillRect(x, y, l * part, h);
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fillRect(x, y, l * part, h * 0.36);
  }

  private batiment(c: C, b: Batiment, dt: number): void {
    if (b.pv >= b.pvMax && b.type !== 'qg' && b.type !== 'tour') return;
    if (!this.monde.camera.visible(b.pos, 5)) return;
    const e = this.ecran(b.pos, ALLURES[b.type].haut, hauteurSol(b.pos.x, b.pos.y));
    const l = Math.max(46, this.monde.camera.echelle * (b.type === 'qg' ? 4.2 : 2.6));
    this.jauge(c, e.x - l / 2, e.y, l, b.type === 'qg' ? 8 : 6, b.id, b.pv / b.pvMax, COULEURS[b.siege], dt);
  }

  private unite(c: C, u: Unite, etat: Etat, dt: number): void {
    const p = this.monde.troupe.posDe(u.id) ?? u.pos;
    const grand = u.genre === 'boss' || u.genre === 'mascotte' || u.genre === 'chef';
    if ((u.pv >= u.pvMax && u.camp < 0 && !grand) || !this.monde.camera.visible(p, 2)) return;
    const e = this.ecran(p, sommetModele(modeleUnite(u.genre, etat.mascotte.sorte)), hauteurMarche(p.x, p.y));
    const l = this.monde.camera.echelle * (grand ? 2.8 : 1);
    this.jauge(
      c,
      e.x - l / 2,
      e.y,
      l,
      grand ? 6 : 3,
      u.id,
      u.pv / u.pvMax,
      u.camp === -1 ? NEUTRE : COULEURS[u.camp],
      dt,
    );
  }

  private heros(c: C, h: Heros, dt: number): void {
    const p = this.monde.troupe.posDe(h.id) ?? h.pos;
    if (!this.monde.camera.visible(p, 3)) return;
    const e = this.ecran(p, sommetModele(modeleHeros(h.perso)) + 0.35, hauteurMarche(p.x, p.y));
    const l = Math.max(74, Math.min(128, this.monde.camera.echelle * 3));
    const haut = Math.max(8, l * 0.1);
    const x = e.x - l / 2 + haut;
    const y = e.y - haut;
    this.jauge(c, x, y, l, haut, h.id, h.pv / h.pvMax, h.siege === this.siege ? MOI : COULEURS[h.siege], dt);
    c.fillStyle = 'rgba(8,11,18,0.55)';
    for (let pv = 100; pv < h.pvMax; pv += 100)
      c.fillRect(x + (pv / h.pvMax) * l, y, pv % 1000 ? 1 : 2, pv % 500 ? haut * 0.55 : haut);
    this.badge(c, x - haut * 0.7, y + haut / 2, haut, h);
    c.font = `600 ${Math.round(haut * 1.25)}px "Barlow Condensed", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(6,9,15,0.85)';
    const nom = this.nom(h.perso);
    c.strokeText(nom, x + l / 2, y - haut * 0.8);
    c.fillStyle = h.siege === this.siege ? '#fff3d0' : '#eef2fa';
    c.fillText(nom, x + l / 2, y - haut * 0.8);
  }

  /** Niveau du héros dans un losange bordé de sa couleur. */
  private badge(c: C, x: number, y: number, r: number, h: Heros): void {
    c.beginPath();
    c.moveTo(x, y - r * 1.15);
    c.lineTo(x + r * 1.15, y);
    c.lineTo(x, y + r * 1.15);
    c.lineTo(x - r * 1.15, y);
    c.closePath();
    c.fillStyle = '#10141f';
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = COULEURS[h.siege];
    c.stroke();
    c.fillStyle = '#ffe9b0';
    c.font = `700 ${Math.round(r * 1.15)}px "Barlow Condensed", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.fillText(String(h.niveau), x, y + r * 0.42);
  }
}
