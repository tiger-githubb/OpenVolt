# 0001 : Hono, Cloudflare Workers et D1

- Date : 2026-12-30
- Statut : acceptée

## Contexte

OpenVolt démarre avec un budget de 0 $. La V1 doit recevoir des signalements citoyens et afficher des états par zone. Convex était la piste envisagée pour le backend et le temps réel.

## Décision

- API avec Hono sur Cloudflare Workers.
- Base Cloudflare D1, avec Drizzle.
- Monorepo pnpm et TypeScript.
- Mise à jour de la carte par polling versionné.
- Code sous licence AGPL-3.0.

## Raisons

- Hono fonctionne aussi sur Node.js, ce qui garde l'API portable.
- D1 repose sur SQLite et ses données peuvent être exportées en SQL.
- Un état de zone demande plusieurs signalements. Un délai d'environ une minute reste acceptable.

## Conséquences

- Les quotas gratuits de Workers et D1 limitent le trafic et doivent être suivis.
- Passer à PostgreSQL demanderait d'adapter les schémas Drizzle et les migrations.
- Le temps réel n'est pas fourni par la base, contrairement à Convex.

## Quand revoir cette décision

- Les quotas gratuits sont régulièrement atteints.
- Un délai d'une minute devient gênant pour les habitants. Les Durable Objects avec WebSocket seront alors étudiés.
