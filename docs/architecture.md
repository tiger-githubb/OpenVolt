# Quelles responsabilités pour les futures applications ?

[Accueil](../README.md) · [Fonctionnement](fonctionnement.md) · [Feuille de route](roadmap.md)

Le projet envisage plusieurs interfaces qui devront donner une réponse cohérente pour une même zone au même instant. Le découpage ci-dessous décrit des responsabilités à discuter. La structure retenue pour la V1 est décrite dans le [brief](brief-v1.md).

## Parcours envisagé d’une observation

1. **Web, PWA ou application mobile.** Recueillir une déclaration volontaire ou un signal autorisé. Conserver l’heure d’observation si l’envoi doit attendre le retour du réseau.
2. **Réception.** Limiter les données entrantes, repérer les doublons et rapprocher les formats des différentes [sources](sources.md).
3. **Analyse.** Regrouper les observations par zone et par période, comparer les hypothèses et produire une estimation explicable. Distinguer les règles de détection de la présentation sur la carte.
4. **Historique.** Suivre les révisions des incidents et la version de la méthode employée, dans les limites de conservation définies.
5. **Publication.** Appliquer les [règles de confidentialité](confidentialite.md) aux résultats agrégés avant de les diffuser sur la carte, dans les statistiques ou via une API publique.

## Plateformes à comparer

| Interface envisagée       | Usage à explorer                                                       | Question ouverte                                                                     |
| ------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Application web           | Consulter la carte et signaler un incident depuis un lien              | Quel niveau de détail reste utilisable avec peu de débit ?                           |
| Progressive Web App (PWA) | Faciliter les visites répétées et gérer les interruptions de connexion | Comment signaler clairement qu’une carte en cache est ancienne ?                     |
| Android et iOS            | Explorer les signaux facultatifs disponibles sur chaque plateforme     | Quel bénéfice justifierait le développement et la maintenance de deux applications ? |
| API publique              | Réutiliser les estimations et statistiques agrégées                    | Quels regroupements et quotas protègent les habitants et le budget ?                 |

## Monorepo et backend

Un **monorepo** pourrait regrouper les applications et des packages partagés pour les concepts communs, les formats d’échange et les règles d’estimation. La première décision sera d’identifier ce qui doit réellement être partagé entre plusieurs interfaces.

Le backend utilise **Hono sur Cloudflare Workers** avec une base **Cloudflare D1**. Ce choix remplace la piste Convex étudiée au départ. Les raisons, les limites et les conditions de révision sont dans la [décision 0001](adr/0001-stack-technique.md).

Le budget initial de **0 $** doit couvrir l’ensemble du parcours, y compris les fonds de carte, le stockage, le trafic et les sources externes. Si une limite gratuite est atteinte, quelles fonctions pourraient être ralenties ou suspendues ? Comment indiquer que les données ne sont plus à jour ?

La communauté pourra consigner chaque décision avec sa date, les options étudiées, les raisons du choix et les conditions qui justifieraient de le revoir.
