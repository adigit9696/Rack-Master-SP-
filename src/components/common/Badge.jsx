import React from 'react';
import { CheckCircle, Warning, XCircle, SealCheck } from '@phosphor-icons/react';

export default function Badge({ status, label, confidence }) {
  switch (status) {
    case 'matched':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle size={13} weight="fill" className="text-emerald-600 shrink-0" />
          <span>{label || 'MATCHED'}</span>
        </span>
      );
    case 'fuzzy':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 whitespace-nowrap">
          <Warning size={13} weight="fill" className="text-amber-600 shrink-0" />
          <span>{label || `CHECK (${confidence ? Math.round(confidence * 100) + '%' : 'FUZZY'})`}</span>
        </span>
      );
    case 'unmatched':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap">
          <XCircle size={13} weight="fill" className="text-rose-600 shrink-0" />
          <span>{label || 'NO MATCH'}</span>
        </span>
      );
    case 'resolved':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200 whitespace-nowrap">
          <SealCheck size={13} weight="fill" className="text-teal-600 shrink-0" />
          <span>{label || 'CONFIRMED'}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
          <span>{label || status}</span>
        </span>
      );
  }
}
