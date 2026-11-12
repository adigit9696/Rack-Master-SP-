import React, { useState, useMemo } from 'react';
import {
  Buildings,
  Receipt,
  Package,
  CurrencyInr,
  X,
  CheckCircle,
  Eye,
  CaretDown,
  CaretUp,
} from '@phosphor-icons/react';
import RackEditCell from '../records/RackEditCell.jsx';
import Badge from '../common/Badge.jsx';
import { consolidateSuppliers } from '../../core/parsers/pdfPurchaseParser.js';

export default function SupplierBreakdown({
  suppliers = [],
  onSaveRack,
  isEditMode = true,
  storeRacks = [],
}) {
  const [selectedSupplierKey, setSelectedSupplierKey] = useState(null);

  // Guarantee consolidation: merge multiple entries from the same supplier
  const consolidatedSuppliers = useMemo(() => consolidateSuppliers(suppliers), [suppliers]);

  if (!consolidatedSuppliers || consolidatedSuppliers.length === 0) return null;

  // Find currently selected supplier object
  const activeSupplier = selectedSupplierKey
    ? consolidatedSuppliers.find(
        (s) =>
          s.supplierKey === selectedSupplierKey ||
          s.supplierName === selectedSupplierKey
      )
    : null;

  const handleCardClick = (sup) => {
    const key = sup.supplierKey || sup.supplierName;
    if (selectedSupplierKey === key) {
      setSelectedSupplierKey(null); // toggle off if clicked again
    } else {
      setSelectedSupplierKey(key);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 mb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
            <span>Daily Suppliers & Deliveries</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {consolidatedSuppliers.length} Distributors
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any distributor to view all received medicines and rack locations right here.
          </p>
        </div>

        {selectedSupplierKey && (
          <button
            onClick={() => setSelectedSupplierKey(null)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors w-fit"
          >
            <X size={14} />
            <span>Close Details (Esc)</span>
          </button>
        )}
      </div>

      {/* Distributor Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {consolidatedSuppliers.map((sup, idx) => {
          const isSelected =
            selectedSupplierKey === (sup.supplierKey || sup.supplierName);

          return (
            <div
              key={idx}
              onClick={() => handleCardClick(sup)}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer group ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-sm ring-2 ring-emerald-500/20'
                  : 'border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-emerald-300 hover:shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white'
                    }`}
                  >
                    <Buildings size={16} weight="duotone" />
                  </div>
                  <h4
                    className={`text-xs font-bold truncate transition-colors ${
                      isSelected
                        ? 'text-emerald-900'
                        : 'text-slate-800 group-hover:text-emerald-800'
                    }`}
                  >
                    {sup.supplierName}
                  </h4>
                </div>

                <div className="text-[10px] text-slate-400 shrink-0 font-medium flex items-center gap-0.5">
                  {isSelected ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                      <span>Viewing</span>
                      <CaretUp size={12} weight="bold" />
                    </span>
                  ) : (
                    <span className="text-slate-400 group-hover:text-emerald-700 flex items-center gap-0.5">
                      <span>View</span>
                      <CaretDown size={12} />
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Bills</span>
                  <span className="font-mono font-bold text-slate-700 flex items-center gap-1">
                    <Receipt size={12} className="text-slate-400" />
                    {sup.billCount}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Items</span>
                  <span className="font-mono font-bold text-slate-700 flex items-center gap-1">
                    <Package size={12} className="text-slate-400" />
                    {sup.itemCount}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Amount</span>
                  <span className="font-mono font-bold text-emerald-800">
                    ₹{sup.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Supplier Delivery Details Section (Displayed right on this screen!) */}
      {activeSupplier && (
        <div className="mt-6 pt-5 border-t-2 border-slate-200">
          {/* Supplier Header Banner */}
          <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <Buildings size={22} weight="duotone" />
              </div>
              <div>
                <h4 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                  <span>{activeSupplier.supplierName}</span>
                </h4>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 font-mono mt-0.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700">
                    Bills: {Array.isArray(activeSupplier.bills) ? activeSupplier.bills.join(', ') : activeSupplier.billCount}
                  </span>
                  <span>·</span>
                  <span className="text-emerald-400 font-bold">
                    {activeSupplier.items.length} Medicines Received Today
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-mono tracking-wider">
                  Total Bill MRP
                </span>
                <span className="text-base font-black text-emerald-400 font-mono">
                  ₹{activeSupplier.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
              </div>
              <button
                onClick={() => setSelectedSupplierKey(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                title="Close supplier items (Esc)"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Supplier Medicines Table with Sticky Header & Smooth Scroll */}
          <div className="overflow-x-auto overflow-y-auto max-h-[460px] rounded-xl border border-slate-200 shadow-xs relative scroll-smooth overscroll-contain">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-xs">
                <tr className="bg-slate-100 text-slate-600 font-semibold uppercase font-mono text-[10px] border-b border-slate-300">
                  <th className="py-2.5 px-3 w-16 bg-slate-100">Bill</th>
                  <th className="py-2.5 px-4 min-w-[240px] bg-slate-100">Item Description</th>
                  <th className="py-2.5 px-3 w-28 bg-slate-100">Batch / Exp</th>
                  <th className="py-2.5 px-3 text-center w-16 bg-slate-100">Quantity</th>
                  <th className="py-2.5 px-3 text-right w-20 bg-slate-100">MRP</th>
                  <th className="py-2.5 px-3 text-center w-20 bg-slate-100">Closing Stock</th>
                  <th className="py-2.5 px-4 w-36 bg-emerald-50 text-slate-900 font-bold">
                    Rack Location
                  </th>
                  <th className="py-2.5 px-3 text-center w-24 bg-slate-100">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {activeSupplier.items.map((it, idx) => (
                  <tr key={it.id || idx} className="hover:bg-slate-50/80 transition-colors">
                    {/* Bill */}
                    <td className="py-2.5 px-3 font-mono text-slate-500 font-medium">
                      {it.billNo}
                    </td>

                    {/* Item Description */}
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900 leading-snug">
                        {it.rawDescription}
                      </div>
                      {it.matchedMasterName && it.matchedMasterName !== it.rawDescription && (
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          Master: {it.matchedMasterName}
                        </div>
                      )}
                    </td>

                    {/* Batch / Exp */}
                    <td className="py-2.5 px-3 font-mono text-slate-600 text-[11px]">
                      {it.batch} {it.expiry ? `(${it.expiry})` : ''}
                    </td>

                    {/* Quantity */}
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-800 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200">
                        {it.quantity}
                      </span>
                    </td>

                    {/* MRP */}
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800">
                      ₹{it.mrp ? it.mrp.toFixed(2) : '-'}
                    </td>

                    {/* Closing Stock from CURENT STOCK.XLS */}
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                      {it.closingStock && it.closingStock !== '-' ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800">
                          {it.closingStock}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* Rack Location (Editable & Synced) */}
                    <td className="py-2 px-4 bg-emerald-50/30">
                      <RackEditCell
                        medicineCode={it.matchedMasterCode || `NEW-${it.id}`}
                        currentRack={it.rackLocation}
                        isEditMode={true}
                        storeRacks={storeRacks}
                        onSaveRack={onSaveRack}
                      />
                    </td>

                    {/* Status */}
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
    </div>
  );
}
