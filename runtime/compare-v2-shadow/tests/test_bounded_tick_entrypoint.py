from __future__ import annotations

import importlib.util
import io
import json
from pathlib import Path
from contextlib import redirect_stdout
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("bounded_tick", ROOT / "bounded_tick.py")
assert SPEC and SPEC.loader
bounded_tick = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(bounded_tick)


class _Database:
    closed = False

    def close(self):
        self.closed = True


class _Result:
    bounded_run_id = "00000000-0000-0000-0000-000000000001"
    child_status = None
    claim_status = None
    fixture_id = None
    lifecycle_state = None
    reason_codes = ("BOUNDED_CONTROL_INVALID_OR_OFF",)
    slot_number = None
    status = "BLOCKED_CONTROL"


class _Orchestrator:
    calls: list[str] = []

    def __init__(self, *_args, **_kwargs):
        pass

    def tick(self, run_id: str):
        self.calls.append(run_id)
        return _Result()


class BoundedTickEntrypointTest(unittest.TestCase):
    def test_entrypoint_runs_exactly_one_tick_and_closes_connection(self):
        database = _Database()
        output = io.StringIO()
        _Orchestrator.calls = []
        lock = type("Lock", (), {"canonical": lambda self: {
            "bridge_sha256": "a" * 64, "deployment_manifest_sha256": "b" * 64,
            "deployment_manifest_internal_hash": "c" * 64, "selector_registry_sha256": "d" * 64,
            "source_dependency_manifest_sha256": "e" * 64, "universe_version": "frozen",
        }})()
        with redirect_stdout(output), patch.object(bounded_tick, "load_frozen_artifact_lock", return_value=lock), patch.object(bounded_tick.PsycopgRuntimeDatabase, "from_environment", return_value=database), patch.object(bounded_tick, "BoundedShadowOrchestrator", _Orchestrator):
            self.assertEqual(bounded_tick.main(["--run-id", "00000000-0000-0000-0000-000000000001"]), 0)
        self.assertEqual(_Orchestrator.calls, ["00000000-0000-0000-0000-000000000001"])
        self.assertTrue(database.closed)
        self.assertEqual(json.loads(output.getvalue())["status"], "BLOCKED_CONTROL")


if __name__ == "__main__":
    unittest.main()
