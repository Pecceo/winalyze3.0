"""Dedicated-principal database adapter for the one-shot Compare V2 runner.

Only ``COMPARE_V2_SHADOW_RUNTIME_DSN`` is accepted.  The adapter deliberately
knows no operator, service-role, or Data API transport.  It exposes the exact
private-schema RPC surface granted to ``compare_v2_shadow_runtime`` and keeps
connection errors redacted so a Pooler DSN can never reach runner output.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from typing import Any, Mapping, Sequence

from shadow_runtime_principal import DedicatedRuntimeDsn


EXPECTED_RUNTIME_USER_PREFIX = "compare_v2_shadow_runner_login."
EXPECTED_DATABASE_ROLE = "compare_v2_shadow_runner_login"
CONNECT_TIMEOUT_SECONDS = 10
STATEMENT_TIMEOUT_MILLISECONDS = 120_000


class RuntimeDatabaseError(RuntimeError):
    """Safe operational error: its text intentionally contains no DSN."""


class RuntimeIdentityError(RuntimeDatabaseError):
    """Raised when the connection is not the dedicated runtime principal."""


def redact_database_error(error: BaseException) -> str:
    """Remove URL credentials and password-like fragments from driver errors."""
    value = str(error)
    value = re.sub(r"postgres(?:ql)?://[^\s@]+@", "postgresql://[redacted]@", value, flags=re.IGNORECASE)
    value = re.sub(r"(?i)(password\s*[=:]\s*)[^\s,;]+", r"\1[redacted]", value)
    return value[:500] or type(error).__name__


@dataclass(frozen=True)
class RuntimeIdentity:
    session_user: str
    current_user: str
    is_superuser: bool
    bypassrls: bool
    createrole: bool
    createdb: bool
    capability_member: bool

    def validate(self, pooler_username: str) -> None:
        # Supabase's Session Pooler transport user is
        # ``role.<project-ref>`` while PostgreSQL session/current_user is the
        # underlying login role. Both sides are checked explicitly.
        if not pooler_username.startswith(EXPECTED_RUNTIME_USER_PREFIX):
            raise RuntimeIdentityError("RUNTIME_POOLER_PRINCIPAL_INVALID")
        if self.session_user != EXPECTED_DATABASE_ROLE or self.current_user != EXPECTED_DATABASE_ROLE:
            raise RuntimeIdentityError("RUNTIME_DATABASE_PRINCIPAL_MISMATCH")
        if self.is_superuser or self.bypassrls or self.createrole or self.createdb or not self.capability_member:
            raise RuntimeIdentityError("RUNTIME_DATABASE_PRIVILEGE_BOUNDARY_INVALID")


class PsycopgRuntimeDatabase:
    """Small synchronous RPC adapter for a single one-shot runner process."""

    def __init__(self, connection: Any, expected_username: str) -> None:
        self._connection = connection
        self._expected_username = expected_username

    @classmethod
    def from_environment(cls, environment: Mapping[str, str] | None = None) -> "PsycopgRuntimeDatabase":
        try:
            contract = DedicatedRuntimeDsn.from_environment(environment)
        except (RuntimeError, ValueError) as error:
            raise RuntimeDatabaseError("RUNTIME_DSN_CONTRACT_FAILED:" + str(error)) from error
        try:
            import psycopg
        except ImportError as error:  # No implicit alternate transport is permitted.
            raise RuntimeDatabaseError("PSYCOPG_RUNTIME_DEPENDENCY_REQUIRED") from error
        try:
            connection = psycopg.connect(
                contract.dsn,
                connect_timeout=CONNECT_TIMEOUT_SECONDS,
                options=f"-c statement_timeout={STATEMENT_TIMEOUT_MILLISECONDS}",
                autocommit=True,
            )
        except Exception as error:
            raise RuntimeDatabaseError("RUNTIME_DATABASE_CONNECT_FAILED:" + redact_database_error(error)) from error
        database = cls(connection, contract.username)
        try:
            database.runtime_identity()
        except Exception:
            database.close()
            raise
        return database

    def close(self) -> None:
        self._connection.close()

    def runtime_identity(self) -> RuntimeIdentity:
        row = self._one(
            """
            select session_user::text,current_user::text,
                   r.rolsuper,r.rolbypassrls,r.rolcreaterole,r.rolcreatedb,
                   pg_has_role(current_user,'compare_v2_shadow_runtime','member')
            from pg_roles r where r.rolname=current_user
            """
        )
        if row is None:
            raise RuntimeIdentityError("RUNTIME_DATABASE_IDENTITY_UNAVAILABLE")
        identity = RuntimeIdentity(
            session_user=str(row[0]), current_user=str(row[1]), is_superuser=bool(row[2]),
            bypassrls=bool(row[3]), createrole=bool(row[4]), createdb=bool(row[5]), capability_member=bool(row[6]),
        )
        identity.validate(self._expected_username)
        return identity

    def read_control_and_readiness(self, artifact: Mapping[str, object]) -> Mapping[str, Any]:
        return self._json_one("select compare_v2.shadow_runner_read_control_and_readiness(%s::jsonb)", (self._json(artifact),))

    def discover_canary_candidate(self) -> Mapping[str, Any] | None:
        row = self._one("select fixture_id,schedule_ledger_id,kickoff_at,source_ledger_ids,discovered_at from compare_v2.shadow_runner_discover_canary_candidate()")
        if row is None:
            return None
        return {
            "fixture_id": int(row[0]), "schedule_ledger_id": int(row[1]), "kickoff_at": row[2].isoformat(),
            "source_ledger_ids": [int(value) for value in row[3]], "discovered_at": row[4].isoformat(),
        }

    def claim_next_bounded_fixture(self, bounded_run_id: str, provenance: Mapping[str, object]) -> Mapping[str, Any] | None:
        """Atomically select and claim at most one bounded child in PostgreSQL."""
        row = self._one(
            """select bounded_run_fixture_id,fixture_id,slot_number,schedule_ledger_id,source_ledger_ids
                 from compare_v2.claim_next_bounded_shadow_fixture(%s::uuid,%s::jsonb)""",
            (bounded_run_id, self._json(provenance)),
        )
        if row is None:
            return None
        return {
            "bounded_claim_id": str(row[0]), "fixture_id": int(row[1]), "slot_number": int(row[2]),
            "schedule_ledger_id": int(row[3]), "source_ledger_ids": [int(value) for value in row[4]],
        }

    def finalize_bounded_claim(self, bounded_run_id: str, bounded_claim_id: str, provenance: Mapping[str, object]) -> str:
        row = self._one(
            "select compare_v2.finalize_bounded_shadow_claim(%s::uuid,%s::uuid,%s::jsonb)",
            (bounded_run_id, bounded_claim_id, self._json(provenance)),
        )
        if row is None or row[0] is None:
            raise RuntimeDatabaseError("FINALIZE_BOUNDED_CLAIM_RETURNED_NO_ROW")
        return str(row[0])

    def advance_bounded_lifecycle(self, bounded_run_id: str, provenance: Mapping[str, object]) -> str:
        row = self._one(
            "select compare_v2.advance_bounded_shadow_run_lifecycle(%s::uuid,%s::jsonb)",
            (bounded_run_id, self._json(provenance)),
        )
        if row is None or row[0] is None:
            raise RuntimeDatabaseError("ADVANCE_BOUNDED_LIFECYCLE_RETURNED_NO_ROW")
        return str(row[0])

    def read_attempt(self, attempt_id: str) -> Mapping[str, Any] | None:
        return self._json_one("select compare_v2.shadow_runner_read_attempt(%s::uuid)", (attempt_id,), allow_null=True)

    def read_frozen_source_rows(self, attempt_id: str) -> list[Mapping[str, Any]]:
        rows = self._all(
            """select ledger_id,source_type,source_entity_key,source_revision_id,payload_hash,event_time,event_time_basis,
                      first_available_at,payload,ingestion_mode
                 from compare_v2.shadow_runner_read_frozen_source_rows(%s::uuid)""",
            (attempt_id,),
        )
        return [
            {
                "ledger_id": int(row[0]), "source_type": str(row[1]), "source_entity_key": str(row[2]),
                "source_revision_id": str(row[3]), "payload_hash": str(row[4]), "event_time": row[5].isoformat(),
                "event_time_basis": str(row[6]), "first_available_at": row[7].isoformat(),
                "payload": self._decode_json(row[8]), "ingestion_mode": str(row[9]),
            }
            for row in rows
        ]

    def read_persisted_emission(self, attempt_id: str) -> Mapping[str, Any] | None:
        return self._json_one("select compare_v2.shadow_runner_read_persisted_emission(%s::uuid)", (attempt_id,), allow_null=True)

    # The following three methods are the only write paths. Callers must never
    # invoke them in dry-run mode; PostgreSQL remains the lifecycle authority.
    def begin_attempt(self, parameters: Mapping[str, object]) -> Mapping[str, Any]:
        row = self._one(
            """select attempt_id,availability_status,reason_codes,duplicate_suppressed
                 from compare_v2.begin_shadow_canary_attempt(%s::integer,%s::bigint[],%s::text,%s::jsonb,%s::text,%s::jsonb)""",
            (
                parameters["p_fixture_id"], list(parameters["p_source_ledger_ids"]), parameters["p_feature_snapshot_id"],
                self._json(parameters["p_artifact"]), parameters.get("p_explicit_retry_token"), self._json(parameters["p_provenance"]),
            ),
        )
        if row is None:
            raise RuntimeDatabaseError("BEGIN_ATTEMPT_RETURNED_NO_ROW")
        return {"attempt_id": str(row[0]), "availability_status": str(row[1]), "reason_codes": self._decode_json_value(row[2]), "duplicate_suppressed": bool(row[3])}

    def begin_attempt_v2(self, parameters: Mapping[str, object]) -> Mapping[str, Any]:
        """Begin using the DB-authoritative two-stage freeze contract."""
        row = self._one(
            """select attempt_id,availability_status,reason_codes,duplicate_suppressed
                 from compare_v2.begin_shadow_canary_attempt(%s::integer,%s::bigint[],%s::jsonb,%s::text,%s::jsonb)""",
            (
                parameters["p_fixture_id"], list(parameters["p_source_ledger_ids"]),
                self._json(parameters["p_artifact"]), parameters.get("p_explicit_retry_token"),
                self._json(parameters["p_provenance"]),
            ),
        )
        if row is None:
            raise RuntimeDatabaseError("BEGIN_ATTEMPT_V2_RETURNED_NO_ROW")
        return {
            "attempt_id": str(row[0]), "availability_status": str(row[1]),
            "reason_codes": self._decode_json_value(row[2]), "duplicate_suppressed": bool(row[3]),
        }

    def bind_feature_snapshot(self, parameters: Mapping[str, object]) -> Mapping[str, Any]:
        """Bind a snapshot to the already frozen attempt; never changes its source hash."""
        row = self._one(
            """select attempt_id,source_revision_set_hash,feature_snapshot_id,scorer_ready,already_bound
                 from compare_v2.bind_shadow_feature_snapshot(%s::uuid,%s::text,%s::jsonb)""",
            (
                parameters["p_attempt_id"], parameters["p_feature_snapshot_id"],
                self._json(parameters["p_provenance"]),
            ),
        )
        if row is None:
            raise RuntimeDatabaseError("BIND_FEATURE_SNAPSHOT_RETURNED_NO_ROW")
        return {
            "attempt_id": str(row[0]), "source_revision_set_hash": str(row[1]),
            "feature_snapshot_id": str(row[2]), "scorer_ready": bool(row[3]),
            "already_bound": bool(row[4]),
        }

    def record_attempt_outcome(self, parameters: Mapping[str, object]) -> None:
        self._one(
            "select compare_v2.record_shadow_attempt_outcome(%s::uuid,%s::text,%s::jsonb,%s::jsonb)",
            (parameters["p_attempt_id"], parameters["p_outcome"], self._json(parameters["p_reason_codes"]), self._json(parameters["p_provenance"])),
        )

    def persist_emission(self, parameters: Mapping[str, object]) -> str | None:
        row = self._one(
            """select compare_v2.persist_shadow_canary_emission(%s::uuid,%s::jsonb,%s::jsonb,%s::jsonb,%s::text,%s::jsonb)""",
            (
                parameters["p_attempt_id"], self._json(parameters["p_selector_outputs"]), self._json(parameters["p_selector_status_summary"]),
                self._json(parameters["p_availability_notes"]), parameters["p_provenance_root_hash"], self._json(parameters["p_provenance"]),
            ),
        )
        return None if row is None or row[0] is None else str(row[0])

    def _one(self, query: str, parameters: Sequence[object] = ()) -> Any:
        try:
            with self._connection.cursor() as cursor:
                cursor.execute(query, parameters)
                return cursor.fetchone()
        except Exception as error:
            raise RuntimeDatabaseError("RUNTIME_DATABASE_QUERY_FAILED:" + redact_database_error(error)) from error

    def _all(self, query: str, parameters: Sequence[object] = ()) -> list[Any]:
        try:
            with self._connection.cursor() as cursor:
                cursor.execute(query, parameters)
                return list(cursor.fetchall())
        except Exception as error:
            raise RuntimeDatabaseError("RUNTIME_DATABASE_QUERY_FAILED:" + redact_database_error(error)) from error

    def _json_one(self, query: str, parameters: Sequence[object], *, allow_null: bool = False) -> Mapping[str, Any] | None:
        row = self._one(query, parameters)
        if row is None or row[0] is None:
            if allow_null:
                return None
            raise RuntimeDatabaseError("RUNTIME_DATABASE_READ_RETURNED_NULL")
        return self._decode_json(row[0])

    @staticmethod
    def _json(value: object) -> str:
        def canonical_runtime_value(item: object) -> object:
            # Frozen packages may emit numpy scalars/arrays and timestamp-like
            # values.  This is a lossless transport normalization only; the
            # scorer payload and selector policy remain unchanged.
            if hasattr(item, "tolist"):
                return item.tolist()
            if hasattr(item, "item"):
                return item.item()
            if hasattr(item, "isoformat"):
                return item.isoformat()
            raise TypeError(type(item).__name__)
        return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, default=canonical_runtime_value)

    @staticmethod
    def _decode_json(value: object) -> Mapping[str, Any]:
        decoded = PsycopgRuntimeDatabase._decode_json_value(value)
        if not isinstance(decoded, Mapping):
            raise RuntimeDatabaseError("RUNTIME_DATABASE_JSON_OBJECT_EXPECTED")
        return decoded

    @staticmethod
    def _decode_json_value(value: object) -> Any:
        if isinstance(value, Mapping):
            return dict(value)
        return json.loads(str(value))
