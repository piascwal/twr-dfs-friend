/* Commande les sculptures à l'atelier (deux fils de travail au plus) et garde celles déjà livrées. */
import { BufferAttribute, BufferGeometry } from 'three';
import type { TraitsVisage } from '../traits-visage';

export interface Commande {
  numero: number;
  modele: string;
  pas: number;
}

export interface Livraison {
  numero: number;
  attributs: { nom: string; valeurs: Float32Array | Uint8Array; taille: number; normalise: boolean }[];
  index: Uint32Array;
  visage: TraitsVisage | undefined;
  encre: boolean;
}

const fils: Worker[] = [];
const attentes = new Map<number, (g: BufferGeometry) => void>();
const faites = new Map<string, Promise<BufferGeometry>>();
let numero = 0;

function recoit(e: MessageEvent<Livraison>): void {
  const g = new BufferGeometry();
  for (const a of e.data.attributs)
    g.setAttribute(a.nom, new BufferAttribute(a.valeurs, a.taille, a.normalise));
  g.setIndex(new BufferAttribute(e.data.index, 1));
  g.userData.visage = e.data.visage;
  g.userData.encre = e.data.encre;
  attentes.get(e.data.numero)?.(g);
  attentes.delete(e.data.numero);
}

function ouvre(): void {
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  for (let i = 0; i < n; i++) {
    const fil = new Worker(new URL('./atelier.worker.ts', import.meta.url), { type: 'module' });
    fil.onmessage = recoit;
    fils.push(fil);
  }
}

/** Le maillage d'une sculpture, avec des détails de `pas` mètres. */
export function sculpte(modele: string, pas: number): Promise<BufferGeometry> {
  const cle = `${modele}/${pas}`;
  const connue = faites.get(cle);
  if (connue) return connue;
  if (!fils.length) ouvre();
  const n = numero++;
  const promesse = new Promise<BufferGeometry>((livre) => attentes.set(n, livre));
  fils[n % fils.length]?.postMessage({ numero: n, modele, pas } satisfies Commande);
  faites.set(cle, promesse);
  return promesse;
}
