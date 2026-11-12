import React from 'react';
import { Calendar, MagnifyingGlass, FolderOpen, ArrowClockwise, Sparkle } from '@phosphor-icons/react';

export default function Topbar({
  reportDate,
  searchQuery,
  onSearchChange,
  onOpenUpload,
  onRefresh,
  activeSession,
  onNavigateRecords,
}) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 no-print">
      {/* Store & Date Identity */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight leading-none font-heading flex items-center gap-2">
            <span>SARITA PHARMACY</span>
            <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              Retail Operations
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            5/1/1 Madhokunj Katra, Prayagraj - 211002
          </p>
        </div>

        {reportDate && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-xs font-mono text-slate-700">
            <Calendar size={14} className="text-emerald-700" />
            <span className="font-semibold text-slate-800">{reportDate}</span>
          </div>
        )}
      </div>

      {/* Global Quick Search & Actions */}
      <div className="flex items-center gap-3">
        <div className="relative w-64 md:w-80">
          <MagnifyingGlass
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (onNavigateRecords) onNavigateRecords();
            }}
            placeholder="Search medicine, rack (A1, BOX 2)..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all text-slate-800 placeholder:text-slate-400"
          />
        </div>

        <button
          onClick={onOpenUpload}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-[0.98]"
        >
          <FolderOpen size={16} weight="bold" />
          <span className="hidden md:inline">Upload Daily Folder</span>
        </button>

        {onRefresh && (
          <button
            onClick={onRefresh}
            title="Refresh Catalog and Data"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-all"
          >
            <ArrowClockwise size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
