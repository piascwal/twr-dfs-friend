# Tower Defense Friends

Un mélange de tower defense, de LoL et de jeu de construction, au ton décalé, en vue isométrique : chaque
joueur fait grandir le **quartier** de son héros (un personnage de Fighting Friends) dans un coin de la
ville, ses **recrues** partent toutes seules par trois avenues, et il pilote son héros au joystick.
Le dernier QG debout gagne. Chaque joueur voit son propre QG dans le coin gauche de l'écran (la vue est
tournée d'un quart de tour selon son coin).

Jeu web plein écran, paysage, jouable au tactile et au clavier, en solo contre l'IA (1 contre 1 ou à 4)
ou en multijoueur sur le même Wi-Fi grâce à [lan-kit](https://github.com/piascwal/lan-kit).

## Principe

- **Ressources** : matériaux, argent et réputation. Le QG en produit un peu, l'atelier, le commerce et le
  monument davantage ; les recrues adverses abattues rapportent argent et réputation. La réputation (gagnée en combattant et avec la statue) paie la boutique du héros. Un héros qui n'a pas encore ses
  bâtiments, recrues ou attaques dans la banque prend les éléments `defaut-*` (blanc pur peint à la couleur de l'équipe,
  `src/rendu/equipe.ts`). En fin de partie, la caméra montre le QG qui saute avant l'écran de victoire ou de défaite. L'écran de fin montre le bilan de chaque joueur.
- **Ressenti** : chiffres de dégâts, éclair sur ce qui est touché et secousse (`src/rendu/coups.ts`) ; une capacité
  tenue montre sa zone et part quand on lâche (`src/rendu/apercu.ts`) ; un bâtiment attaqué hors de l'écran donne
  une alerte et un point sur la minicarte, les objectifs neutres montrent leur compte à rebours (`src/rendu/alertes.ts`).
- **Fiches** : toucher un bâtiment ouvre sa fiche (rôle, niveau, ce qu'il fait, PV), le portrait celle du
  héros (caractéristiques, capacités, talents, objets). La minicarte se touche pour regarder ailleurs ; le
  portrait (ou Espace, ou un déplacement) ramène la vue sur le héros.
- **Quartier** : 9 emplacements autour du QG. Atelier, commerce, vestiaire (recrues), tour de garde, puis
  stand de tir et laboratoire (âge 2), monument (âge 3). Le niveau maximal d'un bâtiment dépend de l'âge.
- **Âges** (1 à 4) et **recherches** par paires : prendre l'une ferme l'autre, chaque joueur suit sa voie.
- **Avenues** : une tour de défense par avenue (l'icône de tour sur son toit) ; l'abattre chez un voisin
  donne des super-recrues sur cette avenue. À 15 min, l'**heure de pointe** durcit les vagues ; à 25 min, la
  **finale** fait monter toutes les 2 min les dégâts contre les bâtiments, pour qu'une partie finisse toujours.
- **Solo** : 1 contre 1 ou à 4, en Facile, Normal ou Difficile (production, XP et réactivité des IA,
  `DIFFICULTES`). **Rattrapage** (`src/simulation/difficulte.ts`) : un joueur en retard de 2 niveaux gagne 30 %
  d'XP en plus ; en Normal et Difficile, les héros IA se liguent contre un meneur qui s'envole.
- **Retour au QG** : bouton maison à droite du portrait (ou T) : le héros rentre à pied par le chemin le plus court
  (`prochainPas`), le bouton reste allumé ; le diriger soi-même ou rappuyer arrête le retour.
- **Préchargement** : avant la carte, les images de quartier des héros en jeu et les éléments communs sont chargés et
  décodés (`rendu/prechargement.ts`, barre de chargement) ; les quartiers des héros absents ne le sont jamais.
- **Poses du héros** (planches iso de la banque, `src/rendu/poses-heros.ts`) : repos, marche, attaque et capacités ;
  touché quand il prend un coup à l'arrêt, KO joué une fois puis fondu quand il tombe, victoire pour le héros gagnant.
- **Cible** : toucher un ennemi (héros, recrue, bâtiment) le désigne ; le héros le vise en priorité (attaques et
  capacités) tant qu'il est à portée raisonnable. Le toucher à nouveau annule.
- **Antennes** : une antenne capturée rapporte de l'argent, écrit à son pied.
- **Musique** : boucle de fête synthétisée (`src/moteur/musique.ts`) qui s'étoffe à 4 min puis à l'heure de
  pointe ; coupée en pause, en arrière-plan, et par le réglage Musique.
- **Héros** : un kit tiré du thème de chacun (`src/donnees/kits.ts`) dans une famille (mêlée au contact,
  distance et soutien qui tirent), effets de la planche `<perso>-attaques` de la banque (ligne 0 base, 1 et 2
  capacités, 3 ultime ; dessin de secours sans planche) ; niveaux et XP, capacités et ultime (niveau 6), talents aux niveaux pairs (3 cartes : attaque,
  défense, équipe ; une petite pastille sur le portrait, les cartes sont dans la fiche du héros), objets trouvés dans les
  colis. Camps neutres, deux zones de boss gardées par un chef, boss central et antennes relais à capturer,
  sous le brouillard.
- **Équité** : la mascotte change de scène à chaque fois (deux scènes symétriques), le boss apparaît au centre
  ou dans une des deux clairières, tiré au sort et montré une minute avant ; tous les lieux sont accessibles à
  pied (test `tests/equite.test.ts`).
- Les images (bâtiments par quartier, tours, terrain, effets) viennent de la collection `quartiers/` de
  sprite-bank ; tant qu'une image manque, le jeu dessine un volume simple aux couleurs du quartier.

Les commandes sont dans le jeu : **Réglages > Commandes**.

## Commandes de développement

```bash
npm install
npm run dev        # récupère les images de sprite-bank, puis lance Vite
npm run check      # types, lint, format, tests
npm run build      # dist/ (avec version.json)
```

`npm run sprites` (lancé avant `dev` et `build`) télécharge le tag le plus récent `v2.x` de sprite-bank et
copie dans `public/sprites/` (non versionné) les seules images demandées par
`sprite-bank/games/twr-dfs-friend.json`.

Publication : chaque push sur `main` lance le workflow **Publier sur GitHub Pages** ; le relancer à la main
pour récupérer de nouvelles images de la banque.

## Architecture

| Dossier           | Rôle                                                                                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/donnees/`    | Réglages : bâtiments, héros et capacités, couleurs, nombres du jeu                                                                                                     |
| `src/simulation/` | Règles pures et testées : état, carte, économie, vagues, combat, héros, IA, pas de partie                                                                              |
| `src/moteur/`     | Boucle, écran, audio synthétisé, chargement des sprites, version et mise à jour                                                                                        |
| `src/rendu/`      | Vue isométrique : sol lisse (textures peintes de la banque si présentes) et avenues tracées, relief, objets de décor, bâtiments, unités, effets, brouillard, minicarte |
| `src/ui/`         | Menus, choix du héros, HUD, icônes, panneau du quartier, fiches, talents, réglages                                                                                     |
| `src/jeu/`        | Enchaînement des écrans, sessions (solo / hôte / invité), commandes, salon Wi-Fi                                                                                       |
| `src/reseau/`     | Protocole lan-kit : annonces, messages validés, instantanés de l'état                                                                                                  |

La simulation avance par pas fixes de 1/20 s à partir de **commandes** (déplacer, capacité, construire,
améliorer, âge, recherche, entraînement, talent). En Wi-Fi, l'hôte fait tourner la simulation, reçoit les commandes des invités (le siège
est imposé par la liaison) et leur envoie l'état dix fois par seconde ; tout message reçu est validé et borné.

La version (`package.json`) et le commit sont affichés sur l'écran titre et dans Réglages ; le jeu vérifie
`version.json` en tâche de fond et propose « Mettre à jour » hors partie.
