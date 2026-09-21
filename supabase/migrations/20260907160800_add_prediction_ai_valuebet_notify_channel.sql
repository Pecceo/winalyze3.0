SET LOCAL ROLE winai_function_owner;

CREATE OR REPLACE FUNCTION public.winai_prediction_ai_valuebet_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
    v_new_conf numeric;
    v_old_conf numeric;
    v_new_qualifies boolean := false;
    v_old_qualifies boolean := false;
BEGIN
    v_new_conf := CASE
        WHEN NEW.confidence_score <= 1 THEN NEW.confidence_score * 100
        ELSE NEW.confidence_score
    END;

    v_new_qualifies := COALESCE(
        NEW.is_winning IS NULL
        AND NEW.settled_at IS NULL
        AND (
            (
                NEW.market_key = 'MATCH_CORNERS'
                AND NEW.odd BETWEEN 1.60 AND 1.95
                AND v_new_conf >= 82
                AND NEW.edge >= 0.08
                AND NEW.expected_value >= 0.12
            )
            OR
            (
                NEW.market_key = 'DRAW_NO_BET'
                AND NEW.odd BETWEEN 1.40 AND 2.20
                AND v_new_conf >= 68
                AND NEW.edge >= 0.15
                AND NEW.expected_value >= 0.20
            )
            OR
            (
                NEW.market_key = 'CORNERS_1X2'
                AND NEW.odd BETWEEN 2.00 AND 2.50
                AND v_new_conf >= 70
                AND NEW.edge >= 0.08
                AND NEW.expected_value >= 0.20
            )
        ),
        false
    );

    IF TG_OP = 'UPDATE' THEN
        v_old_conf := CASE
            WHEN OLD.confidence_score <= 1 THEN OLD.confidence_score * 100
            ELSE OLD.confidence_score
        END;

        v_old_qualifies := COALESCE(
            OLD.is_winning IS NULL
            AND OLD.settled_at IS NULL
            AND (
                (
                    OLD.market_key = 'MATCH_CORNERS'
                    AND OLD.odd BETWEEN 1.60 AND 1.95
                    AND v_old_conf >= 82
                    AND OLD.edge >= 0.08
                    AND OLD.expected_value >= 0.12
                )
                OR
                (
                    OLD.market_key = 'DRAW_NO_BET'
                    AND OLD.odd BETWEEN 1.40 AND 2.20
                    AND v_old_conf >= 68
                    AND OLD.edge >= 0.15
                    AND OLD.expected_value >= 0.20
                )
                OR
                (
                    OLD.market_key = 'CORNERS_1X2'
                    AND OLD.odd BETWEEN 2.00 AND 2.50
                    AND v_old_conf >= 70
                    AND OLD.edge >= 0.08
                    AND OLD.expected_value >= 0.20
                )
            ),
            false
        );
    END IF;

    IF v_new_qualifies
       AND (TG_OP = 'INSERT' OR NOT v_old_qualifies) THEN
        PERFORM pg_catalog.pg_notify(
            'winai_value_bet',
            pg_catalog.json_build_object(
                'prediction_ai_id', NEW.id,
                'fixture_id', NEW.fixture_id,
                'operation', TG_OP
            )::text
        );
    END IF;

    RETURN NEW;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.winai_prediction_ai_valuebet_notify() TO postgres;

RESET ROLE;

DROP TRIGGER IF EXISTS trg_prediction_ai_valuebet_notify ON public.prediction_ai;

CREATE TRIGGER trg_prediction_ai_valuebet_notify
AFTER INSERT OR UPDATE OF
    is_winning,
    settled_at,
    market_key,
    odd,
    confidence_score,
    edge,
    expected_value
ON public.prediction_ai
FOR EACH ROW
EXECUTE FUNCTION public.winai_prediction_ai_valuebet_notify();

REVOKE EXECUTE ON FUNCTION public.winai_prediction_ai_valuebet_notify() FROM PUBLIC;;
