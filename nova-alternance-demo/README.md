# NOVA Alternance Agent — V9 Public Demo (Career)

Démo publique dérivée du projet NOVA Alternance Agent V9 Pro fourni. Elle reprend Angular 19, le design CSS et les routes des six espaces de la version locale, avec des composants allégés et des données intégralement fictives.

## Tester immédiatement
- **En ligne :** https://abdelbasirmn.github.io/abdelbasir.github.io/nova-alternance-demo/
- **Windows local :** extraire le ZIP, installer Python 3 si nécessaire, double-cliquer sur DEMO.cmd. Ouvrir http://127.0.0.1:4200 ; Ctrl+C pour arrêter.
- **Autre OS :** `python3 -m http.server 4200 --bind 127.0.0.1 --directory public`, puis ouvrir http://127.0.0.1:4200.
- L'interface compilée se trouve dans public/. Pas de npm ni de clé API pour la tester. Ne pas ouvrir l'index via file:// : les modules JavaScript nécessitent HTTP.

## Parcours interactif
1. Tableau de bord : statistiques calculées et actions prioritaires.
2. Profil & CV : trois étapes, compétences, familles, contrats, calendrier, mobilité ; faits du CV synthétique à confirmer.
3. Recherche : campagne simulée, neuf annonces fictives, critères et scores calculés, couverture des informations, favoris, sélection et aperçu d'un lot de doublons.
4. Candidatures : création de dossiers, CV et lettre texte simulés, édition, relecture et approbation, téléchargement, suivi et export CSV.
5. Entreprises : catalogue fictif et candidature spontanée.
6. Paramètres : architecture, informations de confidentialité, réinitialisation ; API désactivée.

## Architecture et limites
L'édition Pro repose sur Angular + FastAPI, SQLAlchemy/Alembic, SQLite ou PostgreSQL, worker et OpenAI facultatif. La démo est une application Angular autonome. L'évaluation TypeScript adapte cinq pondérations Pro (missions 35 %, compétences 30 %, niveau 15 %, localisation 10 %, conditions 10 %) ; les règles Python complètes, l'authentification, la recherche web, l'API LLM et les exports PDF/DOCX de production ne sont pas exécutés. Les lettres utilisent des gabarits déterministes. Les intitulés, dates et entreprises du corpus ne constituent pas des offres réelles. Aucun envoi ni stockage distant. L'état est en mémoire et disparaît au rechargement. Aucun CV personnel à importer.

## Développer
Node.js 24 recommandé.
```sh
npm ci
npm test
npm run build
```
La compilation produit dist/nova/browser/ ; déployer ces fichiers à la racine du sous-dossier nova-alternance-demo/ sur GitHub Pages, et conserver le base href relatif. Le fichier 3rdpartylicenses.txt est généré dans dist/nova/. Le dossier public/ fourni est issu du build et peut être servi directement.

Correctif de publication : démarrage Angular zoneless explicite, fichiers compilés à noms versionnés pour éviter le cache.
