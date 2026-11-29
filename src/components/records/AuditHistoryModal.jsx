import React, { useEffect } from 'react';
import { X, ClockCounterClockwise, ArrowRight } from '@phosphor-icons/react';

export default function AuditHistoryModal({ medicine, history, onClose }) {
  useEffect(() => {
    if (!medicine) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [medicine, onClose]);

  if (!medicine) return null;

  return (
    <div
      data-modal-open="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 bg-forest-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-forest-800 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
              <ClockCounterClockwise size={19} weight="duotone" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold tracking-tight font-heading">
                Rack Audit History
              </h3>
              <p className="text-[11px] text-slate-300 font-mono truncate max-w-xs">
                Code {medicine.code} · {medicine.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-forest-800 transition-colors shrink-0"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Audit Log Timeline */}
        <div className="p-5 max-h-80 overflow-y-auto space-y-2.5">
          {!history || history.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              No changes recorded yet. Initial catalog shelf rack:
              <span className="inline-block font-mono font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md mt-2">
                {medicine.initialRack || medicine.rackLocation || 'Unassigned'}
              </span>
            </div>
          ) : (
            history.map((log, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono font-bold text-slate-800">
                    <span className="text-slate-500">{log.previousRack || 'None'}</span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {log.newRack || 'Cleared'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Updated by {log.updatedBy || 'Staff'}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-500 font-mono shrink-0">
                  {new Date(log.updatedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
