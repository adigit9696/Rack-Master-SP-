/**
 * Pure Marg ERP Supplier/Item Purchase PDF Parser Core
 * Handles all bill formats (e.g. A025997, 27*09222, TE014115, 26/0123),
 * merged bill+item tokens, missing expiry dates, FREE qty, and merged PACKING+BATCH tokens.
 * Powered by Oasis Medteck
 */

const PACKING_UNIT_SPLIT_RE =
  /^(\d+\s*\*\s*\d+\s*(?:TABS|TAB|CAPS|CAP|SYPS|SYP|PCS|PC|DROPS|DROP|ML|GM|G|INJ|GEL|KIT|OINT|PAIR|MG|MCG|LTR|KG|STRP|STRIPS|STRIP|SACHET|VIAL|AMPL|AMP|TUBE))(?!S\b)([A-Z0-9._/-]{2,}|[0-9]+)$/i;
const TRAILING_UNIT_SPLIT_RE =
  /^(TABS|TAB|CAPS|CAP|SYPS|SYP|PCS|PC|DROPS|DROP|ML|GM|INJ|GEL|KIT|OINT|PAIR|STRP|STRIPS|STRIP|SACHET|VIAL|AMPL|AMP|TUBE)(?!S\b)([A-Z0-9._/-]{2,}|[0-9]+)$/i;
const EXPIRY_TAIL_RE =
  /^(.*?)((?:0?[1-9]|1[0-2])\/(?:2[4-9]|3\d|20[2-3]\d))$/;
const BILL_MERGED_RE =
  /^([*\/.-]?[A-Z]{0,4}\d[A-Z0-9*\/.-]{1,9}?\d)([A-Z(].*)$/i;
const BILL_STANDALONE_RE =
  /^[*\/.-]?[A-Z0-9*\/.-]{2,14}$/i;

export function getCanonicalSupplierKey(rawName) {
  if (!rawName) return 'UNKNOWN SUPPLIER';
  let norm = rawName.toUpperCase().trim();
  norm = norm.replace(/\bAGARAWAL\b/g, 'AGRAWAL');
  const stripped = norm
    .replace(/\b(PRAYAGRAJ|ALLAHABAD|DHOOMANGANJ|SHAHGANJ|LEADER|BRALLAHABAD)\b/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
  return stripped || norm;
}

export function consolidateSuppliers(suppliersList) {
  if (!suppliersList || suppliersList.length === 0) return [];
  const map = new Map();

  for (const sup of suppliersList) {
    const rawKey = sup.supplierKey || sup.supplierName;
    const canonicalKey = getCanonicalSupplierKey(rawKey);
    let entry = map.get(canonicalKey);

    if (!entry) {
      let displayName = sup.supplierName;
      if (canonicalKey === 'AGRAWAL TRADING CORPORATION' || canonicalKey.includes('AGRAWAL TRADING')) {
        displayName = 'AGRAWAL TRADING CORPORATION, PRAYAGRAJ';
      }
      entry = {
        supplierKey: canonicalKey,
        supplierName: displayName,
        bills: new Set(),
        items: [],
        totalAmount: 0,
      };
      map.set(canonicalKey, entry);
    }

    if (Array.isArray(sup.bills)) {
      sup.bills.forEach((b) => entry.bills.add(b));
    } else if (sup.bills && typeof sup.bills[Symbol.iterator] === 'function') {
      for (const b of sup.bills) entry.bills.add(b);
    }

    if (sup.items) {
      sup.items.forEach((it) => {
        if (it.billNo) entry.bills.add(it.billNo);
        entry.items.push({
          ...it,
          supplierName: entry.supplierName,
          supplierKey: canonicalKey,
        });
      });
    }

    entry.totalAmount += sup.totalAmount || 0;
  }

  return Array.from(map.values()).map((s) => ({
    supplierKey: s.supplierKey,
    supplierName: s.supplierName,
    billCount: s.bills.size,
    bills: Array.from(s.bills),
    itemCount: s.items.length,
    items: s.items,
    totalAmount: Math.round(s.totalAmount * 100) / 100,
  }));
}

/**
 * Extracts billNo and the remaining item description/field tokens from an item row.
 * Uses PDF X-coordinates when available so bill numbers containing '*', '/', '-', etc.
 * (including 8-char fixed-width merged tokens like "27*09222PUNARNAVASAVA") are always separated cleanly.
 */
function extractBillAndRestTokens(lineItems, lineText, itemStartX) {
  const tokens = lineText.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  const firstRaw = tokens[0];
  const restTokens = tokens.slice(1);

  // If the first PDF text item sits in the BILL column and has trailing text merged onto it
  const mergedMatch = firstRaw.match(BILL_MERGED_RE);
  if (mergedMatch && (mergedMatch[2].length >= 2 || firstRaw.length >= 9)) {
    return {
      billNo: mergedMatch[1].toUpperCase(),
      restTokens: [mergedMatch[2], ...restTokens],
    };
  }

  // Standalone bill token (e.g., "A025997", "T008575", "27*09222", "-27/0199")
  const firstItem = lineItems && lineItems[0];
  const secondItem = lineItems && lineItems[1];
  const hasSeparateBillCol =
    firstItem &&
    secondItem &&
    firstItem.x < itemStartX &&
    secondItem.x >= itemStartX - 4 &&
    firstRaw.length <= 8;

  if (hasSeparateBillCol && firstItem.str.trim().split(/\s+/).length === 1) {
    return {
      billNo: firstRaw.toUpperCase(),
      restTokens,
    };
  }

  // Fallback for 8-char fixed-width bill column touching a digit-led or symbol-led medicine name
  if (firstRaw.length > 8 && /\d/.test(firstRaw.slice(0, 8))) {
    return {
      billNo: firstRaw.slice(0, 8).toUpperCase(),
      restTokens: [firstRaw.slice(8), ...restTokens],
    };
  }

  if (BILL_STANDALONE_RE.test(firstRaw)) {
    return {
      billNo: firstRaw.toUpperCase(),
      restTokens,
    };
  }

  // Catch-all: never drop a valid amount-ending row due to unexpected bill punctuation
  return {
    billNo: firstRaw.toUpperCase(),
    restTokens,
  };
}

/**
 * Re-splits a legacy cached row whose billNo had trailing medicine text merged onto it.
 */
export function splitMergedBillToken(billNo, rawDescription = '') {
  const bill = String(billNo || '').trim();
  const desc = String(rawDescription || '').trim();
  if (!bill) return { billNo: bill, rawDescription: desc };

  const mergedMatch = bill.match(BILL_MERGED_RE);
  if (mergedMatch && (mergedMatch[2].length >= 2 || bill.length >= 9)) {
    return {
      billNo: mergedMatch[1].toUpperCase(),
      rawDescription: `${mergedMatch[2]} ${desc}`.trim(),
    };
  }

  if (bill.length > 8 && /\d/.test(bill.slice(0, 8))) {
    return {
      billNo: bill.slice(0, 8).toUpperCase(),
      rawDescription: `${bill.slice(8)} ${desc}`.trim(),
    };
  }

  return { billNo: bill, rawDescription: desc };
}

/**
 * Splits a merged packing+batch token (e.g. "1*100TAB832" or "TABAKL0288") when present.
 */
function splitPackingAndBatch(tokens, batchStartIndexHint) {
  if (tokens.length === 0) return { descTokens: [], batch: '' };

  const out = [...tokens];
  const lastIdx = out.length - 1;
  const lastTok = out[lastIdx];

  // Case 1: Last token itself is "1*100TAB832" (packing merged directly with batch)
  const packMerged = lastTok.match(PACKING_UNIT_SPLIT_RE);
  if (packMerged) {
    out[lastIdx] = packMerged[1];
    return { descTokens: out, batch: packMerged[2] };
  }

  // Case 2: Previous token is unitless packing ("1*10" / "1*15") and last token is "TABAKL0288" or "MLGP-26393"
  // Do NOT split if prev token already ends with a unit (e.g. "1*100ML ML26369" -> batch is "ML26369")
  if (out.length >= 2) {
    const unitMerged = lastTok.match(TRAILING_UNIT_SPLIT_RE);
    if (unitMerged && /\d\s*\*\s*\d+$/.test(out[lastIdx - 1])) {
      out[lastIdx] = unitMerged[1];
      return { descTokens: out, batch: unitMerged[2] };
    }
  }

  // Case 3: Pure packing at the end with NO batch (e.g. "1*5PCS", "1*10TAB", "1*1", "1*100ML")
  if (/^\d+\s*\*\s*\d*[A-Z]*$/i.test(lastTok)) {
    return { descTokens: out, batch: '' };
  }

  const isPackingToken = (tok) =>
    /^\d+\s*\*\s*\d*[A-Z]*$/i.test(tok) ||
    /^\d+(?:\.\d+)?\s*(?:G|GM|ML|KG|MG|MCG|LTR|PC|PCS)$/i.test(tok) ||
    /^(TAB|TABS|CAP|CAPS|SYP|ML|GM|PCS|INJ|GEL|KIT|DROPS?|OINT|PAIR|PC|STRP|STRIP|STRIPS|SACHET|VIAL|AMPL|AMP|TUBE)$/i.test(tok);

  // Case 4: Standard separate batch token (including spaced batch suffix like "1*15TAB 01567A A")
  if (out.length >= 2 && batchStartIndexHint) {
    if (
      out.length >= 3 &&
      isPackingToken(out[lastIdx - 2]) &&
      /\d/.test(out[lastIdx - 1]) &&
      lastTok.length <= 3
    ) {
      return { descTokens: out.slice(0, lastIdx - 1), batch: `${out[lastIdx - 1]} ${lastTok}` };
    }
    return { descTokens: out.slice(0, lastIdx), batch: lastTok };
  }

  // Even without expiry date, if previous token looks like packing, treat last token as batch
  if (out.length >= 2 && isPackingToken(out[lastIdx - 1])) {
    return { descTokens: out.slice(0, lastIdx), batch: lastTok };
  }

  return { descTokens: out, batch: '' };
}

function parseItemRow(lineItems, lineText, itemStartX) {
  const extracted = extractBillAndRestTokens(lineItems, lineText, itemStartX);
  if (!extracted) return null;

  const { billNo, restTokens } = extracted;
  // Minimum viable item row has description + at least 7 trailing numeric fields + tax/qty
  if (restTokens.length < 8) return null;

  const len = restTokens.length;
  const totalAmount = parseFloat(restTokens[len - 1]) || 0;
  const mrp = parseFloat(restTokens[len - 2]) || 0;
  const loos = parseFloat(restTokens[len - 3]) || 0;
  const netRate = parseFloat(restTokens[len - 4]) || 0;
  const amount = parseFloat(restTokens[len - 5]) || 0;
  const discount = parseFloat(restTokens[len - 6]) || 0;
  const rate = parseFloat(restTokens[len - 7]) || 0;

  const leftTokens = restTokens.slice(0, len - 7);
  if (leftTokens.length < 2) return null;

  // Locate TAX token (e.g. "5.00", "18.00", "0.00", "12.00") within the last 3 tokens before RATE
  let taxIdx = -1;
  const searchMin = Math.max(1, leftTokens.length - 3);
  for (let i = leftTokens.length - 1; i >= searchMin; i--) {
    if (/^\d{1,2}\.\d{2}$/.test(leftTokens[i]) && parseFloat(leftTokens[i]) <= 40) {
      taxIdx = i;
      break;
    }
  }

  let tax = 0;
  let quantity = 1;
  let freeQty = 0;
  let beforeTaxTokens;

  if (taxIdx !== -1) {
    tax = parseFloat(leftTokens[taxIdx]) || 0;
    const qtySlice = leftTokens.slice(taxIdx + 1);
    if (qtySlice.length >= 1) {
      quantity = parseFloat(qtySlice[0]) || 1;
    }
    if (qtySlice.length >= 2) {
      freeQty = parseFloat(qtySlice[1]) || 0;
    }
    beforeTaxTokens = leftTokens.slice(0, taxIdx);
  } else {
    // Fallback if TAX column had unexpected format
    quantity = parseFloat(leftTokens[leftTokens.length - 1]) || 1;
    beforeTaxTokens = leftTokens.slice(0, leftTokens.length - 1);
  }

  // Extract optional EXP. from the tail of beforeTaxTokens (supports merged "1F00101112/27")
  let expDate = '';
  let explicitBatch = '';
  let bodyTokens = [...beforeTaxTokens];

  if (bodyTokens.length >= 2) {
    const tail = bodyTokens[bodyTokens.length - 1];
    const expMatch = tail.match(EXPIRY_TAIL_RE);
    if (expMatch) {
      expDate = expMatch[2];
      if (expMatch[1]) {
        explicitBatch = expMatch[1];
        bodyTokens = bodyTokens.slice(0, -1);
      } else {
        bodyTokens = bodyTokens.slice(0, -1);
      }
    }
  }

  let descAndPack = '';
  let batch = explicitBatch;

  if (batch) {
    // Expiry was merged with batch (e.g. 1F00101112/27); also check if packing merged before it
    const lastTok = bodyTokens[bodyTokens.length - 1] || '';
    const packMerged = lastTok.match(PACKING_UNIT_SPLIT_RE);
    if (packMerged) {
      bodyTokens[bodyTokens.length - 1] = packMerged[1];
    }
    descAndPack = bodyTokens.join(' ');
  } else {
    const split = splitPackingAndBatch(bodyTokens, Boolean(expDate));
    descAndPack = split.descTokens.join(' ');
    batch = split.batch;
  }

  if (!descAndPack) {
    descAndPack = beforeTaxTokens.join(' ');
  }

  return {
    billNo,
    rawDescription: descAndPack.trim(),
    batch: batch.trim(),
    expiry: expDate,
    tax,
    quantity,
    freeQty,
    rate,
    discount,
    amount,
    netRate,
    loos,
    mrp,
    totalAmount,
  };
}

function isNoiseLine(lineText) {
  return (
    lineText.includes('SUPPLIER/ITEM WISE PURCHASE') ||
    /^-{4,}$/.test(lineText) ||
    /^BILL\s+ITEM\s+DESCRIPTION/i.test(lineText) ||
    /^SARITA PHARMACY$/i.test(lineText) ||
    /^Page No/i.test(lineText) ||
    /^Continued/i.test(lineText) ||
    /^--\s*\d+\s*of\s*\d+\s*--$/i.test(lineText) ||
    /^(TOTAL|GRAND\s+TOTAL)\b/i.test(lineText) ||
    lineText.includes('*** End of Report ***')
  );
}

export async function extractPurchaseFromPdfDoc(doc) {
  let reportDate = '';
  let currentSupplierRaw = 'UNKNOWN SUPPLIER';
  let itemStartX = 52;
  const suppliersMap = new Map();
  const allItems = [];
  const skippedLines = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();

    // Group items into visual lines by Y coordinate
    const lineMap = new Map();
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y).push({ str: item.str, x: item.transform[4] });
    }

    // Sort top to bottom
    const sortedY = [...lineMap.keys()].sort((a, b) => b - a);

    for (const y of sortedY) {
      const lineItems = lineMap.get(y).sort((a, b) => a.x - b.x);
      const lineText = lineItems
        .map((it) => it.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!lineText) continue;

      if (!reportDate) {
        const dateMatch = lineText.match(/AS ON\s+(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/i);
        if (dateMatch) reportDate = dateMatch[1];
      }

      // Dynamically detect ITEM column X boundary from header row
      if (/^BILL\s+ITEM\s+DESCRIPTION/i.test(lineText)) {
        const itemHeader = lineItems.find((it) => it.str.trim().toUpperCase().startsWith('ITEM'));
        if (itemHeader) {
          itemStartX = Math.max(40, itemHeader.x - 2);
        }
        continue;
      }

      if (isNoiseLine(lineText)) {
        continue;
      }

      const endsWithAmounts = /\d+\.\d{2}\s+\d+\.\d{2}$/.test(lineText);

      if (endsWithAmounts) {
        const parsed = parseItemRow(lineItems, lineText, itemStartX);
        if (!parsed) {
          skippedLines.push({ page: pageNum, supplier: currentSupplierRaw, lineText });
          continue;
        }

        const canonicalKey = getCanonicalSupplierKey(currentSupplierRaw);
        let supEntry = suppliersMap.get(canonicalKey);

        if (!supEntry) {
          let cleanDisplay = currentSupplierRaw;
          if (canonicalKey === 'AGRAWAL TRADING CORPORATION') {
            cleanDisplay = 'AGRAWAL TRADING CORPORATION, PRAYAGRAJ';
          }
          supEntry = {
            supplierKey: canonicalKey,
            supplierName: cleanDisplay,
            bills: new Set(),
            items: [],
            totalAmount: 0,
          };
          suppliersMap.set(canonicalKey, supEntry);
        }

        const parsedItem = {
          id: `item_${allItems.length + 1}`,
          supplierName: supEntry.supplierName,
          supplierKey: canonicalKey,
          ...parsed,
        };

        allItems.push(parsedItem);
        supEntry.bills.add(parsed.billNo);
        supEntry.items.push(parsedItem);
        supEntry.totalAmount += parsed.totalAmount;
      } else if (lineText.length > 3 && !/^(TOTAL|GRAND\s+TOTAL)\b/i.test(lineText)) {
        currentSupplierRaw = lineText;
      }
    }
  }

  const suppliers = Array.from(suppliersMap.values()).map((s) => ({
    supplierKey: s.supplierKey,
    supplierName: s.supplierName,
    billCount: s.bills.size,
    bills: Array.from(s.bills),
    itemCount: s.items.length,
    items: s.items,
    totalAmount: Math.round(s.totalAmount * 100) / 100,
  }));

  return {
    reportDate: reportDate || new Date().toLocaleDateString('en-IN'),
    totalItems: allItems.length,
    totalSuppliers: suppliers.length,
    items: allItems,
    suppliers,
    skippedLines,
  };
}
