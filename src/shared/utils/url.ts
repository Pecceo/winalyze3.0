// File: src/shared/utils/url.ts
// Utility per URL

export function isHttpUrl(v?: string): v is string {
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
