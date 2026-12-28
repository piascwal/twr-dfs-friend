/* Peint la carte et les bâtiments, et range les images dans la banque :
     npm run cuisson -- [--vers ../sprite-bank/cartes/twr-dfs-friend] [--vues 0,1,2,3] [--vignettes citadelle-n1,…]
                       [--creatures dragon,…] [--accueil] [--icone]
   À refaire quand le terrain, le décor ou une sculpture change. Une vue prend environ sept minutes sans carte
   graphique ; plusieurs vues peuvent se peindre séparément. Demande Playwright et Chromium (non installés
   avec le jeu : `npm i --no-save playwright`). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';

const { values: options } = parseArgs({
  options: {
    vers: { type: 'string', default: '../sprite-bank/cartes/twr-dfs-friend' },
    vues: { type: 'string', default: '0,1,2,3' },
    vignettes: { type: 'string' },
    creatures: { type: 'string' },
    accueil: { type: 'boolean', default: false },
    icone: { type: 'boolean', default: false },
  },
});
const liste = (texte) => (texte ? texte.split(',') : []);
const { chromium } = createRequire(import.meta.url)('playwright');

function range(images) {
  for (const [nom, donnees] of Object.entries(images)) {
    const chemin = join(options.vers, nom);
    mkdirSync(dirname(chemin), { recursive: true });
    writeFileSync(chemin, Buffer.from(donnees.split(',')[1], 'base64'));
  }
}

async function peintVue(page, siege) {
  const blocs = await page.evaluate((s) => {
    window.atelier.commenceVue();
    return window.atelier.blocs(s);
  }, siege);
  for (const [n, b] of blocs.entries()) {
    range(await page.evaluate(([s, c]) => window.atelier.bloc(s, c), [siege, b]));
    if (n % 5 === 4) console.log(`vue ${siege} : ${n + 1}/${blocs.length}`);
  }
  range(await page.evaluate((s) => window.atelier.vueLoin(s), siege));
}

/** Peint les images d'une sorte (« vignettes » ou « creatures ») : toutes, ou celles demandées. */
async function peintSorte(page, sorte, demande, outil) {
  const fiches = {};
  const noms = demande === undefined ? await page.evaluate((s) => window.atelier[s], sorte) : liste(demande);
  for (const nom of noms) {
    const { fiche, images } = await page.evaluate(([o, v]) => window.atelier[o](v), [outil, nom]);
    range(images);
    fiches[nom] = fiche;
  }
  console.log(`${noms.length} ${sorte}`);
  return fiches;
}

function ecrisFiche(vignettes, creatures) {
  const chemin = join(options.vers, 'carte.json');
  let avant = {};
  try {
    avant = JSON.parse(readFileSync(chemin, 'utf8'));
  } catch {
    // première cuisson
  }
  const fiche = {
    jeu: 'twr-dfs-friend',
    cuisson: new Date().toISOString().slice(0, 16),
    vignettes: { ...avant.vignettes, ...vignettes },
    creatures: { ...avant.creatures, ...creatures },
  };
  writeFileSync(chemin, `${JSON.stringify(fiche, null, 2)}\n`);
}

const serveur = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'warn' });
await serveur.listen();
const navigateur = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
try {
  const page = await navigateur.newPage();
  page.on('pageerror', (e) => console.error(String(e)));
  page.setDefaultTimeout(180_000);
  await page.goto(`http://127.0.0.1:${serveur.httpServer.address().port}/cuisson/index.html`);
  await page.waitForFunction(() => document.title === 'pret');
  const vignettes = await peintSorte(page, 'vignettes', options.vignettes, 'vignette');
  const creatures = await peintSorte(page, 'creatures', options.creatures, 'creature');
  if (options.accueil) range(await page.evaluate(() => window.atelier.accueil()));
  if (options.icone) range(await page.evaluate(() => window.atelier.icone()));
  for (const v of liste(options.vues)) await peintVue(page, Number(v));
  // la fiche ne parle ni du décor des menus ni de l'icône : sans autre image, elle ne change pas
  const rienDeNeuf = !options.vues && options.vignettes === '' && options.creatures === '';
  if (!rienDeNeuf) ecrisFiche(vignettes, creatures);
} finally {
  await navigateur.close();
  await serveur.close();
}
