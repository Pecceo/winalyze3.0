-- Rimuove le emissioni ai_stats_v1 open/skipped su fixture future:
-- occupano gli odd_id (uq_prediction_emissions_odd_id) e bloccano gli insert
-- del modello ai_stats_v2. Mai settled, modello ritirato, nessun valore storico.
with del as (
  delete from public.prediction_emissions e
  using public.fixtures f
  where f.id = e.fixture_id
    and e.raw_model_version = 'ai_stats_v1'
    and e.settlement_status in ('open','skipped')
    and f.date >= now() - interval '2 hours'
  returning e.id
)
select count(*) as deleted_rows from del;;
