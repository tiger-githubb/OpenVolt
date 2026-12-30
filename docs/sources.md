# Quelles données pourraient aider au Togo ?

[Accueil](../README.md) · [Fonctionnement](fonctionnement.md) · [Confidentialité](confidentialite.md)

Cet inventaire rassemble des pistes. La couverture locale, les délais, les coûts et les droits de réutilisation restent à vérifier pour chaque source. Aucune intégration n’est retenue.

## Observations des habitants

| Observation volontaire              | Utilité envisagée                           | Ambiguïté à lever                                                 |
| ----------------------------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| « Je n’ai plus de courant »         | Repérer le début et l’étendue d’une coupure | La panne peut se limiter à un logement.                           |
| « Je n’ai toujours pas de courant » | Savoir si un incident se poursuit           | Plusieurs confirmations peuvent venir du même lieu.               |
| « J’ai du courant »                 | Chercher les limites de la zone affectée    | Un groupe électrogène ou une batterie peut alimenter le logement. |
| « Le courant est revenu »           | Suivre un rétablissement progressif         | Une rue voisine peut rester coupée.                               |

La personne pourrait choisir un quartier manuellement ou autoriser une localisation ponctuelle. Il faudra distinguer le lieu concerné du lieu d’envoi, notamment si elle s’est déplacée pour retrouver Internet.

## Signaux automatiques à explorer

Leur disponibilité dépendra de la plateforme, des permissions et du contexte d’utilisation. Toute collecte serait facultative.

- **Connectivité.** Étudier les bascules du Wi-Fi vers les données mobiles, les pertes et retours d’accès à Internet et les déconnexions simultanées. Un appareil hors ligne pourrait transmettre son observation plus tard.
- **Fournisseur d’accès.** Examiner si les plages d’adresses IP et les numéros de systèmes autonomes (ASN) aident à repérer un incident commun à un opérateur. L’opérateur mobile observé après une bascule peut différer du fournisseur fixe concerné.
- **Recharge.** Étudier les arrêts et reprises de charge simultanés. Un câble débranché, une batterie externe ou une charge terminée peuvent brouiller ce signal.
- **Autres capacités web et mobiles.** Pour chaque nouveau signal, préciser ce qu’il permettrait de distinguer, son coût en batterie et données mobiles, et les conséquences d’un refus.

## Sources publiques et externes

| Piste                                   | Question à étudier                                                                       | Point à vérifier en priorité                                              |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Cloudflare Radar, IODA                  | Une perturbation Internet plus large pourrait-elle expliquer les déconnexions ?          | Détail géographique et temporel accessible au Togo                        |
| RIPE Atlas                              | Des mesures réseau indépendantes permettent-elles de comparer plusieurs opérateurs ?     | Répartition des sondes et continuité des mesures                          |
| NASA Black Marble / VIIRS               | Les variations de luminosité nocturne aident-elles à étudier certains incidents passés ? | Heure de passage, nuages, résolution et délai de publication              |
| Météo et détection des orages           | Des conditions locales coïncident-elles avec un incident ?                               | Précision spatio-temporelle et risque de confondre coïncidence et cause   |
| Communications publiques de la CEET     | Les zones et horaires annoncés recoupent-ils les observations ?                          | Distinguer une intervention prévue d’une interruption constatée           |
| Publications de l’ARCEP                 | Quelles informations éclairent le contexte des télécommunications ?                      | Période couverte et niveau de détail                                      |
| OpenStreetMap et OpenInfraMap           | Quels repères et éléments d’infrastructure facilitent la lecture de la carte ?           | Complétude locale, actualité et obligations d’attribution                 |
| Données géographiques et démographiques | Où les observations sont-elles sous-représentées ?                                       | Découpage, date et représentativité des données                           |
| Google et autres fournisseurs           | Une donnée publique précise apporte-t-elle une information manquante ?                   | Disponibilité, coût et autorisation de réutilisation et de redistribution |

## Proposer une source

Dans une issue, indiquer le producteur, le lien d’origine, la date de consultation et la question à laquelle la source pourrait répondre. Préciser la couverture au Togo, la fréquence, le délai, les lacunes, la licence, les quotas gratuits et les risques pour la vie privée. Marquer les éléments inconnus comme tels.

Terminer par un cas où cette source pourrait induire OpenVolt en erreur. Les [pistes de recherche](recherche.md) expliquent comment évaluer sa contribution.
