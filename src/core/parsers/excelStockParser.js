import * as XLSX from 'xlsx';
import { normalize, stripPack, tokenize, jaccardSimilarity, isTruncatedTokenMatch } from '../matching/normalizer.js';

export function buildStockIndex(stockItems) {
  const normCompositeMap = new Map();
  const normDescMap = new Map();
  const strippedMap = new Map();

  for (const item of stockItems) {
    const normComp = normalize(item.compositeName);
    const normDesc = normalize(item.description);
    const stripped = stripPack(normDesc);

    if (normComp && !normCompositeMap.has(normComp)) normCompositeMap.set(normComp, item);
    if (normDesc && !normDescMap.has(normDesc)) normDescMap.set(normDesc, item);
    if (stripped && !strippedMap.has(stripped)) strippedMap.set(stripped, item);
  }

  function lookupStockEntry(query, altQuery = '') {
    if (!query && !altQuery) return null;

    const candidates = [query, altQuery].filter(Boolean);
    for (const q of candidates) {
      const norm = normalize(q);
      if (!norm) continue;

      if (normCompositeMap.has(norm)) return normCompositeMap.get(norm);
      if (normDescMap.has(norm)) return normDescMap.get(norm);

      const stripped = stripPack(norm);
      if (stripped && strippedMap.has(stripped)) {
        return strippedMap.get(stripped);
      }
    }

    // Prefix, whole-word & MARG 27-28 char truncation match
    for (const q of candidates) {
      const norm = normalize(q);
      if (!norm || norm.length < 4) continue;
      for (const item of stockItems) {
        const itemNormDesc = normalize(item.description);
        const itemNormComp = normalize(item.compositeName);
        if (itemNormDesc.length >= 4) {
          if (norm === itemNormDesc || norm.startsWith(itemNormDesc + ' ') || itemNormDesc.startsWith(norm + ' ')) {
            return item;
          }
        }
        if (isTruncatedTokenMatch(norm, itemNormComp) || isTruncatedTokenMatch(norm, itemNormDesc)) {
          return item;
        }
      }
    }

    // Fuzzy token match with strength safety guard
    for (const q of candidates) {
      const tokens = tokenize(q);
      if (tokens.size < 2) continue;
      let bestScore = 0;
      let bestItem = null;
      for (const item of stockItems) {
        const itemTokens = tokenize(item.description);

        // Strength safety: If both contain dosage numbers (e.g. 250 vs 500), they must share at least one
        const numsA = [...tokens].filter((t) => /\d/.test(t));
        const numsB = [...itemTokens].filter((t) => /\d/.test(t));
        if (numsA.length > 0 && numsB.length > 0) {
          const hasCommonNumber = numsA.some((n) => numsB.includes(n));
          if (!hasCommonNumber) continue;
        }

        const score = jaccardSimilarity(tokens, itemTokens);
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      }
      if (bestScore >= 0.70 && bestItem) {
        return bestItem;
      }
    }

    return null;
  }

  function lookupStock(query, altQuery = '') {
    const entry = lookupStockEntry(query, altQuery);
    return entry ? entry.closingStock : { display: '-', boxes: 0, loose: 0 };
  }

  return { lookupStock, lookupStockEntry, normCompositeMap, normDescMap, strippedMap };
}

/**
 * Parses CURRENT STOCK.XLS from Marg ERP
 * Powered by Oasis Medteck
 */
export function parseMargRatio(val) {
  if (val == null || val === '') return { boxes: 0, loose: 0, display: '-' };
  const str = String(val).trim();
  if (str === '-' || str === '0') return { boxes: 0, loose: 0, display: '-' };

  // Marg ratio syntax: e.g. "8:6", " 1:0", "0:1"
  const ratioMatch = str.match(/^(-?\d+)\s*:\s*(-?\d+)$/);
  if (ratioMatch) {
    const boxes = parseInt(ratioMatch[1], 10) || 0;
    const loose = parseInt(ratioMatch[2], 10) || 0;
    return {
      boxes,
      loose,
      display: `${boxes}:${loose}`,
      isZero: boxes === 0 && loose === 0,
    };
  }

  // Plain integer or float
  const num = parseFloat(str.replace(/,/g, ''));
  if (!isNaN(num)) {
    return {
      boxes: num,
      loose: 0,
      display: String(num),
      isZero: num === 0,
    };
  }

  return { boxes: 0, loose: 0, display: str, isZero: true };
}

export function extractStockDate(rows) {
  for (let i = 0; i < Math.min(6, rows.length); i++) {
    const rowStr = (rows[i] || []).join(' ');
    // Range format: 12/10/2026 - 12/10/2026
    const rangeMatch = rowStr.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (rangeMatch) {
      return rangeMatch[1];
    }
    // Single date format: 12/10/2026 or 12-10-2026
    const singleMatch = rowStr.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/);
    if (singleMatch) {
      return singleMatch[1];
    }
  }
  return new Date().toLocaleDateString('en-IN');
}

export async function parseCurrentStockExcel(fileOrBuffer) {
  let workbook;
  if (fileOrBuffer instanceof ArrayBuffer || ArrayBuffer.isView(fileOrBuffer)) {
    workbook = XLSX.read(fileOrBuffer, { type: 'array' });
  } else if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    const arrayBuffer = await fileOrBuffer.arrayBuffer();
    workbook = XLSX.read(arrayBuffer, { type: 'array' });
  } else {
    throw new Error('Unsupported input format for Current Stock Excel');
  }

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error('No sheet found in Current Stock Excel');
  }

  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  if (!rawRows || rawRows.length === 0) {
    throw new Error('Current Stock sheet is empty');
  }

  const reportDate = extractStockDate(rawRows);

  // Discover header row
  let headerIndex = -1;
  let descCol = 0;
  let packCol = 1;
  let purchaseCol = 2;
  let saleCol = 3;
  let closingCol = 4;

  for (let i = 0; i < Math.min(10, rawRows.length); i++) {
    const row = rawRows[i];
    if (!Array.isArray(row)) continue;

    const lower = row.map(cell => String(cell || '').trim().toUpperCase());
    const foundDesc = lower.findIndex(c => c.includes('DESCRIPTION') || c.includes('PARTICULAR') || c.includes('ITEM NAME'));

    if (foundDesc !== -1) {
      headerIndex = i;
      descCol = foundDesc;

      const foundPack = lower.findIndex(c => c.includes('PACK'));
      if (foundPack !== -1) packCol = foundPack;

      const foundPur = lower.findIndex(c => c.includes('PURCHASE') || c.includes('INWARD') || c.includes('IN'));
      if (foundPur !== -1) purchaseCol = foundPur;

      const foundSale = lower.findIndex(c => c.includes('SALE') || c.includes('OUT'));
      if (foundSale !== -1) saleCol = foundSale;

      const foundClose = lower.findIndex(c => c.includes('C.STOCK') || c.includes('CLOSING') || c.includes('BALANCE'));
      if (foundClose !== -1) closingCol = foundClose;

      break;
    }
  }

  if (headerIndex === -1) {
    throw new Error('Could not find DESCRIPTION column in Current Stock sheet');
  }

  const stockItems = [];
  const stockMap = new Map();

  for (let i = headerIndex + 1; i < rawRows.length; i++) {
    const r = rawRows[i];
    if (!r || r.length === 0) continue;

    const desc = r[descCol] != null ? String(r[descCol]).trim() : '';
    if (!desc) continue;

    const upperDesc = desc.toUpperCase();
    if (upperDesc.includes('TOTAL') || upperDesc.includes('CLOSING STATEMENT') || upperDesc.includes('MARG ERP')) {
      continue;
    }

    const packing = r[packCol] != null ? String(r[packCol]).trim() : '';
    const rawPurchase = r[purchaseCol] != null ? String(r[purchaseCol]).trim() : '';
    const rawSale = r[saleCol] != null ? String(r[saleCol]).trim() : '';
    const rawClose = r[closingCol] != null ? String(r[closingCol]).trim() : '';

    const parsedPurchase = parseMargRatio(rawPurchase);
    const parsedSale = parseMargRatio(rawSale);
    const parsedClose = parseMargRatio(rawClose);

    const stockItem = {
      description: desc,
      packing,
      rawPurchase,
      rawSale,
      rawClosingStock: rawClose,
      purchase: parsedPurchase,
      sale: parsedSale,
      closingStock: parsedClose,
      hasPurchase: !parsedPurchase.isZero,
      // Full composite key for matching: DESCRIPTION + PACKING
      compositeName: `${desc} ${packing}`.replace(/\s+/g, ' ').trim().toUpperCase(),
    };

    stockItems.push(stockItem);
    stockMap.set(stockItem.compositeName, stockItem);
    stockMap.set(desc.toUpperCase(), stockItem);
  }

  const stockIndex = buildStockIndex(stockItems);

  return {
    reportDate,
    totalRows: stockItems.length,
    items: stockItems,
    stockMap,
    stockIndex,
  };
}
