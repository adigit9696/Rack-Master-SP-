import React from 'react';
import { X, ClockCounterClockwise, ArrowRight } from '@phosphor-icons/react';

export default function AuditHistoryModal({ medicine, history, onClose }) {
  if (!medicine) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ClockCounterClockwise size={20} className="text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold tracking-tight font-heading">
                Rack Audit History
              </h3>
              <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs">
                Code {medicine.code} · {medicine.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Audit Log Timeline */}
        <div className="p-5 max-h-80 overflow-y-auto space-y-3">
          {(!history || history.length === 0) ? (
            <div className="text-center py-6 text-slate-400 text-xs">
              No previous changes recorded. Currently at initial catalog rack:
              <span className="font-mono font-bold text-slate-700 block mt-1">
                {medicine.initialRack || medicine.rackLocation || 'Unassigned'}
              </span>
            </div>
          ) : (
            history.map((log, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono font-bold text-slate-800">
                    <span className="text-slate-500">{log.previousRack || 'None'}</span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {log.newRack || 'Cleared'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Updated by {log.updatedBy || 'Staff'}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-400 font-mono">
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

        {/* Modal Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
