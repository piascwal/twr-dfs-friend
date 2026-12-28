/* Fait du site construit une application : le manifeste (nom, icône, plein écran paysage), ses liens dans la
   page, et l'inventaire des fichiers inscrit dans le veilleur (sw.js), qui permet de jouer sans réseau. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { sorteDe, type ImagePubliee, type Inventaire } from '../src/hors-ligne/tri';

const ICONES = './sprites/carte/icone';
const NUIT = '#0a0f1c';
const MARQUE = /(["'`])__INVENTAIRE__\1/;

export const MANIFESTE = {
  id: './',
  name: 'Tower Defense Friends',
  short_name: 'TD Friends',
  description: 'Bataille de héros : trois avenues et une citadelle à défendre, en solo ou en Wi-Fi.',
  lang: 'fr',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'landscape',
  background_color: NUIT,
  theme_color: NUIT,
  categories: ['games'],
  icons: [
    { src: `${ICONES}/icone-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${ICONES}/icone-512.png`, sizes: '512x512', type: 'image/png' },
    { src: `${ICONES}/masquable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

const empreinte = (contenu: Buffer | string): string =>
  createHash('sha256').update(contenu).digest('hex').slice(0, 10);

/** Trie tous les fichiers du dossier publié. */
export function inventorie(dossier: string): Inventaire {
  const fichiers = readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(join(dossier, '/').length).replaceAll('\\', '/'))
    .sort();
  const signe = (f: string): string => empreinte(readFileSync(join(dossier, f)));
  const coquille = fichiers.filter((f) => sorteDe(f) === 'coquille');
  const images = fichiers.flatMap((f): ImagePubliee[] => {
    const sorte = sorteDe(f);
    return sorte === 'solo' || sorte === 'autre' ? [[f, signe(f), sorte === 'solo' ? 1 : 0]] : [];
  });
  return { empreinte: empreinte(coquille.map(signe).join()), coquille, images };
}

export function appli(): Plugin {
  let dossier = 'dist';
  const lien = (rel: string, href: string) => ({
    tag: 'link',
    attrs: { rel, href },
    injectTo: 'head' as const,
  });
  return {
    name: 'appli',
    apply: 'build',
    configResolved(config) {
      dossier = config.build.outDir;
    },
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        lien('manifest', './manifest.webmanifest'),
        lien('icon', `${ICONES}/icone-192.png`),
        lien('apple-touch-icon', `${ICONES}/apple-180.png`),
      ],
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(MANIFESTE) });
    },
    // tout est écrit, images de la banque comprises : on peut faire l'inventaire
    writeBundle() {
      const chemin = join(dossier, 'sw.js');
      const code = readFileSync(chemin, 'utf8');
      if (!MARQUE.test(code)) throw new Error('sw.js : emplacement de l’inventaire introuvable');
      writeFileSync(
        chemin,
        code.replace(MARQUE, () => JSON.stringify(inventorie(dossier))),
      );
    },
  };
}
