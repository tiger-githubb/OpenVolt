# Design system

Il vit dans `packages/ui`. Ce guide fixe les règles ; les valeurs exactes sont dans `packages/ui/src/styles.css`. Ezo utilise **shadcn/ui**, **Tailwind CSS 4**, la police **Geist** hébergée avec l'application et les icônes **Lucide**.

## Principes

- **L'état d'abord.** On comprend la situation avant de voir une action.
- **La carte d'abord.** Le panneau se cache et se rouvre. Une fois caché, il ne reste sur la carte que le bouton qui le rouvre et les sources.
- **Le moins de texte possible.** Une phrase reste seulement si elle change ce que la personne fait. Les précisions vont dans « Légende et infos ».
- **Peu d'éléments.** Une seule question ou action principale par écran. « Oui » et « Non » ont la même importance.
- **Le panneau se détache de la carte**, en clair comme en sombre.
- **Clair par défaut.** Le thème du téléphone ne compte pas. Un bouton de la carte passe en sombre, et ce choix est retenu.
- **La couleur a un sens.** Le vert, le jaune et l'orange sont réservés aux états. Le reste de l'interface est neutre.
- **Un état se lit sans couleur**, grâce à son texte.

## Couleurs

Les composants utilisent des noms de rôle, jamais une valeur écrite sur place. Chaque rôle a une version claire et une version sombre.

- **Interface** : les rôles de shadcn (`background`, `foreground`, `muted`, `border`, `primary`…).
- **Carte** : eau, terre, contour, limite provisoire, zone ouverte sans état, zone verrouillée, noms des alentours.
- **États** : la teinte dépend du nombre de téléphones pris en compte.

| État                    | Teinte                      | Paliers           |
| ----------------------- | --------------------------- | ----------------- |
| Coupure à confirmer     | Jaune, du pâle au soutenu   | 1, 2              |
| Coupure probable        | Orange, du clair au profond | 3 à 4, 5 à 9, 10+ |
| Électricité à confirmer | Vert pâle, puis moyen       | 1, 2              |
| Électricité disponible  | Vert, vif puis soutenu      | 3 à 5, 6+         |
| On ne sait pas          | Blanc cassé                 | aucun             |
| Pas encore ouvert       | Gris, avec un cadenas       | aucun             |

Le courant noté par l'équipe prend le premier vert d'« Électricité à confirmer ». La fiche dit d'où il vient.

## Composants

1. Chercher d'abord un composant existant dans `packages/ui`, puis dans shadcn.
2. Ajouter un composant shadcn avec sa commande officielle, seulement quand un écran l'utilise.
3. Créer une variante si la différence sert à plusieurs écrans.
4. Garder dans `apps/web` ce qui parle de zones ou de signalements, comme la carte ou la fiche d'une zone.

Une icône représente une chose reconnaissable. Seule, elle sert aux gestes courants : fermer, revenir, modifier, zoomer. Le bouton porte alors un nom accessible. Un bouton au texte court, comme « Oui », porte un nom complet : « Oui, j'ai du courant ».

## Vérifier un écran

- Largeur de 360 px et ordinateur, en clair et en sombre.
- Utilisable au clavier, avec un focus visible.
- Contraste d'au moins 4,5:1 pour le texte et de 3:1 pour les boutons et les champs. Deux nuances voisines de la carte n'ont pas à l'atteindre : le texte les distingue.
- Zones tactiles d'au moins 44 × 44 px pour les boutons. La recherche permet d'atteindre les petites zones de la carte.
- Animations supprimées si le téléphone demande de réduire les mouvements.
- États prévus : chargement, vide, erreur, hors connexion, données anciennes.
