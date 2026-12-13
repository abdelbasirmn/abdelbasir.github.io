# Démo portfolio · Pilotage multi-agents SDIS Loiret V4

La racine de cette démo ouvre l’interface Angular du ZIP V4 sur `#/projects`. La navigation reprend les écrans de la V4, avec des workflows, des documents, des contrôles qualité, des décisions, des rapports, des notifications, de l’observabilité et des réglages dans un espace fictif par onglet.

GitHub Pages sert le frontend compilé. L’adaptateur `source/src/api.ts` implémente la simulation dans le navigateur, et `browser-domain.ts` contient ses calculs et les exports. Les agents et le catalogue des huit workflows proviennent du ZIP V4. Les opérations GitHub, les comptes et les points de reprise sont fictifs. L’index documentaire local accepte les fichiers Markdown, TXT et CSV. Les planifications sont des réglages de démonstration. La version Docker reste nécessaire pour exécuter FastAPI, LangGraph et PostgreSQL.

## Reproduire le déploiement

Dans `source`, exécuter `npm ci --legacy-peer-deps`, puis `npm run build`. Copier `dist/pilotage/browser/` et le fichier de licences généré dans ce dossier. Le routage par fragment permet l’ouverture directe des écrans sur GitHub Pages.
