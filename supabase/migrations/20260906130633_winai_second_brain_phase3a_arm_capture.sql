set local lock_timeout = '5s';

drop trigger if exists trg_prediction_emissions_episode_capture
  on public.prediction_emissions;

create trigger trg_prediction_emissions_episode_capture
  after insert or update on public.prediction_emissions
  for each row execute function public.capture_prediction_episode_event();

comment on trigger trg_prediction_emissions_episode_capture on public.prediction_emissions is
  'WinAI Second Brain Phase 3A. Continuous decision memory capture. Appends to prediction_episode_events on every decision-relevant change, for every league and market, both engines. Exception-isolated: cannot abort an emission write. To disarm without losing history, drop this trigger.';;
