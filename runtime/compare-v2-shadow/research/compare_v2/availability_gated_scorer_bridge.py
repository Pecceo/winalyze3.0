"""Availability-gated facade for the frozen Phase 7.2.2 scorer.

This module is deliberately outside the frozen scorer, selector registry and
deployment packages.  It turns immutable availability-ledger revisions into a
single as-of source set, then (and only then) hands a materialised sports-time
history to the frozen ``ParametricCompareV2`` runtime.

It is local/research-only.  It contains no database client, scheduler or
mutable-current-state fallback.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable, Iterable

import pandas as pd


SOURCE_TYPES = ("fixture_schedule", "fixture_result", "fixture_statistics_ft")
STAT_FAMILIES = {
    "SHOTS_FT": ("shots_home", "shots_away"),
    "SOT_FT": ("shots_on_target_home", "shots_on_target_away"),
    "CORNERS_FT": ("corners_home", "corners_away"),
    "FOULS_FT": ("fouls_home", "fouls_away"),
    "YELLOW_CARDS_FT": ("yellow_cards_home", "yellow_cards_away"),
    "RED_CARDS_FT": ("red_cards_home", "red_cards_away"),
    "POSSESSION_FT": ("possession_home", "possession_away"),
    "SAVES_FT": ("saves_home", "saves_away"),
    "TACKLES_FT": ("tackles_home", "tackles_away"),
    "OFFSIDES_FT": ("offsides_home", "offsides_away"),
}


def utc(value: str | datetime | pd.Timestamp) -> pd.Timestamp:
    """Return an explicit UTC instant; reject timezone-naive availability data."""
    stamp = pd.Timestamp(value)
    if stamp.tzinfo is None:
        raise ValueError("AVAILABILITY_TIMESTAMP_NOT_TZ_AWARE")
    return stamp.tz_convert("UTC")


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def sha256(value: Any) -> str:
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class AvailabilityRevision:
    """A read-only projection of one availability_ledger revision."""

    ledger_id: int
    source_type: str
    source_entity_key: str
    source_revision_id: str
    payload_hash: str
    event_time: pd.Timestamp
    event_time_basis: str
    first_available_at: pd.Timestamp
    payload: dict[str, Any]
    ingestion_mode: str = "LIVE"

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "AvailabilityRevision":
        return cls(
            ledger_id=int(row["ledger_id"]), source_type=str(row["source_type"]),
            source_entity_key=str(row["source_entity_key"]),
            source_revision_id=str(row.get("source_revision_id", row["ledger_id"])),
            payload_hash=str(row["payload_hash"]), event_time=utc(row["event_time"]),
            event_time_basis=str(row.get("event_time_basis", "unknown")),
            first_available_at=utc(row["first_available_at"]),
            payload=dict(row["payload"]), ingestion_mode=str(row.get("ingestion_mode", "LIVE")),
        )

    def canonical_member(self) -> dict[str, Any]:
        return {
            "ledger_id": self.ledger_id, "source_type": self.source_type,
            "source_entity_key": self.source_entity_key,
            "source_revision_id": self.source_revision_id,
            "payload_hash": self.payload_hash, "event_time": self.event_time.isoformat(),
            "event_time_basis": self.event_time_basis,
            "first_available_at": self.first_available_at.isoformat(),
            "ingestion_mode": self.ingestion_mode,
        }


@dataclass(frozen=True)
class AvailabilitySnapshot:
    status: str
    reason_codes: tuple[str, ...]
    availability_cutoff_at: pd.Timestamp
    target: dict[str, Any] | None
    members: tuple[AvailabilityRevision, ...]
    source_set_hash: str | None
    feature_snapshot_hash: str | None


class AvailabilityGatedSourceSet:
    """Select immutable, availability-legal revisions for exactly one attempt.

    ``fixture_schedule`` is future knowledge: its event_time is the scheduled
    kickoff, therefore event_time <= first_available_at is intentionally *not*
    an invariant for that type.  Observed result/statistics revisions do obey
    it.  This preserves the Phase 7.4 temporal-kind contract.
    """

    def __init__(self, revisions: Iterable[AvailabilityRevision]) -> None:
        values = tuple(revisions)
        invalid = [item.source_type for item in values if item.source_type not in SOURCE_TYPES]
        if invalid:
            raise ValueError(f"UNKNOWN_AVAILABILITY_SOURCE_TYPE:{sorted(set(invalid))}")
        self.revisions = values

    @staticmethod
    def _latest_as_of(revisions: Iterable[AvailabilityRevision], cutoff: pd.Timestamp) -> AvailabilityRevision | None:
        legal = [item for item in revisions if item.first_available_at <= cutoff]
        return max(legal, key=lambda item: (item.first_available_at, item.ledger_id), default=None)

    def _entity_revision(self, source_type: str, entity: str, cutoff: pd.Timestamp) -> AvailabilityRevision | None:
        return self._latest_as_of(
            (item for item in self.revisions if item.source_type == source_type and item.source_entity_key == entity), cutoff
        )

    @staticmethod
    def _source_set_hash(members: Iterable[AvailabilityRevision]) -> str:
        canonical = [item.canonical_member() for item in members]
        canonical.sort(key=lambda item: (
            item["source_type"], item["source_entity_key"], item["first_available_at"],
            item["source_revision_id"], item["ledger_id"],
        ))
        return sha256(canonical)

    @staticmethod
    def _identity(payload: dict[str, Any]) -> dict[str, Any]:
        required = ("fixture_id", "league_id", "season_id", "home_team_id", "away_team_id", "kickoff_at")
        missing = [key for key in required if payload.get(key) is None]
        if missing:
            raise ValueError("SCHEDULE_IDENTITY_INCOMPLETE:" + ",".join(missing))
        return {
            "fixture_id": int(payload["fixture_id"]), "league_id": int(payload["league_id"]),
            "season_id": int(payload["season_id"]), "home_team_id": int(payload["home_team_id"]),
            "away_team_id": int(payload["away_team_id"]), "kickoff": utc(payload["kickoff_at"]).isoformat(),
        }

    def build(self, target_fixture_id: int, availability_cutoff_at: str | datetime | pd.Timestamp) -> AvailabilitySnapshot:
        cutoff = utc(availability_cutoff_at)
        schedule = self._entity_revision("fixture_schedule", f"fixture:{int(target_fixture_id)}", cutoff)
        if schedule is None:
            return AvailabilitySnapshot("AVAILABILITY_INCOMPLETE", ("TARGET_SCHEDULE_NOT_CERTIFIED_AS_OF_CUTOFF",), cutoff, None, (), None, None)
        try:
            target = self._identity(schedule.payload)
        except ValueError as error:
            return AvailabilitySnapshot("AVAILABILITY_VIOLATION", (str(error),), cutoff, None, (schedule,), None, None)
        kickoff = utc(target["kickoff"])
        if cutoff >= kickoff:
            return AvailabilitySnapshot("AVAILABILITY_VIOLATION", ("CUTOFF_NOT_BEFORE_TARGET_KICKOFF",), cutoff, target, (schedule,), None, None)
        reasons: list[str] = []
        violations: list[str] = []
        members: list[AvailabilityRevision] = [schedule]
        historical: list[tuple[AvailabilityRevision, AvailabilityRevision]] = []
        entities = sorted({item.source_entity_key for item in self.revisions if item.source_type == "fixture_result"})
        for entity in entities:
            result = self._entity_revision("fixture_result", entity, cutoff)
            if result is None:
                continue
            result_kickoff = utc(result.payload.get("kickoff_at", result.event_time))
            if result_kickoff >= kickoff:  # sports-time and same-kickoff exclusion
                continue
            statistics = self._entity_revision("fixture_statistics_ft", entity, cutoff)
            if statistics is None:
                reasons.append(f"MISSING_STATISTICS_REVISION:{entity}")
                continue
            for item in (result, statistics):
                if item.event_time > item.first_available_at:
                    violations.append(f"OBSERVED_EVENT_AFTER_AVAILABILITY:{item.ledger_id}")
            has_regulation_ft = all(key in result.payload for key in ("ft_90_home", "ft_90_away"))
            if not has_regulation_ft or any(key not in result.payload for key in ("ht_home", "ht_away")):
                # The Phase 7.6 result contract requires explicit 1ST_HALF
                # and regulation-90 2ND_HALF values. Never fill a missing
                # field from mutable state or a CURRENT/AET score.
                reasons.append(f"FIXTURE_RESULT_MISSING_HT_LABELS:{entity}")
                continue
            historical.append((result, statistics))
            members.extend((result, statistics))
        if violations:
            return AvailabilitySnapshot("AVAILABILITY_VIOLATION", tuple(sorted(set(violations))), cutoff, target, tuple(members), None, None)
        if not historical:
            reasons.append("NO_CERTIFIED_COMPLETE_HISTORICAL_FIXTURE_BUNDLE")
        if reasons:
            return AvailabilitySnapshot("AVAILABILITY_INCOMPLETE", tuple(sorted(set(reasons))), cutoff, target, tuple(members), None, None)
        members = sorted(members, key=lambda item: (item.source_type, item.source_entity_key, item.first_available_at, item.ledger_id))
        source_hash = self._source_set_hash(members)
        snapshot_root = {
            "availability_cutoff_at": cutoff.isoformat(), "source_set_hash": source_hash,
            "target_fixture_id": int(target_fixture_id), "member_payload_hashes": [item.payload_hash for item in members],
        }
        return AvailabilitySnapshot("AVAILABILITY_CERTIFIED", (), cutoff, target, tuple(members), source_hash, sha256(snapshot_root))

    @staticmethod
    def materialize_histories(snapshot: AvailabilitySnapshot) -> dict[str, pd.DataFrame]:
        """Create scorer frames only from frozen revision payloads.

        This is intentionally unavailable for an incomplete snapshot; callers
        cannot accidentally fall back to public.match_statistics/fixtures.
        """
        if snapshot.status != "AVAILABILITY_CERTIFIED" or snapshot.target is None:
            raise ValueError("AVAILABILITY_SNAPSHOT_NOT_CERTIFIED")
        results = {item.source_entity_key: item for item in snapshot.members if item.source_type == "fixture_result"}
        stats = {item.source_entity_key: item for item in snapshot.members if item.source_type == "fixture_statistics_ft"}
        base: list[dict[str, Any]] = []
        for entity, result in sorted(results.items()):
            statistic = stats[entity]
            payload, values = result.payload, statistic.payload["statistics"]
            base.append({
                "fixture_id": int(payload["fixture_id"]), "kickoff": utc(payload["kickoff_at"]),
                "league_id": int(payload["league_id"]), "season_id": int(payload["season_id"]),
                "home_team_id": int(payload["home_team_id"]), "away_team_id": int(payload["away_team_id"]),
                "goal_ft_90_home": float(payload["ft_90_home"]), "goal_ft_90_away": float(payload["ft_90_away"]),
                "ht_home_goals": float(payload["ht_home"]), "ht_away_goals": float(payload["ht_away"]),
                **{key: values.get(key) for key in values},
                # Frozen TACKLES eligibility names these independent raw
                # quality signals using the research aliases.  They are a
                # lossless projection of the certified statistics payload.
                "sot_home": values.get("shots_on_target_home"), "sot_away": values.get("shots_on_target_away"),
                "fouls_home": values.get("fouls_home"), "fouls_away": values.get("fouls_away"),
                "saves_home": values.get("saves_home"), "saves_away": values.get("saves_away"),
            })
        rows = pd.DataFrame(base).sort_values(["kickoff", "fixture_id"], kind="stable").reset_index(drop=True)
        output = {
            "GOAL_FT": rows.assign(target_home=rows.goal_ft_90_home, target_away=rows.goal_ft_90_away),
            "GOAL_1H": rows.assign(target_home=rows.ht_home_goals, target_away=rows.ht_away_goals),
        }
        for family, (home, away) in STAT_FAMILIES.items():
            output[family] = rows.assign(target_home=pd.to_numeric(rows[home]), target_away=pd.to_numeric(rows[away]))
        return output


class AvailabilityGatedScorerBridge:
    """Thin orchestration layer; the Phase 7.2.2 engine remains unchanged."""

    def __init__(self, source_set: AvailabilityGatedSourceSet, engine: Callable[[dict[str, Any], dict[str, pd.DataFrame]], dict[str, Any]]) -> None:
        self.source_set = source_set
        self.engine = engine

    def attempt(self, target_fixture_id: int, availability_cutoff_at: str | datetime | pd.Timestamp, *, expected_source_set_hash: str | None = None) -> dict[str, Any]:
        snapshot = self.source_set.build(target_fixture_id, availability_cutoff_at)
        if snapshot.status != "AVAILABILITY_CERTIFIED":
            return {
                "fixture_id": int(target_fixture_id), "availability_status": snapshot.status,
                "reason_codes": list(snapshot.reason_codes), "availability_cutoff_at": snapshot.availability_cutoff_at.isoformat(),
                "source_set_hash": snapshot.source_set_hash, "feature_snapshot_hash": snapshot.feature_snapshot_hash,
            }
        if expected_source_set_hash is not None and snapshot.source_set_hash != expected_source_set_hash:
            return {
                "fixture_id": int(target_fixture_id), "availability_status": "AVAILABILITY_VIOLATION",
                "reason_codes": ["SOURCE_SET_HASH_MISMATCH"], "availability_cutoff_at": snapshot.availability_cutoff_at.isoformat(),
                "source_set_hash": snapshot.source_set_hash, "feature_snapshot_hash": snapshot.feature_snapshot_hash,
            }
        target = dict(snapshot.target or {})
        target["feature_snapshot_id"] = snapshot.feature_snapshot_hash
        target["availability_cutoff_at"] = snapshot.availability_cutoff_at.isoformat()
        histories = self.source_set.materialize_histories(snapshot)
        payload = self.engine(target, histories)
        return {
            "fixture_id": int(target_fixture_id), "availability_status": "AVAILABILITY_CERTIFIED",
            "availability_cutoff_at": snapshot.availability_cutoff_at.isoformat(),
            "source_set_hash": snapshot.source_set_hash, "feature_snapshot_hash": snapshot.feature_snapshot_hash,
            "runtime_payload": payload,
        }


def verify_deployment_manifest(manifest: dict[str, Any], packages: dict[str, dict[str, Any]]) -> None:
    """Verify the immutable 16-package manifest without exporting/rebuilding.

    ``load_packages`` has already verified the payload and feature-schema hash
    of each package. This function binds those verified package hashes to the
    frozen deployment manifest referenced by a bridge attempt.
    """
    expected = {str(item["deployment_package_id"]): str(item["package_hash"]) for item in manifest.get("packages", [])}
    actual = {str(package_id): str(item.get("package_hash")) for package_id, item in packages.items()}
    if len(expected) != 16 or set(expected) != set(actual) or any(expected[key] != actual[key] for key in expected):
        raise ValueError("PACKAGE_MANIFEST_MISMATCH")
