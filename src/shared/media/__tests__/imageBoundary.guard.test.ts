import fs from 'node:fs';
import path from 'node:path';

import { isRemoteImageUriAllowed } from '../rightsSafeRemoteMedia';

const SOURCE_ROOTS = ['app', 'src'];
const SAFE_IMAGE_MODULE = 'src/shared/components/SafeImage.tsx';

function walkFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkFiles(absolute);
    return /\.[jt]sx?$/.test(entry.name) ? [absolute] : [];
  });
}

function relativePath(file: string): string {
  return path.relative(process.cwd(), file).replaceAll('\\', '/');
}

describe('release image boundary', () => {
  const files = SOURCE_ROOTS.flatMap((root) => walkFiles(path.join(process.cwd(), root)));
  const applicationFiles = files.filter((file) => {
    const relative = relativePath(file);
    return !relative.includes('/__tests__/') && !/\.(?:spec|test)\.[jt]sx?$/.test(relative);
  });

  it('routes expo-image rendering through SafeImage', () => {
    const bypasses = files
      .filter((file) => relativePath(file) !== SAFE_IMAGE_MODULE)
      .filter((file) => /from\s+['"]expo-image['"]/.test(fs.readFileSync(file, 'utf8')))
      .map(relativePath);

    expect(bypasses).toEqual([]);
  });

  it('does not render remote SVGs outside the same boundary', () => {
    const bypasses = files
      .filter((file) => /\bSvgUri\b/.test(fs.readFileSync(file, 'utf8')))
      .map(relativePath);

    expect(bypasses).toEqual([]);
  });

  it('does not bypass the boundary with react-native remote images', () => {
    const bypasses = files
      .filter((file) => {
        const source = fs.readFileSync(file, 'utf8');
        return (
          /import\s*\{[^}]*\bImage\b[^}]*\}\s*from\s*['"]react-native['"]/.test(source) &&
          /source=\{\{\s*uri:/.test(source)
        );
      })
      .map(relativePath);

    expect(bypasses).toEqual([]);
  });

  it('requires every externally hosted WinAlyze UI asset to be explicitly reviewed', () => {
    const urls = applicationFiles.flatMap((file) => {
      const source = fs.readFileSync(file, 'utf8');
      return source.match(/https:\/\/i\.ibb\.co\/[A-Za-z0-9._~:/?#@!$&()*+,;=%-]+/g) ?? [];
    });
    const blocked = [...new Set(urls)].filter(
      (url) => !isRemoteImageUriAllowed(url, { enforceProductionPolicy: true }),
    );

    expect(blocked).toEqual([]);
  });
});
