"""Fail-closed connection contract for the dedicated shadow runtime role.

This module intentionally does not import a PostgreSQL driver or implement a
fallback transport.  It validates the future runner's secret-provisioned DSN
before a database adapter is constructed.  In particular, it never consumes
the administrative SUPABASE_DB_URL or a Data API/service-role JWT.
"""
from __future__ import annotations

import os
import re
from dataclasses import dataclass
from typing import Mapping
from urllib.parse import unquote, urlsplit


RUNTIME_DSN_ENV = "COMPARE_V2_SHADOW_RUNTIME_DSN"
_USER_RE = re.compile(r"^compare_v2_shadow_runner_login\.[A-Za-z0-9_-]+$")


@dataclass(frozen=True)
class DedicatedRuntimeDsn:
    """Validated Shared Session Pooler connection identity, without a secret."""

    dsn: str
    username: str
    hostname: str
    port: int
    database: str

    @classmethod
    def from_environment(cls, environment: Mapping[str, str] | None = None) -> "DedicatedRuntimeDsn":
        values = os.environ if environment is None else environment
        raw = values.get(RUNTIME_DSN_ENV, "").strip()
        if not raw:
            raise RuntimeError("COMPARE_V2_SHADOW_RUNTIME_DSN_REQUIRED")
        return cls.from_dsn(raw)

    @classmethod
    def from_dsn(cls, raw: str) -> "DedicatedRuntimeDsn":
        parsed = urlsplit(raw)
        if parsed.scheme not in {"postgres", "postgresql"}:
            raise ValueError("RUNTIME_DSN_SCHEME_INVALID")
        if not parsed.username or parsed.password is None:
            raise ValueError("RUNTIME_DSN_CREDENTIALS_INCOMPLETE")
        username = unquote(parsed.username)
        if not _USER_RE.fullmatch(username):
            raise ValueError("RUNTIME_DSN_PRINCIPAL_INVALID")
        if not parsed.hostname or not parsed.hostname.endswith(".pooler.supabase.com"):
            raise ValueError("RUNTIME_DSN_SHARED_POOLER_HOST_REQUIRED")
        if parsed.port != 5432:
            raise ValueError("RUNTIME_DSN_SESSION_POOLER_PORT_REQUIRED")
        if not parsed.path or parsed.path == "/":
            raise ValueError("RUNTIME_DSN_DATABASE_REQUIRED")
        options = {part.split("=", 1)[0]: part.split("=", 1)[1] for part in parsed.query.split("&") if "=" in part}
        if options.get("sslmode") != "require":
            raise ValueError("RUNTIME_DSN_SSLMODE_REQUIRE_REQUIRED")
        return cls(raw, username, parsed.hostname, parsed.port, parsed.path.lstrip("/"))

    def redacted_identity(self) -> str:
        """Safe for operational logs; deliberately omits password and query."""
        return f"postgresql://{self.username}@{self.hostname}:{self.port}/{self.database}?sslmode=require"


def dedicated_runtime_transport_contract() -> dict[str, object]:
    """Canonical, non-secret transport requirements for the future adapter."""
    return {
        "credential_environment": RUNTIME_DSN_ENV,
        "forbidden_credential_environments": ["SUPABASE_DB_URL", "SUPABASE_DIRECT_DB_URL", "SUPABASE_SERVICE_ROLE_KEY"],
        "pooler": "shared_session",
        "port": 5432,
        "sslmode": "require",
        "principal_prefix": "compare_v2_shadow_runner_login.",
        "automatic_fallback": False,
    }
