
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';

CREATE TRIGGER trg_b7d6_inbox_insert
AFTER INSERT ON public.premium_odds
FOR EACH ROW
EXECUTE FUNCTION shadow.enqueue_odds_economic_change();

CREATE TRIGGER trg_b7d6_inbox_economic_update
AFTER UPDATE OF
  fixture_id, market_id, bookmaker_id, market_description, label, name, participants,
  value, total, handicap, stopped, probability, dp3
ON public.premium_odds
FOR EACH ROW
WHEN (
 ROW(OLD.fixture_id,OLD.market_id,OLD.bookmaker_id,OLD.market_description,
     OLD.label,OLD.name,OLD.participants,OLD.value,OLD.total,OLD.handicap,
     OLD.stopped,OLD.probability,OLD.dp3)
 IS DISTINCT FROM
 ROW(NEW.fixture_id,NEW.market_id,NEW.bookmaker_id,NEW.market_description,
     NEW.label,NEW.name,NEW.participants,NEW.value,NEW.total,NEW.handicap,
     NEW.stopped,NEW.probability,NEW.dp3)
)
EXECUTE FUNCTION shadow.enqueue_odds_economic_change();
