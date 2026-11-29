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
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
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
        setHighlightedIdx(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = (storeRacks || [])
    .filter((r) => r.toUpperCase().includes((val || '').toUpperCase()))
    .slice(0, 6);

  const handleCommit = (newRack) => {
    const trimmed = (newRack !== undefined ? newRack : val).trim().toUpperCase();
    setVal(trimmed);
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    if (trimmed !== (currentRack || '')) {
      onSaveRack(medicineCode, trimmed);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 1800);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' && showSuggestions && suggestions.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && showSuggestions && suggestions.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && highlightedIdx >= 0 && suggestions[highlightedIdx]) {
        handleCommit(suggestions[highlightedIdx]);
      } else {
        handleCommit();
      }
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setVal(currentRack || '');
      setShowSuggestions(false);
      setHighlightedIdx(-1);
      inputRef.current?.blur();
    }
  };

  if (!isEditMode) {
    return (
      <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-slate-800">
        <span
          className={`px-2.5 py-0.5 rounded-md ${
            currentRack
              ? 'bg-slate-100 text-slate-900 border border-slate-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-sans font-semibold'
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
            setHighlightedIdx(-1);
          }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={handleKeyDown}
          onBlur={() => handleCommit()}
          placeholder="e.g. A18"
          className={`w-full pl-2.5 pr-6 py-1 text-xs font-mono font-bold rounded-lg border transition-colors uppercase ${
            isSaved
              ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/25'
              : 'border-slate-300 focus:border-emerald-700 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20'
          }`}
        />
        {isSaved ? (
          <Check size={14} weight="bold" className="absolute right-2 text-emerald-700" />
        ) : (
          <PencilSimple size={12} className="absolute right-2 text-slate-400 pointer-events-none" />
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute left-0 top-full mt-1 w-36 bg-white rounded-xl shadow-lg border border-slate-200 z-50 py-1 overflow-hidden">
          <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono bg-slate-50 border-b border-slate-100">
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
              className={`w-full text-left px-2.5 py-1.5 text-xs font-mono font-semibold transition-colors ${
                i === highlightedIdx
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              {rack}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
