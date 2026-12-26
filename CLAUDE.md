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
- Direction artistique : épopée héroïque en « dessin animé 3D » (façon MOBA), jamais de pixel art ni de visage réaliste ; les 14
  héros sont des figurines compactes au regard adulte, en aplats cernés d'encre : leurs vêtements d'origine (images de
  Fighting Friends) et quelques pièces héroïques (`sculpture/figurine/`). Interface nuit et or (`src/ui/base.css`). Textes et commentaires en français.
- Ce qui se voit dans le monde se sculpte en code (`src/monde/sculpture/`) ou s'écrit en recette d'effet
  (`src/monde/effets/recettes.ts`) ; on ne construit qu'à la base et on se déplace au clic.
