# Tower Defense Friends — consignes pour les agents

- Lire `README.md` avant toute modification.
- Toute modification se termine par `npm run check` (types, lint, format, tests) ; `npm run format` pour formater.
- Aucun fichier au-delà de 300 lignes de code (ESLint `max-lines`), fonctions courtes, une responsabilité par module.
- Aucune image dans ce dépôt : tout vient de sprite-bank (`sprites.json`, besoins publiés dans
  `sprite-bank/games/twr-dfs-friend.json`). Une image manquante s'ajoute à la banque.
- Les règles de jeu restent pures dans `src/simulation/` (sans DOM ni canvas) et les nombres de réglage dans `src/donnees/`.
- Les commandes (touches, gestes) sont décrites seulement dans `src/jeu/commandes.ts`.
- Chaque livraison incrémente `version` dans `package.json` (correctif = patch, nouveauté = mineure).
- Un changement du protocole réseau incrémente `APP.version` dans `src/reseau/protocole.ts`.
- Thème moderne et décalé (fêtes, festival), jamais médiéval ni guerrier, et ZÉRO violence : personne ne frappe
  ni ne donne de coups ; on lance des confettis, des bulles, de la musique. Textes et commentaires en français.
