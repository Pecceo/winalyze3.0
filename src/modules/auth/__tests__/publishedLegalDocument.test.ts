import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  readPublishedLegalDocument,
  synchronizePublishedLegalDocument,
} from '../services/publishedLegalDocument';

const url = 'https://winalyze.it/legal/app-documents/v1/privacy.json';
const originalFetch = global.fetch;
const document = {
  version: '2026-11-09',
  publishedAt: '2026-11-09T10:00:00Z',
  sourceUrl: 'https://winalyze.it/privacy/',
  title: 'Privacy',
  description: 'Fixture',
  eyebrow: 'Test',
  sections: [{ heading: 'Fixture', blocks: [{ type: 'paragraph', parts: [{ text: 'Test' }] }] }],
};

function respond(payload: object, responseUrl = url) {
  return {
    ok: true,
    url: responseUrl,
    headers: { get: (name: string) => (name === 'content-type' ? 'application/json' : null) },
    text: async () => JSON.stringify(payload),
  };
}

beforeEach(async () => {
  await AsyncStorage.clear();
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
});

it('stores the official version for offline use and ignores an older publication', async () => {
  const fetch = jest.mocked(global.fetch);
  fetch.mockResolvedValueOnce(respond(document) as Response);
  fetch.mockResolvedValueOnce(
    respond({
      ...document,
      version: '2026-10-01',
      publishedAt: '2026-10-01T10:00:00Z',
    }) as Response,
  );
  const signal = new AbortController().signal;

  await synchronizePublishedLegalDocument('privacy', signal);
  await synchronizePublishedLegalDocument('privacy', signal);

  expect(await readPublishedLegalDocument('privacy')).toEqual(document);
  expect(await readPublishedLegalDocument('terms')).toBeNull();
});

it('rejects responses from another origin and documents with the wrong canonical URL', async () => {
  const fetch = jest.mocked(global.fetch);
  fetch.mockResolvedValueOnce(respond(document, 'https://other.example/privacy.json') as Response);
  fetch.mockResolvedValueOnce(
    respond({ ...document, sourceUrl: 'https://winalyze.it/terms/' }) as Response,
  );
  const signal = new AbortController().signal;

  await expect(synchronizePublishedLegalDocument('privacy', signal)).resolves.toBeNull();
  await expect(synchronizePublishedLegalDocument('privacy', signal)).resolves.toBeNull();
  expect(await readPublishedLegalDocument('privacy')).toBeNull();
});
