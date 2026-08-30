# Bundle finalization

Read this reference only in `finalize` mode.

1. Re-read the active bundle and inspect the current scoped diff. Do not finalize from a journal claim alone.
2. Confirm every expected outcome and completion condition with current evidence. Record skipped, blocked, or failing validation as incomplete.
3. Update only the documentation required by the active bundle or explicitly requested by the user.
4. When touching `docs/codex/status.md` or `docs/codex/plan.md`, preserve their append-only history. Follow the current file's heading and bullet style, append a dated factual entry, and never rewrite older entries to make present state look consistent.
5. Report exact validation commands and results. Distinguish bundle-complete work from residual follow-ups and unrelated failures.

Commit and push are separate, externally consequential operations. Perform either only when the user explicitly requested it in the current task, after confirming that the intended files can be isolated. Stop rather than create a mixed commit. A push request does not authorize deploys, migrations, releases, or other production mutations.
