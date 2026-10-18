import {
  filterAllowedRemoteImageUris,
  isRemoteImageSourceAllowed,
  isRemoteImageUriAllowed,
  RIGHTS_SAFE_REMOTE_MEDIA_POLICY,
} from '../rightsSafeRemoteMedia';

describe('rightsSafeRemoteMedia', () => {
  const production = { enforceProductionPolicy: true } as const;

  it('allows SportMonks but blocks arbitrary third-party media in production', () => {
    expect(
      isRemoteImageUriAllowed(
        'https://cdn.sportmonks.com/images/soccer/teams/14/346.png',
        production,
      ),
    ).toBe(true);
    expect(isRemoteImageUriAllowed('https://cdn.example.com/player.png', production)).toBe(false);
  });

  it('allows only HTTPS media from explicitly approved hosts in production', () => {
    expect(isRemoteImageUriAllowed('https://winalyze.it/assets/mark.png', production)).toBe(true);
    expect(isRemoteImageUriAllowed('https://i.ibb.co/hFZxtZgC/ICONA-ACCOUNT.png', production)).toBe(
      true,
    );
    expect(isRemoteImageUriAllowed('https://i.ibb.co/example/unreviewed.png', production)).toBe(
      false,
    );
    expect(isRemoteImageUriAllowed('http://winalyze.it/assets/mark.png', production)).toBe(false);
    expect(RIGHTS_SAFE_REMOTE_MEDIA_POLICY.productionAllowlistedHosts).toEqual([
      'cdn.sportmonks.com',
      'winalyze.it',
      'www.winalyze.it',
    ]);
    expect(RIGHTS_SAFE_REMOTE_MEDIA_POLICY.productionAllowlistedUrls).toContain(
      'https://i.ibb.co/hFZxtZgC/ICONA-ACCOUNT.png',
    );
  });

  it('keeps bundled and local file sources available but blocks inline media', () => {
    expect(isRemoteImageSourceAllowed(42, production)).toBe(true);
    expect(isRemoteImageSourceAllowed({ uri: 'file:///tmp/image.png' }, production)).toBe(true);
    expect(isRemoteImageSourceAllowed({ uri: 'data:image/png;base64,AA==' }, production)).toBe(
      false,
    );
    expect(isRemoteImageSourceAllowed({ uri: 'blob:https://winalyze.it/id' }, production)).toBe(
      false,
    );
  });

  it('rejects a source set when any remote candidate is unapproved', () => {
    expect(
      isRemoteImageSourceAllowed(
        [
          { uri: 'https://winalyze.it/assets/mark.png' },
          { uri: 'https://cdn.example.com/images/player.png' },
        ],
        production,
      ),
    ).toBe(false);
  });

  it('filters release prefetches through the same policy', () => {
    expect(
      filterAllowedRemoteImageUris(
        ['https://cdn.sportmonks.com/images/team.png', 'https://winalyze.it/assets/mark.png'],
        production,
      ),
    ).toEqual([
      'https://cdn.sportmonks.com/images/team.png',
      'https://winalyze.it/assets/mark.png',
    ]);
  });

  it('enforces the production policy by default when __DEV__ is false', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, '__DEV__');
    Object.defineProperty(globalThis, '__DEV__', { configurable: true, value: false });

    try {
      expect(
        isRemoteImageSourceAllowed({
          uri: 'https://cdn.sportmonks.com/images/soccer/players/1.png',
        }),
      ).toBe(true);
    } finally {
      if (descriptor) {
        Object.defineProperty(globalThis, '__DEV__', descriptor);
      } else {
        Reflect.deleteProperty(globalThis, '__DEV__');
      }
    }
  });
});
