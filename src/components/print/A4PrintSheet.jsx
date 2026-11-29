import React, { useRef, useState, useMemo, useCallback } from 'react';
import {
  Printer,
  Buildings,
  Funnel,
  FileText,
  Stack,
  ShieldCheck,
} from '@phosphor-icons/react';
import { sortItemsByRack } from '../../core/matching/rackSorter.js';
import { getCanonicalSupplierKey } from '../../core/parsers/pdfPurchaseParser.js';

export default function A4PrintSheet({
  reportDate,
  dailyInwardItems = [],
  rackAssignments = new Map(),
  storeProfile = {
    name: 'SARITA PHARMACY',
    address: '5/1/1 Madhokunj Katra, Prayagraj - 211002',
    dlNo: 'UP/ALD/2022/10492',
  },
}) {
  const printContainerRef = useRef(null);
  const sheetRefs = useRef({});
  const [selectedSupplierKey, setSelectedSupplierKey] = useState('ALL');
  // 'separate' = every supplier starts on a fresh A4 page (default); 'compact' = group small suppliers without mid-list splits
  const [layoutMode, setLayoutMode] = useState('separate');

  // Cross-reference rack locations dynamically with persistent Medicine Records
  const getEffectiveRack = useCallback(
    (item) => {
      if (rackAssignments) {
        const codeKey = item.matchedMasterCode ? String(item.matchedMasterCode) : String(item.code || '');
        if (codeKey && rackAssignments.has(codeKey)) return rackAssignments.get(codeKey);
        if (rackAssignments.has(`NEW-${item.id}`)) return rackAssignments.get(`NEW-${item.id}`);
        if (item.rawDescription && rackAssignments.has(item.rawDescription)) return rackAssignments.get(item.rawDescription);
      }
      return item.rackLocation || '';
    },
    [rackAssignments]
  );

  // Group inward items by canonical supplier and sort suppliers alphabetically
  const supplierGroups = useMemo(() => {
    const map = new Map();

    for (const rawItem of dailyInwardItems) {
      const item = {
        ...rawItem,
        rackLocation: getEffectiveRack(rawItem),
      };

      const rawName = rawItem.supplierKey || rawItem.supplierName || 'GENERAL INWARD';
      const canonicalKey = getCanonicalSupplierKey(rawName);

      let displayName = rawItem.supplierName || 'GENERAL INWARD';
      if (canonicalKey === 'AGRAWAL TRADING CORPORATION' || canonicalKey.includes('AGRAWAL TRADING')) {
        displayName = 'AGRAWAL TRADING CORPORATION, PRAYAGRAJ';
      }

      if (!map.has(canonicalKey)) {
        map.set(canonicalKey, {
          supplierKey: canonicalKey,
          supplierName: displayName,
          bills: new Set(),
          items: [],
          totalAmount: 0,
        });
      }
      const group = map.get(canonicalKey);
      if (item.billNo) group.bills.add(item.billNo);
      group.items.push(item);
      group.totalAmount += item.totalAmount || 0;
    }

    return Array.from(map.values())
      .map((g) => {
        const sortedItems = sortItemsByRack(g.items, (it) => it.rackLocation);
        const totalPacks = sortedItems.reduce((sum, it) => sum + (it.quantity || 1), 0);
        return {
          ...g,
          billCount: g.bills.size,
          billsList: Array.from(g.bills).join(', '),
          items: sortedItems,
          totalPacks,
        };
      })
      .sort((a, b) => (a.supplierName || '').localeCompare(b.supplierName || ''));
  }, [dailyInwardItems, getEffectiveRack]);

  const displayedGroups = useMemo(() => {
    if (selectedSupplierKey === 'ALL') return supplierGroups;
    return supplierGroups.filter((g) => g.supplierKey === selectedSupplierKey);
  }, [supplierGroups, selectedSupplierKey]);

  const displayedItemCount = displayedGroups.reduce((acc, g) => acc + g.items.length, 0);
  const displayedInwardQty = displayedGroups.reduce((acc, g) => acc + g.totalPacks, 0);

  const handleTriggerPrint = () => {
    window.print();
  };

  const scrollToSheet = (key) => {
    const el = sheetRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderSupplierTable = (group) => (
    <table className="w-full table-fixed text-left border-collapse text-[10.5px]">
      <colgroup>
        <col style={{ width: '4.5%' }} />
        <col style={{ width: '9.5%' }} />
        <col style={{ width: '31%' }} />
        <col style={{ width: '12.5%' }} />
        <col style={{ width: '6%' }} />
        <col style={{ width: '8.5%' }} />
        <col style={{ width: '7.5%' }} />
        <col style={{ width: '10.5%' }} />
        <col style={{ width: '10%' }} />
      </colgroup>
      <thead>
        <tr className="border-y-2 border-black bg-slate-100 text-black font-mono font-bold uppercase text-[9px] tracking-tight">
          <th className="py-1.5 px-1 text-center">Chk</th>
          <th className="py-1.5 px-1.5">Bill</th>
          <th className="py-1.5 px-2">Medicine Description &amp; Packing</th>
          <th className="py-1.5 px-1.5">Batch / Exp</th>
          <th className="py-1.5 px-1 text-center">Qty</th>
          <th className="py-1.5 px-1.5 text-right">MRP</th>
          <th className="py-1.5 px-1 text-center">C.Stock</th>
          <th className="py-1.5 px-1.5 text-center bg-slate-200 border-x border-black/25">Rack</th>
          <th className="py-1.5 px-1.5">Notes</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-300">
        {group.items.map((it, iIdx) => {
          const isRackAssigned =
            it.rackLocation &&
            it.rackLocation !== 'CHECK' &&
            it.rackLocation !== 'UNASSIGNED';
          const isUnmatched = it.matchStatus === 'unmatched' || !it.matchedMasterCode;
          const displayNotes = it.notes || (isUnmatched ? 'Please check' : '');

          return (
            <tr key={it.id || iIdx} className="hover:bg-slate-50">
              <td className="py-1.5 px-1 text-center align-middle">
                <div className="w-3.5 h-3.5 border-[1.5px] border-black rounded-xs mx-auto" />
              </td>
              <td className="py-1.5 px-1.5 font-mono font-semibold text-black text-[9.5px] break-all align-middle">
                {it.billNo || '-'}
              </td>
              <td className="py-1.5 px-2 font-bold text-black text-[10.5px] leading-snug break-words align-middle">
                {it.rawDescription}
              </td>
              <td className="py-1.5 px-1.5 font-mono font-medium text-[9.5px] text-black break-words align-middle">
                {it.batch} {it.expiry ? `(${it.expiry})` : ''}
              </td>
              <td className="py-1.5 px-1 text-center font-mono font-extrabold text-black text-[11px] align-middle">
                {it.quantity}
              </td>
              <td className="py-1.5 px-1.5 text-right font-mono font-semibold text-black text-[10px] align-middle">
                ₹{it.mrp ? it.mrp.toFixed(2) : '-'}
              </td>
              <td className="py-1.5 px-1 text-center font-mono font-semibold text-black text-[10px] align-middle">
                {it.closingStock != null ? it.closingStock : '-'}
              </td>
              <td className="py-1.5 px-1.5 text-center border-x border-slate-200 bg-slate-50/70 align-middle">
                {isRackAssigned ? (
                  <span className="font-mono font-black text-[11px] text-black">
                    {it.rackLocation}
                  </span>
                ) : (
                  ''
                )}
              </td>
              <td className="py-1.5 px-1.5 text-[9.5px] font-semibold text-black break-words align-middle">
                {displayNotes}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const renderLetterhead = (itemCount, packCount, sheetLabel, subtitleTag) => (
    <div className="print-letterhead border-b-2 border-black pb-3 mb-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-black font-heading leading-none">
            {storeProfile.name}
          </h1>
          <p className="text-[11px] text-black font-semibold mt-1">
            {storeProfile.address}
          </p>
          <p className="text-[10px] text-black font-mono font-semibold mt-0.5">
            D.L. No: {storeProfile.dlNo} · Daily Inward Purchase &amp; Shelf Placement Sheet
          </p>
        </div>

        <div className="text-right">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded border-2 border-black bg-slate-100 font-mono text-[11px] font-black text-black">
            <span>DATE: {reportDate || new Date().toLocaleDateString('en-IN')}</span>
            {sheetLabel && <span className="border-l border-black/40 pl-2">{sheetLabel}</span>}
          </div>
          <p className="text-[10px] text-black font-mono font-bold mt-1">
            Items: {itemCount} · Packs: {packCount}
            {subtitleTag ? ` · ${subtitleTag}` : ''}
          </p>
        </div>
      </div>
    </div>
  );

  const renderSupplierBanner = (group) => (
    <div className="print-supplier-banner border-y-2 border-black bg-slate-100 px-3 py-2 mb-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <Buildings size={15} weight="bold" className="text-black shrink-0" />
          <h3 className="text-xs font-black text-black tracking-tight uppercase break-words">
            {group.supplierName}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono font-bold text-black shrink-0">
          {group.billsList && (
            <span>
              <strong className="font-black">Bills:</strong> {group.billsList}
            </span>
          )}
          <span>
            <strong className="font-black">Items:</strong> {group.items.length}
          </span>
          <span>
            <strong className="font-black">MRP Total:</strong> ₹
            {group.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </span>
        </div>
      </div>
      <p className="text-[9.5px] font-semibold text-black/80 mt-1">
        Walk racks in natural sequence. Tick checkbox as each carton is placed into its designated shelf rack.
      </p>
    </div>
  );

  const renderSheetFooter = (sheetInfo) => (
    <div className="print-sheet-footer mt-5 pt-3 border-t-2 border-black flex flex-wrap items-end justify-between gap-4 text-xs">
      <div>
        <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-black">
          <ShieldCheck size={13} weight="fill" className="text-black" />
          <span>Powered by Oasis Medteck · Pharmacy Intelligence Platform</span>
        </div>
        <p className="text-[9.5px] text-black font-mono font-semibold mt-0.5">
          {sheetInfo}
        </p>
      </div>

      <div className="text-right">
        <div className="w-52 border-b-[1.5px] border-black mb-1" />
        <p className="text-[10px] font-bold text-black">
          Checked &amp; Shelved By / Pharmacist Signature
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* On-Screen Print Control Bar (Hidden during actual print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight font-heading">
                Print Sheet Studio
              </h2>
              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                A4 Portrait · {displayedGroups.length} {displayedGroups.length === 1 ? 'Worksheet' : 'Worksheets'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Each distributor sheet starts on a fresh A4 page with full medicine visibility for clear staff distribution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Page Separation Mode Selector */}
            {selectedSupplierKey === 'ALL' && supplierGroups.length > 1 && (
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setLayoutMode('separate')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    layoutMode === 'separate'
                      ? 'bg-white text-forest-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText size={14} weight="bold" />
                  <span>1 Supplier / Page</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('compact')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    layoutMode === 'compact'
                      ? 'bg-white text-forest-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stack size={14} weight="bold" />
                  <span>Pack No-Split</span>
                </button>
              </div>
            )}

            {/* Supplier Filter Selector */}
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <Funnel size={15} weight="bold" className="text-emerald-700 shrink-0" />
              <label htmlFor="supplier-select" className="text-xs font-bold text-slate-700 whitespace-nowrap">
                Supplier:
              </label>
              <select
                id="supplier-select"
                value={selectedSupplierKey}
                onChange={(e) => setSelectedSupplierKey(e.target.value)}
                className="text-xs font-semibold px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 max-w-[220px]"
              >
                <option value="ALL">All Suppliers ({dailyInwardItems.length} items)</option>
                {supplierGroups.map((group) => (
                  <option key={group.supplierKey} value={group.supplierKey}>
                    {group.supplierName} ({group.items.length} items)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleTriggerPrint}
              disabled={displayedGroups.length === 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
            >
              <Printer size={17} weight="bold" />
              <span>
                {selectedSupplierKey === 'ALL'
                  ? `Print All ${displayedGroups.length} Sheets (Ctrl+P)`
                  : 'Print Selected Supplier (Ctrl+P)'}
              </span>
            </button>
          </div>
        </div>

        {/* Quick Supplier Sheet Navigator (when All Suppliers in 1-per-page mode) */}
        {selectedSupplierKey === 'ALL' && layoutMode === 'separate' && displayedGroups.length > 1 && (
          <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] font-mono font-semibold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
              Jump to Sheet:
            </span>
            {displayedGroups.map((g, idx) => (
              <button
                key={g.supplierKey || idx}
                type="button"
                onClick={() => scrollToSheet(g.supplierKey)}
                className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-medium text-slate-700 hover:text-emerald-900 whitespace-nowrap transition-colors shrink-0"
              >
                <span className="font-mono font-bold text-emerald-700 mr-1">{idx + 1}.</span>
                <span>{g.supplierName.split(',')[0].slice(0, 22)}</span>
                <span className="font-mono text-slate-400 ml-1">({g.items.length})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Printable A4 Sheets Viewport */}
      <div
        ref={printContainerRef}
        className="print-desk-viewport bg-slate-200/75 border border-slate-300/80 rounded-2xl p-3 sm:p-6 md:p-8"
      >
        {displayedGroups.length === 0 ? (
          <div className="supplier-sheet bg-white rounded-xl border border-slate-200 shadow-sheet p-12 max-w-[210mm] mx-auto text-center text-slate-600">
            <p className="text-sm font-bold text-slate-800">No inward purchase data ready to print.</p>
            <p className="text-xs text-slate-500 mt-1">
              Upload today&apos;s daily folder on the Dashboard to generate supplier-partitioned A4 worksheets.
            </p>
          </div>
        ) : layoutMode === 'separate' || selectedSupplierKey !== 'ALL' ? (
          /* Mode A (Default): Every supplier begins on its own dedicated A4 page */
          <div className="space-y-6">
            {displayedGroups.map((group, sIdx) => (
              <React.Fragment key={group.supplierKey || sIdx}>
                {/* Visual Page Break Indicator on Screen */}
                {sIdx > 0 && (
                  <div className="no-print flex items-center gap-3 max-w-[210mm] mx-auto px-2">
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-300">
                      New Page · Sheet {sIdx + 1} of {displayedGroups.length} · {group.supplierName}
                    </span>
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                  </div>
                )}

                <div
                  ref={(el) => {
                    sheetRefs.current[group.supplierKey] = el;
                  }}
                  className={`supplier-sheet bg-white rounded-xl border border-slate-300 shadow-sheet p-5 sm:p-7 md:p-8 max-w-[210mm] mx-auto text-black ${
                    sIdx > 0 ? 'supplier-sheet-break' : ''
                  }`}
                >
                  {renderLetterhead(
                    group.items.length,
                    group.totalPacks,
                    `SHEET ${sIdx + 1}/${displayedGroups.length}`,
                    group.supplierName
                  )}
                  {renderSupplierBanner(group)}
                  {renderSupplierTable(group)}
                  {renderSheetFooter(
                    `Worksheet ${sIdx + 1} of ${displayedGroups.length} · ${group.supplierName} · Sorted in Natural Rack Sequence`
                  )}
                </div>
              </React.Fragment>
            ))}
          </div>
        ) : (
          /* Mode B (Optional Pack No-Split): Small suppliers grouped cleanly; no supplier ever split mid-list */
          <div className="supplier-sheet bg-white rounded-xl border border-slate-300 shadow-sheet p-5 sm:p-7 md:p-8 max-w-[210mm] mx-auto text-black">
            {renderLetterhead(
              displayedItemCount,
              displayedInwardQty,
              `${displayedGroups.length} SUPPLIERS`,
              'Grouped No-Split Layout'
            )}

            <div className="space-y-6">
              {displayedGroups.map((group, sIdx) => {
                const isLargeSupplier = group.items.length > 22;
                return (
                  <div
                    key={group.supplierKey || sIdx}
                    className={
                      isLargeSupplier
                        ? 'supplier-compact-block-large pt-2'
                        : 'supplier-compact-block pt-2'
                    }
                  >
                    {renderSupplierBanner(group)}
                    {renderSupplierTable(group)}
                  </div>
                );
              })}
            </div>

            {renderSheetFooter(
              `${displayedGroups.length} Distributors · ${displayedItemCount} Items · Grouped No-Split Report`
            )}
          </div>
        )}
      </div>
    </div>
  );
}
