const ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MIN_YEAR = 1900;

export function formatBirthDateInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  const parts = [day, month, year].filter((p) => p.length > 0);
  return parts.join('-');
}

export function parseBirthDateInput(value: string): { iso: string } | null {
  const normalized = formatBirthDateInput(value);
  if (!/^\d{2}-\d{2}-\d{4}$/.test(normalized)) return null;

  const [day, month, year] = normalized.split('-');
  if (Number(year) < MIN_YEAR) return null;

  const iso = `${year}-${month}-${day}`;
  const parsed = parseIsoDate(iso);
  if (!parsed) return null;

  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (parsed.getTime() > todayUtc) return null;

  return { iso };
}

export function formatBirthDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = parseIsoDate(iso);
  if (!parsed) return null;

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = String(parsed.getUTCFullYear());
  return `${day}-${month}-${year}`;
}

export function getBirthDatePickerValue(iso?: string | null): Date {
  const parsed = iso ? parseIsoDate(iso) : null;
  if (!parsed) {
    return getDefaultBirthDatePickerValue();
  }

  return new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 12);
}

export function getBirthDatePickerMinimumDate(): Date {
  return new Date(MIN_YEAR, 0, 1, 12);
}

export function getBirthDatePickerMaximumDate(): Date {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
}

export function toBirthDateIsoFromDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getAgeFromBirthDate(iso?: string | null): number | null {
  if (!iso) return null;
  const parsed = parseIsoDate(iso);
  if (!parsed) return null;

  const today = new Date();
  let age = today.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - parsed.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function isMinorFromBirthDate(iso?: string | null, limit = 18): boolean {
  const age = getAgeFromBirthDate(iso);
  if (age === null) return true;
  return age < limit;
}

function parseIsoDate(iso: string): Date | null {
  if (!ISO_REGEX.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function getDefaultBirthDatePickerValue(): Date {
  const today = new Date();
  return new Date(today.getFullYear() - 18, today.getMonth(), today.getDate(), 12);
}
