import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { inventorie } from '../outils/pwa';
import { adresseGardee, cheminDans, sorteDe } from '../src/hors-ligne/tri';

const RACINE = 'https://exemple.fr/jeu/';

describe('tri des fichiers hors ligne', () => {
  it('garde la page, le code, et les images d’une partie en solo', () => {
    expect(sorteDe('index.html')).toBe('coquille');
    expect(sorteDe('assets/index-abc.js')).toBe('coquille');
    for (const c of ['carte/carte.json', 'carte/vue-0/loin.webp', 'personnages/mat/idle.webp'])
      expect(sorteDe(`sprites/${c}`)).toBe('solo');
    expect(sorteDe('sprites/quartiers/index.json')).toBe('solo');
    expect(sorteDe('sprites/quartiers/mat-recrue-anim/1.webp')).toBe('solo');
  });

  it('ne télécharge pas d’avance ce que le solo n’affiche jamais', () => {
    expect(sorteDe('sprites/carte/vue-2/loin.webp')).toBe('autre');
    expect(sorteDe('sprites/quartiers/mat-atelier/1.webp')).toBe('ignore');
  });

  it('laisse toujours la version et le veilleur au réseau', () => {
    expect(sorteDe('version.json')).toBe('ignore');
    expect(sorteDe('sw.js')).toBe('ignore');
  });
});

describe('adresses', () => {
  it('retrouve le chemin malgré les paramètres, et refuse les autres jeux', () => {
    expect(cheminDans(`${RACINE}sprites/a.webp?c=2026`, RACINE)).toBe('sprites/a.webp');
    expect(cheminDans(RACINE, RACINE)).toBe('');
    expect(cheminDans('https://exemple.fr/autre/a.webp', RACINE)).toBeNull();
  });
});

describe('inventaire', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'tdf-'));
  const ecris = (chemin: string, texte: string): void => {
    mkdirSync(dirname(join(dossier, chemin)), { recursive: true });
    writeFileSync(join(dossier, chemin), texte);
  };
  afterEach(() => existsSync(dossier) && rmSync(dossier, { recursive: true }));

  it('ne change l’adresse que des images modifiées', () => {
    ecris('index.html', 'page');
    ecris('sprites/carte/carte.json', 'un');
    ecris('sprites/carte/accueil.webp', 'decor');
    const avant = inventorie(dossier);
    ecris('sprites/carte/carte.json', 'deux');
    const apres = inventorie(dossier);
    const adresses = (i: typeof avant): string[] => i.images.map(([c, e]) => adresseGardee(RACINE, c, e));
    expect(avant.coquille).toEqual(['index.html']);
    expect(apres.empreinte).toBe(avant.empreinte);
    expect(adresses(apres)[0]).toBe(adresses(avant)[0]);
    expect(adresses(apres)[1]).not.toBe(adresses(avant)[1]);
  });
});
