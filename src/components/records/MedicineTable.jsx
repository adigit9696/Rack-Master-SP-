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
const NAME_COLLATOR = new Intl.Collator(undefined, { sensitivity: 'base' });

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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery || '');
    }, 150);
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

      const currentRack = rackAssignments.has(code)
        ? rackAssignments.get(code)
        : master.initialRack || '';

      const numCode = parseInt(code, 10);

      return {
        code,
        numCode: Number.isNaN(numCode) ? Number.MAX_SAFE_INTEGER : numCode,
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

  // Include uncataloged daily inward items + orphan rack assignments
  const allDisplayRecords = useMemo(() => {
    const masterCodeSet = new Set(masterMedicines.map((m) => String(m.code)));

    const uncatalogedInwards = dailyItems
      .filter((d) => !d.matchedMasterCode && d.matchStatus === 'unmatched')
      .map((d) => {
        masterCodeSet.add(`NEW-${d.id}`);
        return {
          code: `NEW-${d.id}`,
          numCode: Number.MAX_SAFE_INTEGER,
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

    const orphanRackRecords = [];
    if (rackAssignments && typeof rackAssignments.entries === 'function') {
      for (const [codeKey, rackVal] of rackAssignments.entries()) {
        const strKey = String(codeKey);
        if (!masterCodeSet.has(strKey) && !strKey.startsWith('NEW-')) {
          const numCode = parseInt(strKey, 10);
          orphanRackRecords.push({
            code: strKey,
            numCode: Number.isNaN(numCode) ? Number.MAX_SAFE_INTEGER : numCode,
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

    return combined.map((r) => ({
      ...r,
      searchIndex: `${r.name || ''} ${r.code || ''} ${r.currentRack || ''} ${r.company || ''}`.toUpperCase(),
    }));
  }, [mergedRecords, dailyItems, rackAssignments, masterMedicines]);

  const counts = useMemo(() => {
    let fuzzy = 0;
    let unmatched = 0;
    for (const d of dailyItems) {
      if (d.matchStatus === 'fuzzy') fuzzy++;
      if (d.matchStatus === 'unmatched') unmatched++;
    }
    return {
      all: allDisplayRecords.length,
      inward: dailyItems.length,
      fuzzy,
      unmatched,
    };
  }, [allDisplayRecords.length, dailyItems]);

  // Filtering and sorting
  const filteredRecords = useMemo(() => {
    let list = allDisplayRecords;

    if (activeFilter === 'inward') {
      list = list.filter((r) => r.hasPurchase);
    } else if (activeFilter === 'fuzzy') {
      list = list.filter((r) => r.matchStatus === 'fuzzy');
    } else if (activeFilter === 'unmatched') {
      list = list.filter((r) => r.matchStatus === 'unmatched' || (!r.currentRack && r.hasPurchase));
    } else if (activeFilter === 'located') {
      list = list.filter((r) => !!r.currentRack);
    }

    if (debouncedQuery && debouncedQuery.trim()) {
      const q = debouncedQuery.trim().toUpperCase();
      list = list.filter((r) => r.searchIndex.includes(q));
    }

    if (sortMode === 'rack') {
      list = sortItemsByRack(list, (r) => r.currentRack);
    } else if (sortMode === 'name') {
      list = [...list].sort((a, b) => NAME_COLLATOR.compare(a.name || '', b.name || ''));
    } else {
      list = [...list].sort((a, b) => {
        if (a.numCode !== b.numCode) return a.numCode - b.numCode;
        return NAME_COLLATOR.compare(a.code, b.code);
      });
    }

    return list;
  }, [allDisplayRecords, activeFilter, debouncedQuery, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, currentPage, totalPages]);

  const handleOpenAudit = async (record) => {
    setAuditTarget(record);
    const logs = await getRackAuditHistory(record.code);
    setAuditHistory(logs);
  };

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

  const filterTabs = [
    {
      key: 'all',
      label: `All Master (${counts.all.toLocaleString()})`,
      activeClass: 'bg-forest-900 text-white border-forest-900',
      idleClass: 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200',
    },
    {
      key: 'inward',
      label: `Today's Inward (${counts.inward})`,
      activeClass: 'bg-emerald-700 text-white border-emerald-700',
      idleClass: 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border-emerald-200',
    },
    {
      key: 'fuzzy',
      label: `To Check (${counts.fuzzy})`,
      activeClass: 'bg-amber-600 text-white border-amber-600',
      idleClass: 'bg-amber-50 text-amber-900 hover:bg-amber-100 border-amber-200',
    },
    {
      key: 'unmatched',
      label: `No Match (${counts.unmatched})`,
      activeClass: 'bg-rose-700 text-white border-rose-700',
      idleClass: 'bg-rose-50 text-rose-900 hover:bg-rose-100 border-rose-200',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card flex flex-col overflow-hidden">
      {/* Top Search Bar with Live Suggestion List */}
      <div className="p-4 bg-slate-50 border-b border-slate-200">
        <div className="relative w-full" ref={suggestionBoxRef}>
          <div className="relative">
            <MagnifyingGlass
              size={17}
              weight="bold"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setShowSuggestions(true);
                setCurrentPage(1);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search medicine name, SKU code, company, or shelf rack (A1, BOX 2, PICHE)..."
              className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl bg-white border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 font-medium text-slate-900 placeholder:text-slate-400 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setShowSuggestions(false);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <XCircle size={16} weight="fill" />
              </button>
            )}
          </div>

          {/* Suggestion List */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Quick Matches ({suggestions.length})</span>
                <span className="text-[10px] text-slate-400 font-mono">Click to filter table</span>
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
                    className="p-2.5 hover:bg-emerald-50 cursor-pointer flex items-center justify-between gap-3 transition-colors text-xs group"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 group-hover:text-emerald-950 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono">#{item.code}</span>
                        {item.company && <span className="truncate">· {item.company}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {item.currentRack ? (
                        <span className="px-2 py-0.5 rounded bg-forest-900 text-white font-mono text-[11px] font-bold">
                          {item.currentRack}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono text-[10px] font-semibold">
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
      <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  onFilterChange(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  isActive ? tab.activeClass : tab.idleClass
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onAddMedicine && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-all active:scale-[0.98]"
            >
              <Plus size={14} weight="bold" />
              <span>Add Medicine</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSortMode(sortMode === 'rack' ? 'code' : 'rack')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              sortMode === 'rack'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SortAscending size={15} weight="bold" />
            <span>{sortMode === 'rack' ? 'Sorted: Aisle Rack' : 'Sort by Rack'}</span>
          </button>

          <button
            type="button"
            onClick={handleEditModeClick}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
              isEditMode
                ? 'bg-emerald-700 text-white border-emerald-700 ring-2 ring-emerald-600/20'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border-slate-200'
            }`}
          >
            {isEditMode ? (
              <>
                <LockSimpleOpen size={14} weight="bold" />
                <span>Edit Mode ON</span>
              </>
            ) : (
              <>
                <LockSimple size={14} weight="bold" />
                <span>Edit Rack Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Active Edit Mode Status Strip */}
      {isEditMode && (
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-900">
          <span className="font-semibold">
            Rack Edit Mode Active — Click any Rack Location field, type or pick from suggestions, and press Enter to save.
          </span>
          <button
            type="button"
            onClick={onToggleEditMode}
            className="text-[11px] font-bold underline hover:text-emerald-950 shrink-0"
          >
            Lock Editing
          </button>
        </div>
      )}

      {/* Main Records Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-280px)] min-h-[400px] relative border-b border-slate-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-slate-100">
            <tr className="border-b border-slate-300 text-slate-700 font-semibold uppercase tracking-wider font-mono text-[10.5px]">
              <th className="py-3 px-4 w-20 bg-slate-100">Code</th>
              <th className="py-3 px-4 min-w-[300px] bg-slate-100">Medicine Description</th>
              <th className="py-3 px-4 min-w-[170px] bg-slate-100">Manufacturer / Company</th>
              <th className="py-3 px-4 w-40 bg-slate-100">Rack Location</th>
              <th className="py-3 px-3 text-center w-28 bg-slate-100">Status</th>
              <th className="py-3 px-3 text-center w-14 bg-slate-100">Log</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-14 text-center text-slate-500">
                  <p className="text-sm font-bold text-slate-700">No medicines match your current filter.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try clearing the search box or switching to All Master.
                  </p>
                </td>
              </tr>
            ) : (
              paginatedRecords.map((item) => (
                <tr
                  key={item.code}
                  className={`hover:bg-slate-50 transition-colors ${
                    item.hasPurchase ? 'bg-emerald-50/25 border-l-2 border-l-emerald-600' : ''
                  }`}
                >
                  <td className="py-2.5 px-4 font-mono text-slate-500 font-medium font-mono-numbers">
                    {item.code}
                  </td>

                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900 tracking-tight leading-snug">
                      {item.name}
                    </div>
                    {item.hasPurchase && item.supplierName && (
                      <div className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span className="truncate">
                          {item.supplierName} {item.billNo ? `· Bill ${item.billNo}` : ''}
                        </span>
                        {item.dailyClosingStock && item.dailyClosingStock !== '-' && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[9.5px] font-semibold shrink-0">
                            C.Stock: {item.dailyClosingStock}
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-4 text-slate-600 truncate max-w-[220px]">
                    {item.company || '-'}
                  </td>

                  <td className="py-2 px-4">
                    <RackEditCell
                      medicineCode={item.code}
                      currentRack={item.currentRack}
                      isEditMode={isEditMode}
                      storeRacks={storeRacks}
                      onSaveRack={onSaveRack}
                    />
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    {item.matchStatus ? (
                      <Badge status={item.matchStatus} confidence={item.matchConfidence} />
                    ) : item.currentRack ? (
                      <span className="text-[10px] text-slate-500 font-mono font-medium">Catalog</span>
                    ) : (
                      <span className="text-[10px] text-rose-600 font-mono font-semibold">No Rack</span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleOpenAudit(item)}
                      title="View Rack Audit Trail"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                    >
                      <ClockCounterClockwise size={15} weight="bold" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-3.5 px-4 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 font-mono shrink-0">
        <div>
          Showing {paginatedRecords.length > 0 ? (Math.min(currentPage, totalPages) - 1) * PAGE_SIZE + 1 : 0} to{' '}
          {Math.min(Math.min(currentPage, totalPages) * PAGE_SIZE, filteredRecords.length)} of{' '}
          {filteredRecords.length.toLocaleString()} items
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            aria-label="Previous page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <CaretLeft size={15} weight="bold" />
          </button>
          <span className="px-2 font-bold text-slate-800">
            Page {Math.min(currentPage, totalPages)} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            aria-label="Next page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <CaretRight size={15} weight="bold" />
          </button>
        </div>
      </div>

      {/* Modals */}
      <AddMedicineModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddMedicine={onAddMedicine}
        storeRacks={storeRacks}
      />

      {auditTarget && (
        <AuditHistoryModal
          medicine={auditTarget}
          history={auditHistory}
          onClose={() => setAuditTarget(null)}
        />
      )}

      <PinPromptModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => onToggleEditMode()}
        correctPin={adminPin}
      />
    </div>
  );
}
