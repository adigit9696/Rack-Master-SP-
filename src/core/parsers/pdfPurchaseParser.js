import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// Configure PDF.js worker for browser environments
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
}

// Helper to normalize supplier names and merge duplicates (e.g. Agrawal Trading Prayagraj & Allahabad)
export function getCanonicalSupplierKey(rawName) {
  if (!rawName) return 'UNKNOWN SUPPLIER';
  let norm = rawName.toUpperCase().trim();
  // Standardize common pharmacy distributor spelling variations
  norm = norm.replace(/\bAGARAWAL\b/g, 'AGRAWAL');
  // Strip trailing city / regional markers to merge multiple bills from the same distributor
  const stripped = norm
    .replace(/\b(PRAYAGRAJ|ALLAHABAD|DHOOMANGANJ|SHAHGANJ|LEADER|BRALLAHABAD)\b/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
  return stripped || norm;
}

// Consolidation engine to guarantee that multiple entries from the same supplier are always merged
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

    // Merge bills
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

export async function parsePdfSupplyInvoice(fileOrBuffer) {
  let data;
  if (fileOrBuffer instanceof ArrayBuffer || ArrayBuffer.isView(fileOrBuffer)) {
    data = new Uint8Array(fileOrBuffer);
  } else if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    const arrayBuffer = await fileOrBuffer.arrayBuffer();
    data = new Uint8Array(arrayBuffer);
  } else {
    throw new Error('Unsupported input format for PDF');
  }

  const doc = await pdfjsLib.getDocument({ data }).promise;

  let reportDate = '';
  let currentSupplierRaw = 'UNKNOWN SUPPLIER';
  const suppliersMap = new Map();
  const allItems = [];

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
      const lineText = lineItems.map(it => it.str).join(' ').trim();

      if (!lineText) continue;

      // Extract date if not yet found
      if (!reportDate) {
        const dateMatch = lineText.match(/AS ON\s+(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/i);
        if (dateMatch) reportDate = dateMatch[1];
      }

      // Ignore noise lines
      if (
        lineText.includes('SUPPLIER/ITEM WISE PURCHASE') ||
        lineText.startsWith('---') ||
        lineText.startsWith('BILL ITEM DESCRIPTION') ||
        lineText.startsWith('SARITA PHARMACY') ||
        /^Page No/i.test(lineText) ||
        /^Continued/i.test(lineText) ||
        /^--\s*\d+\s*of\s*\d+\s*--$/i.test(lineText) ||
        lineText.startsWith('TOTAL') ||
        lineText.startsWith('GRAND TOTAL') ||
        lineText.includes('*** End of Report ***')
      ) {
        continue;
      }

      // Check if line is an item row (handling cases with or without space after bill number)
      const endsWithAmounts = /\d+\.\d{2}\s+\d+\.\d{2}$/.test(lineText);
      const billMatch = lineText.match(/^([A-Z]{1,3}\d{5,8}|[A-Z]-\d{4,8}|[A-Z0-9-]{6,10})\s*(.*)$/i);

      if (billMatch && endsWithAmounts) {
        const billNo = billMatch[1].toUpperCase();
        const rest = billMatch[2];

        // Parse right-to-left tokens
        const tokens = rest.split(/\s+/);
        if (tokens.length >= 8) {
          const totalAmount = parseFloat(tokens[tokens.length - 1]) || 0;
          const mrp = parseFloat(tokens[tokens.length - 2]) || 0;
          const loos = parseFloat(tokens[tokens.length - 3]) || 0;
          const netRate = parseFloat(tokens[tokens.length - 4]) || 0;
          const amount = parseFloat(tokens[tokens.length - 5]) || 0;
          const discount = parseFloat(tokens[tokens.length - 6]) || 0;
          const rate = parseFloat(tokens[tokens.length - 7]) || 0;

          // Find expiry date
          let expIdx = -1;
          let expDate = '';
          for (let t = tokens.length - 8; t >= 1; t--) {
            const m = tokens[t].match(/(\d{1,2}\/\d{2,4})$/);
            if (m) {
              expIdx = t;
              expDate = m[1];
              break;
            }
          }

          let tax = 0;
          let quantity = 1;
          let batch = '';
          let descAndPack = '';

          if (expIdx !== -1) {
            const midTokens = tokens.slice(expIdx + 1, tokens.length - 7);
            if (midTokens.length >= 2) {
              tax = parseFloat(midTokens[0]) || 0;
              quantity = parseFloat(midTokens[1]) || 1;
            } else if (midTokens.length === 1) {
              quantity = parseFloat(midTokens[0]) || 1;
            }

            const tokenBeforeExp = tokens[expIdx];
            if (tokenBeforeExp.length > expDate.length) {
              batch = tokenBeforeExp.substring(0, tokenBeforeExp.length - expDate.length);
              descAndPack = tokens.slice(0, expIdx).join(' ');
            } else {
              batch = tokens[expIdx - 1] || '';
              descAndPack = tokens.slice(0, expIdx - 1).join(' ');
            }
          } else {
            quantity = parseFloat(tokens[tokens.length - 8]) || 1;
            descAndPack = tokens.slice(0, tokens.length - 8).join(' ');
          }

          // Canonical supplier grouping
          const canonicalKey = getCanonicalSupplierKey(currentSupplierRaw);
          let supEntry = suppliersMap.get(canonicalKey);

          if (!supEntry) {
            // Determine friendly display name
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
            billNo,
            rawDescription: descAndPack,
            batch,
            expiry: expDate,
            tax,
            quantity,
            rate,
            discount,
            amount,
            netRate,
            loos,
            mrp,
            totalAmount,
          };

          allItems.push(parsedItem);
          supEntry.bills.add(billNo);
          supEntry.items.push(parsedItem);
          supEntry.totalAmount += totalAmount;
        }
      } else {
        // Line is a supplier header
        if (lineText.length > 3 && !lineText.includes('TOTAL') && !endsWithAmounts) {
          currentSupplierRaw = lineText;
        }
      }
    }
  }

  // Convert suppliersMap to list with serializable bill counts
  const suppliers = Array.from(suppliersMap.values()).map(s => ({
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
  };
}
