# Comment estimer l’état électrique d’une zone ?

[Accueil](../README.md) · [Sources envisagées](sources.md) · [Questions de recherche](recherche.md)

Un téléphone qui quitte le Wi-Fi peut simplement avoir quitté la maison. Pour estimer ce qui se passe dans un quartier, OpenVolt devra rapprocher plusieurs observations et examiner les autres explications possibles.

> Cette page décrit la réflexion à long terme, avec plusieurs sources. Les états et seuils de la V1 sont dans le [brief](brief-v1.md), et les termes dans le [glossaire](../GLOSSARY.md).

## Un incident fictif, minute par minute

Les heures et les niveaux de confiance illustrent le raisonnement. Aucun seuil de détection n’est fixé.

| Heure     | Observations dans un secteur fictif                                                                               | Ce que la carte pourrait indiquer                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 18 h 00   | Plusieurs appareils passent du Wi-Fi au réseau mobile. Ils utilisent le même fournisseur d’accès fixe.            | État électrique inconnu. Une panne Internet reste plausible.                                                                                   |
| 18 h 04   | Des habitants de plusieurs rues signalent une coupure. Des connexions d’un autre fournisseur disparaissent aussi. | Coupure probable, confiance modérée. Dernière observation à 18 h 04.                                                                           |
| 18 h 12   | À l’ouest, des habitants signalent le retour du courant. À l’est, les signalements de coupure continuent.         | Rétablissement probable à l’ouest si les données permettent de distinguer les deux secteurs. Sinon, afficher les observations contradictoires. |
| 18 h 20   | Un message reçu en retard décrit une coupure observée à 18 h 02.                                                  | Compléter l’historique sans présenter ce message comme une nouvelle coupure.                                                                   |
| Plus tard | Les observations de l’est deviennent trop anciennes.                                                              | État actuel inconnu à l’est. L’heure de fin de la coupure reste inconnue.                                                                      |

## De l’observation à la carte

1. **Situer l’observation.** Retenir une zone suffisamment large, la nature du signal, l’heure du fait et l’heure de réception. Appliquer les [principes de confidentialité](confidentialite.md) dès cette étape.
2. **Regrouper les indices proches.** Comparer les observations dans le temps et l’espace. Repérer les doublons et les causes communes. La perte du Wi-Fi et le passage au réseau mobile d’un même appareil peuvent décrire un seul événement.
3. **Comparer les explications.** Examiner une coupure électrique, un incident chez un opérateur, un événement isolé et une couverture insuffisante. Rechercher aussi les indices qui contredisent l’hypothèse dominante.
4. **Estimer et expliquer.** Proposer un état par zone, indiquer la confiance, dater les dernières observations utiles et résumer les raisons de l’estimation sans exposer les personnes.
5. **Réviser l’incident.** Mettre à jour son étendue et ses bornes temporelles à mesure que les informations arrivent. Chercher des signes positifs de rétablissement avant de conclure au retour du courant.

## Ce que signifie une estimation

L’**état** pourrait prendre trois valeurs publiques simples — courant probablement disponible, coupure probable ou état inconnu. Le rétablissement décrit le passage d’une coupure à une disponibilité probable. Un incident Internet peut expliquer certains signaux même si l’état électrique reste inconnu.

La **confiance** exprime à quel point les indices soutiennent l’estimation. Elle dépendrait de leur fiabilité, de leur indépendance, de leur répartition et des contradictions. Un pourcentage demanderait une comparaison préalable avec des événements documentés.

La **fraîcheur** indique l’âge des observations. Une coupure bien documentée hier ne renseigne guère sur la situation actuelle. Les délais au-delà desquels une estimation expire restent à étudier.

## De la carte à l’historique

Si le dernier constat de courant disponible date de 17 h 50 et le premier constat de coupure de 18 h 04, le début se situe quelque part dans cet intervalle. Conserver cette incertitude évite de donner une durée artificiellement précise.

Une statistique publique devrait afficher la part du temps observé à côté de la disponibilité estimée. Sur 24 heures, avec 8 heures de courant probable, 2 heures de coupure probable et 14 heures inconnues, on peut décrire **8 heures de disponibilité sur 10 heures renseignées**. Les 14 heures restantes empêchent de conclure sur la journée entière.
