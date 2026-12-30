# Comment protéger les personnes qui participent ?

[Accueil](../README.md) · [Sources envisagées](sources.md) · [Architecture](architecture.md)

Un quartier, une heure précise et le nom d’un opérateur peuvent suffire à reconnaître une personne dans une zone peu couverte. Les principes suivants doivent guider les discussions avant toute collecte réelle. Les mécanismes de protection restent à concevoir.

> **Règles retenues pour la V1.** Aucun compte, aucune position GPS envoyée, « Ma zone » gardée sur le téléphone, code aléatoire irrécupérable au-delà de 30 jours, signalements conservés pour l’analyse et réservés aux mainteneurs. Le détail est dans le [brief](brief-v1.md) et la [décision 0002](adr/0002-participation-sans-compte.md). Le reste de cette page rassemble les principes à appliquer aux futures sources.

## Donner le choix

- Permettre de consulter la carte sans partager sa position ni activer de collecte automatique.
- Prévoir un signalement manuel par zone, même si la personne refuse la géolocalisation.
- Séparer les choix liés à la localisation ponctuelle, aux signaux réseau et à la recharge. Expliquer pour chacun sa finalité, sa fréquence, sa durée de conservation et ce qui sera rendu public.
- Rendre le retrait du consentement aussi accessible que son activation. Préciser ce qui sera supprimé, ce qui cessera d’être collecté et ce qui peut subsister dans les agrégats déjà publiés.

## Limiter les données à chaque étape

| Étape             | Précaution proposée                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sur l’appareil    | Lorsque c’est possible, convertir la position en zone avant l’envoi et ne transmettre que le changement d’état utile.                                                                       |
| À la réception    | Éviter la conservation des adresses IP brutes, des noms de réseaux Wi-Fi et des identifiants persistants. Examiner aussi les journaux techniques des hébergeurs.                            |
| Pendant l’analyse | Restreindre l’accès aux observations détaillées. Fixer une durée de conservation justifiée pour chaque catégorie, y compris les sauvegardes.                                                |
| À la publication  | Agréger dans l’espace et le temps. Élargir la zone, retarder ou masquer le résultat si trop peu de personnes contribuent. Appliquer les mêmes règles à la carte, à l’historique et à l’API. |

## Un cas à examiner avant toute publication

Une seule personne signale une coupure dans un secteur peu peuplé. Afficher un point à son domicile révélerait sa position. Même un total par quartier pourrait l’exposer si deux consultations successives permettent d’isoler sa contribution.

Il faudra donc examiner les recoupements possibles entre zones, périodes et versions successives des résultats. Si la protection est insuffisante, la carte devrait pouvoir rester muette sur ce secteur.

## Décisions à prendre avant un pilote

Définir les seuils de publication, les durées de conservation, les accès autorisés, les modalités de retrait et de suppression, ainsi que la marche à suivre en cas d’exposition accidentelle. Documenter les responsabilités de l’équipe et examiner les obligations applicables au lieu du pilote.

D’ici là, utiliser des situations fictives dans les discussions publiques. Un dépôt Git conserve l’historique des contributions.
