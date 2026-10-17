import { getLocale, type Locale } from '@/core/i18n';

import type { UnavailabilityKind } from './icons';

type LocalizedReason = Record<Locale, string>;

type TranslateReasonInput = {
  typeName?: string | null;
  category?: string | null;
  kind: UnavailabilityKind;
  fallback: string;
  locale?: Locale;
};

const localized = (
  it: string,
  en: string,
  de: string,
  fr: string,
  es: string,
  pt: string,
): LocalizedReason => ({ it, en, de, fr, es, pt });

const GENERIC_REASON_KEYS = new Set([
  'injury',
  'suspension',
  'suspended',
  'unavailable',
  'unknown',
]);

const EXACT_REASON_TRANSLATIONS: Record<string, LocalizedReason> = {
  'achilles tendon problems': localized(
    "Problemi al tendine d'Achille",
    'Achilles tendon problems',
    'Achillessehnenprobleme',
    "Problèmes au tendon d'Achille",
    'Problemas en el tendón de Aquiles',
    'Problemas no tendão de Aquiles',
  ),
  'achilles tendon rupture': localized(
    "Rottura del tendine d'Achille",
    'Achilles tendon rupture',
    'Achillessehnenriss',
    "Rupture du tendon d'Achille",
    'Rotura del tendón de Aquiles',
    'Ruptura do tendão de Aquiles',
  ),
  'adductor injury': localized(
    'Lesione agli adduttori',
    'Adductor injury',
    'Adduktorenverletzung',
    'Blessure aux adducteurs',
    'Lesión de aductor',
    'Lesão no adutor',
  ),
  'adductor pain': localized(
    'Dolore agli adduttori',
    'Adductor pain',
    'Adduktorenschmerzen',
    'Douleur aux adducteurs',
    'Dolor en el aductor',
    'Dor no adutor',
  ),
  'ankle injury': localized(
    'Infortunio alla caviglia',
    'Ankle injury',
    'Knöchelverletzung',
    'Blessure à la cheville',
    'Lesión de tobillo',
    'Lesão no tornozelo',
  ),
  'ankle problems': localized(
    'Problemi alla caviglia',
    'Ankle problems',
    'Knöchelprobleme',
    'Problèmes à la cheville',
    'Problemas de tobillo',
    'Problemas no tornozelo',
  ),
  'ankle sprain': localized(
    'Distorsione alla caviglia',
    'Ankle sprain',
    'Knöchelverstauchung',
    'Entorse de la cheville',
    'Esguince de tobillo',
    'Entorse no tornozelo',
  ),
  arthroscopy: localized(
    'Artroscopia',
    'Arthroscopy',
    'Arthroskopie',
    'Arthroscopie',
    'Artroscopia',
    'Artroscopia',
  ),
  appendectomy: localized(
    'Appendicectomia',
    'Appendectomy',
    'Appendektomie',
    'Appendicectomie',
    'Apendicectomía',
    'Apendicectomia',
  ),
  'back injury': localized(
    'Infortunio alla schiena',
    'Back injury',
    'Rückenverletzung',
    'Blessure au dos',
    'Lesión de espalda',
    'Lesão nas costas',
  ),
  'back problems': localized(
    'Problemi alla schiena',
    'Back problems',
    'Rückenprobleme',
    'Problèmes de dos',
    'Problemas de espalda',
    'Problemas nas costas',
  ),
  'broken ankle': localized(
    'Caviglia rotta',
    'Broken ankle',
    'Knöchelbruch',
    'Fracture de la cheville',
    'Fractura de tobillo',
    'Fratura no tornozelo',
  ),
  'broken fibula': localized(
    'Fibula rotta',
    'Broken fibula',
    'Wadenbeinbruch',
    'Fracture du péroné',
    'Fractura de peroné',
    'Fratura da fíbula',
  ),
  'broken foot': localized(
    'Piede rotto',
    'Broken foot',
    'Fußbruch',
    'Fracture du pied',
    'Fractura de pie',
    'Fratura no pé',
  ),
  'broken hand': localized(
    'Mano rotta',
    'Broken hand',
    'Handbruch',
    'Fracture de la main',
    'Fractura de mano',
    'Fratura na mão',
  ),
  'broken leg': localized(
    'Gamba rotta',
    'Broken leg',
    'Beinbruch',
    'Fracture de la jambe',
    'Fractura de pierna',
    'Fratura na perna',
  ),
  'calf injury': localized(
    'Infortunio al polpaccio',
    'Calf injury',
    'Wadenverletzung',
    'Blessure au mollet',
    'Lesión de pantorrilla',
    'Lesão na panturrilha',
  ),
  'called up to national team': localized(
    'Convocato in nazionale',
    'Called up to national team',
    'Für die Nationalmannschaft einberufen',
    'Appelé en sélection nationale',
    'Convocado por la selección nacional',
    'Convocado para a seleção nacional',
  ),
  concussion: localized(
    'Commozione cerebrale',
    'Concussion',
    'Gehirnerschütterung',
    'Commotion cérébrale',
    'Conmoción cerebral',
    'Concussão',
  ),
  'cruciate ligament injury': localized(
    'Lesione del legamento crociato',
    'Cruciate ligament injury',
    'Kreuzbandverletzung',
    'Blessure du ligament croisé',
    'Lesión del ligamento cruzado',
    'Lesão no ligamento cruzado',
  ),
  'cruciate ligament tear': localized(
    'Lacerazione del legamento crociato',
    'Cruciate ligament tear',
    'Kreuzbandriss',
    'Déchirure du ligament croisé',
    'Rotura del ligamento cruzado',
    'Ruptura do ligamento cruzado',
  ),
  'dead leg': localized(
    'Contusione profonda alla coscia',
    'Dead leg',
    'Pferdekuss',
    'Béquille à la cuisse',
    'Contusión fuerte en el muslo',
    'Contusão forte na coxa',
  ),
  'doping ban': localized(
    'Squalifica per doping',
    'Doping ban',
    'Dopingsperre',
    'Suspension pour dopage',
    'Sanción por dopaje',
    'Suspensão por doping',
  ),
  doubtful: localized('In dubbio', 'Doubtful', 'Fraglich', 'Incertain', 'Dudoso', 'Dúvida'),
  fitness: localized(
    'Recupero condizione fisica',
    'Fitness',
    'Fitnessrückstand',
    'Condition physique',
    'Estado físico',
    'Condição física',
  ),
  flu: localized('Influenza', 'Flu', 'Grippe', 'Grippe', 'Gripe', 'Gripe'),
  'foot injury': localized(
    'Infortunio al piede',
    'Foot injury',
    'Fußverletzung',
    'Blessure au pied',
    'Lesión de pie',
    'Lesão no pé',
  ),
  'foot surgery': localized(
    'Intervento al piede',
    'Foot surgery',
    'Fußoperation',
    'Opération du pied',
    'Cirugía de pie',
    'Cirurgia no pé',
  ),
  'groin injury': localized(
    "Infortunio all'inguine",
    'Groin injury',
    'Leistenverletzung',
    "Blessure à l'aine",
    'Lesión en la ingle',
    'Lesão na virilha',
  ),
  'groin surgery': localized(
    "Intervento all'inguine",
    'Groin surgery',
    'Leistenoperation',
    "Opération de l'aine",
    'Cirugía de ingle',
    'Cirurgia na virilha',
  ),
  'hamstring injury': localized(
    'Infortunio ai muscoli posteriori della coscia',
    'Hamstring injury',
    'Oberschenkelrückseitenverletzung',
    'Blessure aux ischio-jambiers',
    'Lesión de isquiotibiales',
    'Lesão nos posteriores da coxa',
  ),
  'hamstring muscle injury': localized(
    'Lesione al muscolo ischiocrurale',
    'Hamstring muscle injury',
    'Hamstring-Muskelverletzung',
    'Blessure musculaire aux ischio-jambiers',
    'Lesión muscular de isquiotibiales',
    'Lesão muscular nos posteriores da coxa',
  ),
  'hamstring strain': localized(
    'Stiramento degli ischiocrurali',
    'Hamstring strain',
    'Zerrung der Oberschenkelrückseite',
    'Élongation des ischio-jambiers',
    'Distensión de isquiotibiales',
    'Distensão nos posteriores da coxa',
  ),
  'head injury': localized(
    'Trauma cranico',
    'Head injury',
    'Kopfverletzung',
    'Blessure à la tête',
    'Lesión en la cabeza',
    'Lesão na cabeça',
  ),
  'hip injury': localized(
    "Infortunio all'anca",
    'Hip injury',
    'Hüftverletzung',
    'Blessure à la hanche',
    'Lesión de cadera',
    'Lesão no quadril',
  ),
  ill: localized('Malattia', 'Ill', 'Krankheit', 'Maladie', 'Enfermedad', 'Doença'),
  'indirect card suspension': localized(
    'Squalifica indiretta per cartellino',
    'Indirect card suspension',
    'Indirekte Kartensperre',
    'Suspension indirecte par carton',
    'Suspensión indirecta por tarjeta',
    'Suspensão indireta por cartão',
  ),
  injury: localized('Infortunio', 'Injury', 'Verletzung', 'Blessure', 'Lesión', 'Lesão'),
  'knee injury': localized(
    'Infortunio al ginocchio',
    'Knee injury',
    'Knieverletzung',
    'Blessure au genou',
    'Lesión de rodilla',
    'Lesão no joelho',
  ),
  'knee problems': localized(
    'Problemi al ginocchio',
    'Knee problems',
    'Knieprobleme',
    'Problèmes au genou',
    'Problemas de rodilla',
    'Problemas no joelho',
  ),
  'knee surgery': localized(
    'Intervento chirurgico al ginocchio',
    'Knee surgery',
    'Knieoperation',
    'Opération du genou',
    'Cirugía de rodilla',
    'Cirurgia no joelho',
  ),
  knock: localized('Contusione', 'Knock', 'Prellung', 'Coup', 'Golpe', 'Pancada'),
  'leg injury': localized(
    'Infortunio alla gamba',
    'Leg injury',
    'Beinverletzung',
    'Blessure à la jambe',
    'Lesión de pierna',
    'Lesão na perna',
  ),
  lumbago: localized('Lombalgia', 'Lumbago', 'Hexenschuss', 'Lumbago', 'Lumbago', 'Lombalgia'),
  'meniscus damage': localized(
    'Danno al menisco',
    'Meniscus damage',
    'Meniskusschaden',
    'Lésion du ménisque',
    'Daño en el menisco',
    'Lesão no menisco',
  ),
  'meniscus injury': localized(
    'Lesione al menisco',
    'Meniscus injury',
    'Meniskusverletzung',
    'Blessure du ménisque',
    'Lesión de menisco',
    'Lesão no menisco',
  ),
  'meniscus tear': localized(
    'Lacerazione del menisco',
    'Meniscus tear',
    'Meniskusriss',
    'Déchirure du ménisque',
    'Rotura de menisco',
    'Ruptura do menisco',
  ),
  'muscle fatigue': localized(
    'Affaticamento muscolare',
    'Muscle fatigue',
    'Muskelermüdung',
    'Fatigue musculaire',
    'Fatiga muscular',
    'Fadiga muscular',
  ),
  'muscle injury': localized(
    'Infortunio muscolare',
    'Muscle injury',
    'Muskelverletzung',
    'Blessure musculaire',
    'Lesión muscular',
    'Lesão muscular',
  ),
  'muscular problems': localized(
    'Problemi muscolari',
    'Muscular problems',
    'Muskelprobleme',
    'Problèmes musculaires',
    'Problemas musculares',
    'Problemas musculares',
  ),
  'no eligibility': localized(
    'Non idoneo',
    'No eligibility',
    'Nicht spielberechtigt',
    'Non qualifié',
    'No elegible',
    'Sem elegibilidade',
  ),
  pubalgia: localized('Pubalgia', 'Pubalgia', 'Pubalgie', 'Pubalgie', 'Pubalgia', 'Pubalgia'),
  rest: localized('Riposo', 'Rest', 'Ruhepause', 'Repos', 'Descanso', 'Descanso'),
  'red card suspension': localized(
    'Squalifica per cartellino rosso',
    'Red card suspension',
    'Rote-Karte-Sperre',
    'Suspension pour carton rouge',
    'Suspensión por tarjeta roja',
    'Suspensão por cartão vermelho',
  ),
  'shoulder injury': localized(
    'Infortunio alla spalla',
    'Shoulder injury',
    'Schulterverletzung',
    "Blessure à l'épaule",
    'Lesión de hombro',
    'Lesão no ombro',
  ),
  'special leave': localized(
    'Permesso speciale',
    'Special leave',
    'Sonderurlaub',
    'Congé spécial',
    'Permiso especial',
    'Licença especial',
  ),
  suspended: localized(
    'Squalificato',
    'Suspended',
    'Gesperrt',
    'Suspendu',
    'Suspendido',
    'Suspenso',
  ),
  'suspension through sports court': localized(
    'Squalifica del tribunale sportivo',
    'Suspension through sports court',
    'Sperre durch das Sportgericht',
    'Suspension par le tribunal sportif',
    'Suspensión por tribunal deportivo',
    'Suspensão pelo tribunal desportivo',
  ),
  'tear of the lateral meniscus': localized(
    'Lacerazione del menisco laterale',
    'Tear of the lateral meniscus',
    'Riss des Außenmeniskus',
    'Déchirure du ménisque latéral',
    'Rotura del menisco lateral',
    'Ruptura do menisco lateral',
  ),
  'thigh muscle strain': localized(
    'Stiramento muscolare alla coscia',
    'Thigh muscle strain',
    'Oberschenkelzerrung',
    'Élongation musculaire à la cuisse',
    'Distensión muscular en el muslo',
    'Distensão muscular na coxa',
  ),
  'thigh problems': localized(
    'Problemi alla coscia',
    'Thigh problems',
    'Oberschenkelprobleme',
    'Problèmes à la cuisse',
    'Problemas en el muslo',
    'Problemas na coxa',
  ),
  'unknown injury': localized(
    'Infortunio non specificato',
    'Unknown injury',
    'Unbekannte Verletzung',
    'Blessure non précisée',
    'Lesión no especificada',
    'Lesão não especificada',
  ),
  'visa issues': localized(
    'Problemi con il visto',
    'Visa issues',
    'Visa-Probleme',
    'Problèmes de visa',
    'Problemas de visado',
    'Problemas com visto',
  ),
  virus: localized('Virus', 'Virus', 'Virus', 'Virus', 'Virus', 'Vírus'),
  'yellow card suspension': localized(
    'Squalifica per cartellino giallo',
    'Yellow card suspension',
    'Gelbe-Karte-Sperre',
    'Suspension pour carton jaune',
    'Suspensión por tarjeta amarilla',
    'Suspensão por cartão amarelo',
  ),
};

const CONDITION_RULES: Array<{ pattern: RegExp; label: LocalizedReason }> = [
  {
    pattern: /broken|fractur|crack|fissure/,
    label: localized('Frattura', 'Fracture', 'Fraktur', 'Fracture', 'Fractura', 'Fratura'),
  },
  {
    pattern: /surgery|operation|arthroscop|appendectomy/,
    label: localized('Intervento', 'Surgery', 'Operation', 'Opération', 'Cirugía', 'Cirurgia'),
  },
  {
    pattern: /tear|torn|ruptur|damage|laceration|lesion/,
    label: localized('Lesione', 'Injury', 'Verletzung', 'Lésion', 'Lesión', 'Lesão'),
  },
  {
    pattern: /strain|sprain|stretch|distortion|contortion|overstretching/,
    label: localized('Distorsione', 'Strain', 'Zerrung', 'Élongation', 'Distensión', 'Distensão'),
  },
  {
    pattern: /bruise|bruised|contusion|knock|dead leg/,
    label: localized('Contusione', 'Bruise', 'Prellung', 'Contusion', 'Contusión', 'Contusão'),
  },
  {
    pattern: /wound|cut|burn|bullet|gunshot|fistula/,
    label: localized('Ferita', 'Wound', 'Wunde', 'Plaie', 'Herida', 'Ferida'),
  },
  {
    pattern: /inflammation|irritation|edema|tendonitis/,
    label: localized(
      'Infiammazione',
      'Inflammation',
      'Entzündung',
      'Inflammation',
      'Inflamación',
      'Inflamação',
    ),
  },
  {
    pattern:
      /problem|pain|fatigue|stiffness|stomach|heart|nerval|disorder|condition|impairment|obliquity|cyst|circulation|sciatic|vestibular|hearing|testicular|splenic/,
    label: localized('Problema', 'Problem', 'Problem', 'Problème', 'Problema', 'Problema'),
  },
  {
    pattern:
      /ill|flu|fever|virus|infection|pneumonia|toothache|depression|covid|corona|disease|cancer|tumou?r|lymph|cold|gastric|quarantine|abscess|complaint|mononucle|appendicitis|poison|angina|bursitis|meningitis|kidney|sepsis|malaria|shingles|stroke|allergic|infarct|coma|neuropathy|varicose|blood clot|blood poisoning/,
    label: localized('Malattia', 'Illness', 'Erkrankung', 'Maladie', 'Enfermedad', 'Doença'),
  },
  {
    pattern:
      /injury|trauma|concussion|contracture|hernia|lumbago|pubalgia|fitness|dislocation|disruption|tendinopathy/,
    label: localized('Infortunio', 'Injury', 'Verletzung', 'Blessure', 'Lesión', 'Lesão'),
  },
];

const BODY_RULES: Array<{ pattern: RegExp; label: LocalizedReason }> = [
  {
    pattern: /cruciate ligament/,
    label: localized(
      'al legamento crociato',
      'cruciate ligament',
      'Kreuzband',
      'du ligament croisé',
      'del ligamento cruzado',
      'no ligamento cruzado',
    ),
  },
  {
    pattern: /meniscus|meniscal/,
    label: localized(
      'al menisco',
      'meniscus',
      'Meniskus',
      'du ménisque',
      'del menisco',
      'no menisco',
    ),
  },
  {
    pattern: /hamstring/,
    label: localized(
      'agli ischiocrurali',
      'hamstring',
      'Oberschenkelrückseite',
      'aux ischio-jambiers',
      'de isquiotibiales',
      'nos posteriores da coxa',
    ),
  },
  {
    pattern: /adductor/,
    label: localized(
      'agli adduttori',
      'adductor',
      'Adduktoren',
      'aux adducteurs',
      'del aductor',
      'no adutor',
    ),
  },
  {
    pattern: /ankle/,
    label: localized(
      'alla caviglia',
      'ankle',
      'Knöchel',
      'de la cheville',
      'de tobillo',
      'no tornozelo',
    ),
  },
  {
    pattern: /knee|patella|kneecap/,
    label: localized('al ginocchio', 'knee', 'Knie', 'du genou', 'de rodilla', 'no joelho'),
  },
  {
    pattern: /calf/,
    label: localized(
      'al polpaccio',
      'calf',
      'Wade',
      'du mollet',
      'de pantorrilla',
      'na panturrilha',
    ),
  },
  {
    pattern: /thigh|femoral/,
    label: localized(
      'alla coscia',
      'thigh',
      'Oberschenkel',
      'de la cuisse',
      'del muslo',
      'na coxa',
    ),
  },
  {
    pattern: /fibula/,
    label: localized('al perone', 'fibula', 'Wadenbein', 'du péroné', 'del peroné', 'na fíbula'),
  },
  {
    pattern: /tibia|shin/,
    label: localized('alla tibia', 'shin', 'Schienbein', 'du tibia', 'de tibia', 'na tíbia'),
  },
  {
    pattern: /foot|metatarsal/,
    label: localized('al piede', 'foot', 'Fuß', 'du pied', 'del pie', 'no pé'),
  },
  {
    pattern: /toe/,
    label: localized(
      'al dito del piede',
      'toe',
      'Zehe',
      'de l’orteil',
      'del dedo del pie',
      'no dedo do pé',
    ),
  },
  {
    pattern: /hand|finger|thumb|scaphoid|metacarpal/,
    label: localized('alla mano', 'hand', 'Hand', 'de la main', 'de la mano', 'na mão'),
  },
  {
    pattern: /wrist/,
    label: localized('al polso', 'wrist', 'Handgelenk', 'du poignet', 'de muñeca', 'no punho'),
  },
  {
    pattern: /shoulder|collarbone|acromioclavicular/,
    label: localized(
      'alla spalla',
      'shoulder',
      'Schulter',
      'de l’épaule',
      'del hombro',
      'no ombro',
    ),
  },
  {
    pattern: /back|vertebr|spine|disc|lumbar/,
    label: localized('alla schiena', 'back', 'Rücken', 'du dos', 'de espalda', 'nas costas'),
  },
  {
    pattern: /hip|pelv|pubic|groin|inguinal/,
    label: localized('all’anca', 'hip', 'Hüfte', 'de la hanche', 'de cadera', 'no quadril'),
  },
  {
    pattern: /head|facial|cheekbone|nose|jaw|eye|skull|cervical/,
    label: localized('alla testa', 'head', 'Kopf', 'de la tête', 'de cabeza', 'na cabeça'),
  },
  {
    pattern: /rib|chest|lung/,
    label: localized('al torace', 'chest', 'Brustkorb', 'du thorax', 'del tórax', 'no tórax'),
  },
  {
    pattern: /arm|elbow|forearm/,
    label: localized('al braccio', 'arm', 'Arm', 'du bras', 'del brazo', 'no braço'),
  },
  {
    pattern: /achilles/,
    label: localized(
      "al tendine d'Achille",
      'Achilles tendon',
      'Achillessehne',
      "du tendon d'Achille",
      'del tendón de Aquiles',
      'no tendão de Aquiles',
    ),
  },
  {
    pattern: /ligament/,
    label: localized(
      'al legamento',
      'ligament',
      'Band',
      'du ligament',
      'del ligamento',
      'no ligamento',
    ),
  },
  {
    pattern: /muscle|muscular/,
    label: localized('muscolare', 'muscle', 'Muskel', 'musculaire', 'muscular', 'muscular'),
  },
  {
    pattern: /tendon/,
    label: localized('al tendine', 'tendon', 'Sehne', 'du tendon', 'del tendón', 'no tendão'),
  },
  {
    pattern: /bone|cartilage/,
    label: localized('osseo', 'bone', 'Knochen', 'osseuse', 'óseo', 'óssea'),
  },
];

function normalizeReasonKey(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function cleanReason(value?: string | null): string | null {
  const cleaned = (value ?? '').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned : null;
}

function currentLocale(locale?: Locale): Locale {
  return locale ?? getLocale();
}

function isGenericReason(value: string): boolean {
  return GENERIC_REASON_KEYS.has(normalizeReasonKey(value));
}

function pickDisplayReason(typeName?: string | null, category?: string | null): string | null {
  const type = cleanReason(typeName);
  if (type && !isGenericReason(type)) return type;
  const categoryReason = cleanReason(category);
  if (categoryReason && !isGenericReason(categoryReason)) return categoryReason;
  return type ?? categoryReason;
}

function generatedMedicalReason(raw: string, locale: Locale): string | null {
  if (locale === 'en') return raw;
  const normalized = normalizeReasonKey(raw);
  const condition = CONDITION_RULES.find((rule) => rule.pattern.test(normalized))?.label;
  const body = BODY_RULES.find((rule) => rule.pattern.test(normalized))?.label;

  if (!condition && !body) return null;
  const conditionText =
    condition?.[locale] ??
    localized('Infortunio', 'Injury', 'Verletzung', 'Blessure', 'Lesión', 'Lesão')[locale];
  const bodyText = body?.[locale];
  if (!bodyText) return conditionText;
  if (locale === 'de') return `${conditionText} (${bodyText})`;
  return `${conditionText} ${bodyText}`;
}

export function translateUnavailabilityType(value?: string | null, locale?: Locale): string | null {
  const raw = cleanReason(value);
  if (!raw) return null;
  const resolvedLocale = currentLocale(locale);
  const normalized = normalizeReasonKey(raw);
  const exact = EXACT_REASON_TRANSLATIONS[normalized]?.[resolvedLocale];
  if (exact) return exact;
  return generatedMedicalReason(raw, resolvedLocale);
}

export function translateUnavailabilityReason({
  typeName,
  category,
  kind,
  fallback,
  locale,
}: TranslateReasonInput): string {
  const raw = pickDisplayReason(typeName, category);
  if (!raw) return fallback;
  const translated = translateUnavailabilityType(raw, locale);
  if (translated) return translated;
  if (kind === 'injury' || kind === 'suspended' || kind === 'unavailable') return fallback;
  return raw;
}
