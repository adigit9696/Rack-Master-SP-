import React from 'react';
import {
  SquaresFour,
  Table,
  Printer,
  Gear,
  Pill,
  ShieldCheck,
  Tray,
  X,
} from '@phosphor-icons/react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  masterCount = 0,
  inwardCount = 0,
  readinessPercent = 0,
  isOpen = false,
  onClose,
}) {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: SquaresFour,
      countLabel: inwardCount > 0 ? `${inwardCount}` : null,
      countTitle: 'Today inward items',
    },
    {
      id: 'records',
      label: 'Medicine Records',
      icon: Table,
      countLabel: masterCount > 0 ? masterCount.toLocaleString() : null,
      countTitle: 'Catalog SKUs',
    },
    {
      id: 'print',
      label: 'Print Sheet',
      icon: Printer,
      countLabel: inwardCount > 0 ? `${readinessPercent}%` : null,
      countTitle: 'Shelf readiness',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Gear,
      countLabel: null,
    },
  ];

  const sidebarContent = (
    <aside className="sidebar w-64 bg-forest-900 text-slate-200 flex flex-col shrink-0 h-full border-r border-forest-800 no-print select-none">
      {/* Pharmacy Brand Header */}
      <div className="px-5 py-4 border-b border-forest-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-forest-800 border border-emerald-500/35 flex items-center justify-center shrink-0">
            <Pill size={21} weight="duotone" className="text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white tracking-tight leading-tight font-heading truncate">
              Sarita Pharmacy
            </h2>
            <p className="text-[11px] text-emerald-400 font-semibold tracking-wide">
              Rack Master
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-forest-800 transition-colors"
          >
            <X size={16} weight="bold" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold text-emerald-300/60 uppercase tracking-widest font-mono">
          Operations
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors active:scale-[0.99] ${
                isActive
                  ? 'bg-forest-800 text-white font-semibold border border-emerald-500/30 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-forest-850 border border-transparent'
              }`}
            >
              {/* Active left indicator bar */}
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-400" />
              )}

              <div className="flex items-center gap-3 pl-1">
                <Icon
                  size={18}
                  weight={isActive ? 'fill' : 'regular'}
                  className={isActive ? 'text-emerald-400' : 'text-slate-400'}
                />
                <span className="tracking-tight">{item.label}</span>
              </div>

              {item.countLabel && (
                <span
                  title={item.countTitle}
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md font-mono font-mono-numbers ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-forest-850 text-slate-300 border border-forest-700'
                  }`}
                >
                  {item.countLabel}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Shelving Status Quick Widget */}
      {inwardCount > 0 && (
        <div className="mx-3 mb-3 p-3.5 rounded-xl bg-forest-850 border border-forest-700/80">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Tray size={14} weight="bold" className="text-emerald-400" />
              <span>Shelf Readiness</span>
            </span>
            <span className="font-mono font-mono-numbers text-emerald-400 font-bold">
              {readinessPercent}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-forest-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 ease-out rounded-full"
              style={{ width: `${readinessPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 font-mono mt-1.5">
            {inwardCount} inward lines tracked
          </p>
        </div>
      )}

      {/* Brand Footer: Powered by Oasis Medteck */}
      <div className="px-4 py-3.5 border-t border-forest-800 bg-forest-950">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-forest-800 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <ShieldCheck size={13} weight="fill" className="text-emerald-400" />
          </div>
          <div className="leading-tight min-w-0">
            <p className="text-[11px] font-semibold text-slate-200 truncate">
              Powered by Oasis Medteck
            </p>
            <p className="text-[10px] text-slate-400 font-mono">
              Offline Pharmacy Suite
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-full shrink-0 no-print">{sidebarContent}</div>

      {/* Narrow screen overlay drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
