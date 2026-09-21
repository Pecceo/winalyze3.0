// File: src/modules/match/upcoming/officials/utils/icons.ts
// Descrizione: Mapping type_id -> icona EventIcon per assenti/infortuni/squalifiche.
// Responsabilità: Normalizzare i type_id a icone condivise.
// Utilizzo: UnavailablePlayersCard.
// Mappa type_id (sidelined.type_id) -> id icona compatibile con EventIcon
//  - Infortunio -> 23 (vedi app/components/EventIcon.tsx switch case)
//  - Indisponibilità -> 1609
//  - Squalifica -> 20 (rosso)

export type UnavailabilityKind = 'injury' | 'unavailable' | 'suspended' | 'unknown';

export const INJURY_TYPE_IDS = [
  336, 339, 531, 532, 533, 535, 536, 537, 540, 542, 545, 547, 548, 549, 550, 551, 552, 553, 554,
  555, 556, 557, 558, 587, 589, 593, 595, 598, 600, 602, 603, 604, 605, 608, 610, 614, 621, 629,
  630, 632, 633, 637, 640, 642, 646, 648, 658, 661, 663, 664, 667, 671, 672, 673, 675, 676, 677,
  678, 680, 682, 683, 687, 690, 691, 694, 696, 704, 709, 713, 714, 716, 737, 744, 745, 748, 752,
  755, 760, 776, 784, 792, 798, 800, 815, 832, 896, 968, 1543, 1910, 1911, 1912, 1913, 1914, 1915,
  1916, 1918, 1929, 1930, 1931, 1933, 1935, 1936, 1937, 1938, 1939, 1942, 1944, 1945, 1946, 1948,
  1949, 1950, 1951, 1952, 1955, 1958, 1959, 1960, 1961, 1962, 1965, 1966, 1967, 1968, 1971, 1972,
  1973, 1974, 1975, 1976, 1977, 1979, 1980, 1983, 1985, 1986, 1987, 1991, 1994, 1996, 1997, 1999,
  2002, 2005, 2011, 2012, 2015, 2017, 2019, 2020, 2021, 2025, 2027, 2028, 2029, 2030, 2031, 2033,
  2036, 2037, 2038, 2040, 2041, 2043, 2046, 2047, 2048, 2052, 2053, 2054, 2056, 2059, 2061, 2062,
  2063, 2067, 2068, 2071, 2072, 2074, 2075, 2076, 2079, 2083, 2086, 2092, 2094, 2095, 2096, 2099,
  2100, 2107, 2108, 2110, 2115, 2120, 4087,
] as const;
export const UNAVAILABLE_TYPE_IDS = [590, 1609, 1612, 1613, 1614, 1617, 1618, 1619, 1682] as const;
export const SUSPENDED_TYPE_IDS = [561, 1608, 1610, 1611, 1615, 1616] as const;

const injurySet = new Set<number>(INJURY_TYPE_IDS);
const unavailSet = new Set<number>(UNAVAILABLE_TYPE_IDS);
const suspSet = new Set<number>(SUSPENDED_TYPE_IDS);

export function kindFromTypeId(typeId?: number | null): UnavailabilityKind {
  if (!typeId && typeId !== 0) return 'unknown';
  if (injurySet.has(typeId)) return 'injury';
  if (suspSet.has(typeId)) return 'suspended';
  if (unavailSet.has(typeId)) return 'unavailable';
  return 'unknown';
}

const medicalTextHints = [
  'injury',
  'rupture',
  'ruptured',
  'tear',
  'torn',
  'strain',
  'sprain',
  'fracture',
  'fractured',
  'broken',
  'surgery',
  'operation',
  'arthroscopy',
  'arthroscop',
  'ligament',
  'meniscus',
  'muscle',
  'muscular',
  'hamstring',
  'adductor',
  'calf',
  'thigh',
  'knee',
  'patella',
  'ankle',
  'foot',
  'toe',
  'heel',
  'achilles',
  'groin',
  'hip',
  'leg',
  'back',
  'shoulder',
  'hand',
  'wrist',
  'arm',
  'elbow',
  'head',
  'neck',
  'rib',
  'pelvis',
  'facial',
  'bone',
  'fibula',
  'tibia',
  'humer',
  'ulnar',
  'scaphoid',
  'metatarsal',
  'collarbone',
  'jaw',
  'skull',
  'orbit',
  'nasal',
  'cheekbone',
  'sinus',
  'cartilage',
  'tendon',
  'bruise',
  'bruised',
  'contusion',
  'knock',
  'pain',
  'fatigue',
  'inflammation',
  'irritation',
  'edema',
  'hernia',
  'disc',
  'lumbago',
  'pubalgia',
  'concussion',
  'ill',
  'flu',
  'fever',
  'virus',
  'infection',
  'pneumonia',
  'heart',
  'nerval',
  'nerve',
  'depression',
  'toothache',
  'contracture',
  'overstretching',
  'fitness',
  'covid',
  'corona',
  'disease',
  'cancer',
  'tumor',
  'tumour',
  'lymph',
  'cold',
  'gastric',
  'quarantine',
  'abscess',
  'wound',
  'complaint',
  'mononucle',
  'fissure',
  'appendic',
  'poison',
  'angina',
  'bursitis',
  'testicular',
  'skin',
  'sciatic',
  'burn',
  'dislocation',
  'meningitis',
  'kidney',
  'disruption',
  'biceps',
  'bullet',
  'circulation',
  'sepsis',
  'malaria',
  'blood clot',
  'hearing',
  'cyst',
  'stroke',
  'allergic',
  'shingles',
  'vestibular',
  'infarct',
  'coma',
  'obliquity',
  'neuropathy',
  'fistula',
  'tendinopathy',
  'disorder',
  'gunshot',
  'varicose',
];

function normalizeKindText(value?: string | null): string {
  return (value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function kindFromTypeName(typeName?: string | null): UnavailabilityKind {
  const c = normalizeKindText(typeName);
  if (!c) return 'unknown';
  if (
    c.includes('suspension') ||
    c.includes('suspended') ||
    c.includes('ban') ||
    c.includes('sports court')
  ) {
    return 'suspended';
  }
  if (
    c === 'rest' ||
    c === 'doubtful' ||
    c.includes('national team') ||
    c.includes('called up') ||
    c.includes('eligibility') ||
    c.includes('visa') ||
    c.includes('leave') ||
    c.includes('military service') ||
    c.includes('training camp') ||
    c.includes('personal')
  ) {
    return 'unavailable';
  }
  if (medicalTextHints.some((hint) => c.includes(hint))) return 'injury';
  return 'unknown';
}

// Classificazione dal testo `category` di sidelined, usata solo quando type_id/type.name non bastano.
export function kindFromCategory(category?: string | null): UnavailabilityKind {
  return kindFromTypeName(category);
}

// Preferisce type_id e type.name, più stabili; usa category come fallback per righe incomplete.
export function resolveUnavailabilityKind(
  category?: string | null,
  typeId?: number | null,
  typeName?: string | null,
): UnavailabilityKind {
  const fromTypeId = kindFromTypeId(typeId);
  if (fromTypeId !== 'unknown') return fromTypeId;
  const fromTypeName = kindFromTypeName(typeName);
  if (fromTypeName !== 'unknown') return fromTypeName;
  return kindFromCategory(category);
}

// Colore carta per le squalifiche: gialla se il testo lo indica, altrimenti rossa (generica/disciplinare).
export function suspensionCardColor(category?: string | null): 'yellow' | 'red' {
  return (category ?? '').toLowerCase().includes('yellow') ? 'yellow' : 'red';
}

export function getUnavailabilityIcon(
  typeId?: number | null,
  typeName?: string | null,
  category?: string | null,
): number | null {
  const k = resolveUnavailabilityKind(category, typeId, typeName);
  switch (k) {
    case 'injury':
      return 23;
    case 'unavailable':
      return 1609;
    case 'suspended':
      return 20;
    default:
      return null;
  }
}
