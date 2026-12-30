-- Données fictives, pour le développement seulement. Les heures partent du
-- moment où ce fichier est chargé : le relancer quand elles ont vieilli.
DELETE FROM reports;

WITH
  numbers (number) AS (
    SELECT value FROM json_each('[0,1,2,3,4,5,6,7,8,9,10,11]')
  ),
  -- « phones » téléphones ont répondu : le dernier il y a « last » minutes, les
  -- autres avant lui, à « gap » minutes d'intervalle.
  scenarios (zone_id, answer, phones, last, gap) AS (
    VALUES
      -- Coupure à confirmer : 1, puis 2 téléphones
      ('z043', 'outage', 1, 12, 0),
      ('z063', 'outage', 2, 8, 15),
      -- Coupure probable : 4, 6, puis 12 téléphones
      ('z044', 'outage', 4, 6, 9),
      ('z064', 'outage', 6, 4, 7),
      ('z061', 'outage', 12, 2, 5),
      -- Électricité à confirmer : 1, puis 2 téléphones
      ('z034', 'power', 1, 25, 0),
      ('z033', 'power', 2, 14, 20),
      -- Électricité disponible : 4, puis 8 téléphones
      ('z030', 'power', 4, 11, 12),
      ('z035', 'power', 8, 3, 9),
      -- Coupure partielle
      ('z068', 'outage', 5, 7, 10),
      ('z068', 'power', 3, 5, 12),
      -- Retour de l'électricité à confirmer
      ('z062', 'outage', 5, 35, 8),
      ('z062', 'power', 2, 4, 6),
      -- Électricité disponible, malgré une réponse contraire ancienne
      ('z039', 'power', 6, 9, 10),
      ('z039', 'outage', 1, 70, 0),
      -- Zones étendues, puis aux limites provisoires
      ('z072', 'outage', 3, 15, 10),
      ('z077', 'power', 3, 18, 10),
      ('z078', 'outage', 3, 10, 14),
      ('z083', 'outage', 2, 21, 10),
      ('z088', 'power', 5, 13, 9),
      -- Aucune information récente : la dernière réponse date de 5 h et 3 jours
      ('z006', 'outage', 3, 300, 20),
      ('z055', 'power', 1, 4320, 0)
  )
INSERT INTO reports (
  zone_id, answer, observed_at, received_at, consideration, phone_code, submission_id
)
SELECT
  zone_id,
  answer,
  (unixepoch() - (last + number * gap) * 60) * 1000,
  (unixepoch() - (last + number * gap) * 60) * 1000,
  'counted',
  'telephone-fictif-' || zone_id || '-' || answer || '-' || number,
  'envoi-fictif-' || zone_id || '-' || answer || '-' || number
FROM scenarios
JOIN numbers ON number < phones;
