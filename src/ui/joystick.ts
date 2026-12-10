/* Joystick tactile qui apparaît sous le pouce, n'importe où dans la moitié gauche de l'écran. */
import type { Vec } from '../simulation/types';
import { el } from './dom';

/** Rayon utile du joystick, en pixels : au-delà, la direction est à fond. */
const RAYON = 60;
const ZONE_MORTE = 0.15;

export class Joystick {
  readonly element = el('div', { class: 'joystick' }, el('i'));
  private doigt: number | null = null;
  private origine: Vec = { x: 0, y: 0 };
  direction: Vec = { x: 0, y: 0 };

  constructor() {
    this.element.style.display = 'none';
  }

  get actif(): boolean {
    return this.doigt !== null;
  }

  commence(e: PointerEvent): void {
    this.doigt = e.pointerId;
    this.origine = { x: e.clientX, y: e.clientY };
    this.element.style.display = 'block';
    this.element.style.left = `${e.clientX}px`;
    this.element.style.top = `${e.clientY}px`;
    this.bouge(e);
  }

  bouge(e: PointerEvent): void {
    if (e.pointerId !== this.doigt) return;
    let dx = (e.clientX - this.origine.x) / RAYON;
    let dy = (e.clientY - this.origine.y) / RAYON;
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    this.direction = l < ZONE_MORTE ? { x: 0, y: 0 } : { x: dx, y: dy };
    const bouton = this.element.firstElementChild as HTMLElement | null;
    if (bouton) bouton.style.transform = `translate(${dx * 70}%, ${dy * 70}%)`;
  }

  lache(e: PointerEvent): void {
    if (e.pointerId !== this.doigt) return;
    this.doigt = null;
    this.direction = { x: 0, y: 0 };
    this.element.style.display = 'none';
  }
}
