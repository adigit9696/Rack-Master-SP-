import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, WarningCircle, Info, X } from '@phosphor-icons/react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  const isWarning = toast.type === 'warning';

  return (
    <AnimatePresence>
      <div className="fixed bottom-6 right-6 z-50 max-w-sm pointer-events-auto">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 15, scale: 0.95 }}
          className={`flex items-start gap-3 p-4 rounded-xl shadow-xl border ${
            isError
              ? 'bg-rose-900/95 border-rose-700 text-white'
              : isWarning
              ? 'bg-amber-900/95 border-amber-700 text-white'
              : 'bg-slate-900/95 border-slate-700 text-white'
          }`}
        >
          {isError ? (
            <WarningCircle size={22} weight="fill" className="text-rose-400 shrink-0 mt-0.5" />
          ) : isWarning ? (
            <WarningCircle size={22} weight="fill" className="text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle size={22} weight="fill" className="text-emerald-400 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 pr-2">
            <h4 className="text-sm font-semibold tracking-tight">{toast.title || 'Notification'}</h4>
            {toast.message && (
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
            )}
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          >
            <X size={16} />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
