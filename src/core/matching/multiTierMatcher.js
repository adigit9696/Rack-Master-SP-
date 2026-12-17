import { normalize, collapse, stripPack, tokenize, jaccardSimilarity, isTruncatedTokenMatch } from './normalizer.js';
import { splitMergedBillToken } from '../parsers/pdfPurchaseCore.js';

/**
 * 5-Tier Reconciliation & Matching Engine
 * Powered by Oasis Medteck
 */
export function buildMasterIndex(masterMedicines = []) {
  const exactMap = new Map();
  const collapsedMap = new Map();
  const strippedMap = new Map();
  const byCodeMap = new Map();
  const tokenList = [];

  for (const med of masterMedicines) {
    if (med.code != null) {
      byCodeMap.set(String(med.code).trim(), med);
    }
    const norm = normalize(med.name);
    if (!norm) continue;

    if (!exactMap.has(norm)) {
      exactMap.set(norm, med);
    }

    const collapsed = collapse(norm);
    if (collapsed && !collapsedMap.has(collapsed)) {
      collapsedMap.set(collapsed, med);
    }

    const stripped = stripPack(norm);
    if (stripped && !strippedMap.has(stripped)) {
      strippedMap.set(stripped, med);
    }

    const tokens = tokenize(norm);
    if (tokens.size > 0) {
      tokenList.push({ med, tokens, norm });
    }
  }

  return { exactMap, collapsedMap, strippedMap, byCodeMap, tokenList };
}

function getOverrideRack(rackOverridesMap, key) {
  if (!rackOverridesMap || key == null) return undefined;
  const strKey = String(key);
  if (rackOverridesMap.has(strKey)) return rackOverridesMap.get(strKey) || '';
  if (rackOverridesMap.has(key)) return rackOverridesMap.get(key) || '';
  return undefined;
}

function resolveEffectiveRack(pdfItem, matchedMaster, rackOverridesMap) {
  if (matchedMaster) {
    const override = getOverrideRack(rackOverridesMap, matchedMaster.code);
    if (override !== undefined) return override;
    return String(matchedMaster.initialRack || matchedMaster.rack || '').trim().toUpperCase();
  }

  if (rackOverridesMap) {
    const newOverride = getOverrideRack(rackOverridesMap, `NEW-${pdfItem.id}`);
    if (newOverride !== undefined) return newOverride;
    const rawOverride = pdfItem.rawDescription ? getOverrideRack(rackOverridesMap, pdfItem.rawDescription) : undefined;
    if (rawOverride !== undefined) return rawOverride;
  }

  return '';
}

function findTruncatedMasterMatch(normDesc, tokenList) {
  if (!normDesc || !tokenList || tokenList.length === 0) return null;
  for (const entry of tokenList) {
    if (isTruncatedTokenMatch(normDesc, entry.norm)) {
      return entry.med;
    }
  }
  return null;
}

/**
 * Resolves live Medicine Record details and rack coordinate for a single print/inward item.
 */
export function resolvePrintItemWithCatalog(rawItem, masterIndex, rackOverridesMap) {
  const { exactMap, collapsedMap, strippedMap, byCodeMap } = masterIndex;
  const rawDesc = rawItem.rawDescription || '';
  const normDesc = normalize(rawDesc);
  const collapsedDesc = collapse(normDesc);

  let matchedMaster = null;
  let resolvedStatus = rawItem.matchStatus || 'unmatched';
  let resolvedConfidence = rawItem.matchConfidence || 0;

  if (rawItem.matchedMasterCode != null) {
    const candidate = byCodeMap.get(String(rawItem.matchedMasterCode).trim());
    if (
      candidate &&
      (!rawItem.matchedMasterName || normalize(candidate.name) === normalize(rawItem.matchedMasterName))
    ) {
      matchedMaster = candidate;
    }
  }

  if (!matchedMaster && normDesc) {
    if (exactMap.has(normDesc)) {
      matchedMaster = exactMap.get(normDesc);
      resolvedStatus = 'matched';
      resolvedConfidence = 1.0;
    } else if (collapsedDesc && collapsedMap.has(collapsedDesc)) {
      matchedMaster = collapsedMap.get(collapsedDesc);
      resolvedStatus = 'matched';
      resolvedConfidence = 0.98;
    } else {
      const strippedDesc = stripPack(normDesc);
      if (strippedDesc && strippedMap.has(strippedDesc)) {
        matchedMaster = strippedMap.get(strippedDesc);
        resolvedStatus = 'matched';
        resolvedConfidence = 0.85;
      } else {
        const truncatedHit = findTruncatedMasterMatch(normDesc, masterIndex.tokenList);
        if (truncatedHit) {
          matchedMaster = truncatedHit;
          resolvedStatus = 'matched';
          resolvedConfidence = 0.90;
        }
      }
    }
  }

  const effectiveRack = matchedMaster
    ? resolveEffectiveRack(rawItem, matchedMaster, rackOverridesMap)
    : resolveEffectiveRack(rawItem, null, rackOverridesMap) || rawItem.rackLocation || '';

  const useMasterName =
    matchedMaster &&
    (normalize(matchedMaster.name) === normDesc ||
      collapse(matchedMaster.name) === collapsedDesc ||
      resolvedConfidence >= 0.95);

  const displayDescription = useMasterName ? matchedMaster.name : rawDesc;
  const displayNotes =
    !effectiveRack && (resolvedStatus === 'unmatched' || !matchedMaster)
      ? rawItem.notes || 'Please check'
      : rawItem.notes === 'Please check'
        ? ''
        : rawItem.notes || '';

  return {
    ...rawItem,
    matchedMasterCode: matchedMaster ? matchedMaster.code : rawItem.matchedMasterCode || null,
    matchedMasterName: matchedMaster ? matchedMaster.name : rawItem.matchedMasterName || null,
    company: matchedMaster ? matchedMaster.company : rawItem.company || '',
    matchStatus: resolvedStatus,
    matchConfidence: resolvedConfidence,
    rackLocation: effectiveRack,
    displayDescription,
    notes: displayNotes,
  };
}

/**
 * Safety net using clean Stock Excel (e.g. REPORT_2.XLS) & Master Catalog names
 * to recover exact billNo / rawDescription boundaries if an atypical MARG export fuses them.
 */
function repairMergedBillAndDescription(billNo, rawDescription, actualStockMap, exactMap, strippedMap) {
  const bill = String(billNo || '').trim();
  const desc = String(rawDescription || '').trim();
  const normDesc = normalize(desc);
  const strippedDesc = stripPack(normDesc);

  const alreadyKnown =
    exactMap.has(normDesc) ||
    actualStockMap.has(normDesc) ||
    (strippedDesc && (strippedMap.has(strippedDesc) || actualStockMap.has(strippedDesc)));

  const suspiciousBill = bill.length > 8 || (bill.length >= 6 && /[A-Z]{3,}$/i.test(bill));
  if (alreadyKnown && !suspiciousBill) {
    return { billNo: bill, rawDescription: desc };
  }

  // Case 1: Tail letters of a fused bill token belong to the medicine name
  if (bill.length >= 6 && /[A-Z]{2,}$/i.test(bill)) {
    for (let split = 2; split <= bill.length - 3; split++) {
      const candBill = bill.slice(0, split);
      if (!/\d/.test(candBill) || candBill.length > 9) continue;
      const moved = bill.slice(split);
      for (const joined of [`${moved} ${desc}`, `${moved}${desc}`]) {
        const candDesc = joined.trim();
        const normCand = normalize(candDesc);
        const stripCand = stripPack(normCand);
        if (
          exactMap.has(normCand) ||
          actualStockMap.has(normCand) ||
          (stripCand && (strippedMap.has(stripCand) || actualStockMap.has(stripCand)))
        ) {
          return { billNo: candBill.toUpperCase(), rawDescription: candDesc };
        }
      }
    }
  }

  return { billNo: bill, rawDescription: desc };
}

export function reconcileDailyInward(pdfItems, stockInput, masterMedicines, rackOverridesMap) {
  const { exactMap, collapsedMap, strippedMap, tokenList } = buildMasterIndex(masterMedicines);

  // Safely resolve stock Map and Stock Index regardless of whether stockInput is a Map or stockResult composite object
  const actualStockMap = stockInput instanceof Map
    ? stockInput
    : (stockInput?.stockMap instanceof Map ? stockInput.stockMap : new Map());

  const actualStockIndex = (stockInput && typeof stockInput.lookupStock === 'function')
    ? stockInput
    : (stockInput?.stockIndex && typeof stockInput.stockIndex.lookupStock === 'function')
      ? stockInput.stockIndex
      : null;

  let matchedCount = 0;
  let fuzzyCount = 0;
  let unmatchedCount = 0;

  const reconciledItems = [];

  for (const rawPdfItem of pdfItems) {
    const repaired = repairMergedBillAndDescription(
      rawPdfItem.billNo,
      rawPdfItem.rawDescription,
      actualStockMap,
      exactMap,
      strippedMap
    );
    const pdfItem =
      repaired.billNo !== rawPdfItem.billNo || repaired.rawDescription !== rawPdfItem.rawDescription
        ? { ...rawPdfItem, billNo: repaired.billNo, rawDescription: repaired.rawDescription }
        : rawPdfItem;
    const rawDesc = pdfItem.rawDescription || '';
    const normName = normalize(rawDesc);
    const collapsedName = collapse(normName);
    const strippedName = stripPack(normName);
    const tokens = tokenize(normName);

    let matchedMaster = null;
    let matchStatus = 'unmatched';
    let matchConfidence = 0;
    let matchTier = 'Tier 5: Fallback';

    // Tier 1: Exact Master Name Match
    if (exactMap.has(normName)) {
      matchedMaster = exactMap.get(normName);
      matchStatus = 'matched';
      matchConfidence = 1.0;
      matchTier = 'Tier 1: Exact Match';
    }

    // Tier 1b: Hyphen/Punctuation-Collapsed Match (e.g. M-2 vs M2, TELSAR-40 vs TELSAR40)
    if (!matchedMaster && collapsedName && collapsedMap.has(collapsedName)) {
      matchedMaster = collapsedMap.get(collapsedName);
      matchStatus = 'matched';
      matchConfidence = 0.98;
      matchTier = 'Tier 1: Collapsed Match';
    }

    // Tier 2: Check Stock Map / Stock Index (recovers untruncated composite name for Master Catalog lookup)
    if (!matchedMaster) {
      const stockEntry = actualStockMap.has(normName)
        ? actualStockMap.get(normName)
        : actualStockIndex && typeof actualStockIndex.lookupStockEntry === 'function'
          ? actualStockIndex.lookupStockEntry(rawDesc)
          : null;
      if (stockEntry && stockEntry.compositeName) {
        const compositeNorm = normalize(stockEntry.compositeName);
        const compositeCollapsed = collapse(compositeNorm);
        const hit = exactMap.get(compositeNorm) || collapsedMap.get(compositeCollapsed);
        if (hit) {
          matchedMaster = hit;
          matchStatus = 'matched';
          matchConfidence = 0.95;
          matchTier = 'Tier 2: Composite Match';
        }
      }
    }

    // Tier 3: Pack-Stripped Normalization Match
    if (!matchedMaster && strippedName && strippedMap.has(strippedName)) {
      matchedMaster = strippedMap.get(strippedName);
      matchStatus = 'matched';
      matchConfidence = 0.85;
      matchTier = 'Tier 3: Pack-Stripped';
    }

    // Tier 3b: MARG ERP 27-28 Char Truncation Prefix Match
    if (!matchedMaster && normName) {
      const truncatedHit = findTruncatedMasterMatch(normName, tokenList);
      if (truncatedHit) {
        matchedMaster = truncatedHit;
        matchStatus = 'matched';
        matchConfidence = 0.90;
        matchTier = 'Tier 3: Truncated Match';
      }
    }

    // Tier 4: Token Jaccard Similarity Fuzzy Match
    if (!matchedMaster && tokens.size > 0) {
      let highestScore = 0;
      let bestCandidate = null;

      for (const entry of tokenList) {
        const score = jaccardSimilarity(tokens, entry.tokens);
        if (score > highestScore) {
          highestScore = score;
          bestCandidate = entry.med;
        }
      }

      if (highestScore >= 0.70 && bestCandidate) {
        matchedMaster = bestCandidate;
        matchStatus = 'fuzzy';
        matchConfidence = Math.round(highestScore * 100) / 100;
        matchTier = 'Tier 4: Token Fuzzy';
      }
    }

    // Determine final rack location (Cross-referenced with Medicine Records & Persistent Storage)
    const finalRack = resolveEffectiveRack(pdfItem, matchedMaster, rackOverridesMap);

    // Intelligent Closing Stock Lookup from CURENT STOCK.XLS
    let linkedStock = { display: '-', boxes: 0, loose: 0 };
    if (actualStockIndex) {
      linkedStock = actualStockIndex.lookupStock(rawDesc, matchedMaster ? matchedMaster.name : '');
    } else if (actualStockMap.size > 0) {
      if (actualStockMap.has(normName)) {
        linkedStock = actualStockMap.get(normName).closingStock;
      } else if (matchedMaster && actualStockMap.has(normalize(matchedMaster.name))) {
        linkedStock = actualStockMap.get(normalize(matchedMaster.name)).closingStock;
      }
    }

    if (matchStatus === 'matched') {
      matchedCount++;
    } else if (matchStatus === 'fuzzy') {
      fuzzyCount++;
    } else {
      unmatchedCount++;
    }

    reconciledItems.push({
      ...pdfItem,
      matchedMasterCode: matchedMaster ? matchedMaster.code : null,
      matchedMasterName: matchedMaster ? matchedMaster.name : null,
      company: matchedMaster ? matchedMaster.company : '',
      rackLocation: finalRack,
      closingStock: linkedStock.display,
      parsedClosingBoxes: linkedStock.boxes,
      parsedClosingLoose: linkedStock.loose,
      matchStatus,
      matchConfidence,
      matchTier,
      notes:
        !finalRack && (matchStatus === 'unmatched' || !matchedMaster)
          ? 'Please check'
          : pdfItem.notes === 'Please check'
            ? ''
            : pdfItem.notes || '',
    });
  }

  // Calculate readiness percentage
  const locatedCount = reconciledItems.filter(it => it.rackLocation && it.matchStatus !== 'fuzzy').length;
  const readinessPercent = reconciledItems.length > 0
    ? Math.round((locatedCount / reconciledItems.length) * 100)
    : 0;

  return {
    reconciledItems,
    summary: {
      totalItems: reconciledItems.length,
      matchedCount,
      fuzzyCount,
      unmatchedCount,
      locatedCount,
      readinessPercent,
    },
  };
}

/**
 * Re-reconciles an existing daily session against updated Medicine Records and rack overrides
 * while preserving each row's invoice details and closing stock balances.
 */
export function resyncSessionWithCatalog(session, masterMedicines, rackOverridesMap) {
  if (!session || !Array.isArray(session.items) || session.items.length === 0) {
    return session;
  }

  const itemByDesc = new Map();
  const baseItems = session.items.map((it) => {
    const split = splitMergedBillToken(it.billNo, it.rawDescription);
    const cleaned = {
      ...it,
      billNo: split.billNo,
      rawDescription: split.rawDescription,
      notes: it.notes === 'Please check' ? '' : it.notes || '',
    };
    const norm = normalize(cleaned.rawDescription);
    if (norm && cleaned.closingStock != null && cleaned.closingStock !== '-') {
      itemByDesc.set(norm, {
        display: cleaned.closingStock,
        boxes: cleaned.parsedClosingBoxes || 0,
        loose: cleaned.parsedClosingLoose || 0,
      });
    }
    return cleaned;
  });

  const stockProxy = {
    stockMap: new Map(),
    lookupStock(rawDesc, matchedName) {
      return (
        itemByDesc.get(normalize(rawDesc)) ||
        itemByDesc.get(normalize(matchedName)) || { display: '-', boxes: 0, loose: 0 }
      );
    },
  };

  const reconciliation = reconcileDailyInward(baseItems, stockProxy, masterMedicines, rackOverridesMap);
  const reconciledMap = new Map(reconciliation.reconciledItems.map((it) => [it.id, it]));

  const updatedSuppliers = (session.suppliers || []).map((sup) => ({
    ...sup,
    items: (sup.items || []).map((it) => reconciledMap.get(it.id) || it),
  }));

  return {
    ...session,
    totalPurchasedLines: reconciliation.summary.totalItems,
    summary: reconciliation.summary,
    items: reconciliation.reconciledItems,
    suppliers: updatedSuppliers,
  };
}
