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
  // Strip pack formulas like 1*10TAB, 1*100ML, 1*15CAP, 10 10 TAB, 50GM, 100ML, etc.
  s = s.replace(/\d+\s*\*\s*\d+\s*[A-Z]*/g, ' ');
  s = s.replace(/\d+\s+\d+\s*[A-Z]*/g, ' ');
  s = s.replace(/\b\d+\s*(MG|ML|GM|MCG|IU|KG)\b/g, ' ');
  
  // Strip dosage forms
  s = s.replace(/\b(TAB|TABS|TABLET|TABLETS|CAP|CAPS|CAPSULE|CAPSULES|SYP|SYRUP|INJ|INJECTION|GEL|OINT|OINTMENT|DROPS|DROP|SUSP|SUSPENSION|RESPULES|KIT|SACHET|SOAP|CREAM|LOTION|POWDER|SOL|SOLUTION|EMULSION|WASH|SPRAY|SHAMPOO)\b/g, ' ');
  
  return s.trim().replace(/\s+/g, ' ');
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
