import type { SupabaseClientType } from '@/core/supabase';

import type { PredictionCard, PredictionFixture } from './types';

type QueryKind = 'then' | 'maybeSingle' | 'insertSelect' | 'upsert' | 'rpc';

type Step = {
  table?: string;
  fn?: string;
  kind?: QueryKind;
  data?: unknown;
  error?: { message: string } | null;
  match?: (ctx: {
    table?: string;
    fn?: string;
    kind: QueryKind;
    state: Record<string, unknown>;
  }) => boolean;
  assert?: (ctx: {
    table?: string;
    fn?: string;
    kind: QueryKind;
    state: Record<string, unknown>;
  }) => void;
};

type QueryState = {
  table: string;
  where: Array<{ op: string; column?: string; value?: unknown }>;
  orderBy: Array<{ column: string; ascending?: boolean }>;
  selected?: string;
  limit?: number;
  insertValues?: unknown[];
  upsertValues?: unknown[];
  upsertOptions?: unknown;
};

type RpcState = {
  args: Record<string, unknown>;
};

class QueryBuilder implements PromiseLike<{ data?: unknown; error?: { message: string } | null }> {
  private readonly table: string;

  private readonly consume: (
    table: string,
    kind: Exclude<QueryKind, 'rpc'>,
    state: QueryState,
  ) => { data?: unknown; error?: { message: string } | null };

  private readonly state: QueryState;

  private insertMode = false;

  constructor(
    table: string,
    consume: (
      table: string,
      kind: Exclude<QueryKind, 'rpc'>,
      state: QueryState,
    ) => { data?: unknown; error?: { message: string } | null },
  ) {
    this.table = table;
    this.consume = consume;
    this.state = { table, where: [], orderBy: [] };
  }

  select(selection: string) {
    if (this.insertMode)
      return Promise.resolve(this.consume(this.table, 'insertSelect', this.state));
    this.state.selected = selection;
    return this;
  }

  eq(column: string, value: unknown) {
    this.state.where.push({ op: 'eq', column, value });
    return this;
  }

  in(column: string, value: unknown) {
    this.state.where.push({ op: 'in', column, value });
    return this;
  }

  lt(column: string, value: unknown) {
    this.state.where.push({ op: 'lt', column, value });
    return this;
  }

  gte(column: string, value: unknown) {
    this.state.where.push({ op: 'gte', column, value });
    return this;
  }

  or(value: string) {
    this.state.where.push({ op: 'or', value });
    return this;
  }

  not(column: string, value: unknown) {
    this.state.where.push({ op: 'not', column, value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.state.orderBy.push({
      column,
      ...(typeof options?.ascending === 'boolean' ? { ascending: options.ascending } : {}),
    });
    return this;
  }

  limit(value: number) {
    this.state.limit = value;
    return this;
  }

  maybeSingle() {
    return Promise.resolve(this.consume(this.table, 'maybeSingle', this.state));
  }

  insert(values: unknown[]) {
    this.state.insertValues = values;
    this.insertMode = true;
    return this;
  }

  upsert(values: unknown[], options?: unknown) {
    this.state.upsertValues = values;
    this.state.upsertOptions = options;
    return Promise.resolve(this.consume(this.table, 'upsert', this.state));
  }

  then<TResult1 = { data?: unknown; error?: { message: string } | null }, TResult2 = never>(
    onfulfilled?:
      | ((value: {
          data?: unknown;
          error?: { message: string } | null;
        }) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.consume(this.table, 'then', this.state)).then(
      onfulfilled,
      onrejected,
    );
  }
}

export function createSupabaseMock(steps: Step[]): SupabaseClientType {
  const queue = [...steps];
  const consume = (table: string, kind: Exclude<QueryKind, 'rpc'>, state: QueryState) => {
    if (!queue.length) {
      return { data: [], error: null };
    }
    const matchIndex = queue.findIndex((candidate) => {
      const expectedKind = candidate.kind ?? 'then';
      const sameKind = expectedKind === kind;
      const sameTable = !candidate.table || candidate.table === table;
      if (!sameKind || !sameTable) return false;
      if (!candidate.match) return true;
      return candidate.match({ table, kind, state });
    });

    if (matchIndex < 0) {
      const available = queue
        .map((item) => `${item.table ?? item.fn ?? '*'}:${item.kind ?? 'then'}`)
        .join(', ');
      throw new Error(
        `Unexpected query ${table}:${kind}. No matching mock step found. Remaining: [${available}]`,
      );
    }
    const [step] = queue.splice(matchIndex, 1);
    if (!step) {
      throw new Error(`Unexpected query ${table}:${kind}. Matching step missing after dequeue.`);
    }
    step.assert?.({ table, kind, state });
    return {
      data: step.data,
      error: step.error ?? null,
    };
  };

  const consumeRpc = (fn: string, args: Record<string, unknown>) => {
    if (!queue.length) {
      return { data: [], error: null };
    }

    const state: RpcState = { args };
    const matchIndex = queue.findIndex((candidate) => {
      const expectedKind = candidate.kind ?? 'then';
      if (expectedKind !== 'rpc') return false;
      if (candidate.fn && candidate.fn !== fn) return false;
      if (!candidate.match) return true;
      return candidate.match({ fn, kind: 'rpc', state });
    });

    if (matchIndex < 0) {
      const available = queue
        .map((item) => `${item.table ?? item.fn ?? '*'}:${item.kind ?? 'then'}`)
        .join(', ');
      throw new Error(
        `Unexpected rpc ${fn}. No matching mock step found. Remaining: [${available}]`,
      );
    }

    const [step] = queue.splice(matchIndex, 1);
    if (!step) {
      throw new Error(`Unexpected rpc ${fn}. Matching step missing after dequeue.`);
    }
    step.assert?.({ fn, kind: 'rpc', state });
    return {
      data: step.data,
      error: step.error ?? null,
    };
  };

  return {
    from: (table: string) => new QueryBuilder(table, consume),
    rpc: (fn: string, args: Record<string, unknown>) => Promise.resolve(consumeRpc(fn, args)),
  } as unknown as SupabaseClientType;
}

export function makeFixture(partial?: Partial<PredictionFixture>): PredictionFixture {
  return {
    id: partial?.id ?? 1001,
    leagueId: partial?.leagueId ?? 135,
    round: partial?.round ?? '1',
    date: partial?.date ?? '2026-02-10T20:45:00.000Z',
    status: partial?.status ?? 'NS',
    scoreHome: partial?.scoreHome ?? null,
    scoreAway: partial?.scoreAway ?? null,
    homeTeam: partial?.homeTeam ?? { id: 10, name: 'Home FC', logo: null },
    awayTeam: partial?.awayTeam ?? { id: 20, name: 'Away FC', logo: null },
    referee: partial?.referee ?? null,
  };
}

export function makeCard(partial?: Partial<PredictionCard>): PredictionCard {
  return {
    id: partial?.id ?? 'pred-1',
    scope: partial?.scope ?? 'team',
    marketKey: partial?.marketKey ?? 'team_shots',
    fixtureId: partial?.fixtureId ?? 1001,
    entityId: partial?.entityId ?? 10,
    teamId: partial?.teamId ?? 10,
    side: partial?.side ?? 'home',
    direction: partial?.direction ?? 'over',
    line: partial?.line ?? 9.5,
    expected: partial?.expected ?? 10.3,
    prob: partial?.prob ?? 0.64,
    confidence: partial?.confidence ?? 74,
    title: partial?.title ?? 'Over 9.5 Tiri',
    subtitle: partial?.subtitle ?? '',
    reasons: partial?.reasons ?? ['reason 1'],
    tags: partial?.tags ?? ['value'],
    ...(typeof partial?.probRaw === 'number' ? { probRaw: partial.probRaw } : {}),
    ...(typeof partial?.calibratorId === 'number' ? { calibratorId: partial.calibratorId } : {}),
    ...(partial?.playerImagePath !== undefined ? { playerImagePath: partial.playerImagePath } : {}),
    ...(partial?.settledOutcome ? { settledOutcome: partial.settledOutcome } : {}),
    ...(typeof partial?.settledValue === 'number' ? { settledValue: partial.settledValue } : {}),
  };
}
