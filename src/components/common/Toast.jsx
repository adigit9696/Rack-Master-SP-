import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';

export default function Toast({ toast, onClose }) {
  return (
    <AnimatePresence>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm pointer-events-auto no-print">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`flex items-start gap-3 p-4 rounded-xl shadow-xl border ${
              toast.type === 'error'
                ? 'bg-rose-950 border-rose-700 text-white'
                : toast.type === 'warning'
                ? 'bg-amber-950 border-amber-700 text-white'
                : 'bg-forest-900 border-emerald-700/60 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <WarningCircle size={20} weight="fill" className="text-rose-400 shrink-0 mt-0.5" />
            ) : toast.type === 'warning' ? (
              <WarningCircle size={20} weight="fill" className="text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle size={20} weight="fill" className="text-emerald-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1 pr-1 min-w-0">
              <h4 className="text-xs font-bold tracking-tight text-white">
                {toast.title || 'Notification'}
              </h4>
              {toast.message && (
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close notification"
              className="text-slate-400 hover:text-white p-1 rounded-md transition-colors shrink-0"
            >
              <X size={15} weight="bold" />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
