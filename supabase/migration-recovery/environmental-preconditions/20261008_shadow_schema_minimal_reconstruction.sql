-- Minimal test-only reconstruction for the production-history replay.
-- Production logs confirm dependent SQL used the schema, but the original
-- CREATE SCHEMA event was not recoverable. This is not production migration SQL.
CREATE SCHEMA shadow AUTHORIZATION postgres;
