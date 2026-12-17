/**
 * Normalization & String Sanitization Utilities for Rack Master
 * Powered by Oasis Medteck
 */

export function normalize(str) {
  if (!str) return '';
  return String(str)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function collapse(str) {
  if (!str) return '';
  return normalize(str).replace(/\s+/g, '');
}

export function stripPack(normed) {
  if (!normed) return '';
  let s = normed;
  // Strip pack formulas like 1*10TAB, 1*100ML, 1*15CAP, 1X10, 1X1, 10 10 TAB, 50GM, 100ML, etc.
  s = s.replace(/\d+\s*\*\s*\d+\s*[A-Z]*/g, ' ');
  s = s.replace(/\b\d+\s*X\s*\d*[A-Z]*\b/g, ' ');
  s = s.replace(/\d+\s+\d+\s*[A-Z]*/g, ' ');
  s = s.replace(/\b\d+\s*(MG|ML|GM|G|MCG|IU|KG|STRP|STRIPS?|SACHET|VIAL|AMPL)\b/g, ' ');
  
  // Strip dosage forms
  s = s.replace(/\b(TAB|TABS|TABLET|TABLETS|CAP|CAPS|CAPSULE|CAPSULES|SYP|SYRUP|INJ|INJECTION|GEL|OINT|OINTMENT|DROPS|DROP|SUSP|SUSPENSION|RESPULES|KIT|SACHET|SOAP|CREAM|LOTION|POWDER|SOL|SOLUTION|EMULSION|WASH|SPRAY|SHAMPOO|PASTE|STRP|STRIP|STRIPS)\b/g, ' ');
  
  return s.trim().replace(/\s+/g, ' ');
}

/**
 * Checks whether a MARG ERP 27-28 char truncated PDF description
 * (e.g. "PANTAKIND RAFT 100ML SYP 1X 1 1", "MAMAEARTH RICE DEWY FACE WA 1 100 ML")
 * matches a full untruncated Stock or Master Catalog name.
 */
export function isTruncatedTokenMatch(normQuery, normTarget) {
  if (!normQuery || !normTarget) return false;
  if (normQuery === normTarget) return true;

  const qTokens = normQuery.split(' ').filter(Boolean);
  const tTokens = normTarget.split(' ').filter(Boolean);
  if (qTokens.length < 2 || tTokens.length < 2) return false;

  // Brand root must match identically to avoid accidental cross-product matches
  if (qTokens[0] !== tTokens[0]) return false;

  let qi = 0;
  let ti = 0;
  let exactMatched = 0;
  let prefixMatched = 0;

  while (qi < qTokens.length && ti < tTokens.length) {
    const qt = qTokens[qi];
    const tt = tTokens[ti];

    if (qt === tt) {
      exactMatched++;
      qi++;
      ti++;
    } else if (
      tt.startsWith(qt) &&
      qt.length >= 2 &&
      !(/^\d+$/.test(qt) && /^\d+$/.test(tt))
    ) {
      prefixMatched++;
      qi++;
      ti++;
    } else if (
      qt.endsWith('S') &&
      tt === qt.slice(0, -1)
    ) {
      exactMatched++;
      qi++;
      ti++;
    } else if (
      // Handle cutoff mid-pack like "1*" ("1") followed by "1*10" ("1 10") vs full "1 10 1 10"
      qi > 0 &&
      ti > 0 &&
      qTokens[qi - 1] === '1' &&
      tTokens[ti - 1] === '1' &&
      qt === '1' &&
      /^\d{1,3}$/.test(tt) &&
      tTokens[ti + 1] === '1'
    ) {
      prefixMatched++;
      ti++;
    } else {
      return false;
    }
  }

  if (qi !== qTokens.length) return false;
  return exactMatched >= 2 || (exactMatched >= 1 && prefixMatched >= 1 && tTokens.length - ti <= 2);
}

export function tokenize(str) {
  const norm = normalize(str);
  if (!norm) return new Set();
  const words = norm.split(' ').filter(w => w.length > 1);
  return new Set(words);
}

export function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.size || !tokensB.size) return 0;
  let intersectionCount = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) {
      intersectionCount++;
    }
  }
  const unionCount = tokensA.size + tokensB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}
