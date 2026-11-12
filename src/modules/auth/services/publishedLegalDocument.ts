import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';

import { AUTH_CALLBACK_ORIGIN } from '@/core/auth/links';

import { AUTH_LEGAL_DOCUMENTS, type AuthLegalDocumentKey } from '../constants/legal';

const MAX_DOCUMENT_LENGTH = 256 * 1024;
let cacheWriteTail: Promise<unknown> = Promise.resolve();
const part = z.object({ text: z.string(), href: z.string().optional() });
const documentSchema = z.object({
  version: z.string().regex(/^[a-zA-Z0-9._-]{1,64}$/),
  publishedAt: z.string().datetime(),
  sourceUrl: z.string().url(),
  eyebrow: z.string(),
  title: z.string(),
  description: z.string(),
  sections: z
    .array(
      z.object({
        heading: z.string(),
        blocks: z.array(
          z.discriminatedUnion('type', [
            z.object({ type: z.literal('paragraph'), parts: z.array(part) }),
            z.object({ type: z.literal('list'), items: z.array(z.array(part)) }),
          ]),
        ),
      }),
    )
    .min(1),
});

export type PublishedLegalDocument = z.infer<typeof documentSchema>;

function storageKey(key: AuthLegalDocumentKey): string {
  return 'auth:published-legal:v1:' + key;
}

function parseDocument(key: AuthLegalDocumentKey, value: string | null) {
  if (!value || value.length > MAX_DOCUMENT_LENGTH) return null;
  try {
    const document = documentSchema.parse(JSON.parse(value));
    return document.sourceUrl === AUTH_LEGAL_DOCUMENTS[key].url ? document : null;
  } catch {
    return null;
  }
}

export async function readPublishedLegalDocument(key: AuthLegalDocumentKey) {
  const cached = await AsyncStorage.getItem(storageKey(key)).catch(() => null);
  return parseDocument(key, cached);
}

export async function synchronizePublishedLegalDocument(
  key: AuthLegalDocumentKey,
  signal: AbortSignal,
) {
  const url = AUTH_CALLBACK_ORIGIN + '/legal/app-documents/v1/' + key + '.json';
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      redirect: 'error',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (
      !response.ok ||
      response.url !== url ||
      !response.headers.get('content-type')?.toLowerCase().startsWith('application/json') ||
      Number(response.headers.get('content-length')) > MAX_DOCUMENT_LENGTH
    )
      return null;

    const published = parseDocument(key, await response.text());
    if (!published || signal.aborted) return null;
    const update = cacheWriteTail.then(async () => {
      if (signal.aborted) return null;
      const cached = await readPublishedLegalDocument(key);
      if (cached && Date.parse(cached.publishedAt) >= Date.parse(published.publishedAt)) {
        return cached;
      }
      if (signal.aborted) return null;
      await AsyncStorage.setItem(storageKey(key), JSON.stringify(published)).catch(() => undefined);
      return published;
    });
    cacheWriteTail = update.catch(() => undefined);
    return await update;
  } catch {
    return null;
  }
}
