import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Package, MapPin, Building, Hash, CheckCircle, WarningCircle } from '@phosphor-icons/react';

const COMMON_UNITS = ['TAB', 'CAP', 'SYP', 'INJ', 'GEL', 'OINT', 'DROPS', 'PCS', 'CREAM', 'POWDER'];

export default function AddMedicineModal({
  isOpen,
  onClose,
  onAddMedicine,
  storeRacks = [],
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [company, setCompany] = useState('');
  const [unit, setUnit] = useState('TAB');
  const [rack, setRack] = useState('');
  const [showRackSuggestions, setShowRackSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameInputRef = useRef(null);
  const rackContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setCode('');
      setCompany('');
      setUnit('TAB');
      setRack('');
      setError('');
      setIsSubmitting(false);
      setShowRackSuggestions(false);
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (rackContainerRef.current && !rackContainerRef.current.contains(e.target)) {
        setShowRackSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const cleanName = name.trim().toUpperCase();
    if (!cleanName) {
      setError('Medicine name is required.');
      nameInputRef.current?.focus();
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await onAddMedicine({
        name: cleanName,
        code: code.trim(),
        company: company.trim().toUpperCase(),
        unit: unit.trim().toUpperCase(),
        rack: rack.trim().toUpperCase(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save medicine.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  // Filter store rack suggestions
  const rackSuggestions = (storeRacks || [])
    .filter((r) => r.toUpperCase().includes((rack || '').toUpperCase()))
    .slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      onKeyDown={handleKeyDown}
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all">
        {/* Modal Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 font-bold">
              <Package size={20} weight="duotone" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight font-heading">
                Add Medicine to Master Catalog
              </h3>
              <p className="text-[11px] text-slate-400">
                Register new SKU with shelf and rack coordinate
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <WarningCircle size={16} weight="fill" className="text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Medicine Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Medicine Description & Packing <span className="text-rose-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. AUGMENTIN 625 DUO TAB 1*10TAB"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 font-bold uppercase shadow-xs transition-all"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Include formulation and pack size for accurate matching (e.g., TAB, 1*10).
            </p>
          </div>

          {/* Code & Unit Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Hash size={13} className="text-slate-400" />
                <span>Medicine Code / SKU</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 font-mono shadow-xs transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Unit of Sale
              </label>
              <div className="flex gap-1.5 flex-wrap">
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 font-bold uppercase shadow-xs"
                >
                  {COMMON_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Manufacturer & Rack Location Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Building size={13} className="text-slate-400" />
                <span>Company / Manufacturer</span>
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. GLAXOSMITHKLINE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 uppercase shadow-xs transition-all"
              />
            </div>

            {/* Rack Location with Autocomplete */}
            <div ref={rackContainerRef} className="relative">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin size={13} className="text-emerald-700" />
                <span>Shelf Rack Location</span>
              </label>
              <input
                type="text"
                value={rack}
                onChange={(e) => {
                  setRack(e.target.value);
                  setShowRackSuggestions(true);
                }}
                onFocus={() => setShowRackSuggestions(true)}
                placeholder="e.g. A18, BOX 2, PICHE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 font-mono font-bold uppercase shadow-xs transition-all"
              />

              {showRackSuggestions && rackSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1 max-h-44 overflow-y-auto">
                  <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono bg-slate-50 border-b border-slate-100">
                    Existing Store Racks
                  </div>
                  {rackSuggestions.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setRack(r);
                        setShowRackSuggestions(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-mono font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98]"
            >
              <Plus size={15} weight="bold" />
              <span>{isSubmitting ? 'Saving Medicine...' : 'Add Medicine'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

