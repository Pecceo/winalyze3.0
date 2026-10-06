"""Disposable certification for the one-shot 1.1.0 -> 1.1.1 claim recovery.

The target database must be disposable and already contain the production
schema plus the performance and cross-release lifecycle migrations.  This
script intentionally commits synthetic rows so that two independent sessions
can exercise the concurrency contract.  Drop the disposable database after
capturing the result.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import psycopg


ROOT = Path(__file__).resolve().parents[1]
REPOSITORY_ROOT = ROOT.parents[1]
PRODUCER_ROOT = REPOSITORY_ROOT / "runtime" / "compare-v2-producer"
FROZEN_ROOT = REPOSITORY_ROOT / "runtime" / "compare-v2-shadow" / "research" / "compare_v2"
sys.path.insert(0, str(PRODUCER_ROOT))
sys.path.insert(0, str(FROZEN_ROOT))

from availability_gated_scorer_bridge import AvailabilityGatedSourceSet  # noqa: E402
from producer_wave1 import score_wave1_bound_feature_snapshot  # noqa: E402
from run_phase_7_5_shadow_readiness import (  # noqa: E402
    fixture_payload,
    result_payload,
    revision,
    stats_payload,
)


DSN = os.environ.get("COMPARE_V2_RECOVERY_CERT_DSN", "")
TARGET_CLAIM_ID = UUID("fa55a6e2-c6e6-499a-851a-41154192f624")
TARGET_FIXTURE_ID = 19609606
TARGET_SCHEDULE_ID = 1095393
TARGET_BATCH_1_ID = UUID("b15edba5-1d19-47e1-97b2-15e80f752a59")
TARGET_ATTEMPT_1_ID = UUID("862e8f96-f58d-429a-906b-9ac7cf3ceccb")
TARGET_FORECAST_1_ID = UUID("be16ccd8-39ff-4fa3-a719-2ecf783281ce")
TARGET_SOURCE_SET = "9cf51ae4d490211bc6cb60751c0191da6e4d58c63e00731f81c228d406e3518f"
ORIGIN_RELEASE = "compare_v2_producer_1_1_0"
TARGET_RELEASE = "compare_v2_producer_1_1_1"
TARGET_MANIFEST = "69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3"
HASHES = {
    "deployment": "b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93",
    "internal": "4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593",
    "selector": "2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061",
    "source": "783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9",
    "bridge": "e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d",
}


def _connect() -> psycopg.Connection[Any]:
    connection = psycopg.connect(DSN, autocommit=True)
    with connection.cursor() as cursor:
        cursor.execute("select current_database()")
        database = str(cursor.fetchone()[0])
    if not database.startswith("compare_v2_retry_cert_"):
        connection.close()
        raise RuntimeError("DISPOSABLE_DATABASE_NAME_REQUIRED")
    return connection


def _seed_claim(
    connection: psycopg.Connection[Any],
    *,
    claim_id: UUID,
    fixture_id: int,
    schedule_id: int,
    old_batch_id: UUID,
    attempt_id: UUID,
    forecast_id: UUID,
    failure_classification: str = "TRANSIENT_TIMEOUT",
    state: str = "RETRYABLE_FAILED",
    source_set: str | None = None,
    batch_open: bool = False,
) -> None:
    source_hash = source_set or hashlib.sha256(str(claim_id).encode()).hexdigest()
    cycle = hashlib.sha256(("cycle:" + str(claim_id)).encode()).hexdigest()
    attempt_state = state
    failure = failure_classification if state in {"RETRYABLE_FAILED", "TERMINAL_FAILED"} else None
    finished = state in {"RETRYABLE_FAILED", "TERMINAL_FAILED"}
    completed = state == "TERMINAL_FAILED"
    lease = state == "RUNNING"
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("set local session_replication_role=replica")
        cursor.execute(
            "insert into public.fixtures(id,date,status) values(%s,clock_timestamp()+interval '1 day','NS')",
            (fixture_id,),
        )
        cursor.execute(
            """
            insert into compare_v2.availability_ledger(
              id,source_type,source_relation,source_entity_key,source_revision_id,
              source_quality_state,availability_certification_basis,temporal_kind,
              event_time,event_time_basis,first_available_at,valid_from,payload,payload_hash,ingestion_mode
            ) overriding system value values(
              %s,'fixture_schedule','public.fixtures',%s,'schedule-v1','certified',
              'live_system_observation','future_knowledge',clock_timestamp()+interval '1 day',
              'scheduled',clock_timestamp(),clock_timestamp(),%s::jsonb,%s,'LIVE'
            )
            """,
            (
                schedule_id,
                f"fixture:{fixture_id}",
                json.dumps({"fixture_id": fixture_id, "kickoff_at": "2099-01-01T00:00:00Z"}),
                hashlib.sha256(f"schedule:{fixture_id}".encode()).hexdigest(),
            ),
        )
        cursor.execute("set local session_replication_role=origin")
        cursor.execute(
            """
            insert into compare_v2.availability_source_sets(
              source_revision_set_hash,source_count,canonical_members
            ) values(%s,1,%s::jsonb)
            """,
            (source_hash, json.dumps([{"ledger_id": schedule_id}])),
        )
        cursor.execute(
            "insert into compare_v2.availability_source_set_members values(%s,%s)",
            (source_hash, schedule_id),
        )
        cursor.execute(
            """
            insert into compare_v2.producer_batches(
              batch_id,producer_release_id,cutoff_at,lease_expires_at,max_claims,
              processed_count,state,completed_at
            ) values(%s,%s,clock_timestamp()-interval '3 minutes',
              case when %s then clock_timestamp()+interval '10 minutes'
                   else clock_timestamp()-interval '1 minute' end,
              20,1,case when %s then 'OPEN' else 'FAILED_RETRYABLE' end,
              case when not %s then clock_timestamp()-interval '1 minute' end)
            """,
            (old_batch_id, ORIGIN_RELEASE, batch_open, batch_open, batch_open),
        )
        cursor.execute(
            """
            insert into compare_v2.forecast_inference_attempts(
              attempt_id,fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,
              deployment_manifest_hash,contract_registry_hash,universe_version,
              availability_status,reason_codes,bridge_provenance_hash,
              deployment_manifest_internal_hash,selector_registry_hash,
              source_dependency_manifest_hash,requested_source_revision_set_hash
            ) values(%s,%s,clock_timestamp()-interval '3 minutes',%s,%s,%s,
              'future_winalyze_v1_excludes_27_390_486_609','AVAILABILITY_CERTIFIED','[]'::jsonb,
              %s,%s,%s,%s,%s)
            """,
            (
                forecast_id, fixture_id, schedule_id, HASHES["deployment"], HASHES["selector"],
                HASHES["bridge"], HASHES["internal"], HASHES["selector"], HASHES["source"], source_hash,
            ),
        )
        cursor.execute(
            """
            insert into compare_v2.producer_claims(
              producer_claim_id,producer_release_id,fixture_id,generation_cycle_key,
              schedule_ledger_id,source_revision_set_hash,source_ledger_ids,state,
              total_attempts,lease_expires_at,completed_at
            ) values(%s,%s,%s,%s,%s,%s,array[%s]::bigint[],%s,1,
              case when %s then clock_timestamp()+interval '5 minutes' end,
              case when %s then clock_timestamp() end)
            """,
            (
                claim_id, ORIGIN_RELEASE, fixture_id, cycle, schedule_id, source_hash,
                schedule_id, state, lease, completed,
            ),
        )
        cursor.execute(
            """
            insert into compare_v2.producer_claim_attempts(
              claim_attempt_id,producer_claim_id,batch_id,attempt_number,
              forecast_attempt_id,state,failure_classification,finished_at
            ) values(%s,%s,%s,1,%s,%s,%s,case when %s then clock_timestamp() end)
            """,
            (attempt_id, claim_id, old_batch_id, forecast_id, attempt_state, failure, finished),
        )
        cursor.execute(
            "update compare_v2.producer_claims set current_claim_attempt_id=%s where producer_claim_id=%s",
            (attempt_id, claim_id),
        )


def _begin_target_batch(connection: psycopg.Connection[Any]) -> UUID:
    with connection.cursor() as cursor:
        cursor.execute(
            "select compare_v2.producer_begin_batch(%s,%s)",
            (TARGET_RELEASE, TARGET_MANIFEST),
        )
        return UUID(str(cursor.fetchone()[0]["batch_id"]))


def _authorize(connection: psycopg.Connection[Any], claim_id: UUID) -> UUID:
    with connection.cursor() as cursor:
        cursor.execute(
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (claim_id, ORIGIN_RELEASE, TARGET_RELEASE),
        )
        return UUID(str(cursor.fetchone()[0]))


def _expect_rejected(connection: psycopg.Connection[Any], statement: str, params: tuple[Any, ...]) -> None:
    try:
        with connection.cursor() as cursor:
            cursor.execute(statement, params)
    except psycopg.Error:
        return
    raise AssertionError("EXPECTED_REJECTION")


def _json_payload(value: object) -> str:
    def normalize(item: object) -> object:
        if hasattr(item, "tolist"):
            return item.tolist()
        if hasattr(item, "item"):
            return item.item()
        if hasattr(item, "isoformat"):
            return item.isoformat()
        raise TypeError(type(item).__name__)

    return json.dumps(
        value, sort_keys=True, separators=(",", ":"), ensure_ascii=True, default=normalize
    )


def _valid_output(fixture_id: int, source_set: str) -> tuple[dict[str, Any], str]:
    old_kickoff = "2026-09-09T18:00:00Z"
    target_kickoff = "2026-09-12T18:00:00Z"
    revisions = [
        revision(1, "fixture_result", 100, "2026-09-10T10:00:00Z", result_payload(100, old_kickoff)),
        revision(2, "fixture_statistics_ft", 100, "2026-09-10T10:00:00Z", stats_payload(100, old_kickoff)),
        revision(3, "fixture_schedule", fixture_id, "2026-09-10T10:00:00Z", fixture_payload(fixture_id, target_kickoff)),
    ]
    source = AvailabilityGatedSourceSet(revisions).build(fixture_id, "2026-09-11T10:00:00Z")
    target = dict(source.target)
    target["feature_snapshot_id"] = source.feature_snapshot_hash
    snapshot = {
        "feature_snapshot_id": source.feature_snapshot_hash,
        "source_revision_set_hash": source_set,
        "target": target,
        "histories": AvailabilityGatedSourceSet.materialize_histories(source),
    }
    return score_wave1_bound_feature_snapshot({}, [], snapshot), source.feature_snapshot_hash


def _close_batch(connection: psycopg.Connection[Any], batch_id: UUID, status: str) -> None:
    with connection.cursor() as cursor:
        cursor.execute("select compare_v2.producer_close_batch(%s,%s)", (batch_id, status))


def certify() -> dict[str, Any]:
    if not DSN:
        raise RuntimeError("COMPARE_V2_RECOVERY_CERT_DSN_REQUIRED")
    result: dict[str, Any] = {}
    connection = _connect()
    try:
        _seed_claim(
            connection,
            claim_id=TARGET_CLAIM_ID,
            fixture_id=TARGET_FIXTURE_ID,
            schedule_id=TARGET_SCHEDULE_ID,
            old_batch_id=TARGET_BATCH_1_ID,
            attempt_id=TARGET_ATTEMPT_1_ID,
            forecast_id=TARGET_FORECAST_1_ID,
            source_set=TARGET_SOURCE_SET,
        )
        with connection.cursor() as cursor:
            cursor.execute(
                "select row_to_json(x) from (select * from compare_v2.producer_claim_attempts where claim_attempt_id=%s) x",
                (TARGET_ATTEMPT_1_ID,),
            )
            attempt_1_before = cursor.fetchone()[0]
        auth_1 = _authorize(connection, TARGET_CLAIM_ID)
        auth_2 = _authorize(connection, TARGET_CLAIM_ID)
        assert auth_1 == auth_2
        result["duplicate_authorize"] = "IDEMPOTENT"
        batch_2 = _begin_target_batch(connection)
        with connection.cursor() as cursor:
            cursor.execute(
                "select compare_v2.producer_claim_authorized_cross_release_retry(%s,%s)",
                (batch_2, TARGET_CLAIM_ID),
            )
            recovery = cursor.fetchone()[0]
        assert recovery["attempt_number"] == 2
        attempt_2 = UUID(str(recovery["claim_attempt_id"]))
        output, feature_snapshot = _valid_output(TARGET_FIXTURE_ID, TARGET_SOURCE_SET)
        with connection.cursor() as cursor:
            cursor.execute("select compare_v2.producer_bind_feature_snapshot(%s,%s)", (attempt_2, feature_snapshot))
            cursor.execute("select compare_v2.producer_record_scorer_success(%s)", (attempt_2,))
            cursor.execute(
                "select compare_v2.producer_persist_emission_v2(%s,%s::jsonb,%s::jsonb,%s::jsonb,%s)",
                (
                    attempt_2,
                    _json_payload(output["selector_outputs"]),
                    _json_payload(output["selector_status_summary"]),
                    _json_payload(output["availability_notes"]),
                    output["provenance_root_hash"],
                ),
            )
            emission_id = UUID(str(cursor.fetchone()[0]))
        _close_batch(connection, batch_2, "COMPLETED")
        with connection.cursor() as cursor:
            cursor.execute(
                """
                select c.producer_release_id,c.state,c.total_attempts,a.attempt_number,b.producer_release_id,
                       e.deployment_manifest_hash,e.selector_registry_hash,
                       (select count(*) from compare_v2.forecast_emission_feature_lineage l where l.emission_id=e.emission_id)
                from compare_v2.producer_claims c
                join compare_v2.producer_claim_attempts a on a.claim_attempt_id=c.current_claim_attempt_id
                join compare_v2.producer_batches b on b.batch_id=a.batch_id
                join compare_v2.forecast_emissions e on e.emission_id=c.emission_id
                where c.producer_claim_id=%s
                """,
                (TARGET_CLAIM_ID,),
            )
            provenance = cursor.fetchone()
            cursor.execute(
                "select row_to_json(x) from (select * from compare_v2.producer_claim_attempts where claim_attempt_id=%s) x",
                (TARGET_ATTEMPT_1_ID,),
            )
            attempt_1_after = cursor.fetchone()[0]
            cursor.execute(
                "select count(*) from public.get_compare_v2_fixture_payload_v2(%s) where emission_id=%s and readiness='READY'",
                (TARGET_FIXTURE_ID, emission_id),
            )
            rpc_count = cursor.fetchone()[0]
        assert provenance == (
            ORIGIN_RELEASE, "SUCCEEDED", 2, 2, TARGET_RELEASE,
            HASHES["deployment"], HASHES["selector"], 1,
        )
        assert attempt_1_before == attempt_1_after
        assert rpc_count == 1
        result["valid_retry"] = "PASS"
        result["lineage"] = "PASS"
        result["attempt_1_immutable"] = "PASS"
        result["emission_execution_release"] = TARGET_RELEASE
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (TARGET_CLAIM_ID, ORIGIN_RELEASE, TARGET_RELEASE),
        )
        result["post_success_retry"] = "BLOCKED"

        # Rejected authorization cases use distinct immutable synthetic claims.
        nonretry_claim = uuid4()
        _seed_claim(
            connection, claim_id=nonretry_claim, fixture_id=19609607, schedule_id=1095394,
            old_batch_id=uuid4(), attempt_id=uuid4(), forecast_id=uuid4(),
            failure_classification="DETERMINISTIC_RUNTIME_FAILURE",
        )
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (nonretry_claim, ORIGIN_RELEASE, TARGET_RELEASE),
        )
        active_claim = uuid4()
        _seed_claim(
            connection, claim_id=active_claim, fixture_id=19609608, schedule_id=1095395,
            old_batch_id=uuid4(), attempt_id=uuid4(), forecast_id=uuid4(), state="RUNNING",
            batch_open=True,
        )
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (active_claim, ORIGIN_RELEASE, TARGET_RELEASE),
        )
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (uuid4(), ORIGIN_RELEASE, TARGET_RELEASE),
        )
        release_guard_claim = uuid4()
        _seed_claim(
            connection, claim_id=release_guard_claim, fixture_id=19609611, schedule_id=1095398,
            old_batch_id=uuid4(), attempt_id=uuid4(), forecast_id=uuid4(),
        )
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (release_guard_claim, "compare_v2_producer_1_0_0", TARGET_RELEASE),
        )
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (release_guard_claim, ORIGIN_RELEASE, ORIGIN_RELEASE),
        )
        result["authorization_failures"] = "PASS"

        # One target-release failure permanently consumes the authorization;
        # neither a second explicit consume nor the normal scheduler can reuse it.
        failure_claim = uuid4()
        failure_attempt_1 = uuid4()
        _seed_claim(
            connection, claim_id=failure_claim, fixture_id=19609609, schedule_id=1095396,
            old_batch_id=uuid4(), attempt_id=failure_attempt_1, forecast_id=uuid4(),
        )
        _authorize(connection, failure_claim)
        failure_batch = _begin_target_batch(connection)
        with connection.cursor() as cursor:
            cursor.execute(
                "select compare_v2.producer_claim_authorized_cross_release_retry(%s,%s)",
                (failure_batch, failure_claim),
            )
            failure_attempt_2 = UUID(str(cursor.fetchone()[0]["claim_attempt_id"]))
            cursor.execute(
                "select compare_v2.producer_finalize_failure(%s,'TRANSIENT_TIMEOUT',true)",
                (failure_attempt_2,),
            )
            assert cursor.fetchone()[0] == "RETRYABLE_FAILED"
        _close_batch(connection, failure_batch, "FAILED_RETRYABLE")
        _expect_rejected(
            connection,
            "select compare_v2.authorize_producer_cross_release_retry(%s,%s,%s)",
            (failure_claim, ORIGIN_RELEASE, TARGET_RELEASE),
        )
        second_batch = _begin_target_batch(connection)
        _expect_rejected(
            connection,
            "select compare_v2.producer_claim_authorized_cross_release_retry(%s,%s)",
            (second_batch, failure_claim),
        )
        with connection.cursor() as cursor:
            cursor.execute("select compare_v2.producer_claim_next(%s)", (second_batch,))
            assert cursor.fetchone()[0] is None
        _close_batch(connection, second_batch, "COMPLETED")
        result["double_retry"] = "BLOCKED"
        result["normal_scheduler_cross_release"] = "NONE"

        # Two concurrent consumers of one authorized claim: exactly one wins.
        concurrent_claim = uuid4()
        _seed_claim(
            connection, claim_id=concurrent_claim, fixture_id=19609610, schedule_id=1095397,
            old_batch_id=uuid4(), attempt_id=uuid4(), forecast_id=uuid4(),
        )
        _authorize(connection, concurrent_claim)
        concurrent_batch = _begin_target_batch(connection)

        def consume() -> str:
            worker = _connect()
            try:
                with worker.cursor() as cursor:
                    cursor.execute(
                        "select compare_v2.producer_claim_authorized_cross_release_retry(%s,%s)",
                        (concurrent_batch, concurrent_claim),
                    )
                    cursor.fetchone()
                return "accepted"
            except psycopg.Error:
                return "rejected"
            finally:
                worker.close()

        with ThreadPoolExecutor(max_workers=2) as executor:
            outcomes = sorted(executor.map(lambda _: consume(), range(2)))
        assert outcomes == ["accepted", "rejected"]
        with connection.cursor() as cursor:
            cursor.execute(
                "select claim_attempt_id from compare_v2.producer_claim_attempts where producer_claim_id=%s and attempt_number=2",
                (concurrent_claim,),
            )
            concurrent_attempt = cursor.fetchone()[0]
            cursor.execute(
                "select compare_v2.producer_finalize_failure(%s,'TRANSIENT_TIMEOUT',true)",
                (concurrent_attempt,),
            )
        _close_batch(connection, concurrent_batch, "FAILED_RETRYABLE")
        result["concurrent_retry"] = "PASS"

        with connection.cursor() as cursor:
            cursor.execute(
                """
                select r.rolname,
                  has_function_privilege(r.rolname,'compare_v2.authorize_producer_cross_release_retry(uuid,text,text)','EXECUTE'),
                  has_function_privilege(r.rolname,'compare_v2.producer_claim_authorized_cross_release_retry(uuid,uuid)','EXECUTE'),
                  has_table_privilege(r.rolname,'compare_v2.producer_cross_release_retry_authorizations','SELECT'),
                  has_table_privilege(r.rolname,'compare_v2.producer_cross_release_retry_authorizations','INSERT'),
                  has_table_privilege(r.rolname,'compare_v2.producer_cross_release_retry_authorizations','UPDATE'),
                  has_table_privilege(r.rolname,'compare_v2.producer_cross_release_retry_authorizations','DELETE')
                from pg_roles r where r.rolname in (
                  'anon','authenticated','service_role','compare_v2_producer_runtime','compare_v2_producer_runner_login'
                ) order by r.rolname
                """
            )
            acl = {row[0]: tuple(row[1:]) for row in cursor.fetchall()}
        denied = (False, False, False, False, False, False)
        assert acl["anon"] == denied
        assert acl["authenticated"] == denied
        assert acl["service_role"] == denied
        assert acl["compare_v2_producer_runtime"] == (False, True, False, False, False, False)
        assert acl["compare_v2_producer_runner_login"] == (False, True, False, False, False, False)
        result["acl"] = "PASS"
        return result
    finally:
        connection.close()


if __name__ == "__main__":
    print(json.dumps(certify(), sort_keys=True))
