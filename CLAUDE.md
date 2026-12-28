# Tower Defense Friends — consignes pour les agents

- Lire `README.md` avant toute modification.
- Toute modification se termine par `npm run check` (types, lint, format, tests) ; `npm run format` pour formater.
- Aucun fichier au-delà de 300 lignes de code (ESLint `max-lines`), fonctions courtes, une responsabilité par module.
- Aucune image ni modèle dans ce dépôt : tout vient de sprite-bank (`sprites.json`, besoins publiés dans
  `sprite-bank/games/twr-dfs-friend.json`). Une image manquante s'ajoute à la banque.
- Les règles de jeu restent pures dans `src/simulation/` (sans DOM ni canvas) et les nombres de réglage dans `src/donnees/`.
- Les commandes (touches, gestes) sont décrites seulement dans `src/jeu/commandes.ts`.
- Chaque livraison incrémente `version` dans `package.json` (correctif = patch, nouveauté = mineure).
- Un changement du protocole réseau incrémente `APP.version` dans `src/reseau/protocole.ts`.
- **La fluidité sur téléphone passe avant tout** : pas de personnage en 3D, pas de lumière ni d'ombre calculée pendant la partie.
- Direction artistique : épopée héroïque et colorée. Le monde est sculpté en 3D puis **peint d'avance** (`cuisson/`, images dans
  `sprite-bank/cartes/`) ; les personnages sont les images 2D de la banque. Interface nuit et or (`src/ui/base.css`). Textes et
  commentaires en français.
- Changer le terrain, le décor ou une sculpture oblige à relancer `npm run cuisson` et à publier la banque avant le jeu.
- `src/` n'importe jamais `cuisson/`. Ce qui s'anime dans le monde s'écrit en recette d'effet (`src/monde/effets/recettes.ts`).
- Le solo doit rester jouable sans réseau : toute image nouvelle doit être reconnue par `sorteDe` (`src/hors-ligne/tri.ts`).
- On ne construit un bâtiment neuf qu'à la base ; l'améliorer se fait de n'importe où. On se déplace au clic.
