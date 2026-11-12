import React from 'react';
import { CheckCircle, Warning, XCircle, Sparkle } from '@phosphor-icons/react';

export default function Badge({ status, label, confidence }) {
  switch (status) {
    case 'matched':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle size={13} weight="fill" className="text-emerald-600" />
          <span>{label || 'MATCHED'}</span>
        </span>
      );
    case 'fuzzy':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
          <Warning size={13} weight="fill" className="text-amber-600" />
          <span>{label || `CHECK (${confidence ? Math.round(confidence * 100) + '%' : 'FUZZY'})`}</span>
        </span>
      );
    case 'unmatched':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200">
          <XCircle size={13} weight="fill" className="text-rose-600" />
          <span>{label || 'NO MATCH'}</span>
        </span>
      );
    case 'resolved':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200">
          <Sparkle size={13} weight="fill" className="text-teal-600" />
          <span>{label || '✓ CONFIRMED'}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          <span>{label || status}</span>
        </span>
      );
  }
}
