import { describe, expect, it } from 'vitest';
import { PAS, TAILLE_CARTE } from '../src/donnees/reglages';
import { compacte, valideInstantane } from '../src/reseau/instantane';
import {
  valideAnnonce,
  valideCommande,
  valideMessageHote,
  valideMessageInvite,
} from '../src/reseau/protocole';
import { creePartie } from '../src/simulation/etat';
import { decideIA } from '../src/simulation/ia';
import { pas } from '../src/simulation/partie';

describe('protocole', () => {
  it('impose le siège de la liaison à toute commande', () => {
    expect(valideCommande({ type: 'capacite', siege: 3, numero: 1 }, 2)).toEqual({
      type: 'capacite',
      siege: 2,
      numero: 1,
    });
  });
  it('borne les destinations et refuse les bâtiments inconnus', () => {
    expect(valideCommande({ type: 'va', x: 5000, y: -9 }, 1)).toEqual({
      type: 'va',
      siege: 1,
      x: TAILLE_CARTE,
      y: 0,
    });
    expect(valideCommande({ type: 'deplace', x: 1, y: 0 }, 1)).toBeNull();
    expect(valideCommande({ type: 'construit', emplacement: 2, batiment: 'qg' }, 1)).toBeNull();
    expect(valideCommande({ type: 'construit', emplacement: 2, batiment: 'atelier' }, 1)).not.toBeNull();
    expect(valideCommande({ type: 'talent', palier: 9, choix: 0 }, 1)).toEqual({
      type: 'talent',
      siege: 1,
      palier: 4,
      choix: 0,
    });
    expect(valideCommande({ type: 'recherche', paire: 0, choix: 3 }, 1)).toBeNull();
  });
  it('refuse un salut avec un héros inconnu ou un nom dangereux', () => {
    expect(valideMessageInvite({ t: 'salut', nom: 'MAT', heros: 'inconnu' }, 2)).toBeNull();
    expect(valideMessageInvite({ t: 'salut', nom: '<b>', heros: 'mat' }, 2)).toBeNull();
    expect(valideMessageInvite({ t: 'salut', nom: 'MAT', heros: 'mat', version: '0.1.0' }, 2)).not.toBeNull();
  });
  it('valide annonces et messages de l’hôte', () => {
    expect(valideAnnonce({ nom: 'LOLO', joueurs: 2, version: '0.1.0' })).not.toBeNull();
    expect(valideAnnonce({ nom: 'LOLO', joueurs: 2, version: 'x' })).toBeNull();
    expect(valideMessageHote({ t: 'debut', siege: 2 })).toEqual({ t: 'debut', siege: 2 });
    expect(valideMessageHote({ t: 'debut', siege: 7 })).toBeNull();
  });
});

describe('instantané', () => {
  it('fait l’aller-retour et reste sous la limite d’un message', () => {
    const etat = creePartie([
      { siege: 0, nom: 'A', heros: 'mat', ia: true },
      { siege: 1, nom: 'B', heros: 'bubu', ia: true },
      { siege: 2, nom: 'C', heros: 'lolo', ia: true },
      { siege: 3, nom: 'D', heros: 'roulie', ia: true },
    ]);
    let plusGros = 0;
    for (let t = 0; t < 600; t += PAS) {
      const ia = Math.round(t / PAS) % 5 === 0;
      pas(etat, ia ? [0, 1, 2, 3].flatMap((s) => decideIA(etat, s as 0)) : [], PAS);
      if (Math.round(t / PAS) % 40 === 0) plusGros = Math.max(plusGros, compacte(etat, [], []).length);
    }
    const texte = compacte(etat, ['coup'], []);
    const recu = valideInstantane((JSON.parse(texte) as { e: unknown }).e);
    expect(recu?.batiments.length).toBe(etat.batiments.length);
    expect(recu?.sons).toEqual(['coup']);
    expect(plusGros).toBeLessThan(60_000);
  }, 60_000);
  it('refuse un état mal formé', () => {
    expect(valideInstantane({ temps: 'x' })).toBeNull();
    expect(valideInstantane(null)).toBeNull();
  });
});
