import React from 'react';
import {
  SquaresFour,
  Table,
  Printer,
  Gear,
  Pill,
  Sparkle,
  Tray,
} from '@phosphor-icons/react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  masterCount = 0,
  inwardCount = 0,
  readinessPercent = 0,
}) {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: SquaresFour,
      badge: inwardCount > 0 ? `${inwardCount} Inward` : null,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      id: 'records',
      label: 'Medicine Records',
      icon: Table,
      badge: masterCount > 0 ? `${masterCount.toLocaleString()}` : null,
      badgeColor: 'bg-slate-100 text-slate-700',
    },
    {
      id: 'print',
      label: 'Print Sheet',
      icon: Printer,
      badge: inwardCount > 0 ? `${readinessPercent}% Ready` : null,
      badgeColor: readinessPercent === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Gear,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-screen border-r border-slate-800 no-print">
      {/* Pharmacy Brand Header */}
      <div className="p-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 p-0.5 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/10">
            <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center">
              <Pill size={22} weight="duotone" className="text-emerald-400" />
            </div>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight leading-tight font-heading">
              Sarita Pharmacy
            </h2>
            <p className="text-xs text-emerald-400 font-semibold tracking-wide">
              Rack Master
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1.5">
        <div className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
          Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={19}
                  weight={isActive ? 'fill' : 'regular'}
                  className={isActive ? 'text-emerald-400' : 'text-slate-400'}
                />
                <span className="tracking-tight">{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono ${
                    isActive ? 'bg-emerald-500 text-slate-950 font-bold' : item.badgeColor
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Shelving Status Quick Widget */}
      {inwardCount > 0 && (
        <div className="p-3 mx-3 mb-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Tray size={14} className="text-emerald-400" />
              <span>Shelf Readiness</span>
            </span>
            <span className="font-mono text-emerald-400 font-bold">{readinessPercent}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 ease-out rounded-full"
              style={{ width: `${readinessPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Brand Footer: Powered by Oasis Medteck */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-emerald-950 border border-emerald-700/60 flex items-center justify-center shrink-0">
            <Sparkle size={12} weight="fill" className="text-emerald-400" />
          </div>
          <div className="leading-tight">
            <p className="text-[11px] font-semibold text-slate-300">
              Powered by Oasis Medteck
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
