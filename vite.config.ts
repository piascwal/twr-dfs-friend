// Construction : version et commit injectés dans le code, et version.json publié à la racine.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { appli } from './outils/pwa';

const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;

function commitCourt(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
}

const commit = commitCourt();

/** Publie dist/version.json, lu par le jeu pour proposer la mise à jour. */
function fichierVersion(): Plugin {
  return {
    name: 'fichier-version',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, commit }) });
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version), __COMMIT__: JSON.stringify(commit) },
  plugins: [fichierVersion(), appli()],
  build: {
    rolldownOptions: {
      // le veilleur est construit à part, à la racine : il doit couvrir tout le jeu
      input: { index: 'index.html', sw: 'src/hors-ligne/veilleur.ts' },
      output: {
        entryFileNames: ({ name }) => (name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  test: { environment: 'node' },
});
