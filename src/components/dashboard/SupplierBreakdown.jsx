import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Buildings,
  Receipt,
  Package,
  X,
  CaretDown,
  CaretUp,
} from '@phosphor-icons/react';
import RackEditCell from '../records/RackEditCell.jsx';
import Badge from '../common/Badge.jsx';
import { consolidateSuppliers } from '../../core/parsers/pdfPurchaseParser.js';

export default function SupplierBreakdown({
  suppliers = [],
  onSaveRack,
  storeRacks = [],
}) {
  const [selectedSupplierKey, setSelectedSupplierKey] = useState(null);
  const detailsPanelRef = useRef(null);

  const consolidatedSuppliers = useMemo(() => consolidateSuppliers(suppliers), [suppliers]);

  useEffect(() => {
    if (selectedSupplierKey && detailsPanelRef.current) {
      detailsPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedSupplierKey]);

  if (!consolidatedSuppliers || consolidatedSuppliers.length === 0) return null;

  const activeSupplier = selectedSupplierKey
    ? consolidatedSuppliers.find(
        (s) =>
          s.supplierKey === selectedSupplierKey ||
          s.supplierName === selectedSupplierKey
      )
    : null;

  const handleCardClick = (sup) => {
    const key = sup.supplierKey || sup.supplierName;
    setSelectedSupplierKey((prev) => (prev === key ? null : key));
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
              Daily Suppliers &amp; Deliveries
            </h3>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              {consolidatedSuppliers.length} Distributors
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any distributor card to inspect received medicines and update shelf racks directly.
          </p>
        </div>

        {selectedSupplierKey && (
          <button
            type="button"
            onClick={() => setSelectedSupplierKey(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors w-fit"
          >
            <X size={13} weight="bold" />
            <span>Close Details</span>
          </button>
        )}
      </div>

      {/* Distributor Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {consolidatedSuppliers.map((sup, idx) => {
          const isSelected = selectedSupplierKey === (sup.supplierKey || sup.supplierName);
          const locatedCount = (sup.items || []).filter(
            (it) => it.rackLocation && it.matchStatus !== 'fuzzy'
          ).length;
          const totalCount = (sup.items || []).length;
          const readyPct = totalCount > 0 ? Math.round((locatedCount / totalCount) * 100) : 0;

          return (
            <div
              key={sup.supplierKey || idx}
              onClick={() => handleCardClick(sup)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardClick(sup);
                }
              }}
              className={`p-4 rounded-xl border transition-all cursor-pointer group ${
                isSelected
                  ? 'border-emerald-700 bg-emerald-50/40 shadow-card ring-2 ring-emerald-600/20'
                  : 'border-slate-200 bg-white hover:border-emerald-400 hover:shadow-card'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 border transition-colors ${
                      isSelected
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 group-hover:bg-emerald-700 group-hover:text-white group-hover:border-emerald-700'
                    }`}
                  >
                    <Buildings size={15} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <h4
                      title={sup.supplierName}
                      className={`text-xs font-bold truncate transition-colors ${
                        isSelected
                          ? 'text-emerald-950'
                          : 'text-slate-900 group-hover:text-emerald-900'
                      }`}
                    >
                      {sup.supplierName}
                    </h4>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                      {locatedCount}/{totalCount} located ({readyPct}%)
                    </p>
                  </div>
                </div>

                <div className="text-[11px] shrink-0 font-semibold flex items-center gap-0.5 pt-0.5">
                  {isSelected ? (
                    <span className="text-emerald-800 flex items-center gap-0.5">
                      <span>Open</span>
                      <CaretUp size={12} weight="bold" />
                    </span>
                  ) : (
                    <span className="text-slate-400 group-hover:text-emerald-700 flex items-center gap-0.5">
                      <span>View</span>
                      <CaretDown size={12} weight="bold" />
                    </span>
                  )}
                </div>
              </div>

              {/* Per-supplier rack readiness hairline */}
              <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all ${
                    readyPct === 100 ? 'bg-emerald-600' : readyPct >= 50 ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${readyPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Bills</span>
                  <span className="font-mono font-mono-numbers font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                    <Receipt size={12} className="text-slate-400" />
                    {sup.billCount}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Items</span>
                  <span className="font-mono font-mono-numbers font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                    <Package size={12} className="text-slate-400" />
                    {sup.itemCount}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px]">MRP Total</span>
                  <span className="font-mono font-mono-numbers font-bold text-emerald-800 block mt-0.5">
                    ₹{sup.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Supplier Delivery Details Section */}
      {activeSupplier && (
        <div ref={detailsPanelRef} className="mt-6 pt-5 border-t border-slate-200 animate-fade-in">
          {/* Supplier Header Banner */}
          <div className="p-4 rounded-xl bg-forest-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 border border-forest-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-forest-800 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <Buildings size={20} weight="duotone" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold tracking-tight text-white truncate">
                  {activeSupplier.supplierName}
                </h4>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 font-mono mt-1">
                  <span className="px-2 py-0.5 rounded bg-forest-850 border border-forest-700">
                    Bills: {Array.isArray(activeSupplier.bills) ? activeSupplier.bills.join(', ') : activeSupplier.billCount}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    {activeSupplier.items.length} Medicines Received
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-right shrink-0">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-mono tracking-wider">
                  Total Bill MRP
                </span>
                <span className="text-base font-extrabold text-emerald-400 font-mono font-mono-numbers">
                  ₹{activeSupplier.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSupplierKey(null)}
                className="p-1.5 rounded-lg bg-forest-800 hover:bg-forest-700 text-slate-300 hover:text-white transition-colors"
                title="Close supplier items"
              >
                <X size={16} weight="bold" />
              </button>
            </div>
          </div>

          {/* Supplier Medicines Table */}
          <div className="overflow-x-auto overflow-y-auto max-h-[460px] rounded-xl border border-slate-200 relative scroll-smooth">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr className="bg-slate-100 text-slate-700 font-semibold uppercase font-mono text-[10px] border-b border-slate-300">
                  <th className="py-2.5 px-3 w-20 bg-slate-100">Bill</th>
                  <th className="py-2.5 px-4 min-w-[240px] bg-slate-100">Item Description</th>
                  <th className="py-2.5 px-3 w-28 bg-slate-100">Batch / Exp</th>
                  <th className="py-2.5 px-3 text-center w-16 bg-slate-100">Qty</th>
                  <th className="py-2.5 px-3 text-right w-20 bg-slate-100">MRP</th>
                  <th className="py-2.5 px-3 text-center w-20 bg-slate-100">C.Stock</th>
                  <th className="py-2.5 px-4 w-36 bg-emerald-50 text-emerald-950 font-bold border-x border-emerald-200/70">
                    Rack Location
                  </th>
                  <th className="py-2.5 px-3 text-center w-28 bg-slate-100">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {activeSupplier.items.map((it, idx) => (
                  <tr key={it.id || idx} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-slate-500 font-medium">
                      {it.billNo}
                    </td>

                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900 leading-snug">
                        {it.rawDescription}
                      </div>
                      {it.matchedMasterName && it.matchedMasterName !== it.rawDescription && (
                        <div className="text-[10px] text-slate-500 font-mono truncate">
                          Master: {it.matchedMasterName}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-mono text-slate-600 text-[11px]">
                      {it.batch} {it.expiry ? `(${it.expiry})` : ''}
                    </td>

                    <td className="py-2.5 px-3 text-center font-mono font-mono-numbers font-bold text-emerald-900">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                        {it.quantity}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono font-mono-numbers font-semibold text-slate-800">
                      ₹{it.mrp ? it.mrp.toFixed(2) : '-'}
                    </td>

                    <td className="py-2.5 px-3 text-center font-mono font-mono-numbers font-bold text-slate-700">
                      {it.closingStock && it.closingStock !== '-' ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800">
                          {it.closingStock}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    <td className="py-2 px-4 bg-emerald-50/30 border-x border-emerald-100">
                      <RackEditCell
                        medicineCode={it.matchedMasterCode || `NEW-${it.id}`}
                        currentRack={it.rackLocation}
                        isEditMode={true}
                        storeRacks={storeRacks}
                        onSaveRack={onSaveRack}
                      />
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <Badge status={it.matchStatus} confidence={it.matchConfidence} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
