-- Reclassify historical match-total predictions from the legacy referee scope.

update public.prediction_emissions
set scope = 'match'
where scope = 'referee'
  and market_key in (
    'match_total_shots',
    'match_total_shots_on_target',
    'match_total_corners',
    'match_total_fouls',
    'match_total_offsides',
    'match_total_cards',
    'match_total_tackles'
  );

update public.prediction_calibrators
set scope = 'match'
where scope = 'referee'
  and market_key in (
    'match_total_shots',
    'match_total_shots_on_target',
    'match_total_corners',
    'match_total_fouls',
    'match_total_offsides',
    'match_total_cards',
    'match_total_tackles'
  );
