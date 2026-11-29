/**
 * Natural Alphanumeric Rack Sorter for Pharmacy Aisles
 * Powered by Oasis Medteck
 * Orders items so staff can walk through aisles linearly:
 * A1 -> A2 -> A10 -> B1 -> BOX 1 -> INJ-01 -> Hindi Zones (PICHE, BAGAL, etc.) -> Unassigned
 */

const HINDI_LANDMARK_PRIORITY = {
  PICHE: 900,
  BAGAL: 910,
  'BAGAL ME': 911,
  UPAR: 920,
  NICHE: 930,
  AAGYE: 940,
};

// Re-used collators eliminate repeated Intl.Collator instantiation during 5,000+ row sorts on legacy CPUs
const NATURAL_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const TEXT_COLLATOR = new Intl.Collator(undefined, { sensitivity: 'base' });

export function naturalCompare(aRack, bRack) {
  const a = (aRack || '').trim().toUpperCase();
  const b = (bRack || '').trim().toUpperCase();

  // Empty / unassigned racks always sort to the very bottom
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;

  // Check Hindi vernacular markers
  const aHindi = HINDI_LANDMARK_PRIORITY[a];
  const bHindi = HINDI_LANDMARK_PRIORITY[b];

  if (aHindi && bHindi) {
    return aHindi - bHindi;
  }
  if (aHindi && !bHindi) return 1; // Hindi landmarks after standard alphanumeric racks
  if (!aHindi && bHindi) return -1;

  // Standard natural alphanumeric sort
  return NATURAL_COLLATOR.compare(a, b);
}

export function sortItemsByRack(items, rackGetter = (item) => item.location || item.rack) {
  return [...items].sort((itemA, itemB) => {
    const rackA = rackGetter(itemA);
    const rackB = rackGetter(itemB);
    const rackDiff = naturalCompare(rackA, rackB);
    if (rackDiff !== 0) return rackDiff;
    const nameA = itemA.name || itemA.rawDescription || '';
    const nameB = itemB.name || itemB.rawDescription || '';
    return TEXT_COLLATOR.compare(nameA, nameB);
  });
}
