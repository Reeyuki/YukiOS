-- One-time setup for the game_counts table. Run BEFORE deploying the new worker:
--   npx wrangler d1 execute reeyuki --remote --file scripts/d1_backfill_game_counts.sql
-- Run it only after the D1 daily read quota has reset (00:00 UTC). It does one
-- full scan of `analytics`, which is exactly what the worker no longer does.
CREATE TABLE IF NOT EXISTS game_counts (
  app TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0
);

INSERT INTO game_counts (app, count)
SELECT lower(trim(json_extract(data, '$.app'))) AS app, COUNT(*) AS count
FROM analytics
WHERE json_extract(data, '$.event') = 'launch'
  AND json_extract(data, '$.app') IS NOT NULL
  AND trim(json_extract(data, '$.app')) <> ''
GROUP BY 1
ON CONFLICT(app) DO UPDATE SET count = excluded.count;
