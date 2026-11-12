import React, { useState, useEffect, useRef } from 'react';
import { LockKey, X, ShieldCheck } from '@phosphor-icons/react';

export default function PinPromptModal({
  isOpen,
  onClose,
  onSuccess,
  correctPin = '2002',
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
      setIsShaking(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (pin === correctPin) {
      setError('');
      onSuccess();
      onClose();
    } else {
      setError('Incorrect security PIN. Please try again.');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setPin('');
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      onKeyDown={handleKeyDown}
    >
      <div
        className={`bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all ${
          isShaking ? 'animate-shake' : ''
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 font-bold">
              <LockKey size={20} weight="duotone" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-heading">
                Security PIN Required
              </h3>
              <p className="text-[11px] text-slate-500">
                Authorized Rack Edit Access
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Content & Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Enter the 4-digit administrator PIN to enable shelf and rack modification mode.
          </p>

          <div>
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                setPin(val);
                if (error) setError('');
              }}
              placeholder="••••"
              className="w-full text-center tracking-[0.75em] text-2xl font-mono py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 transition-all placeholder:tracking-normal placeholder:text-slate-300"
            />
            {error && (
              <p className="text-[11px] font-semibold text-rose-600 mt-2 text-center animate-fade-in">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pin.length < 4}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-xs font-bold text-white shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <ShieldCheck size={16} weight="bold" />
              <span>Unlock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
