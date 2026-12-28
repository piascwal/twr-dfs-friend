/* Le veilleur (service worker) : il garde le jeu sur l'appareil et répond à la place du réseau. Construit à part
   dans sw.js ; l'inventaire des fichiers y est inscrit par outils/pwa.ts. `version.json` et le Wi-Fi passent
   toujours par le réseau. */
import { adresseGardee, cheminDans, type Inventaire } from './tri';

interface Evenement extends Event {
  waitUntil(p: Promise<unknown>): void;
}
interface Demande extends Evenement {
  readonly request: Request;
  respondWith(r: Promise<Response>): void;
}
interface Message extends Evenement {
  readonly data: unknown;
  readonly ports: readonly MessagePort[];
}
interface Veilleur {
  readonly registration: { readonly scope: string };
  readonly clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(genre: 'install' | 'activate', f: (e: Evenement) => void): void;
  addEventListener(genre: 'fetch', f: (e: Demande) => void): void;
  addEventListener(genre: 'message', f: (e: Message) => void): void;
}

const veilleur = self as unknown as Veilleur;
const inventaire = '__INVENTAIRE__' as unknown as Inventaire;
const racine = veilleur.registration.scope;

/** Les autres jeux de la même adresse ont leurs propres réserves : on ne touche qu'à celles-ci. */
const PREFIXE = 'tdf-';
const COQUILLE = `${PREFIXE}coquille-${inventaire.empreinte}`;
const IMAGES = `${PREFIXE}images`;

const coquille = new Set(inventaire.coquille);
const images = new Map(inventaire.images.map(([chemin, e]) => [chemin, adresseGardee(racine, chemin, e)]));

async function installe(): Promise<void> {
  const reserve = await caches.open(COQUILLE);
  await reserve.addAll(inventaire.coquille.map((c) => new Request(racine + c, { cache: 'reload' })));
}

/** Oublie la coquille d'avant et les images qui ont changé ou disparu. */
async function range(): Promise<void> {
  for (const nom of await caches.keys())
    if (nom.startsWith(PREFIXE) && nom !== COQUILLE && nom !== IMAGES) await caches.delete(nom);
  const reserve = await caches.open(IMAGES);
  const valables = new Set(images.values());
  const vieilles = (await reserve.keys()).filter((r) => !valables.has(r.url));
  await Promise.all(vieilles.map((r) => reserve.delete(r)));
  await veilleur.clients.claim();
}

async function depuisCoquille(chemin: string, demande: Request): Promise<Response> {
  const reserve = await caches.open(COQUILLE);
  return (await reserve.match(racine + chemin)) ?? fetch(demande);
}

async function image(adresse: string, e: Demande): Promise<Response> {
  const reserve = await caches.open(IMAGES);
  const gardee = await reserve.match(adresse);
  if (gardee) return gardee;
  const reponse = await fetch(adresse);
  // stockage plein : l'image s'affiche quand même, elle ne sera pas gardée
  if (reponse.ok) e.waitUntil(reserve.put(adresse, reponse.clone()).catch(() => {}));
  return reponse;
}

/** Ce qui manque encore pour jouer en solo sans réseau. */
async function manquantes(): Promise<{ manque: string[]; total: number }> {
  const reserve = await caches.open(IMAGES);
  const la = new Set((await reserve.keys()).map((r) => r.url));
  const solo = inventaire.images.filter(([, , s]) => s).map(([chemin]) => chemin);
  return { manque: solo.filter((c) => !la.has(images.get(c) ?? '')), total: solo.length };
}

veilleur.addEventListener('install', (e) => e.waitUntil(installe()));
veilleur.addEventListener('activate', (e) => e.waitUntil(range()));

veilleur.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const chemin = cheminDans(e.request.url, racine);
  if (chemin === null) return;
  const page = chemin === '' ? 'index.html' : chemin;
  const adresse = images.get(chemin);
  if (coquille.has(page)) e.respondWith(depuisCoquille(page, e.request));
  else if (adresse) e.respondWith(image(adresse, e));
});

veilleur.addEventListener('message', (e) => {
  if (e.data === 'releve') e.waitUntil(veilleur.skipWaiting());
  if (e.data === 'manque') e.waitUntil(manquantes().then((m) => e.ports[0]?.postMessage(m)));
});
