// Lightweight stub for module-scoped typecheck
type QueryBuilder = {
	select: (columns: string) => QueryBuilder;
	eq: (col: string, val: unknown) => QueryBuilder;
	in: (col: string, vals: unknown[]) => QueryBuilder;
	limit: (n: number) => QueryBuilder;
	or: (expr: string) => QueryBuilder;
	order: (col: string, opts: { ascending: boolean }) => QueryBuilder;
	abortSignal: (signal: AbortSignal) => QueryBuilder;
};

export type SupabaseClient = {
	from: (table: string) => QueryBuilder;
};

const qb: QueryBuilder = {
	select: () => qb,
	eq: () => qb,
	in: () => qb,
	limit: () => qb,
	or: () => qb,
	order: () => qb,
	abortSignal: () => qb,
};

export const getSupabaseClient = (): SupabaseClient => ({ from: () => qb });
export const supabase: SupabaseClient = { from: () => qb };
