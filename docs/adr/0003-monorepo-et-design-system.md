# 0003 : Paquets partagés et design system

- Date : 2026-12-30
- Statut : acceptée

## Contexte

Des contributeurs vont travailler en parallèle sur le web et l'API. Les règles de confiance et les formats doivent être les mêmes des deux côtés, et l'interface doit rester cohérente. Le brief prévoyait un paquet `contracts` limité aux schémas.

## Décision

- `packages/core` réunit les règles de confiance, les schémas partagés et la liste des zones. Il remplace `packages/contracts`.
- `packages/ui` contient le design system, basé sur shadcn/ui et Tailwind CSS.
- Les applications dépendent des paquets, jamais l'inverse. `apps/web` et `apps/api` ne s'importent pas.
- La carte est dessinée en SVG, sans tuiles ni bibliothèque de cartographie.

## Raisons

- Des règles pures dans un seul paquet se testent sans base ni navigateur.
- shadcn copie le code des composants dans le dépôt : il reste lisible, modifiable et sans service externe.
- La maquette affiche les 107 zones en SVG avec environ 85 Ko de données avant compression.

## Conséquences

- Les composants shadcn sont à maintenir par le projet.
- Le SVG doit être mesuré sur un téléphone d'entrée de gamme avant le lancement.

## Quand revoir cette décision

- La carte devient lente quand d'autres régions s'ouvrent. MapLibre sera alors étudié.
