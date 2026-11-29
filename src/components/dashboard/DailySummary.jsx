import React from 'react';
import {
  Package,
  CheckCircle,
  Warning,
  XCircle,
  Printer,
  ListChecks,
  ArrowRight,
  Tray,
} from '@phosphor-icons/react';

export default function DailySummary({
  summary,
  reportDate,
  onOpenPrint,
  onOpenFilter,
}) {
  if (!summary || summary.totalItems === 0) return null;

  const { totalItems, fuzzyCount, unmatchedCount, locatedCount, readinessPercent } = summary;

  const statCards = [
    {
      label: 'Daily Inward Items',
      count: totalItems,
      sublabel: 'Total packs received',
      icon: Package,
      accentTop: 'border-t-blue-600',
      iconWrap: 'bg-blue-50 text-blue-700 border-blue-200',
      filterKey: 'all',
    },
    {
      label: 'Verified Rack Locations',
      count: locatedCount,
      sublabel: 'Ready for shelf stocking',
      icon: CheckCircle,
      accentTop: 'border-t-emerald-600',
      iconWrap: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      filterKey: 'located',
    },
    {
      label: 'Needs Staff Check',
      count: fuzzyCount,
      sublabel: 'Suggested rack match',
      icon: Warning,
      accentTop: 'border-t-amber-500',
      iconWrap: 'bg-amber-50 text-amber-700 border-amber-200',
      filterKey: 'fuzzy',
    },
    {
      label: 'No Match / New Drugs',
      count: unmatchedCount,
      sublabel: 'Requires shelf code',
      icon: XCircle,
      accentTop: 'border-t-rose-600',
      iconWrap: 'bg-rose-50 text-rose-700 border-rose-200',
      filterKey: 'unmatched',
    },
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
              Daily Operational Summary
            </h3>
            {reportDate && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 font-mono font-mono-numbers text-slate-700 font-semibold border border-slate-200">
                {reportDate}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any metric card below to inspect and filter those items in Medicine Records.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {fuzzyCount > 0 && (
            <button
              type="button"
              onClick={() => onOpenFilter('fuzzy')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition-colors active:scale-[0.98]"
            >
              <ListChecks size={15} weight="bold" />
              <span>Review {fuzzyCount} To-Check</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98]"
          >
            <Printer size={16} weight="bold" />
            <span>Open A4 Print Sheets</span>
          </button>
        </div>
      </div>

      {/* Architectural Hairline-Accented KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenFilter(card.filterKey)}
              className={`text-left p-4 rounded-xl bg-white border border-slate-200 border-t-[3px] ${card.accentTop} hover:border-slate-300 hover:shadow-card transition-all group active:scale-[0.99]`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-600 truncate">
                  {card.label}
                </span>
                <span className={`p-1.5 rounded-lg border shrink-0 ${card.iconWrap}`}>
                  <Icon size={15} weight="fill" />
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl sm:text-[28px] font-extrabold text-slate-900 font-mono font-mono-numbers leading-none">
                  {card.count.toLocaleString()}
                </div>
                <ArrowRight
                  size={14}
                  weight="bold"
                  className="text-slate-300 group-hover:text-emerald-700 transition-colors shrink-0"
                />
              </div>

              <p className="text-[11px] text-slate-500 mt-2 truncate">{card.sublabel}</p>
            </button>
          );
        })}
      </div>

      {/* Physical Shelving Readiness Bar */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Tray size={15} weight="bold" className="text-emerald-700 shrink-0" />
            <span className="font-bold text-slate-800">Physical Shelf Placement Readiness</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600 font-mono text-[11px]">
              {locatedCount} verified / {totalItems} total items
            </span>
          </div>
          <span className="font-mono font-mono-numbers text-sm font-extrabold text-emerald-800">
            {readinessPercent}%
          </span>
        </div>

        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-500 ease-out rounded-full"
            style={{ width: `${readinessPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}
