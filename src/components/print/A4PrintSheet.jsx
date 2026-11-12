import React, { useRef, useState, useMemo, useCallback } from 'react';
import {
  Printer,
  Buildings,
  Receipt,
  Package,
  Calendar,
  CheckSquare,
  Sparkle,
  Funnel,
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
  const [selectedSupplierKey, setSelectedSupplierKey] = useState('ALL');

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

    // Sort items within each supplier group by Natural Rack Sequence for linear aisle walking,
    // and sort the supplier groups alphabetically by supplier name!
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        billCount: g.bills.size,
        billsList: Array.from(g.bills).join(', '),
        items: sortItemsByRack(g.items, (it) => it.rackLocation),
      }))
      .sort((a, b) => (a.supplierName || '').localeCompare(b.supplierName || ''));
  }, [dailyInwardItems, getEffectiveRack]);

  // Filter groups according to selected supplier dropdown
  const displayedGroups = useMemo(() => {
    if (selectedSupplierKey === 'ALL') return supplierGroups;
    return supplierGroups.filter((g) => g.supplierKey === selectedSupplierKey);
  }, [supplierGroups, selectedSupplierKey]);

  const displayedItemCount = displayedGroups.reduce((acc, g) => acc + g.items.length, 0);
  const displayedInwardQty = displayedGroups.reduce(
    (acc, g) => acc + g.items.reduce((sum, it) => sum + (it.quantity || 1), 0),
    0
  );

  const handleTriggerPrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* On-Screen Action Bar (Hidden during actual print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
            <span>Print Sheet Studio</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              A4 Supplier-Partitioned Layout
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Organized by distributor with dark high-contrast print typography and shelf rack boxes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Per-Supplier Filter Selector */}
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <Funnel size={15} weight="bold" className="text-emerald-700 shrink-0" />
            <label htmlFor="supplier-select" className="text-xs font-bold text-slate-700 whitespace-nowrap">
              Supplier:
            </label>
            <select
              id="supplier-select"
              value={selectedSupplierKey}
              onChange={(e) => setSelectedSupplierKey(e.target.value)}
              className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs max-w-[220px] truncate"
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
            onClick={handleTriggerPrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98]"
          >
            <Printer size={18} weight="bold" />
            <span>
              {selectedSupplierKey === 'ALL'
                ? 'Print All Worksheets (Ctrl+P)'
                : 'Print Selected Supplier (Ctrl+P)'}
            </span>
          </button>
        </div>
      </div>

      {/* Printable Sheet Viewport (Formatted for A4) */}
      <div
        ref={printContainerRef}
        className="print-only-container bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 max-w-[210mm] mx-auto text-black"
      >
        {/* Pharmacy Letterhead */}
        <div className="border-b-2 border-black pb-4 mb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-black font-heading">
                {storeProfile.name}
              </h1>
              <p className="text-xs text-black font-bold mt-0.5">
                {storeProfile.address}
              </p>
              <p className="text-[10px] text-black font-mono font-bold mt-0.5">
                D.L. No: {storeProfile.dlNo} · Daily Inward Purchase & Shelf Placement Report
              </p>
            </div>

            <div className="text-right">
              <div className="inline-block px-3 py-1 rounded-md bg-slate-100 border-2 border-black font-mono text-xs font-black text-black">
                DATE: {reportDate || new Date().toLocaleDateString('en-IN')}
              </div>
              <p className="text-[10px] text-black font-mono font-bold mt-1">
                Total Items: {displayedItemCount} · Packs: {displayedInwardQty}
                {selectedSupplierKey !== 'ALL' && displayedGroups[0] ? ` · [${displayedGroups[0].supplierName}]` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Notice for Dispensary Staff */}
        <div className="mb-4 p-2.5 rounded-lg bg-slate-100 border border-black text-[11px] text-black font-bold flex items-center justify-between">
          <span>
            Instructions: Walk through racks in natural sequence. Check off each medicine carton as you place it into its designated shelf box.
          </span>
          <span className="font-mono text-[10px] font-black text-black uppercase shrink-0 ml-2">
            Dispensary Work-Order
          </span>
        </div>

        {/* Supplier Sections with Partition Lines */}
        {displayedGroups.length === 0 ? (
          <div className="text-center py-16 text-black font-bold text-xs">
            No inward purchase data found for selected filter. Drop today's daily folder to generate print sheets.
          </div>
        ) : (
          displayedGroups.map((group, sIdx) => (
            <div key={group.supplierKey || sIdx} className="supplier-section mb-6 last:mb-0">
              {/* Partition Line & Supplier Metadata Banner */}
              <div className="pt-3 pb-2 border-t-2 border-black bg-slate-100 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                <div className="flex items-center gap-2">
                  <Buildings size={16} weight="bold" className="text-black shrink-0" />
                  <h3 className="text-xs font-black text-black tracking-tight uppercase">
                    {group.supplierName}
                  </h3>
                </div>

                <div className="flex items-center gap-3 text-[10.5px] font-mono font-bold text-black">
                  {group.billsList && (
                    <span>
                      <strong className="text-black font-black">Bills:</strong> {group.billsList}
                    </span>
                  )}
                  <span>
                    <strong className="text-black font-black">Items:</strong> {group.items.length}
                  </span>
                  <span>
                    <strong className="text-black font-black">MRP Total:</strong> ₹
                    {group.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>

              {/* Items Table for this Supplier */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[10.5px] mb-2">
                  <thead>
                    <tr className="border-b-2 border-black bg-slate-100 text-black font-mono font-black uppercase text-[9.5px]">
                      <th className="py-1 px-1.5 w-6 text-center text-black font-bold">Chk</th>
                      <th className="py-1 px-2 w-14 text-black font-bold">Bill</th>
                      <th className="py-1 px-2 min-w-[200px] text-black font-bold">Medicine Description & Packing</th>
                      <th className="py-1 px-2 w-20 text-black font-bold">Batch/Exp</th>
                      <th className="py-1 px-2 w-12 text-center text-black font-bold">In Qty</th>
                      <th className="py-1 px-2 w-14 text-right text-black font-bold">MRP</th>
                      <th className="py-1 px-2 w-14 text-center text-black font-bold">C.Stock</th>
                      <th className="py-1 px-3 w-28 text-center text-black font-black bg-slate-200">
                        Rack Location
                      </th>
                      <th className="py-1 px-2 w-28 text-black font-bold">Staff Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400">
                    {group.items.map((it, iIdx) => {
                      const isRackAssigned = it.rackLocation && it.rackLocation !== 'CHECK' && it.rackLocation !== 'UNASSIGNED';
                      const isUnmatched = it.matchStatus === 'unmatched' || !it.matchedMasterCode;
                      const displayNotes = it.notes || (isUnmatched ? 'Please check' : '');

                      return (
                        <tr key={it.id || iIdx} className="hover:bg-slate-50">
                          {/* Checkbox box for pen marking */}
                          <td className="py-1.5 px-1.5 text-center">
                            <div className="w-3.5 h-3.5 border-2 border-black rounded-xs mx-auto" />
                          </td>

                          {/* Bill No */}
                          <td className="py-1.5 px-2 font-mono font-bold text-black text-[10px]">
                            {it.billNo || '-'}
                          </td>

                          {/* Medicine Description */}
                          <td className="py-1.5 px-2 font-bold text-black text-[11px]">
                            {it.rawDescription}
                          </td>

                          {/* Batch & Expiry */}
                          <td className="py-1.5 px-2 font-mono font-bold text-[10px] text-black">
                            {it.batch} {it.expiry ? `(${it.expiry})` : ''}
                          </td>

                          {/* Inward Qty */}
                          <td className="py-1.5 px-2 text-center font-mono font-black text-black text-xs">
                            {it.quantity}
                          </td>

                          {/* MRP */}
                          <td className="py-1.5 px-2 text-right font-mono font-bold text-black text-[10.5px]">
                            ₹{it.mrp ? it.mrp.toFixed(2) : '-'}
                          </td>

                          {/* Closing Stock */}
                          <td className="py-1.5 px-2 text-center font-mono font-bold text-black text-[10.5px]">
                            {it.closingStock != null ? it.closingStock : '-'}
                          </td>

                          {/* Shelf Rack Coordinate / Box: Completely BLANK if unassigned */}
                          <td className="py-1.5 px-3 text-center">
                            {isRackAssigned ? (
                              <span className="font-mono font-black text-xs text-black">
                                {it.rackLocation}
                              </span>
                            ) : (
                              ''
                            )}
                          </td>

                          {/* Staff Notes: Bold black, 'Please check' for unmatched medicines */}
                          <td className="py-1.5 px-2 border-b border-dotted border-slate-400 text-[10px] font-bold text-black">
                            {displayNotes}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}

        {/* Footer & Pharmacist Sign-Off Block */}
        <div className="mt-8 pt-4 border-t-2 border-black flex items-end justify-between text-xs">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-black text-black">
              <Sparkle size={13} weight="fill" className="text-black" />
              <span>Powered by Oasis Medteck · Pharmacy Intelligence Platform</span>
            </div>
            <p className="text-[10px] text-black font-mono font-bold mt-0.5">
              Strict Data Separation · Master Catalog Verified
            </p>
          </div>

          <div className="text-right">
            <div className="w-56 border-b-2 border-black mb-1" />
            <p className="text-[11px] font-black text-black">
              Pharmacist In-Charge Signature
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
