/* eslint-disable @typescript-eslint/no-require-imports */
/* File: scripts/backtest.js
 * Usage:
 *   node scripts/backtest.js --from 2024-08-01 --to 2026-02-01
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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function brierScore(probabilities, outcomes) {
  if (!probabilities.length || probabilities.length !== outcomes.length) return NaN;
  let total = 0;
  for (let index = 0; index < probabilities.length; index += 1) {
    const p = clamp(Number(probabilities[index] ?? 0), 0, 1);
    const y = Number(outcomes[index] ?? 0);
    const delta = p - y;
    total += delta * delta;
  }
  return total / probabilities.length;
}

async function fetchEmissionsInRange(client, fromISO, toISO) {
  const pageSize = 1000;
  const rows = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const query = client
      .from('prediction_emissions')
      .select('id, prob, prob_raw, prob_cal, created_at')
      .gte('created_at', fromISO)
      .lte('created_at', toISO)
      .order('id', { ascending: true })
      .range(from, to);

    let { data, error } = await query;

    // Backward-compatibility: schema without prob_raw/prob_cal.
    if (error && /column/i.test(String(error.message ?? ''))) {
      const fallback = await client
        .from('prediction_emissions')
        .select('id, prob, created_at')
        .gte('created_at', fromISO)
        .lte('created_at', toISO)
        .order('id', { ascending: true })
        .range(from, to);
      data = fallback.data;
      error = fallback.error;
    }

    if (error) throw error;
    const pageRows = Array.isArray(data) ? data : [];
    if (!pageRows.length) break;

    rows.push(...pageRows);
    if (pageRows.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

async function fetchTableCount(client, table, dateColumn, fromISO, toISO) {
  let query = client.from(table).select('id', { head: true, count: 'exact' });
  if (dateColumn && fromISO && toISO) {
    query = query.gte(dateColumn, fromISO).lte(dateColumn, toISO);
  }
  const { count, error } = await query;
  if (error) throw error;
  return Number(count ?? 0);
}

async function fetchEmissionsBounds(client) {
  const [{ data: firstRaw, error: firstError }, { data: lastRaw, error: lastError }] =
    await Promise.all([
      client
        .from('prediction_emissions')
        .select('created_at')
        .order('created_at', { ascending: true })
        .limit(1),
      client
        .from('prediction_emissions')
        .select('created_at')
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

  if (firstError) throw firstError;
  if (lastError) throw lastError;

  const first =
    Array.isArray(firstRaw) && firstRaw[0] ? String(firstRaw[0].created_at ?? '') : null;
  const last = Array.isArray(lastRaw) && lastRaw[0] ? String(lastRaw[0].created_at ?? '') : null;

  return {
    firstCreatedAt: first && first.length > 0 ? first : null,
    lastCreatedAt: last && last.length > 0 ? last : null,
  };
}

async function main() {
  const from = getArg('from');
  const to = getArg('to');

  if (!from || !to) {
    throw new Error('Missing date range. Use --from YYYY-MM-DD --to YYYY-MM-DD');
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

  const [emissionsTotal, settlementsTotal, emissionsBounds, emissionsInRangeCount] =
    await Promise.all([
      fetchTableCount(client, 'prediction_emissions'),
      fetchTableCount(client, 'prediction_settlements'),
      fetchEmissionsBounds(client),
      fetchTableCount(client, 'prediction_emissions', 'created_at', fromISO, toISO),
    ]);

  const emissions = await fetchEmissionsInRange(client, fromISO, toISO);
  if (!emissions.length) {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify(
        {
          from,
          to,
          n: 0,
          hit_rate: null,
          brier: null,
          roi_per_bet: null,
          diagnostics: {
            emissions_total: emissionsTotal,
            emissions_in_range: emissionsInRangeCount,
            emissions_first_created_at: emissionsBounds.firstCreatedAt,
            emissions_last_created_at: emissionsBounds.lastCreatedAt,
            settlements_total: settlementsTotal,
          },
          note: 'no emissions in date range',
        },
        null,
        2,
      ),
    );
    return;
  }

  const probabilityByEmission = new Map();
  const rawProbabilityByEmission = new Map();
  for (const row of emissions) {
    const id = Number(row?.id);
    const probCal = Number(row?.prob_cal);
    const prob = Number(row?.prob);
    const probRaw = Number(row?.prob_raw);
    const effectiveProb = Number.isFinite(probCal) ? probCal : prob;
    if (!Number.isFinite(id) || !Number.isFinite(prob)) continue;
    probabilityByEmission.set(id, clamp(effectiveProb, 0, 1));
    if (Number.isFinite(probRaw)) {
      rawProbabilityByEmission.set(id, clamp(probRaw, 0, 1));
    }
  }

  const emissionIds = [...probabilityByEmission.keys()];
  const chunkSize = 500;
  const settlements = [];

  for (let index = 0; index < emissionIds.length; index += chunkSize) {
    const chunk = emissionIds.slice(index, index + chunkSize);
    const { data: settlementsRaw, error: settlementsError } = await client
      .from('prediction_settlements')
      .select('emission_id, outcome, profit_per_unit')
      .in('emission_id', chunk);
    if (settlementsError) throw settlementsError;
    if (Array.isArray(settlementsRaw)) settlements.push(...settlementsRaw);
  }

  const probabilities = [];
  const outcomes = [];
  const rawProbabilities = [];
  const profits = [];

  for (const row of settlements) {
    const emissionId = Number(row?.emission_id);
    const probability = probabilityByEmission.get(emissionId);
    if (!Number.isFinite(probability)) continue;

    const outcome = String(row?.outcome ?? '').toLowerCase();
    const y = outcome === 'win' ? 1 : outcome === 'loss' ? 0 : null;
    if (y === null) continue;

    probabilities.push(probability);
    outcomes.push(y);
    const rawProbability = rawProbabilityByEmission.get(emissionId);
    if (Number.isFinite(rawProbability)) rawProbabilities.push(rawProbability);

    const profit = Number(row?.profit_per_unit);
    if (Number.isFinite(profit)) profits.push(profit);
  }

  if (!probabilities.length) {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify(
        {
          from,
          to,
          n: 0,
          hit_rate: null,
          brier: null,
          roi_per_bet: null,
          diagnostics: {
            emissions_total: emissionsTotal,
            emissions_in_range: emissionsInRangeCount,
            emissions_first_created_at: emissionsBounds.firstCreatedAt,
            emissions_last_created_at: emissionsBounds.lastCreatedAt,
            settlements_total: settlementsTotal,
          },
          note: 'no settled win/loss rows in date range',
        },
        null,
        2,
      ),
    );
    return;
  }

  const wins = outcomes.reduce((sum, y) => sum + y, 0);
  const hitRate = wins / outcomes.length;
  const brierCal = brierScore(probabilities, outcomes);
  const brierRaw =
    rawProbabilities.length === outcomes.length ? brierScore(rawProbabilities, outcomes) : null;
  const roiPerBet = profits.length
    ? profits.reduce((sum, profit) => sum + profit, 0) / profits.length
    : null;

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        from,
        to,
        n: outcomes.length,
        hit_rate: Number(hitRate.toFixed(6)),
        brier: Number(brierCal.toFixed(6)),
        brier_raw: brierRaw === null ? null : Number(brierRaw.toFixed(6)),
        roi_per_bet: roiPerBet === null ? null : Number(roiPerBet.toFixed(6)),
        diagnostics: {
          emissions_total: emissionsTotal,
          emissions_in_range: emissionsInRangeCount,
          emissions_loaded: emissions.length,
          emissions_first_created_at: emissionsBounds.firstCreatedAt,
          emissions_last_created_at: emissionsBounds.lastCreatedAt,
          settlements_total: settlementsTotal,
        },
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
