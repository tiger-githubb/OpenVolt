# Contours de la carte

Ce script transforme les données d'OpenStreetMap et de HDX en trois fichiers affichés par la carte, dans `apps/web/src/map/contours/`.

| Fichier                 | Contenu                                                       | Licence                                                 |
| ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------- |
| `openstreetmap.geojson` | 69 quartiers de Lomé, mer et plans d'eau                      | ODbL 1.0, © les contributeurs d'OpenStreetMap           |
| `hdx.geojson`           | 8 cantons ouverts, 37 préfectures et la commune de Lomé       | CC BY-IGO 3.0, OCHA, d'après GAUL                       |
| `provisional.geojson`   | 30 zones découpées dans 9 cantons, et le tracé des pointillés | À vérifier avant publication : combine les deux sources |

Chaque fichier contient sa licence et ses attributions. L'AGPL du dépôt ne couvre pas ces données.

## Relancer le script

Il faut Python 3.11 ou plus récent. Depuis la racine du dépôt :

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/contours/requirements.txt
.venv/bin/python scripts/contours/build_contours.py
```

Les données de départ sont dans `sources/`. Sans changement, le script redonne exactement les mêmes fichiers. Il s'arrête si une zone de la liste n'a pas de contour, ou l'inverse.

## Corriger une zone

- **Nom ou préfecture** : modifier `packages/core/src/zones.json`.
- **Limite provisoire** : dans `zone-origins.json`, déplacer le `point` d'une zone. Chaque endroit d'un canton est rattaché au point le plus proche.
- **Zone étendue** : `isExtended` vaut `true` dans `zones.json` à partir de 10 km². La fiche précise alors qu'une coupure peut n'en toucher qu'une partie.
- **Nouvelle zone** : ajouter la ligne dans `zones.json` et son origine dans `zone-origins.json`, puis relancer le script.

**Un identifiant est définitif.** Il figure dans les liens partagés et l'historique. Il ne change pas avec le nom et n'est jamais réutilisé, même si la zone disparaît. Les numéros n'ont pas de sens : `z` désigne une zone fine, `p` une préfecture.

`zone-origins.json` relie chaque identifiant à sa source : relation OpenStreetMap, code HDX ou point de découpage. Si une source change ses codes, seul ce fichier change.

## Ce que fait le script

1. Il simplifie ensemble les zones voisines, qui gardent ainsi exactement la même limite. Les préfectures sont simplifiées davantage.
2. Il découpe les grands cantons à partir des lieux connus d'OpenStreetMap.
3. Il garde comme pointillés les limites provisoires qui ne suivent pas aussi un canton entier, une préfecture ou la commune de Lomé.
4. Il cherche où écrire chaque nom.

Les contours d'OpenStreetMap et de HDX se recouvrent parfois de quelques dizaines de mètres. Le script ne les ajuste pas, pour ne pas mélanger leurs licences. La carte dessine les quartiers d'OpenStreetMap au-dessus.

HDX écrit les préfectures sans accents. Ils ont été ajoutés dans `zones.json`. « Zio (autres cantons) » réunit les cantons du Zio qui ne sont pas encore ouverts.

## Mettre à jour les données de départ

Données récupérées le 30 décembre 2026. Une mise à jour peut modifier des contours : comparer la carte avant et après. Overpass refuse les demandes de `curl` sans `--user-agent`.

```bash
cd scripts/contours/sources

overpass() {
  curl --fail --user-agent map-contours --data-urlencode "data=[out:json][timeout:50];$2out geom;" \
    https://overpass-api.de/api/interpreter | gzip -9n > "$1.gz"
}
overpass osm-quarters.json 'rel["place"="suburb"]["boundary"="administrative"](6.10,1.05,6.35,1.36);'
overpass osm-coastline.json 'way["natural"="coastline"](5.6,0.2,6.6,2.8);'
overpass osm-water.json '(way["natural"="water"](6.10,1.10,6.45,1.65);rel["natural"="water"](6.10,1.10,6.45,1.65););'
```

Pour HDX, télécharger `tgo_admin_boundaries.geojson.zip` sur la [page du jeu de données](https://data.humdata.org/dataset/cod-ab-tgo), puis compresser `tgo_admin3.geojson` sous le nom `hdx-admin3.geojson.gz`.
