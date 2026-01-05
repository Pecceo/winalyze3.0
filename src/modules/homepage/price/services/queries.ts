// File: src/modules/homepage/price/services/queries.ts
// Descrizione: Servizi di fetch/adapter dei piani. Al momento usa dati locali (placeholder) validati via Zod.
// Responsabilità: Isolare data fetching, validazione e mapping in tipi runtime-safe.

import { Platform } from 'react-native';

import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { getLocale } from '@/src/core/i18n';

import { PlansResponseSchema, type Plan } from './schemas';

const events = {
  opened: 'Price.Opened',
  plansSuccess: 'Price.Plans.Fetch.Success',
  plansError: 'Price.Plans.Fetch.Error',
  navigateCheckout: 'Price.Navigate.Checkout',
  planSelected: 'Price.Plan.Selected',
  cardImpression: 'Price.Card.Impression',
  timeOnPage: 'Price.TimeOnPage',
  scrollDepth: 'Price.Scroll.Depth',
} as const satisfies Record<string, EventName>;

function analyticsCtx(extra?: Record<string, unknown>) {
  return {
    lang: getLocale(),
    device: Platform.OS,
    userTier: 'unknown',
    ...extra,
  };
}

type FetchPlansOptions = { signal?: AbortSignal; client?: SupabaseClientType };

export async function fetchPlans(opts: FetchPlansOptions = {}): Promise<Plan[]> {
  try {
    // 1) Tentativo backend reale (Supabase) con fail-soft (EX-001 + EX-013 + EX-014)
    const supabase = opts.client ?? getSupabaseClient();
    if (supabase) {
      const delay = (ms: number, signal?: AbortSignal) =>
        new Promise<void>((resolve, reject) => {
          const t = setTimeout(resolve, ms);
          if (signal) {
            const onAbort = () => {
              clearTimeout(t);
              reject(new DOMException('Aborted', 'AbortError'));
            };
            if (signal.aborted) onAbort();
            signal.addEventListener('abort', onAbort, { once: true });
          }
        });
      const isTransient = (err: unknown) => {
        const obj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : {};
        const msg = String((obj['message'] as string | undefined) ?? String(err));
        const rawStatus = obj['status'] ?? obj['code'];
        const statusNum = typeof rawStatus === 'number' ? rawStatus : undefined;
        return (
          /Network|Fetch|timeout|ECONN|ETIMEDOUT/i.test(msg) ||
          (typeof statusNum === 'number' && statusNum >= 500)
        );
      };

      let attempt = 0;
      const maxAttempts = 3; // 1 try + 2 retry
      // piccoli retry con backoff esponenziale + jitter (EX-001)
      while (attempt < maxAttempts) {
        try {
          let builder = supabase.from('plans').select('*');
          if (
            opts.signal &&
            (builder as unknown as { abortSignal?: (s: AbortSignal) => typeof builder }).abortSignal
          ) {
            builder = (
              builder as unknown as { abortSignal: (s: AbortSignal) => typeof builder }
            ).abortSignal(opts.signal);
          }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data, error } = (await builder) as { data: any[] | null; error: any };
          if (error) throw error;
          const adapted = (data ?? []).map((row) => ({
            id: String(row.id ?? ''),
            name: String(row.name ?? 'Plan'),
            description: String(row.description ?? ''),
            features: Array.isArray(row.features) ? row.features.map(String) : [],
            buttonText: String(row.button_text ?? 'Scegli'),
            popular: Boolean(row.popular ?? false),
            color: typeof row.color === 'string' ? row.color : undefined,
            checkoutEnabled: row.checkout_enabled ?? true,
            price_cents: typeof row.price_cents === 'number' ? row.price_cents : undefined,
            currency: typeof row.currency === 'string' ? row.currency : undefined,
            interval: row.interval === 'year' ? 'year' : 'month',
            rank: typeof row.rank === 'number' ? row.rank : undefined,
            price: typeof row.price === 'string' ? row.price : '€0',
            period: typeof row.period === 'string' ? row.period : '/mese',
          }));
          const validated = PlansResponseSchema.safeParse(adapted);
          if (!validated.success) {
            logger.warn('Price.fetchPlans validation failure (supabase)', validated.error.issues);
          } else {
            track(
              events.plansSuccess,
              analyticsCtx({ source: 'supabase', count: validated.data.length }),
            );
            return validated.data as Plan[];
          }
          // se validazione fallisce, non retry (non è transiente)
          break;
        } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') {
            logger.warn('Price.fetchPlans aborted (supabase)');
            break;
          }
          attempt += 1;
          if (!isTransient(e) || attempt >= maxAttempts) {
            logger.warn('Price.fetchPlans supabase error – fallback a locale', e);
            track(
              events.plansError,
              analyticsCtx({ source: 'supabase', error: String(e), attempt }),
            );
            break;
          }
          const base = 300 * 2 ** (attempt - 1);
          const jitter = base * (0.5 + Math.random());
          await delay(jitter, opts.signal);
        }
      }
    }

    // 2) Fallback locale
    const local = [
      {
        id: 'bronze',
        name: 'Bronze',
        price: '€4,99',
        period: '/mese',
        description: 'Essenziale per iniziare',
        features: [
          'Aggiornamenti per una lega a scelta',
          'Risultati in tempo reale',
        ],
        buttonText: 'Abbonati',
        popular: false,
        color: '#C58A45',
        checkoutEnabled: true,
      },
      {
        id: 'silver',
        name: 'Silver',
        price: '€9,99',
        period: '/mese',
        description: 'Per seguire tutte le leghe',
        features: [
          'Aggiornamenti per tutte le maggiori leghe',
          'Risultati e statistiche dettagliate',
          'Notizie esclusive e approfondimenti',
        ],
        buttonText: 'Abbonati',
        popular: true,
        color: '#BFC7D1',
        checkoutEnabled: true,
      },
      {
        id: 'gold',
        name: 'Gold',
        price: '€14,99',
        period: '/mese',
        description: 'Esperienza completa',
        features: [
          'Tutti i vantaggi del piano Silver',
          'Accesso alle dirette streaming',
          'Contenuti esclusivi e interviste',
          'Nessuna pubblicità',
        ],
        buttonText: 'Abbonati',
        popular: false,
        color: '#E3B958',
        checkoutEnabled: true,
      },
    ];

    const fallbackValidated = PlansResponseSchema.safeParse(local);
    if (!fallbackValidated.success) {
      logger.error('Price.fetchPlans fallback validation error', fallbackValidated.error.issues);
      track(events.plansError, analyticsCtx({ source: 'local-validation' }));
      return [];
    }
    track(
      events.plansSuccess,
      analyticsCtx({ source: 'local', count: fallbackValidated.data.length }),
    );
    return fallbackValidated.data as Plan[];
  } catch (error) {
    logger.error('Price.fetchPlans error', error);
    track(events.plansError, analyticsCtx({ error: String(error) }));
    throw error;
  }
}

export function trackOpened() {
  track(events.opened, analyticsCtx());
}

export function trackNavigateCheckout(plan: string) {
  track(events.navigateCheckout, analyticsCtx({ plan }));
}

export function trackPlanSelected(plan: string) {
  track(events.planSelected, analyticsCtx({ plan }));
}

export function trackCardImpression(plan: string) {
  track(events.cardImpression, analyticsCtx({ plan }));
}

export function trackTimeOnPage(ms: number) {
  track(events.timeOnPage, analyticsCtx({ ms }));
}

export function trackScrollDepth(percent: number) {
  // percent: 25|50|75|100
  track(events.scrollDepth, analyticsCtx({ percent }));
}
