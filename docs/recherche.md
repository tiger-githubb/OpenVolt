# Comment savoir si une estimation est utile ?

[Accueil](../README.md) · [Inventaire des sources](sources.md) · [Feuille de route](roadmap.md)

La première question est de savoir ce que les signaux automatiques apportent aux déclarations des habitants. Une détection plus rapide perd de son intérêt si elle multiplie les fausses alertes ou exclut les quartiers peu connectés.

## Expériences proposées

Ces expériences restent à discuter. La première étape consiste à décrire les situations sur papier, avec des données fictives.

| Question                                                  | Comparaison envisagée                                                                                                                                 | Résultat à examiner                                                                   |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Peut-on distinguer panne Internet et coupure électrique ? | Comparer une perte de réseau chez un seul fournisseur avec une coupure touchant plusieurs fournisseurs. Faire varier les confirmations des habitants. | Fausses alertes électriques et incidents manqués                                      |
| Quelle taille de zone choisir ?                           | Représenter le même incident par quartier et par cellules de tailles différentes. Inclure deux rues voisines alimentées différemment.                 | Étendue surestimée, zones inconnues et risque d’identifier un foyer                   |
| Quand une observation devient-elle trop ancienne ?        | Faire varier la durée de validité des indices pendant une panne longue, puis un rétablissement partiel.                                               | Temps passé à afficher un état erroné ou inconnu                                      |
| Quel effet produit une perte de connectivité ?            | Décaler la réception des mêmes observations jusqu’au retour d’Internet.                                                                               | Retard de détection et incidents créés à tort au retour du réseau                     |
| Un signal supplémentaire justifie-t-il son coût ?         | Comparer les seuls signalements manuels avec les mêmes signalements enrichis d’une source à la fois.                                                  | Gain de précision et de délai, consommation, coût et données personnelles nécessaires |

## Difficultés à prendre en compte

- **Couverture inégale.** Un quartier très actif produit davantage de signalements. Comparer les résultats selon la densité d’observations et publier aussi la part de temps où le système s’abstient.
- **Dépendance entre sources.** Deux services peuvent décrire la même perturbation réseau. Documenter l’origine des mesures avant d’accorder davantage de confiance à leur concordance.
- **Erreurs et abus.** Examiner les effets d’un doublon, d’une erreur de quartier et d’un afflux de fausses déclarations. Chercher des protections compatibles avec une participation sans suivi individuel durable.
- **Contraintes des appareils.** Documenter séparément les possibilités du web, de la PWA, d’Android et d’iOS, y compris hors ligne, en arrière-plan et lorsque les permissions sont refusées.
- **Limites du terrain.** Définir ce que signifie « avoir du courant » pour un foyer équipé d’une alimentation de secours. Une question mal formulée pourrait fausser toutes les confirmations.

## Comment interpréter les résultats futurs ?

Les scénarios fictifs permettent de repérer les erreurs de raisonnement. Pour mesurer la fiabilité sur le terrain, il faudra ensuite disposer d’incidents documentés indépendamment des signaux évalués, ainsi que de périodes où la présence de courant est établie. Une annonce de travaux seule ne suffit pas.

Avant chaque comparaison, préciser comment rapprocher deux incidents dans l’espace et le temps. Distinguer les alertes correctes parmi les alertes émises, les incidents détectés parmi les incidents connus, et les délais de détection et de rétablissement. Pour chaque niveau de confiance, examiner la fréquence des estimations correctes et le nombre de cas disponibles.

Documenter aussi les résultats négatifs. Si une source apporte peu d’information ou exige une collecte disproportionnée, expliquer pourquoi l’écarter.
