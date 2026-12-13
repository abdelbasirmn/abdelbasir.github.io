# Validation — NOVA V9 Public Demo
- Installation propre npm ci : réussie.
- Compilation Angular strictTemplates : réussie.
- 10 assertions métier TypeScript : réussies (contrats, calendrier, états inconnus, couverture, recalcul compétences/familles et bornes).
- Démarrage du serveur HTTP local et disponibilité de index.html, main.js, polyfills.js et styles.css : réussi sur Linux.
- Pas de vraie API OpenAI, pas de données personnelles, pas de backend Pro publié.
- Windows non exécuté ici ; le lanceur utilise Python 3 et la bibliothèque standard.

## Correctif de publication
- Le premier déploiement a révélé NG0908 (initialisation Angular). Activation explicite du mode zoneless Angular et suppression du polyfill Zone.js ; noms d'assets avec empreinte de contenu.
- Test du bundle compilé sous DOM simulé (jsdom) : affichage tableau de bord, 9 offres, filtrage, détail, génération du dossier, approbation et suivi réussis, aucune erreur JavaScript observée.
