import React, { useState, useRef, useEffect } from 'react';
import { Check, PencilSimple } from '@phosphor-icons/react';

export default function RackEditCell({
  medicineCode,
  currentRack,
  isEditMode,
  storeRacks = [],
  onSaveRack,
}) {
  const [val, setVal] = useState(currentRack || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    setVal(currentRack || '');
  }, [currentRack]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCommit = (newRack) => {
    const trimmed = (newRack !== undefined ? newRack : val).trim().toUpperCase();
    setVal(trimmed);
    setShowSuggestions(false);
    if (trimmed !== (currentRack || '')) {
      onSaveRack(medicineCode, trimmed);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleCommit();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setVal(currentRack || '');
      setShowSuggestions(false);
      inputRef.current?.blur();
    }
  };

  // Filter autocomplete suggestions based on what's typed
  const suggestions = (storeRacks || [])
    .filter((r) => r.toUpperCase().includes((val || '').toUpperCase()))
    .slice(0, 6);

  if (!isEditMode) {
    return (
      <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-slate-800">
        <span
          className={`px-2 py-0.5 rounded-md ${
            currentRack
              ? 'bg-slate-100 text-slate-900 border border-slate-200'
              : 'bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-sans font-semibold'
          }`}
        >
          {currentRack || 'UNASSIGNED'}
        </span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block w-28">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={val}
          onChange={(e) => {
            setVal(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={handleKeyDown}
          onBlur={() => handleCommit()}
          placeholder="e.g. A18"
          className={`w-full px-2 py-1 text-xs font-mono font-bold rounded-lg border transition-all uppercase ${
            isSaved
              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
              : 'border-slate-300 focus:border-emerald-500 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20'
          }`}
        />
        {isSaved ? (
          <Check size={14} weight="bold" className="absolute right-2 text-emerald-600" />
        ) : (
          <PencilSimple size={12} className="absolute right-2 text-slate-400 pointer-events-none" />
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute left-0 top-full mt-1 w-36 bg-white rounded-lg shadow-xl border border-slate-200 z-50 py-1 overflow-hidden">
          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono bg-slate-50 border-b border-slate-100">
            Store Racks
          </div>
          {suggestions.map((rack, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleCommit(rack);
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
            >
              {rack}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
