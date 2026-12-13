# Top Chrono

Site de présentation : **ce qui se passe dans le monde en 10 minutes** (climat, banquise, pollution, impact invisible du numérique).

## Structure
- `index.html` : la page
- `css/style.css` : le design
- `js/main.js` : le chrono, les compteurs, le globe, le duel Ghana / Islande, le calculateur, la banquise
- `js/game.js` : le jeu des différences
- `js/tree.js` : le vieux cèdre qui se dégrade
- `js/estimate.js` : le jeu « Le juste chiffre » (1 à 4 joueurs)
- `img/globe.svg` : le globe (Afrique, Europe, Asie)

## Ajouter la présentation Canva
Dans Canva : **Partager → Voir tout → Intégrer**, copie le lien qui finit par `?embed`,
puis colle-le dans `js/main.js` à la ligne `const CANVA_URL = '';`.

## Raccourcis pendant la présentation
- `Espace` : pause / reprise du chrono
- `←` / `→` : reculer / avancer de 10 secondes (aussi avec les boutons ‹ 10 s et 10 s ›)
- `M` : couper / remettre le son (aussi avec le bouton en bas à droite)
- Boutons **×20** et **×0,5** : accélérer ou ralentir le chrono (second clic : vitesse réelle)

## Sons
Tous les sons sont créés en direct par le code (`js/sound.js`, Web Audio API) : aucun fichier audio.
Le premier écran « Entrer » est nécessaire, car les navigateurs bloquent le son tant qu'on n'a pas cliqué.
