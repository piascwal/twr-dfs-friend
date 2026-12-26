/* Récupère les images du jeu depuis sprite-bank (voir sprites.json) : personnages, planches, carte peinte.
   On prend le tag le plus récent de la version majeure demandée, puis le script de copie de la banque.
   Les images arrivent dans public/sprites/ (non versionné, refait à chaque construction).
   `--cuisson` ajoute les matières et modèles 3D, dont seul l'outil de peinture (cuisson/) a besoin. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const config = JSON.parse(readFileSync('sprites.json', 'utf8'));
const DEST = join('public', 'sprites');
const POUR_CUIRE = process.argv.includes('--cuisson');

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
        ...Array(4).fill(''),
        join(DEST, 'animations'),
        join(DEST, 'quartiers'),
        '',
        POUR_CUIRE ? join(DEST, 'monde3d') : '',
        join(DEST, 'carte'),
      ],
      { stdio: 'inherit' },
    );
    console.log(`sprites : sprite-bank ${tag}`);
    // anciens dossiers, ou matières de l'outil de peinture : rien à livrer aux joueurs
    for (const vieux of ['decor', 'pnj', 'icones', ...(POUR_CUIRE ? [] : ['monde3d'])])
      rmSync(join(DEST, vieux), { recursive: true, force: true });
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

try {
  recupere();
} catch (erreur) {
  // hors ligne : on garde les images déjà copiées s'il y en a
  if (!existsSync(join(DEST, 'carte'))) throw erreur;
  console.warn(`sprites : banque injoignable, images existantes conservées (${erreur.message})`);
}
