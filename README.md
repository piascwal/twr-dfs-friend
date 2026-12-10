# Tower Defense Friends

Un mélange de tower defense, de LoL et de jeu de construction, au ton décalé : chaque joueur fait grandir
son **QG de soirée** dans un coin de la ville, ses **fêtards** partent tout seuls mettre le bazar chez les
voisins par trois avenues, et il pilote son **héros** (un personnage de Fighting Friends) au joystick.
Le dernier QG debout gagne.

Jeu web plein écran, paysage, jouable au tactile et au clavier, en solo contre l'IA (1 contre 1 ou à 4)
ou en multijoueur sur le même Wi-Fi grâce à [lan-kit](https://github.com/piascwal/lan-kit).

## Principe

- **Ressources** : pizzas 🍕 (food-truck), matos 🛹 (skateshop), thunes 💶 (buvette). Le QG en produit un peu.
- **Bâtiments** sur 8 emplacements autour du QG, 3 niveaux chacun ; la salle des fêtes 🪩 envoie des fêtards
  à chaque vague, la sono 🔊 défend. Le QG lui-même tire et envoie des fêtards (plus à chaque niveau).
- **Vagues** toutes les 25 s, réparties sur les trois avenues ; bouton ⚔️ / 🛡️ pour attaquer ou garder le QG.
- **Héros** : 14 personnages, deux capacités chacun (tir, zone, ruée, soin), réapparition au QG.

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

| Dossier           | Rôle                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `src/donnees/`    | Réglages : bâtiments, héros et capacités, couleurs, nombres du jeu                        |
| `src/simulation/` | Règles pures et testées : état, carte, économie, vagues, combat, héros, IA, pas de partie |
| `src/moteur/`     | Boucle, écran, audio synthétisé, chargement des sprites, version et mise à jour           |
| `src/rendu/`      | Dessin en vue trois quarts : sol, bâtiments, personnages, projectiles, minicarte          |
| `src/ui/`         | Menus, choix du héros, HUD, joystick, panneau de construction, réglages                   |
| `src/jeu/`        | Enchaînement des écrans, sessions (solo / hôte / invité), commandes, salon Wi-Fi          |
| `src/reseau/`     | Protocole lan-kit : annonces, messages validés, instantanés de l'état                     |

La simulation avance par pas fixes de 1/20 s à partir de **commandes** (déplacer, capacité, construire,
améliorer, posture). En Wi-Fi, l'hôte fait tourner la simulation, reçoit les commandes des invités (le siège
est imposé par la liaison) et leur envoie l'état dix fois par seconde ; tout message reçu est validé et borné.

La version (`package.json`) et le commit sont affichés sur l'écran titre et dans Réglages ; le jeu vérifie
`version.json` en tâche de fond et propose « Mettre à jour » hors partie.
