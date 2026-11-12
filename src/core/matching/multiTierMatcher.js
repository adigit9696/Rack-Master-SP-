import { normalize, stripPack, tokenize, jaccardSimilarity } from './normalizer.js';

/**
 * 5-Tier Reconciliation & Matching Engine
 * Powered by Oasis Medteck
 */
export function buildMasterIndex(masterMedicines) {
  const exactMap = new Map();
  const strippedMap = new Map();
  const tokenList = [];

  for (const med of masterMedicines) {
    const norm = normalize(med.name);
    if (!norm) continue;

    if (!exactMap.has(norm)) {
      exactMap.set(norm, med);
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

  return { exactMap, strippedMap, tokenList };
}

export function reconcileDailyInward(pdfItems, stockInput, masterMedicines, rackOverridesMap) {
  const { exactMap, strippedMap, tokenList } = buildMasterIndex(masterMedicines);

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

  for (const pdfItem of pdfItems) {
    const rawDesc = pdfItem.rawDescription || '';
    const normName = normalize(rawDesc);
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

    // Tier 2: Check Stock Map Description + Packing
    if (!matchedMaster && actualStockMap.has(normName)) {
      const stockEntry = actualStockMap.get(normName);
      const compositeNorm = normalize(stockEntry.compositeName);
      if (exactMap.has(compositeNorm)) {
        matchedMaster = exactMap.get(compositeNorm);
        matchStatus = 'matched';
        matchConfidence = 0.95;
        matchTier = 'Tier 2: Composite Match';
      }
    }

    // Tier 3: Pack-Stripped Normalization Match
    if (!matchedMaster && strippedName && strippedMap.has(strippedName)) {
      matchedMaster = strippedMap.get(strippedName);
      matchStatus = 'matched';
      matchConfidence = 0.85;
      matchTier = 'Tier 3: Pack-Stripped';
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
    let finalRack = '';
    const codeKey = matchedMaster ? String(matchedMaster.code) : '';

    if (matchedMaster) {
      if (rackOverridesMap && (rackOverridesMap.has(codeKey) || rackOverridesMap.has(matchedMaster.code))) {
        finalRack = rackOverridesMap.get(codeKey) || rackOverridesMap.get(matchedMaster.code);
      } else {
        finalRack = matchedMaster.rack || matchedMaster.initialRack || '';
      }
    }

    // Check if rack exists for new uncataloged item
    if (!finalRack && rackOverridesMap) {
      if (rackOverridesMap.has(`NEW-${pdfItem.id}`)) {
        finalRack = rackOverridesMap.get(`NEW-${pdfItem.id}`);
      } else if (rackOverridesMap.has(rawDesc)) {
        finalRack = rackOverridesMap.get(rawDesc);
      }
    }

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
      notes: matchStatus === 'unmatched' || !matchedMaster ? 'Please check' : (pdfItem.notes || ''),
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
