/* Récupère les images du jeu depuis sprite-bank (voir sprites.json) :
   le tag le plus récent de la version majeure demandée, puis le script de copie de la banque.
   Les images arrivent dans public/sprites/ (non versionné, refait à chaque construction). */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const config = JSON.parse(readFileSync('sprites.json', 'utf8'));
const DEST = join('public', 'sprites');

/** Le plus récent des tags `vN.x` (ou le tag exact s'il est demandé, ex. v2.4). */
function dernierTag() {
  const sortie = execFileSync('git', ['ls-remote', '--tags', config.repo], { encoding: 'utf8' });
  const tags = sortie
    .split('\n')
    .map((ligne) => ligne.split('refs/tags/')[1])
    .filter((t) => t && !t.endsWith('^{}'));
  if (tags.includes(config.version) && config.version.includes('.')) return config.version;
  const numero = (t) => t.slice(1).split('.').map(Number);
  const candidats = tags.filter((t) => t.startsWith(`${config.version}.`));
  candidats.sort((a, b) => numero(b)[1] - numero(a)[1]);
  if (!candidats[0]) throw new Error(`aucun tag ${config.version}.x dans ${config.repo}`);
  return candidats[0];
}

function recupere() {
  const tag = dernierTag();
  const dossier = mkdtempSync(join(tmpdir(), 'sprite-bank-'));
  try {
    execFileSync('git', [
      '-c',
      'advice.detachedHead=false',
      'clone',
      '--quiet',
      '--depth',
      '1',
      '--branch',
      tag,
      config.repo,
      dossier,
    ]);
    execFileSync(
      'node',
      [
        join(dossier, 'scripts', 'copy-for-game.mjs'),
        config.game,
        join(DEST, 'personnages'),
        '',
        '',
        '',
        '',
        join(DEST, 'animations'),
        join(DEST, 'quartiers'),
        join(DEST, 'icones'),
      ],
      { stdio: 'inherit' },
    );
    console.log(`sprites : sprite-bank ${tag}`);
    // anciens dossiers de la v1 (décor de festival, fêtards) : plus utilisés
    for (const vieux of ['decor', 'pnj']) rmSync(join(DEST, vieux), { recursive: true, force: true });
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

try {
  recupere();
} catch (erreur) {
  // hors ligne : on garde les images déjà copiées s'il y en a
  if (!existsSync(join(DEST, 'personnages'))) throw erreur;
  console.warn(`sprites : banque injoignable, images existantes conservées (${erreur.message})`);
}
