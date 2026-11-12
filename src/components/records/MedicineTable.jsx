import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MagnifyingGlass,
  SortAscending,
  LockSimple,
  LockSimpleOpen,
  ClockCounterClockwise,
  XCircle,
  CaretLeft,
  CaretRight,
  Plus,
} from '@phosphor-icons/react';
import RackEditCell from './RackEditCell.jsx';
import Badge from '../common/Badge.jsx';
import AuditHistoryModal from './AuditHistoryModal.jsx';
import PinPromptModal from './PinPromptModal.jsx';
import AddMedicineModal from './AddMedicineModal.jsx';
import { sortItemsByRack } from '../../core/matching/rackSorter.js';
import { getRackAuditHistory } from '../../core/storage/rackRepository.js';

const PAGE_SIZE = 50;

export default function MedicineTable({
  masterMedicines = [],
  dailyItems = [],
  rackAssignments = new Map(),
  storeRacks = [],
  onSaveRack,
  onAddMedicine,
  isEditMode,
  onToggleEditMode,
  searchQuery,
  onSearchChange,
  activeFilter = 'all',
  onFilterChange,
  adminPin = '2002',
}) {
  const [sortMode, setSortMode] = useState('code'); // 'code' | 'rack' | 'name'
  const [currentPage, setCurrentPage] = useState(1);
  const [auditTarget, setAuditTarget] = useState(null);
  const [auditHistory, setAuditHistory] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery || '');
  const suggestionBoxRef = useRef(null);

  // Debounce search query (160ms) to ensure 60fps responsiveness on low-spec hardware
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery || '');
    }, 160);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleEditModeClick = () => {
    if (isEditMode) {
      onToggleEditMode();
    } else {
      setShowPinModal(true);
    }
  };

  // Merge daily items and master medicines
  const mergedRecords = useMemo(() => {
    const dailyByCode = new Map();
    const dailyByName = new Map();

    for (const d of dailyItems) {
      if (d.matchedMasterCode) {
        dailyByCode.set(String(d.matchedMasterCode), d);
      }
      if (d.matchedMasterName) {
        dailyByName.set(d.matchedMasterName.toUpperCase(), d);
      }
    }

    return masterMedicines.map((master) => {
      const code = String(master.code);
      const nameUpper = (master.name || '').toUpperCase();
      const dailyMatch = dailyByCode.get(code) || dailyByName.get(nameUpper);

      // Persistent staff-edited rack takes priority over master initial rack
      const currentRack = rackAssignments.has(code)
        ? rackAssignments.get(code)
        : master.initialRack || '';

      return {
        code,
        name: master.name,
        unit: master.unit,
        company: master.company,
        initialRack: master.initialRack,
        currentRack,
        hasPurchase: !!dailyMatch,
        dailyInwardQty: dailyMatch ? dailyMatch.quantity : null,
        dailyMrp: dailyMatch ? dailyMatch.mrp : null,
        dailyClosingStock: dailyMatch ? dailyMatch.closingStock : '-',
        matchStatus: dailyMatch ? dailyMatch.matchStatus : null,
        matchConfidence: dailyMatch ? dailyMatch.matchConfidence : null,
        billNo: dailyMatch ? dailyMatch.billNo : null,
        supplierName: dailyMatch ? dailyMatch.supplierName : null,
      };
    });
  }, [masterMedicines, dailyItems, rackAssignments]);

  // Include uncataloged daily inward items + any custom / orphan rack assignments
  const allDisplayRecords = useMemo(() => {
    const masterCodeSet = new Set(masterMedicines.map((m) => String(m.code)));

    // 1. Uncataloged daily inwards
    const uncatalogedInwards = dailyItems
      .filter((d) => !d.matchedMasterCode && d.matchStatus === 'unmatched')
      .map((d) => {
        masterCodeSet.add(`NEW-${d.id}`);
        return {
          code: `NEW-${d.id}`,
          name: d.rawDescription,
          unit: 'PCS',
          company: d.supplierName || 'New Supplier',
          initialRack: '',
          currentRack: rackAssignments.get(`NEW-${d.id}`) || d.rackLocation || '',
          hasPurchase: true,
          dailyInwardQty: d.quantity,
          dailyMrp: d.mrp,
          dailyClosingStock: d.closingStock || '-',
          matchStatus: 'unmatched',
          matchConfidence: 0,
          billNo: d.billNo,
          supplierName: d.supplierName,
          isNewUncataloged: true,
        };
      });

    // 2. Any orphan rack assignments from persistent storage not in masterMedicines
    const orphanRackRecords = [];
    if (rackAssignments && typeof rackAssignments.entries === 'function') {
      for (const [codeKey, rackVal] of rackAssignments.entries()) {
        const strKey = String(codeKey);
        if (!masterCodeSet.has(strKey) && !strKey.startsWith('NEW-')) {
          orphanRackRecords.push({
            code: strKey,
            name: `MEDICINE #${strKey}`,
            unit: 'PCS',
            company: 'Custom Record',
            initialRack: '',
            currentRack: rackVal || '',
            hasPurchase: false,
            dailyInwardQty: null,
            dailyMrp: null,
            dailyClosingStock: '-',
            matchStatus: null,
            matchConfidence: null,
            billNo: null,
            supplierName: null,
            isCustomOrphan: true,
          });
        }
      }
    }

    const combined = [...mergedRecords, ...uncatalogedInwards, ...orphanRackRecords];

    // Pre-compute unified uppercase search token on each item to eliminate repeated string conversions
    return combined.map((r) => ({
      ...r,
      searchIndex: `${r.name || ''} ${r.code || ''} ${r.currentRack || ''} ${r.company || ''}`.toUpperCase(),
    }));
  }, [mergedRecords, dailyItems, rackAssignments, masterMedicines]);

  // Filtering with pre-indexed tokens and debounced search
  const filteredRecords = useMemo(() => {
    let list = allDisplayRecords;

    // Filter Tabs
    if (activeFilter === 'inward') {
      list = list.filter((r) => r.hasPurchase);
    } else if (activeFilter === 'fuzzy') {
      list = list.filter((r) => r.matchStatus === 'fuzzy');
    } else if (activeFilter === 'unmatched') {
      list = list.filter((r) => r.matchStatus === 'unmatched' || (!r.currentRack && r.hasPurchase));
    } else if (activeFilter === 'located') {
      list = list.filter((r) => !!r.currentRack);
    }

    // Debounced search query filter (fast single substring check)
    if (debouncedQuery && debouncedQuery.trim()) {
      const q = debouncedQuery.trim().toUpperCase();
      list = list.filter((r) => r.searchIndex.includes(q));
    }

    // Sorting
    if (sortMode === 'rack') {
      list = sortItemsByRack(list, (r) => r.currentRack);
    } else if (sortMode === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      // Code sort
      list = [...list].sort((a, b) => {
        const numA = parseInt(a.code, 10);
        const numB = parseInt(b.code, 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return a.code.localeCompare(b.code);
      });
    }

    return list;
  }, [allDisplayRecords, activeFilter, debouncedQuery, sortMode]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, currentPage]);

  const handleOpenAudit = async (record) => {
    setAuditTarget(record);
    const logs = await getRackAuditHistory(record.code);
    setAuditHistory(logs);
  };

  // Fast suggestions lookup with early exit (max 6 matches)
  const suggestions = useMemo(() => {
    if (!searchQuery || !searchQuery.trim()) return [];
    const q = searchQuery.trim().toUpperCase();
    const result = [];
    for (let i = 0; i < allDisplayRecords.length; i++) {
      const r = allDisplayRecords[i];
      if (r.searchIndex.includes(q)) {
        result.push(r);
        if (result.length >= 6) break;
      }
    }
    return result;
  }, [allDisplayRecords, searchQuery]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (suggestionBoxRef.current && !suggestionBoxRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col overflow-hidden">
      {/* Top Search Bar with Live Suggestion List */}
      <div className="p-4 bg-slate-50/80 border-b border-slate-200/80">
        <div className="relative w-full" ref={suggestionBoxRef}>
          <div className="relative">
            <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setShowSuggestions(true);
                setCurrentPage(1);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search medicine name, code, company or rack (A1, BOX 2)..."
              className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl bg-white border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-medium text-slate-900 placeholder:text-slate-400 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setShowSuggestions(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <XCircle size={16} weight="fill" />
              </button>
            )}
          </div>

          {/* Suggestion List (Appears as soon as name is typed) */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              <div className="p-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Matches ({suggestions.length})</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Click item to filter</span>
              </div>
              <div className="divide-y divide-slate-100">
                {suggestions.map((item) => (
                  <div
                    key={item.code}
                    onClick={() => {
                      onSearchChange(item.name);
                      setShowSuggestions(false);
                      setCurrentPage(1);
                    }}
                    className="p-2.5 hover:bg-emerald-50/70 cursor-pointer flex items-center justify-between gap-3 transition-colors text-xs group"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 group-hover:text-emerald-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-slate-500">#{item.code}</span>
                        {item.company && <span className="truncate">· {item.company}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {item.currentRack ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold">
                          {item.currentRack}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200 font-mono text-[10px]">
                          No Rack
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Table Toolbar */}
      <div className="p-4 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scroll-smooth">
          <button
            onClick={() => {
              onFilterChange('all');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Master ({allDisplayRecords.length.toLocaleString()})
          </button>

          <button
            onClick={() => {
              onFilterChange('inward');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeFilter === 'inward'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Today's Inward ({dailyItems.length})
          </button>

          <button
            onClick={() => {
              onFilterChange('fuzzy');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeFilter === 'fuzzy'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            To Check ({dailyItems.filter((d) => d.matchStatus === 'fuzzy').length})
          </button>

          <button
            onClick={() => {
              onFilterChange('unmatched');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeFilter === 'unmatched'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            No Match ({dailyItems.filter((d) => d.matchStatus === 'unmatched').length})
          </button>
        </div>

        {/* Toolbar Controls: Add Medicine, Sort, & Edit Mode */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {/* Add Medicine Button */}
          {onAddMedicine && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all active:scale-[0.98]"
            >
              <Plus size={15} weight="bold" />
              <span>Add Medicine</span>
            </button>
          )}

          {/* Natural Rack Sequence Sort Toggle */}
          <button
            onClick={() => setSortMode(sortMode === 'rack' ? 'code' : 'rack')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              sortMode === 'rack'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <SortAscending size={15} weight="bold" />
            <span>{sortMode === 'rack' ? 'Aisle Rack Order' : 'Sort by Rack'}</span>
          </button>

          {/* Edit Mode Toggle Switch with PIN Protection */}
          <button
            onClick={handleEditModeClick}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
              isEditMode
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-500/20'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            {isEditMode ? (
              <>
                <LockSimpleOpen size={15} weight="bold" />
                <span>Edit Mode ON</span>
              </>
            ) : (
              <>
                <LockSimple size={15} weight="bold" />
                <span>Edit Rack Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Records Table with Sticky Headers & Viewport Max Height */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-270px)] min-h-[420px] relative scroll-smooth overscroll-contain border-b border-slate-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-slate-100 shadow-xs">
            <tr className="border-b border-slate-300 text-slate-700 font-semibold uppercase tracking-wider font-mono text-[10.5px]">
              <th className="py-3 px-4 w-16 bg-slate-100">Code</th>
              <th className="py-3 px-4 min-w-[320px] bg-slate-100">Medicine Description</th>
              <th className="py-3 px-4 min-w-[180px] bg-slate-100">Manufacturer / Company</th>
              <th className="py-3 px-4 w-40 bg-slate-100">Rack Location</th>
              <th className="py-3 px-3 text-center w-24 bg-slate-100">Status</th>
              <th className="py-3 px-3 text-center w-14 bg-slate-100">Log</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <p className="text-sm font-semibold">No medicines match your filter or search.</p>
                  <p className="text-xs mt-1">Try clearing your search query or switching tabs.</p>
                </td>
              </tr>
            ) : (
              paginatedRecords.map((item) => (
                <tr
                  key={item.code}
                  className={`hover:bg-slate-50/80 transition-colors ${
                    item.hasPurchase ? 'bg-emerald-50/20' : ''
                  }`}
                >
                  {/* Code */}
                  <td className="py-3 px-4 font-mono text-slate-500 font-medium font-mono-numbers">
                    {item.code}
                  </td>

                  {/* Medicine Name */}
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900 tracking-tight leading-snug">
                      {item.name}
                    </div>
                    {item.hasPurchase && item.supplierName && (
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span className="truncate">Supplier: {item.supplierName} {item.billNo ? `(Bill: ${item.billNo})` : ''}</span>
                        {item.dailyClosingStock && item.dailyClosingStock !== '-' && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[9.5px] font-semibold shrink-0">
                            C.Stock: {item.dailyClosingStock}
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Company */}
                  <td className="py-3 px-4 text-slate-600 truncate max-w-[220px]">
                    {item.company || '-'}
                  </td>

                  {/* Rack Location (Inline Editable in Edit Mode) */}
                  <td className="py-2.5 px-4">
                    <RackEditCell
                      medicineCode={item.code}
                      currentRack={item.currentRack}
                      isEditMode={isEditMode}
                      storeRacks={storeRacks}
                      onSaveRack={onSaveRack}
                    />
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-3 text-center">
                    {item.matchStatus ? (
                      <Badge
                        status={item.matchStatus}
                        confidence={item.matchConfidence}
                      />
                    ) : item.currentRack ? (
                      <span className="text-[10px] text-slate-400 font-mono">Catalog</span>
                    ) : (
                      <span className="text-[10px] text-rose-500 font-mono">No Rack</span>
                    )}
                  </td>

                  {/* Audit History Trigger */}
                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={() => handleOpenAudit(item)}
                      title="View Rack Audit Trail"
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <ClockCounterClockwise size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500 font-mono shrink-0">
        <div>
          Showing {paginatedRecords.length > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of{' '}
          {filteredRecords.length.toLocaleString()} items
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <CaretLeft size={16} />
          </button>
          <span className="px-2 font-bold text-slate-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <CaretRight size={16} />
          </button>
        </div>
      </div>

      {/* Add Medicine Modal */}
      <AddMedicineModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddMedicine={onAddMedicine}
        storeRacks={storeRacks}
      />

      {/* Audit History Modal */}
      {auditTarget && (
        <AuditHistoryModal
          medicine={auditTarget}
          history={auditHistory}
          onClose={() => setAuditTarget(null)}
        />
      )}

      {/* 4-Digit Security PIN Modal */}
      <PinPromptModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => onToggleEditMode()}
        correctPin={adminPin}
      />
    </div>
  );
}
