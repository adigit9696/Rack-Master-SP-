import React, { useEffect, useRef } from 'react';
import { CalendarBlank, MagnifyingGlass, FolderOpen, ArrowClockwise, List } from '@phosphor-icons/react';

export default function Topbar({
  storeProfile,
  reportDate,
  searchQuery,
  onSearchChange,
  onOpenUpload,
  onRefresh,
  onNavigateRecords,
  onToggleSidebar,
}) {
  const searchInputRef = useRef(null);

  // Keyboard shortcut: '/' or Ctrl+K focuses quick search
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const storeName = storeProfile?.name || 'SARITA PHARMACY';
  const storeAddress = storeProfile?.address || '5/1/1 Madhokunj Katra, Prayagraj - 211002';

  return (
    <header className="app-topbar topbar h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-3 shrink-0 no-print">
      {/* Left: Mobile Menu + Store & Date Identity */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors shrink-0"
          >
            <List size={18} weight="bold" />
          </button>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight leading-none font-heading truncate">
              {storeName}
            </h1>
            <span className="hidden sm:inline-block text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
              Dispensary Desk
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate hidden sm:block">
            {storeAddress}
          </p>
        </div>

        {reportDate && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono font-mono-numbers text-slate-700 shrink-0">
            <CalendarBlank size={14} weight="bold" className="text-emerald-700" />
            <span className="font-semibold text-slate-800">{reportDate}</span>
          </div>
        )}
      </div>

      {/* Right: Global Quick Search & Primary Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative w-48 sm:w-64 md:w-80">
          <MagnifyingGlass
            size={15}
            weight="bold"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (onNavigateRecords) onNavigateRecords();
            }}
            placeholder="Search medicine, rack (A1, BOX 2)..."
            className="w-full pl-9 pr-11 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors text-slate-900 placeholder:text-slate-400"
          />
          <kbd className="hidden md:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-400 bg-white border border-slate-200 rounded">
            /
          </kbd>
        </div>

        <button
          type="button"
          onClick={onOpenUpload}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] whitespace-nowrap"
        >
          <FolderOpen size={16} weight="bold" />
          <span className="hidden md:inline">Upload Daily Folder</span>
        </button>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            title="Reload Application"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors active:scale-[0.98]"
          >
            <ArrowClockwise size={16} weight="bold" />
          </button>
        )}
      </div>
    </header>
  );
}
