import React from 'react';
import {
  Package,
  CheckCircle,
  Warning,
  XCircle,
  Printer,
  ListChecks,
  Sparkle,
} from '@phosphor-icons/react';

export default function DailySummary({
  summary,
  reportDate,
  onOpenPrint,
  onOpenFilter,
}) {
  if (!summary || summary.totalItems === 0) return null;

  const { totalItems, matchedCount, fuzzyCount, unmatchedCount, locatedCount, readinessPercent } = summary;

  const statCards = [
    {
      label: 'Daily Inward Items',
      count: totalItems,
      sublabel: 'Packs delivered today',
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      filterKey: 'all',
    },
    {
      label: 'Verified Rack Locations',
      count: locatedCount,
      sublabel: 'Ready for shelf stocking',
      icon: CheckCircle,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      filterKey: 'located',
    },
    {
      label: 'Needs Staff Check',
      count: fuzzyCount,
      sublabel: 'Suggested rack match',
      icon: Warning,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      filterKey: 'fuzzy',
    },
    {
      label: 'No Match / New Drugs',
      count: unmatchedCount,
      sublabel: 'Requires shelf code',
      icon: XCircle,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
      filterKey: 'unmatched',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
              Daily Operational Summary
            </h3>
            {reportDate && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-mono text-slate-700 font-semibold border border-slate-200">
                {reportDate}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time reconciliation status of today's inward shipment against the master catalog.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5">
          {fuzzyCount > 0 && (
            <button
              onClick={() => onOpenFilter('fuzzy')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold transition-all active:scale-[0.98]"
            >
              <ListChecks size={15} weight="bold" />
              <span>Review {fuzzyCount} To-Check</span>
            </button>
          )}

          <button
            onClick={onOpenPrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
          >
            <Printer size={16} weight="bold" />
            <span>Generate A4 Print Sheet</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={() => onOpenFilter(card.filterKey)}
              className={`p-4 rounded-xl border ${card.borderColor} ${card.bgColor} cursor-pointer hover:shadow-sm transition-all`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600 truncate">{card.label}</span>
                <Icon size={20} weight="fill" className={card.color} />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono font-mono-numbers">
                {card.count.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">{card.sublabel}</p>
            </div>
          );
        })}
      </div>

      {/* Physical Shelving Readiness Bar */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-2">
            <Sparkle size={15} weight="fill" className="text-emerald-700" />
            <span className="font-bold text-slate-800">Physical Shelf Placement Readiness</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">
              {locatedCount} of {totalItems} items assigned to verified shelf racks
            </span>
          </div>
          <span className="font-mono text-sm font-extrabold text-emerald-800">
            {readinessPercent}%
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-700 ease-out rounded-full shadow-xs"
            style={{ width: `${readinessPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
