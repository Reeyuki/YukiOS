-- Drops three redundant indexes on `analytics` to cut D1 rows written per event
-- (each insert writes the row plus one entry per index).
--   idx_analytics_timestamp -> covered by idx_analytics_ts_event (timestamp first)
--   idx_analytics_event     -> covered by idx_analytics_event_app_ts (event first)
--   idx_analytics_app       -> every query that filters by app also filters by event
-- Run once, then deploy the worker (it no longer recreates them):
--   npx wrangler d1 execute reeyuki --remote --file scripts/d1_drop_redundant_indexes.sql
DROP INDEX IF EXISTS idx_analytics_timestamp;
DROP INDEX IF EXISTS idx_analytics_event;
DROP INDEX IF EXISTS idx_analytics_app;
