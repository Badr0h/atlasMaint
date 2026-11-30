-- Liens des notifications antérieures à V7, déduits de la référence citée dans le message
UPDATE notifications n SET link = '/ordres?wo=' || w.id
FROM work_orders w
WHERE n.link IS NULL AND n.message LIKE '%' || w.reference || '%';

UPDATE notifications n SET link = '/patrimoine?group=' || g.code
FROM redundancy_groups g
WHERE n.link IS NULL AND n.message LIKE 'Groupe ' || g.code || ' %';

UPDATE notifications SET link = '/stock' WHERE link IS NULL AND kind = 'STOCK_LOW';
