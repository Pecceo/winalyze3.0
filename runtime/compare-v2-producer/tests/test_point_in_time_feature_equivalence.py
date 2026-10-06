"""Regression proof for the point-in-time feature construction optimization."""
from __future__ import annotations

from collections import defaultdict
import math
import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
FROZEN_CLOSURE = ROOT.parent / "compare-v2-shadow" / "research" / "compare_v2"
sys.path.insert(0, str(FROZEN_CLOSURE))

import run_statistics_research as statistics  # noqa: E402


def _groupby_reference(rows: pd.DataFrame) -> tuple[np.ndarray, list[str], pd.DataFrame]:
    """The certified pre-optimization implementation, retained only as an oracle."""
    global_totals = statistics.Totals()
    league_season: dict[tuple[int, int], statistics.Totals] = defaultdict(statistics.Totals)
    teams: dict[int, statistics.TeamTotals] = defaultdict(statistics.TeamTotals)
    values: list[list[float]] = []
    diagnostics: list[dict[str, int]] = []
    names = [
        "league_home_rate", "league_away_rate", "league_season_history_log",
        "home_attack", "away_defence", "away_attack", "home_defence",
        "home_history_log", "away_history_log", "home_recent_difference", "away_recent_difference",
        "venue_home_delta", "venue_away_delta", "home_attack_x_away_defence", "away_attack_x_home_defence",
    ]
    for _, batch in rows.groupby("kickoff", sort=False):
        batch_values: list[list[float]] = []
        batch_diagnostics: list[dict[str, int]] = []
        global_home = statistics.shrink(global_totals.home, global_totals.matches, 12.0, 30.0)
        global_away = statistics.shrink(global_totals.away, global_totals.matches, 10.0, 30.0)
        for row in batch.itertuples(index=False):
            league = league_season[(int(row.league_id), int(row.season_id))]
            home, away = teams[int(row.home_team_id)], teams[int(row.away_team_id)]
            league_home = statistics.shrink(league.home, league.matches, global_home, 18.0)
            league_away = statistics.shrink(league.away, league.matches, global_away, 18.0)
            home_attack = statistics.shrink(home.home_for, home.home_matches, league_home)
            away_defence = statistics.shrink(away.away_against, away.away_matches, league_home)
            away_attack = statistics.shrink(away.away_for, away.away_matches, league_away)
            home_defence = statistics.shrink(home.home_against, home.home_matches, league_away)
            home_all_for = statistics.shrink(
                home.home_for + home.away_for,
                home.home_matches + home.away_matches,
                (league_home + league_away) / 2,
            )
            away_all_for = statistics.shrink(
                away.home_for + away.away_for,
                away.home_matches + away.away_matches,
                (league_home + league_away) / 2,
            )
            home_form = float(np.mean(home.recent_difference)) if home.recent_difference else 0.0
            away_form = float(np.mean(away.recent_difference)) if away.recent_difference else 0.0
            home_n = home.home_matches + home.away_matches
            away_n = away.home_matches + away.away_matches
            batch_values.append([
                league_home, league_away, math.log1p(league.matches), home_attack, away_defence,
                away_attack, home_defence, math.log1p(home_n), math.log1p(away_n), home_form,
                away_form, home_attack - home_all_for, away_attack - away_all_for,
                home_attack * away_defence, away_attack * home_defence,
            ])
            batch_diagnostics.append({
                "league_season_history": league.matches,
                "home_history": home_n,
                "away_history": away_n,
            })
        values.extend(batch_values)
        diagnostics.extend(batch_diagnostics)
        for row in batch.itertuples(index=False):
            home_value, away_value = float(row.target_home), float(row.target_away)
            league = league_season[(int(row.league_id), int(row.season_id))]
            league.matches += 1
            league.home += home_value
            league.away += away_value
            global_totals.matches += 1
            global_totals.home += home_value
            global_totals.away += away_value
            home, away = teams[int(row.home_team_id)], teams[int(row.away_team_id)]
            home.home_matches += 1
            home.home_for += home_value
            home.home_against += away_value
            away.away_matches += 1
            away.away_for += away_value
            away.away_against += home_value
            home.recent_difference.append(home_value - away_value)
            away.recent_difference.append(away_value - home_value)
    return np.asarray(values, dtype=float), names, pd.DataFrame(diagnostics)


class PointInTimeFeatureEquivalenceTests(unittest.TestCase):
    def test_optimized_iteration_is_bit_exact_to_groupby_reference(self) -> None:
        # Repeated, deliberately non-contiguous kickoff values prove that the
        # first-occurrence group order and equal-kickoff update barrier survive.
        rows = pd.DataFrame([
            ("2026-01-01T10:00:00Z", 1, 2026, 10, 20, 2.0, 1.0),
            ("2026-01-02T10:00:00Z", 1, 2026, 30, 40, 0.0, 0.0),
            ("2026-01-01T10:00:00Z", 1, 2026, 50, 60, 1.0, 3.0),
            ("2026-01-03T10:00:00Z", 2, 2026, 20, 10, 4.0, 2.0),
            ("2026-01-03T10:00:00Z", 2, 2026, 40, 30, 1.0, 1.0),
        ], columns=[
            "kickoff", "league_id", "season_id", "home_team_id", "away_team_id",
            "target_home", "target_away",
        ])

        expected_values, expected_names, expected_diagnostics = _groupby_reference(rows)
        actual_values, actual_names, actual_diagnostics = statistics.build_point_in_time_features(rows)

        self.assertEqual(actual_names, expected_names)
        self.assertTrue(np.array_equal(actual_values, expected_values, equal_nan=True))
        pd.testing.assert_frame_equal(actual_diagnostics, expected_diagnostics, check_exact=True)


if __name__ == "__main__":
    unittest.main()
