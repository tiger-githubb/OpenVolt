-- L'équipe sait qu'il y a du courant dans le Grand Lomé : ses 90 zones restent
-- vertes 7 jours, sauf si un habitant signale une absence de courant.
-- Les 17 zones des environs, jusqu'à Tsévié, ne changent pas.
UPDATE zone_statuses
SET team_power_at = unixepoch() * 1000
WHERE status = 'open'
  AND zone_id NOT IN ('z076', 'z077')
  AND zone_id NOT BETWEEN 'z093' AND 'z107';
