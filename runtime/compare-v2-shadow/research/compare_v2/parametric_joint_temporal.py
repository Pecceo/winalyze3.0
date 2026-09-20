"""Frozen Phase 6.2R maximum-entropy temporal transport for runtime scoring.

It accepts only newly scored first-half and full-time score marginals.  It does
not read OOF predictions, fit a dependency parameter, or repair an infeasible
pair of marginals.  The support is always H1 <= FT for each team.
"""
from __future__ import annotations

import math
from typing import Any

import numpy as np


K = 10
TOLERANCE = 1e-5


def _collapse_tail(values: np.ndarray) -> np.ndarray:
    values = np.asarray(values, dtype=float)
    if len(values) < K + 1:
        values = np.pad(values, (0, K + 1 - len(values)))
    result = values[: K + 1].copy()
    if len(values) > K + 1:
        result[-1] += values[K + 1 :].sum()
    return result / result.sum()


def minimum_marginal_adjustment(h1: np.ndarray, ft: np.ndarray) -> float:
    """Necessary/sufficient first-order-stochastic-order violation for H1<=FT."""
    return float(max(0.0, np.max(np.cumsum(ft) - np.cumsum(h1))))


def ipf_monotone(h1: np.ndarray, ft: np.ndarray) -> np.ndarray:
    """Frozen Phase 6.2R IPF transport: maximum entropy on the valid support."""
    h1, ft = _collapse_tail(h1), _collapse_tail(ft)
    indices = np.arange(K + 1)
    kernel = (indices[None, :] >= indices[:, None]).astype(float)
    left = np.ones(K + 1)
    right = np.ones(K + 1)
    for _ in range(5000):
        left = h1 / np.maximum(kernel @ right, 1e-300)
        right = ft / np.maximum(kernel.T @ left, 1e-300)
        matrix = (left[:, None] * kernel) * right[None, :]
        if max(np.abs(matrix.sum(axis=1) - h1).max(), np.abs(matrix.sum(axis=0) - ft).max()) <= TOLERANCE:
            return matrix
    raise RuntimeError("MARGINAL_COUPLING_INFEASIBLE: IPF convergence failure")


def _summary(score_matrix: np.ndarray) -> dict[str, Any]:
    score_matrix = np.asarray(score_matrix, dtype=float)
    score_matrix /= score_matrix.sum()
    home, away = score_matrix.sum(axis=1), score_matrix.sum(axis=0)
    total_full = np.convolve(home, away)
    total = total_full[: K + 1].copy()
    total[-1] += total_full[K + 1 :].sum()
    return {
        "score_matrix": score_matrix,
        "home_pmf": home,
        "away_pmf": away,
        "total_pmf": total / total.sum(),
        "one_x_two": {
            "home": float(np.tril(score_matrix, -1).sum()),
            "draw": float(np.trace(score_matrix)),
            "away": float(np.triu(score_matrix, 1).sum()),
        },
        "btts": {"yes": float(score_matrix[1:, 1:].sum()), "no": float(1.0 - score_matrix[1:, 1:].sum())},
    }


def couple(first_half: dict[str, Any], full_time: dict[str, Any]) -> dict[str, Any]:
    """Return frozen MAXENT coupling or an explicit, non-repaired infeasibility."""
    h1_home = _collapse_tail(first_half["summary"]["home_pmf"])
    h1_away = _collapse_tail(first_half["summary"]["away_pmf"])
    ft_home = _collapse_tail(full_time["summary"]["home_pmf"])
    ft_away = _collapse_tail(full_time["summary"]["away_pmf"])
    adjustment_home = minimum_marginal_adjustment(h1_home, ft_home)
    adjustment_away = minimum_marginal_adjustment(h1_away, ft_away)
    if adjustment_home > TOLERANCE or adjustment_away > TOLERANCE:
        return {
            "status": "MARGINAL_COUPLING_INFEASIBLE",
            "minimum_marginal_adjustment": {"home": adjustment_home, "away": adjustment_away},
            "marginal_preservation": None,
        }
    home_transport, away_transport = ipf_monotone(h1_home, ft_home), ipf_monotone(h1_away, ft_away)
    # P(H1h,H1a,FTh,FTa), factoring only across home/away as in Phase 6.2R.
    joint = np.einsum("ij,kl->ikjl", home_transport, away_transport)
    h1_home_indices, h1_away_indices, ft_home_indices, ft_away_indices = np.indices((K + 1,) * 4)
    h2_home = ft_home_indices - h1_home_indices
    h2_away = ft_away_indices - h1_away_indices
    h2_matrix = np.zeros((K + 1, K + 1), dtype=float)
    for home_goals in range(K + 1):
        for away_goals in range(K + 1):
            h2_matrix[home_goals, away_goals] = joint[(h2_home == home_goals) & (h2_away == away_goals)].sum()
    h2 = _summary(h2_matrix)
    preservation = {
        "h1_home_max_abs_difference": float(np.abs(home_transport.sum(axis=1) - h1_home).max()),
        "ft_home_max_abs_difference": float(np.abs(home_transport.sum(axis=0) - ft_home).max()),
        "h1_away_max_abs_difference": float(np.abs(away_transport.sum(axis=1) - h1_away).max()),
        "ft_away_max_abs_difference": float(np.abs(away_transport.sum(axis=0) - ft_away).max()),
    }
    preservation["max_abs_difference"] = max(preservation.values())
    if preservation["max_abs_difference"] > TOLERANCE:
        raise RuntimeError("MARGINAL_COUPLING_INFEASIBLE: marginal preservation failure")
    return {
        "status": "COMPUTED",
        "transport_method": "TEMPORAL_MAXENT_COUPLING",
        "home_transport": home_transport,
        "away_transport": away_transport,
        "h2": h2,
        "joint_score_state": joint,
        "minimum_marginal_adjustment": {"home": adjustment_home, "away": adjustment_away},
        "marginal_preservation": preservation,
    }
