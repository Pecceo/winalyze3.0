/* eslint-disable @typescript-eslint/no-require-imports */
/* File: scripts/train-calibrators.js
 * Usage:
 *   node scripts/train-calibrators.js --from 2026-01-01 --to 2026-02-14 --min-sample 120
 *
 * Requires:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 */

const { createClient } = require('@supabase/supabase-js');

function getArg(name, fallback = '') {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? String(process.argv[index + 1] ?? '') : fallback;
}

function hasFlag(name) {
  return process.argv.includes(`--${name}`);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function asFiniteNumber(value, fallback = Number.NaN) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function safeDateOnly(input) {
  const value = String(input ?? '').trim();
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}

function brierScore(probabilities, outcomes) {
  if (!probabilities.length || probabilities.length !== outcomes.length) return NaN;
  let total = 0;
  for (let index = 0; index < probabilities.length; index += 1) {
    const p = clamp(asFiniteNumber(probabilities[index], 0), 0, 1);
    const y = asFiniteNumber(outcomes[index], 0);
    const delta = p - y;
    total += delta * delta;
  }
  return total / probabilities.length;
}

function modelDateOnly(isoLike) {
  const input = String(isoLike ?? '').trim();
  if (!input) return null;
  const parsed = Date.parse(input);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}

function fitIsotonic(xs, ys, weights) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length !== ys.length || xs.length === 0) {
    throw new Error('fitIsotonic: invalid input');
  }

  const points = xs
    .map((x, index) => ({
      x: clamp(asFiniteNumber(x, 0), 0, 1),
      y: clamp(asFiniteNumber(ys[index], 0), 0, 1),
      w: Math.max(1e-9, asFiniteNumber(weights?.[index], 1)),
    }))
    .sort((left, right) => left.x - right.x);

  const blocks = [];
  for (const point of points) {
    blocks.push({ xMin: point.x, xMax: point.x, y: point.y, w: point.w });

    while (blocks.length >= 2) {
      const last = blocks[blocks.length - 1];
      const prev = blocks[blocks.length - 2];
      if (!last || !prev || prev.y <= last.y) break;

      const mergedWeight = prev.w + last.w;
      const mergedY = (prev.y * prev.w + last.y * last.w) / mergedWeight;
      blocks.splice(blocks.length - 2, 2, {
        xMin: prev.xMin,
        xMax: last.xMax,
        y: mergedY,
        w: mergedWeight,
      });
    }
  }

  const model = {
    kind: 'isotonic',
    blocks: blocks.map((block) => ({
      xMin: block.xMin,
      xMax: block.xMax,
      y: block.y,
    })),
  };

  const predict = (rawProbability) => {
    const probability = clamp(asFiniteNumber(rawProbability, 0), 0, 1);
    const segments = model.blocks;
    if (!segments.length) return probability;

    let low = 0;
    let high = segments.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const block = segments[mid];
      if (!block) break;

      if (probability < block.xMin) {
        high = mid - 1;
      } else if (probability > block.xMax) {
        low = mid + 1;
      } else {
        return clamp(block.y, 0, 1);
      }
    }

    if (high >= 0) {
      const leftBlock = segments[high];
      if (leftBlock) return clamp(leftBlock.y, 0, 1);
    }
    const first = segments[0];
    return first ? clamp(first.y, 0, 1) : probability;
  };

  return { model, predict };
}

async function fetchEmissionsInRange(client, fromISO, toISO) {
  const pageSize = 1000;
  const rows = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await client
      .from('prediction_emissions')
      .select('id, scope, market_key, prob, prob_raw, created_at')
      .gte('created_at', fromISO)
      .lte('created_at', toISO)
      .order('id', { ascending: true })
      .range(from, to);

    if (error) throw error;
    const pageRows = Array.isArray(data) ? data : [];
    if (!pageRows.length) break;

    rows.push(...pageRows);
    if (pageRows.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

async function fetchSettlementsByEmissionIds(client, emissionIds) {
  const chunkSize = 500;
  const rows = [];

  for (let index = 0; index < emissionIds.length; index += chunkSize) {
    const chunk = emissionIds.slice(index, index + chunkSize);
    const { data, error } = await client
      .from('prediction_settlements')
      .select('emission_id, outcome')
      .in('emission_id', chunk);
    if (error) throw error;
    if (Array.isArray(data)) rows.push(...data);
  }

  return rows;
}

function chunkValues(values, chunkSize) {
  const out = [];
  for (let index = 0; index < values.length; index += chunkSize) {
    out.push(values.slice(index, index + chunkSize));
  }
  return out;
}

async function upsertCalibrators(client, rows) {
  const chunks = chunkValues(rows, 200);
  let upserted = 0;

  for (const chunk of chunks) {
    const { error } = await client
      .from('prediction_calibrators')
      .upsert(chunk, { onConflict: 'scope,market_key,trained_to' });
    if (error) throw error;
    upserted += chunk.length;
  }

  return upserted;
}

async function main() {
  const from = safeDateOnly(getArg('from', '2025-01-01'));
  const to = safeDateOnly(getArg('to', new Date().toISOString().slice(0, 10)));
  const dryRun = hasFlag('dry-run');
  const allowWorse = hasFlag('allow-worse');
  const minSample = Math.max(1, Math.trunc(asFiniteNumber(getArg('min-sample', '120'), 120)));
  const maxDegradation = Math.max(0, asFiniteNumber(getArg('max-degradation', '0'), 0));

  if (!from || !to) {
    throw new Error('Invalid --from/--to. Use YYYY-MM-DD format.');
  }
  if (from > to) {
    throw new Error(`Invalid range: from (${from}) is after to (${to}).`);
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }

  const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const fromISO = `${from}T00:00:00.000Z`;
  const toISO = `${to}T23:59:59.999Z`;

  const emissions = await fetchEmissionsInRange(client, fromISO, toISO);
  if (!emissions.length) {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify(
        {
          from,
          to,
          min_sample: minSample,
          dry_run: dryRun,
          emissions: 0,
          settlements: 0,
          groups_seen: 0,
          groups_trained: 0,
          upserted: 0,
          note: 'No emissions in selected range',
        },
        null,
        2,
      ),
    );
    return;
  }

  const emissionById = new Map();
  for (const row of emissions) {
    const id = Math.trunc(asFiniteNumber(row.id, 0));
    if (!id) continue;
    emissionById.set(id, row);
  }

  const settlements = await fetchSettlementsByEmissionIds(client, [...emissionById.keys()]);
  const groups = new Map();

  for (const row of settlements) {
    const emissionId = Math.trunc(asFiniteNumber(row?.emission_id, 0));
    if (!emissionId) continue;

    const emission = emissionById.get(emissionId);
    if (!emission) continue;

    const outcome = String(row?.outcome ?? '').toLowerCase();
    if (outcome !== 'win' && outcome !== 'loss') continue;
    const y = outcome === 'win' ? 1 : 0;

    const rawProbCandidate = asFiniteNumber(emission.prob_raw);
    const probCandidate = asFiniteNumber(emission.prob);
    const x = Number.isFinite(rawProbCandidate) ? rawProbCandidate : probCandidate;
    if (!Number.isFinite(x)) continue;

    const scope = String(emission.scope ?? '').trim();
    const marketKey = String(emission.market_key ?? '').trim();
    if (!scope || !marketKey) continue;

    const key = `${scope}|${marketKey}`;
    const bucket = groups.get(key) ?? {
      scope,
      marketKey,
      xs: [],
      ys: [],
      minCreatedAt: null,
      maxCreatedAt: null,
    };

    bucket.xs.push(clamp(x, 0, 1));
    bucket.ys.push(y);

    const createdAt = modelDateOnly(emission.created_at);
    if (createdAt) {
      if (!bucket.minCreatedAt || createdAt < bucket.minCreatedAt) bucket.minCreatedAt = createdAt;
      if (!bucket.maxCreatedAt || createdAt > bucket.maxCreatedAt) bucket.maxCreatedAt = createdAt;
    }

    groups.set(key, bucket);
  }

  const trainingRows = [];
  const trainingSummary = [];
  let skippedWorse = 0;
  const skippedWorseGroups = [];

  for (const [, bucket] of groups) {
    const n = bucket.xs.length;
    if (n < minSample) continue;

    const calibrator = fitIsotonic(bucket.xs, bucket.ys);
    const calibratedProbs = bucket.xs.map((x) => calibrator.predict(x));
    const brierBefore = brierScore(bucket.xs, bucket.ys);
    const brierAfter = brierScore(calibratedProbs, bucket.ys);
    const brierDelta =
      Number.isFinite(brierBefore) && Number.isFinite(brierAfter)
        ? brierAfter - brierBefore
        : Number.NaN;

    const isWorse =
      Number.isFinite(brierDelta) && Number.isFinite(maxDegradation)
        ? brierDelta > maxDegradation
        : false;
    if (!allowWorse && isWorse) {
      skippedWorse += 1;
      skippedWorseGroups.push({
        scope: bucket.scope,
        market_key: bucket.marketKey,
        sample_size: n,
        brier_before: Number.isFinite(brierBefore) ? Number(brierBefore.toFixed(6)) : null,
        brier_after: Number.isFinite(brierAfter) ? Number(brierAfter.toFixed(6)) : null,
        brier_delta: Number.isFinite(brierDelta) ? Number(brierDelta.toFixed(6)) : null,
      });
      continue;
    }

    trainingRows.push({
      scope: bucket.scope,
      market_key: bucket.marketKey,
      kind: 'isotonic',
      model: calibrator.model,
      trained_from: bucket.minCreatedAt ?? from,
      trained_to: bucket.maxCreatedAt ?? to,
      sample_size: n,
      brier_before: Number.isFinite(brierBefore) ? brierBefore : null,
      brier_after: Number.isFinite(brierAfter) ? brierAfter : null,
    });

    trainingSummary.push({
      scope: bucket.scope,
      market_key: bucket.marketKey,
      sample_size: n,
      brier_before: Number.isFinite(brierBefore) ? Number(brierBefore.toFixed(6)) : null,
      brier_after: Number.isFinite(brierAfter) ? Number(brierAfter.toFixed(6)) : null,
      brier_delta: Number.isFinite(brierDelta) ? Number(brierDelta.toFixed(6)) : null,
    });
  }

  let upserted = 0;
  if (!dryRun && trainingRows.length > 0) {
    upserted = await upsertCalibrators(client, trainingRows);
  }

  trainingSummary.sort((a, b) => {
    if (b.sample_size !== a.sample_size) return b.sample_size - a.sample_size;
    return String(a.market_key).localeCompare(String(b.market_key));
  });

  const trainedProbBefore = [];
  const trainedProbAfter = [];
  const trainedOutcomes = [];
  for (const row of trainingRows) {
    const key = `${row.scope}|${row.market_key}`;
    const bucket = groups.get(key);
    if (!bucket) continue;
    const calibrator = fitIsotonic(bucket.xs, bucket.ys);
    for (let index = 0; index < bucket.xs.length; index += 1) {
      const x = bucket.xs[index];
      const y = bucket.ys[index];
      trainedProbBefore.push(x);
      trainedProbAfter.push(calibrator.predict(x));
      trainedOutcomes.push(y);
    }
  }
  const brierBeforeAll = brierScore(trainedProbBefore, trainedOutcomes);
  const brierAfterAll = brierScore(trainedProbAfter, trainedOutcomes);

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        from,
        to,
        min_sample: minSample,
        dry_run: dryRun,
        allow_worse: allowWorse,
        max_degradation: maxDegradation,
        emissions: emissions.length,
        settlements: settlements.length,
        groups_seen: groups.size,
        groups_trained: trainingRows.length,
        groups_skipped_worse: skippedWorse,
        upserted,
        sample_brier_before: Number.isFinite(brierBeforeAll)
          ? Number(brierBeforeAll.toFixed(6))
          : null,
        sample_brier_after: Number.isFinite(brierAfterAll)
          ? Number(brierAfterAll.toFixed(6))
          : null,
        top_groups: trainingSummary.slice(0, 20),
        skipped_worse_groups: skippedWorseGroups.slice(0, 20),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
