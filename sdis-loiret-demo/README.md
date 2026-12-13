# Démo portfolio · Pilotage multi-agents SDIS Loiret

Cette adaptation reprend l’interface et les fixtures synthétiques du ZIP V4. Elle simule le parcours dans l’onglet du visiteur. GitHub Pages sert le bundle Angular, sans backend FastAPI, exécution LangGraph, base PostgreSQL ni appel GitHub réel. Le PDF est produit à partir des résultats de la simulation.

## Reconstruction

Dans `source`, exécuter `npm ci --legacy-peer-deps`, puis `npm run build`. Copier `dist/pilotage/browser/index.html`, `main.js` et `styles.css`, ainsi que `dist/pilotage/3rdpartylicenses.txt`, à la racine de ce dossier. Le lien du portfolio ouvre cette racine et le logo ramène à sa section Projets.
