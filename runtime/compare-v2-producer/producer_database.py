"""Least-privilege PostgreSQL adapter for the normal Compare V2 producer."""
from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from typing import Any, Mapping, Sequence
from urllib.parse import parse_qs, unquote, urlparse


DSN_ENVIRONMENT_KEY = "COMPARE_V2_PRODUCER_DSN"
EXPECTED_POOLER_USER_PREFIX = "compare_v2_producer_runner_login."
EXPECTED_DATABASE_ROLE = "compare_v2_producer_runner_login"
CONNECT_TIMEOUT_SECONDS = 10
STATEMENT_TIMEOUT_MILLISECONDS = 120_000


class ProducerDatabaseError(RuntimeError):
    """A redacted, non-transient producer database failure."""


class ProducerTransientDatabaseError(ProducerDatabaseError):
    """A retry-eligible transport/platform database failure."""


class ProducerIdentityError(ProducerDatabaseError):
    """The connection is not the dedicated producer principal."""


def _redact(error: BaseException) -> str:
    value = str(error)
    value = re.sub(r"postgres(?:ql)?://[^\s@]+@", "postgresql://[redacted]@", value, flags=re.IGNORECASE)
    value = re.sub(r"(?i)(password\s*[=:]\s*)[^\s,;]+", r"\1[redacted]", value)
    return value[:500] or type(error).__name__


@dataclass(frozen=True)
class ProducerDsn:
    dsn: str
    username: str

    @classmethod
    def from_environment(cls, environment: Mapping[str, str] | None = None) -> "ProducerDsn":
        values = os.environ if environment is None else environment
        dsn = values.get(DSN_ENVIRONMENT_KEY, "").strip()
        if not dsn:
            raise ProducerDatabaseError("PRODUCER_DSN_MISSING")
        parsed = urlparse(dsn)
        if parsed.scheme not in {"postgres", "postgresql"} or not parsed.hostname or not parsed.path:
            raise ProducerDatabaseError("PRODUCER_DSN_INVALID")
        username = unquote(parsed.username or "")
        if not username.startswith(EXPECTED_POOLER_USER_PREFIX):
            raise ProducerIdentityError("PRODUCER_POOLER_PRINCIPAL_INVALID")
        query = parse_qs(parsed.query)
        if query.get("sslmode") != ["require"]:
            raise ProducerDatabaseError("PRODUCER_DSN_SSL_REQUIRED")
        return cls(dsn=dsn, username=username)


@dataclass(frozen=True)
class ProducerIdentity:
    session_user: str
    current_user: str
    is_superuser: bool
    bypassrls: bool
    createrole: bool
    createdb: bool
    capability_member: bool

    def validate(self, pooler_username: str) -> None:
        if not pooler_username.startswith(EXPECTED_POOLER_USER_PREFIX):
            raise ProducerIdentityError("PRODUCER_POOLER_PRINCIPAL_INVALID")
        if self.session_user != EXPECTED_DATABASE_ROLE or self.current_user != EXPECTED_DATABASE_ROLE:
            raise ProducerIdentityError("PRODUCER_DATABASE_PRINCIPAL_MISMATCH")
        if self.is_superuser or self.bypassrls or self.createrole or self.createdb or not self.capability_member:
            raise ProducerIdentityError("PRODUCER_DATABASE_PRIVILEGE_BOUNDARY_INVALID")


class ProducerDatabase:
    def __init__(self, connection: Any, expected_username: str) -> None:
        self._connection = connection
        self._expected_username = expected_username

    @classmethod
    def from_environment(cls, environment: Mapping[str, str] | None = None) -> "ProducerDatabase":
        contract = ProducerDsn.from_environment(environment)
        try:
            import psycopg
            connection = psycopg.connect(
                contract.dsn,
                connect_timeout=CONNECT_TIMEOUT_SECONDS,
                options=f"-c statement_timeout={STATEMENT_TIMEOUT_MILLISECONDS}",
                autocommit=True,
            )
        except ImportError as error:
            raise ProducerDatabaseError("PSYCOPG_RUNTIME_DEPENDENCY_REQUIRED") from error
        except Exception as error:
            raise cls._translated(error, "PRODUCER_DATABASE_CONNECT_FAILED") from error
        database = cls(connection, contract.username)
        try:
            database.runtime_identity()
        except Exception:
            database.close()
            raise
        return database

    def close(self) -> None:
        self._connection.close()

    def runtime_identity(self) -> ProducerIdentity:
        row = self._one(
            """
            select session_user::text,current_user::text,
                   r.rolsuper,r.rolbypassrls,r.rolcreaterole,r.rolcreatedb,
                   pg_has_role(current_user,'compare_v2_producer_runtime','member')
            from pg_roles r where r.rolname=current_user
            """
        )
        if row is None:
            raise ProducerIdentityError("PRODUCER_DATABASE_IDENTITY_UNAVAILABLE")
        identity = ProducerIdentity(
            session_user=str(row[0]), current_user=str(row[1]), is_superuser=bool(row[2]),
            bypassrls=bool(row[3]), createrole=bool(row[4]), createdb=bool(row[5]),
            capability_member=bool(row[6]),
        )
        identity.validate(self._expected_username)
        return identity

    def begin_batch(self, release_id: str, package_manifest_sha256: str) -> Mapping[str, Any]:
        return self._json_one(
            "select compare_v2.producer_begin_batch(%s::text,%s::text)",
            (release_id, package_manifest_sha256),
        )

    def claim_next(self, batch_id: str) -> Mapping[str, Any] | None:
        return self._json_one(
            "select compare_v2.producer_claim_next(%s::uuid)", (batch_id,), allow_null=True
        )

    def read_attempt(self, claim_attempt_id: str) -> Mapping[str, Any]:
        return self._json_one(
            "select compare_v2.producer_read_attempt(%s::uuid)", (claim_attempt_id,)
        )

    def read_frozen_source_rows(self, claim_attempt_id: str) -> list[Mapping[str, Any]]:
        rows = self._all(
            """
            select ledger_id,source_type,source_entity_key,source_revision_id,payload_hash,
                   event_time,event_time_basis,first_available_at,payload,ingestion_mode
            from compare_v2.producer_read_frozen_source_rows(%s::uuid)
            """,
            (claim_attempt_id,),
        )
        return [
            {
                "ledger_id": int(row[0]), "source_type": str(row[1]),
                "source_entity_key": str(row[2]), "source_revision_id": str(row[3]),
                "payload_hash": str(row[4]), "event_time": row[5].isoformat(),
                "event_time_basis": str(row[6]), "first_available_at": row[7].isoformat(),
                "payload": self._decode_json(row[8]), "ingestion_mode": str(row[9]),
            }
            for row in rows
        ]

    def bind_feature_snapshot(self, claim_attempt_id: str, feature_snapshot_id: str) -> None:
        self._one(
            "select compare_v2.producer_bind_feature_snapshot(%s::uuid,%s::text)",
            (claim_attempt_id, feature_snapshot_id),
        )

    def record_scorer_success(self, claim_attempt_id: str) -> None:
        self._one("select compare_v2.producer_record_scorer_success(%s::uuid)", (claim_attempt_id,))

    def persist_emission(self, claim_attempt_id: str, output: Mapping[str, Any]) -> str:
        row = self._one(
            """
            select compare_v2.producer_persist_emission_v3(
              %s::uuid,%s::jsonb,%s::jsonb,%s::jsonb,%s::text
            )
            """,
            (
                claim_attempt_id,
                self._json(output["selector_outputs"]),
                self._json(output["selector_status_summary"]),
                self._json(output.get("availability_notes", [])),
                output["provenance_root_hash"],
            ),
        )
        if row is None or row[0] is None:
            raise ProducerDatabaseError("PRODUCER_PERSIST_RETURNED_NO_EMISSION")
        return str(row[0])

    def finalize_failure(self, claim_attempt_id: str, classification: str, retryable: bool) -> str:
        row = self._one(
            "select compare_v2.producer_finalize_failure(%s::uuid,%s::text,%s::boolean)",
            (claim_attempt_id, classification, retryable),
        )
        if row is None or row[0] is None:
            raise ProducerDatabaseError("PRODUCER_FAILURE_FINALIZATION_RETURNED_NO_STATE")
        return str(row[0])

    def close_batch(self, batch_id: str, status: str) -> None:
        self._one("select compare_v2.producer_close_batch(%s::uuid,%s::text)", (batch_id, status))

    def _one(self, query: str, parameters: Sequence[object] = ()) -> Any:
        try:
            with self._connection.cursor() as cursor:
                cursor.execute(query, parameters)
                return cursor.fetchone()
        except Exception as error:
            raise self._translated(error, "PRODUCER_DATABASE_QUERY_FAILED") from error

    def _all(self, query: str, parameters: Sequence[object] = ()) -> list[Any]:
        try:
            with self._connection.cursor() as cursor:
                cursor.execute(query, parameters)
                return list(cursor.fetchall())
        except Exception as error:
            raise self._translated(error, "PRODUCER_DATABASE_QUERY_FAILED") from error

    def _json_one(
        self, query: str, parameters: Sequence[object], *, allow_null: bool = False
    ) -> Mapping[str, Any] | None:
        row = self._one(query, parameters)
        if row is None or row[0] is None:
            if allow_null:
                return None
            raise ProducerDatabaseError("PRODUCER_DATABASE_READ_RETURNED_NULL")
        return self._decode_json(row[0])

    @staticmethod
    def _json(value: object) -> str:
        def normalize(item: object) -> object:
            if hasattr(item, "tolist"):
                return item.tolist()
            if hasattr(item, "item"):
                return item.item()
            if hasattr(item, "isoformat"):
                return item.isoformat()
            raise TypeError(type(item).__name__)
        return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, default=normalize)

    @staticmethod
    def _decode_json(value: object) -> Any:
        return json.loads(value) if isinstance(value, str) else value

    @classmethod
    def _translated(cls, error: BaseException, prefix: str) -> ProducerDatabaseError:
        sqlstate = str(getattr(error, "sqlstate", "") or "")
        if sqlstate.startswith(("08", "53")) or sqlstate in {"57014", "57P01", "57P02", "57P03"}:
            return ProducerTransientDatabaseError(prefix + ":" + _redact(error))
        return ProducerDatabaseError(prefix + ":" + _redact(error))
