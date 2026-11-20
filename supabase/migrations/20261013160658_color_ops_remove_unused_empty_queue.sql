DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM color_ops.worker_config LIMIT 1)
 OR EXISTS (SELECT 1 FROM color_ops.pending_team_ids LIMIT 1)
 OR EXISTS (SELECT 1 FROM color_ops.pending_requests LIMIT 1)
 THEN RAISE EXCEPTION 'Unexpected non-empty color queues; cleanup aborted';
 END IF;
END $$;
DROP TABLE color_ops.pending_team_ids;
DROP TABLE color_ops.pending_requests;
DROP TABLE color_ops.worker_config;
