# Maquette d'Ezo

**Code jetable.** Cette branche garde la maquette qui a servi à valider la carte. Elle ne sera ni maintenue ni fusionnée dans `main`.

Ouvrir `index.html` dans un navigateur. Toutes les réponses affichées sont fictives.

- **Question** : à quoi ressemble une carte des coupures simple, lisible sur téléphone ?
- **Retenu** : carte SVG sans tuiles, panneau séparé de la carte, nuances selon le nombre de réponses, « Ma zone », quartiers découpés plus finement.
- **À changer dans l'application** : définir sa zone avant de voir la carte en direct, onglets « Ma zone » et « En ce moment », boutons « Oui, j'ai du courant » et « Non, pas de courant ».

`template.html` contient l'interface. `build.py` montre comment les contours ont été assemblés. Les données brutes qu'il lit ne sont pas incluses.

## Données

- Quartiers de Lomé, points de lieux, côte et eau : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), licence ODbL.
- Limites administratives : [HDX, COD-AB Togo](https://data.humdata.org/dataset/cod-ab-tgo), licence CC BY-IGO.
- Le découpage des grands cantons est calculé à partir de ces deux sources. Ses limites sont provisoires et ne sont pas officielles.

Le code est sous licence AGPL-3.0. Elle ne couvre pas les données.
