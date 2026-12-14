/* Salon Wi-Fi : créer une partie ou rejoindre une partie du même réseau, puis lancer. */
import { nettoiePseudo } from '@piascwal/lan-kit';
import { LISTE_HEROS } from '../donnees/heros';
import { Hote } from '../reseau/hote';
import { LienHote, Recherche } from '../reseau/invite';
import { JOUEURS_MAX, type PlaceSalon } from '../reseau/protocole';
import { affiche, bouton, boutonIcone, el } from '../ui/dom';
import { icone } from '../ui/icones';
import type { App } from './app';

/** Ce qu'il faut fermer si le joueur revient au titre (recherche ou partie hébergée en cours). */
let aFermer: (() => void) | null = null;

function retourTitre(app: App): void {
  aFermer?.();
  aFermer = null;
  app.titre();
}

function cadreSalon(app: App, titre: string, ...contenu: HTMLElement[]): HTMLElement {
  const entete = el('div', { class: 'titre titre-salon' });
  entete.innerHTML = `${icone('wifi')}<span></span>`;
  entete.lastElementChild!.textContent = titre;
  return el(
    'div',
    { class: 'ecran' },
    entete,
    ...contenu,
    el(
      'div',
      { class: 'coin-haut-gauche' },
      boutonIcone('retour', '', () => retourTitre(app), 'rond', 'Retour'),
    ),
  );
}

function listePlaces(app: App, places: PlaceSalon[]): HTMLElement {
  return el(
    'div',
    { class: 'rangee' },
    ...places.map((p) => {
      const portrait = app.ressources.personnages.get(p.heros)?.poses.get('portrait');
      const carte = el(
        'div',
        { class: 'carte-heros', style: `width:calc(var(--u)*12)` },
        el('span', {}, p.ia ? `${p.nom} (IA)` : p.nom),
      );
      if (portrait) carte.style.backgroundImage = `url("${portrait.src}")`;
      carte.title = `v${p.version}`;
      return carte;
    }),
  );
}

const echec = (app: App): void =>
  affiche(
    cadreSalon(
      app,
      'Wi-Fi introuvable',
      el(
        'div',
        { class: 'rangee' },
        bouton('Retour', () => app.titre(), 'btn principal'),
      ),
    ),
  );

function nomDuHeros(app: App, heros: string): string {
  return nettoiePseudo(app.ressources.personnages.get(heros)?.fiche.name ?? heros);
}

function boutonsHote(app: App, hote: Hote, ia: string): HTMLElement {
  const place = (): PlaceSalon => ({ nom: nomDuHeros(app, ia), heros: ia, ia: true, version: __VERSION__ });
  return el(
    'div',
    { class: 'rangee' },
    boutonIcone('plus', 'IA', () => hote.ajouteIA(place())),
    boutonIcone('moins', 'IA', () => hote.retireIA()),
    boutonIcone(
      'jouer',
      'Lancer',
      () => {
        if (hote.places().length < 2) hote.ajouteIA(place());
        aFermer = null;
        app.lance(hote.lance(), null);
      },
      'btn principal',
    ),
  );
}

async function heberge(app: App, heros: string): Promise<void> {
  const hote = new Hote({ nom: nomDuHeros(app, heros), heros, ia: false, version: __VERSION__ });
  const dessine = (): void => {
    const places = hote.places();
    const libres = LISTE_HEROS.filter((h) => !places.some((p) => p.heros === h.id));
    const iaSuivante = libres[Math.floor(Math.random() * libres.length)]?.id ?? 'mat';
    affiche(
      cadreSalon(
        app,
        `${places.length} / ${JOUEURS_MAX}`,
        listePlaces(app, places),
        boutonsHote(app, hote, iaSuivante),
      ),
    );
  };
  hote.onChange = dessine;
  aFermer = () => hote.ferme();
  affiche(cadreSalon(app, '…'));
  try {
    await hote.ouvre();
    dessine();
  } catch {
    hote.ferme();
    echec(app);
  }
}

async function rejoins(app: App, recherche: Recherche, id: string, heros: string): Promise<void> {
  const annonce = recherche.parties.get(id);
  if (!annonce) return;
  affiche(cadreSalon(app, `${annonce.nom} …`));
  try {
    const lien = new LienHote(await recherche.rejoins(annonce, nomDuHeros(app, heros)));
    recherche.ferme();
    lien.onSalon = (places) =>
      affiche(
        cadreSalon(
          app,
          annonce.nom,
          listePlaces(app, places),
          el('div', { class: 'attente' }, 'En attente de l’hôte…'),
        ),
      );
    aFermer = () => lien.ferme();
    lien.onDebut = (session) => {
      aFermer = null;
      app.lance(session, null);
    };
    lien.onPerdu = () => app.titre();
    lien.salue(nomDuHeros(app, heros), heros);
  } catch {
    recherche.ferme();
    echec(app);
  }
}

async function cherche(app: App, heros: string): Promise<void> {
  const recherche = new Recherche();
  const dessine = (): void => {
    const parties = [...recherche.parties.values()].filter((p) => p.joueurs < JOUEURS_MAX);
    affiche(
      cadreSalon(
        app,
        'Wi-Fi',
        el(
          'div',
          { class: 'rangee', style: 'flex-direction:column' },
          ...parties.map((p) =>
            boutonIcone(
              'jouer',
              `${p.nom}  ${p.joueurs}/${JOUEURS_MAX}  v${p.version}`,
              () => void rejoins(app, recherche, p.id, heros),
            ),
          ),
          parties.length === 0 ? el('div', { class: 'attente' }, 'Recherche…') : null,
        ),
        boutonIcone(
          'plus',
          'Créer une partie',
          () => {
            recherche.ferme();
            void heberge(app, heros);
          },
          'btn principal',
        ),
      ),
    );
  };
  recherche.onChange = dessine;
  aFermer = () => recherche.ferme();
  dessine();
  try {
    await recherche.ouvre();
  } catch {
    recherche.ferme();
    echec(app);
  }
}

/** Entrée du mode Wi-Fi : choix du héros, puis liste des parties du réseau. */
export function ouvreSalon(app: App): void {
  app.choixHeros('Continuer', (heros) => void cherche(app, heros));
}
