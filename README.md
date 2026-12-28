# Tower Defense Friends

Une bataille de héros vue de dessus, en isométrique, entre tower defense et MOBA : chaque joueur mène son **héros** (un personnage
de Fighting Friends) et défend sa **citadelle** dans un coin de la carte ; ses **gardes** partent tout seuls par trois avenues.
La dernière citadelle debout gagne. Chaque joueur voit sa base à gauche de l'écran (la caméra est tournée selon son coin).

Jeu web plein écran, paysage, jouable au tactile, à la souris et au clavier, en solo contre l'IA (1 contre 1 ou à 4)
ou en multijoueur sur le même Wi-Fi grâce à [lan-kit](https://github.com/piascwal/lan-kit).

## Principe

- **Déplacement au clic** : cliquer ou toucher le sol y envoie le héros, qui contourne les obstacles
  (`simulation/chemins.ts`, `marche.ts`) ; toucher un ennemi l'attaque. Pas de joystick.
- **Vue libre** : glisser le doigt déplace la carte, pincer zoome (molette et bouton du milieu à la souris). Après un ordre
  donné au loin, la vue reste en place et reprend le héros quand il y arrive.
- **Construire à la base** : un bâtiment neuf demande que le héros soit près de sa citadelle (`BASE.rayon`) ; améliorer,
  rechercher et entraîner se font de n'importe où, en touchant le bâtiment. Le bouton Base (B) l'y ramène à pied ; diriger le héros annule le retour.
- **Montée en puissance** : le HUD est centré sur le héros (portrait et XP, vie, statistiques, objets, douze niveaux
  d'ascension avec talents et ultime). Chaque niveau donne un point, à placer sur le héros ou sur la citadelle
  (3 points : âge suivant). Talents aux niveaux pairs (3 cartes), ultime au niveau 6, trois objets de boutique.
- **Ressources** : pierre (Forge), or (Trésor), gloire (combat et Statue du héros ; elle paie la boutique).
- **Base** : 9 emplacements : Forge, Trésor, Salle d'armes, Vigie, puis Portail des arcanes et Observatoire (âge 2),
  Statue du héros (âge 3). **Âges** : Avant-poste, Bastion, Forteresse, Légende. **Recherches** par paires exclusives.
- **Le village sert le héros** : chaque sorte de bâtiment lui donne un avantage par niveau (`donnees/avantages.ts`), le plus
  haut de chaque sorte compte. Chaque niveau a son allure, et des maisons s'ajoutent à chaque âge (`simulation/village.ts`).
- **Avenues** : deux tours chacune, une avancée puis celle qui garde la base ; abattre la seconde donne des colosses. À 15 min l'**heure sombre** durcit les
  vagues ; à 25 min la **finale** renforce les dégâts contre les bâtiments, pour qu'une partie finisse toujours.
- **Monde vivant** (`donnees/creatures.ts`) : meutes de loups près des bases, nids d'araignées, antres de dragonnets, repaires de
  brutes, puis le grand dragon à 6 min. Plus on va vers le centre, plus c'est fort, et tout s'endurcit avec le temps.
- **Fontaines** : deux par coin ; s'y tenir soigne vite, puis elles se remplissent en 40 s.
- **Entre les avenues** : gardiens géants sur leur autel (flamant,
  taureau, cigale : bonus définitif), obélisques à capturer, plantes, hautes herbes, sous la brume.
- **Équité** : gardiens et dragon changent de place, tous les lieux sont accessibles à pied (`tests/equite.test.ts`).
- **Solo** : Facile, Normal ou Difficile (`DIFFICULTES`), avec rattrapage (`simulation/difficulte.ts`).
- **Musique** : épopée synthétisée (`src/moteur/musique.ts`) qui s'étoffe à 4 min puis à l'heure sombre.

## Un monde peint d'avance

La priorité est la **fluidité sur téléphone** : le jeu n'affiche que des images, et rien n'est éclairé ni ombré en route.

- **La carte est sculptée en 3D puis photographiée** sous l'angle exact du jeu (vue de dessus à 45°, sans perspective, 40 pixels par
  mètre), une fois pour chacun des quatre coins. C'est la **cuisson** (`cuisson/`), un outil de développement qui n'est pas
  livré aux joueurs. Ses images vivent dans sprite-bank (`cartes/twr-dfs-friend/`).
- **Le relief est gardé** : chaque image est doublée de ses hauteurs. À l'écran, chaque pixel retrouve ainsi sa place dans le monde
  (`monde/peint/programmes.ts`) : les personnages passent derrière les arbres, l'eau bouge, la brume épouse le sol.
- La carte arrive en tuiles (`monde/peint/carte.ts`) : celles du départ pendant le chargement, les autres en silence ensuite.
- **Bâtiments** (`monde/peint/vignettes.ts`) : une image par palier, dont les étoffes prennent la couleur de l'équipe.
- **Personnages en 2D** (`monde/personnages/`) : les planches isométriques des héros et de leurs troupes, dressées face à nous ; les
  créatures sont sculptées, animées et photographiées par la cuisson (`cuisson/bestiaire.ts`) ; derrière un obstacle, on devine leur silhouette.
- **Héros de papier** (`allure.ts`) : chaque héros pivote comme une feuille quand il change de côté, rebondit en marchant,
  s'étire en frappant et blanchit sous un coup ; sa silhouette s'étend au sol à l'opposé du soleil. Son image garde ses
  couleurs : aucun éclairage n'est posé sur le corps.
- **Effets** (`monde/effets/`) : marques au sol, particules, faisceaux et volumes ; chaque héros a sa recette (`recettes.ts`)
  pour l'attaque de base, les deux capacités et l'ultime.
- **Finesse adaptée** (`monde/moteur.ts`) : la définition baisse toute seule si l'appareil passe sous 45 images par seconde.

### Repeindre la carte

À refaire quand le terrain, le décor ou une sculpture change (`src/monde/relief.ts`, `sol.ts`, `decor.ts`, `cuisson/`) :

```bash
npm i --no-save playwright   # une fois
npm run cuisson              # vignettes et quatre vues, dans ../sprite-bank/cartes/twr-dfs-friend
npm run cuisson -- --vues "" --vignettes citadelle-2,tour   # seulement deux images
npm run cuisson -- --vues "" --vignettes "" --creatures dragon   # une créature
npm run cuisson -- --vues "" --vignettes "" --creatures "" --accueil       # le décor des menus
npm run cuisson -- --vues "" --vignettes "" --creatures "" --icone         # l'icône de l'application
```

## Installé et hors ligne

Le jeu est une application web : l'accueil propose **Installer le jeu**, qui s'ouvre ensuite en plein écran paysage.
Le solo se joue sans réseau dès que l'accueil affiche « Prêt hors ligne » ; le Wi-Fi a toujours besoin d'Internet.

- Le **veilleur** (`src/hors-ligne/veilleur.ts`, construit dans `sw.js`) garde le code et les images sur l'appareil. À la
  construction, `outils/pwa.ts` écrit le manifeste et l'inventaire des fichiers (empreinte de chacun).
- `reserve.ts` télécharge en silence les images du solo (environ 19 Mo), jamais pendant une partie ni si le téléphone
  économise ses données. Ce qui sert au solo est décidé par `sorteDe` (`tri.ts`) : **une nouvelle sorte d'image doit y passer**.
- Une mise à jour ne reprend que les fichiers changés. Trouvée à l'ouverture, elle s'installe seule ; sinon, le bandeau la propose.
- `npm run dev` n'a pas de veilleur : pour l'essayer, `npm run build` puis `npm run preview`.

Les commandes sont dans le jeu : **Réglages > Commandes**.

## Commandes de développement

```bash
npm install
npm run dev        # récupère les images de sprite-bank, puis lance Vite
npm run check      # types, lint, format, tests
npm run build      # dist/ (avec version.json)
```

`npm run sprites` (lancé avant `dev` et `build`) télécharge le tag le plus récent `v2.x` de sprite-bank et
copie dans `public/sprites/` (non versionné) les seuls fichiers demandés par
`sprite-bank/games/twr-dfs-friend.json`.

Publication : chaque push sur `main` lance le workflow **Publier sur GitHub Pages** ; le relancer à la main
pour récupérer de nouvelles images de la banque.

## Architecture

| Dossier           | Rôle                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `src/donnees/`    | Réglages : bâtiments, héros et capacités, couleurs, nombres du jeu                                                  |
| `src/simulation/` | Règles pures et testées : état, carte, économie, vagues, combat, héros, IA, pas de partie                           |
| `src/moteur/`     | Boucle, écran, audio et musique synthétisés, stockage, version et mise à jour                                       |
| `src/monde/`      | Ce qu'on voit : carte peinte, personnages, brume, caméra, effets, et `dessus/` (barres de vie, chiffres, minicarte) |
| `cuisson/`        | Outil qui sculpte et peint la carte et les bâtiments ; jamais livré aux joueurs                                     |
| `src/hors-ligne/` | Application installée : veilleur, réserve d'images, mise à jour, installation                                       |
| `outils/`         | Construction : manifeste et inventaire des fichiers hors ligne                                                      |
| `src/ui/`         | Menus, choix du héros, HUD centré sur le héros, fiches, talents, boutique, icônes, réglages                         |
| `src/jeu/`        | Enchaînement des écrans, sessions (solo / hôte / invité), commandes, salon Wi-Fi                                    |
| `src/reseau/`     | Protocole lan-kit : annonces, messages validés, instantanés de l'état                                               |

La simulation avance par pas fixes de 1/20 s à partir de **commandes** (aller, cibler, capacité, construire,
améliorer, âge, recherche, entraînement, talent). En Wi-Fi, l'hôte fait tourner la simulation, reçoit les commandes des invités (le siège
est imposé par la liaison) et leur envoie l'état dix fois par seconde ; tout message reçu est validé et borné.

La version (`package.json`) et le commit sont affichés sur l'écran titre et dans Réglages ; le jeu vérifie
`version.json` en tâche de fond et propose « Mettre à jour » hors partie.

## Crédits

Icônes : [game-icons.net](https://game-icons.net) (Lorc, Delapouite et contributeurs, CC BY 3.0), dans
`src/ui/icones-jeu.ts` et `icones-talents.ts`. Matières : Poly Haven (CC0). Végétation : Quaternius (CC0). Polices : Skranji et Barlow Condensed (OFL).
