import React, { useState, useEffect, useCallback } from 'react';
import SplashAnimation from './components/common/SplashAnimation.jsx';
import Sidebar from './components/common/Sidebar.jsx';
import Topbar from './components/common/Topbar.jsx';
import Toast from './components/common/Toast.jsx';

import DailyDropzone from './components/dashboard/DailyDropzone.jsx';
import DailySummary from './components/dashboard/DailySummary.jsx';
import SupplierBreakdown from './components/dashboard/SupplierBreakdown.jsx';

import MedicineTable from './components/records/MedicineTable.jsx';
import A4PrintSheet from './components/print/A4PrintSheet.jsx';
import SettingsView from './components/settings/SettingsView.jsx';

import { getAllMasterMedicines, saveMasterCatalog, addSingleMasterMedicine } from './core/storage/catalogRepository.js';
import { getAllRackAssignments, saveRackAssignment, getStoreRackList } from './core/storage/rackRepository.js';
import { getLatestDailySession, saveDailySession, clearDailySessions, getSetting, saveSetting } from './core/storage/dailyRepository.js';

import { parseMasterExcel } from './core/parsers/excelMasterParser.js';
import { parsePdfSupplyInvoice, consolidateSuppliers } from './core/parsers/pdfPurchaseParser.js';
import { parseCurrentStockExcel } from './core/parsers/excelStockParser.js';
import { reconcileDailyInward } from './core/matching/multiTierMatcher.js';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [masterMedicines, setMasterMedicines] = useState([]);
  const [rackAssignments, setRackAssignments] = useState(new Map());
  const [storeRacks, setStoreRacks] = useState([]);

  // Active Daily Session State
  const [dailySession, setDailySession] = useState(null);
  const [dailyInwardItems, setDailyInwardItems] = useState([]);
  const [dailySuppliers, setDailySuppliers] = useState([]);
  const [dailySummary, setDailySummary] = useState(null);

  // UI States
  const [showUploadSection, setShowUploadSection] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [toast, setToast] = useState(null);

  // Settings
  const [storeProfile, setStoreProfile] = useState({
    name: 'SARITA PHARMACY',
    address: '5/1/1 Madhokunj Katra, Prayagraj - 211002',
    dlNo: 'UP/ALD/2022/10492',
    contact: '+91 94152 14352',
  });
  const [adminPin, setAdminPin] = useState('2002');

  const showToast = useCallback((title, message, type = 'success') => {
    setToast({ title, message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Global Escape (Esc) Key Listener to navigate back or reveal upload (respects open modals)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || document.querySelector('[data-modal-open="true"]')) {
          return;
        }
        setToast(null);
        setSidebarOpen(false);
        if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
        }
        setShowUploadSection(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab]);

  // Initial Data Bootstrap from IndexedDB with Auto-Seed & Legacy Migration
  useEffect(() => {
    async function initStorage() {
      try {
        let [medicines, assignments, racks, session, savedProfile, savedPin] = await Promise.all([
          getAllMasterMedicines(),
          getAllRackAssignments(),
          getStoreRackList(),
          getLatestDailySession(),
          getSetting('store_profile'),
          getSetting('admin_pin', '2002'),
        ]);

        // Auto-seed pre-installed Master Medicine Catalog if empty
        if (!medicines || medicines.length === 0) {
          try {
            const res = await fetch('/sample-data/LOCATION Master-List.xlsx');
            if (res.ok) {
              const buf = await res.arrayBuffer();
              const parsed = await parseMasterExcel(buf);
              if (parsed && parsed.items && parsed.items.length > 0) {
                await saveMasterCatalog(parsed.items, false);
                medicines = await getAllMasterMedicines();
                racks = await getStoreRackList();
              }
            }
          } catch (seedErr) {
            console.warn('Auto-seed master catalog:', seedErr);
          }
        }

        // Migrate any custom saved racks/medicines from localStorage
        try {
          const legacyMaster = localStorage.getItem('sarita_rack_location_master_v1');
          if (legacyMaster) {
            const legacyItems = JSON.parse(legacyMaster);
            if (Array.isArray(legacyItems) && legacyItems.length > 0) {
              const medCodeSet = new Set((medicines || []).map((m) => String(m.code)));
              let migratedCount = 0;
              for (const it of legacyItems) {
                const codeStr = String(it.code || '');
                if (codeStr && it.rack) {
                  await saveRackAssignment(codeStr, it.rack, 'Legacy Migration');
                  migratedCount++;
                }
                if (it.name && !medCodeSet.has(codeStr)) {
                  await addSingleMasterMedicine({
                    code: codeStr,
                    name: it.name,
                    unit: it.unit || 'PCS',
                    company: it.company || '',
                    rack: it.rack || '',
                  });
                  medCodeSet.add(codeStr);
                  migratedCount++;
                }
              }
              if (migratedCount > 0) {
                medicines = await getAllMasterMedicines();
                assignments = await getAllRackAssignments();
                racks = await getStoreRackList();
              }
            }
          }
        } catch (migErr) {
          console.warn('Legacy migration check:', migErr);
        }

        setMasterMedicines(medicines || []);
        setRackAssignments(assignments || new Map());
        setStoreRacks(racks || []);

        if (savedProfile) setStoreProfile(savedProfile);
        if (savedPin) setAdminPin(savedPin);

        if (session) {
          setDailySession(session);
          setDailyInwardItems(session.items || []);
          setDailySuppliers(consolidateSuppliers(session.suppliers || []));
          setDailySummary(session.summary || null);
          setShowUploadSection(false);
        }
      } catch (err) {
        console.error('Storage initialization failed:', err);
      }
    }
    initStorage();
  }, []);

  // Handle Daily Folder Processing
  const handleProcessFolder = async (pdfFile, stockFile) => {
    try {
      setIsProcessing(true);

      const pdfResult = await parsePdfSupplyInvoice(pdfFile);
      const stockResult = await parseCurrentStockExcel(stockFile);

      if (pdfResult.reportDate && stockResult.reportDate && pdfResult.reportDate !== stockResult.reportDate) {
        showToast(
          'Date Mismatch Warning',
          `Invoice date (${pdfResult.reportDate}) differs from Stock statement date (${stockResult.reportDate}). Proceeding with reconciliation.`,
          'warning'
        );
      }

      const reconciliation = reconcileDailyInward(
        pdfResult.items,
        stockResult,
        masterMedicines,
        rackAssignments
      );

      const reconciledMap = new Map(reconciliation.reconciledItems.map((it) => [it.id, it]));
      const updatedSuppliers = pdfResult.suppliers.map((sup) => ({
        ...sup,
        items: sup.items.map((it) => reconciledMap.get(it.id) || it),
      }));

      const sessionData = {
        reportDate: pdfResult.reportDate || stockResult.reportDate,
        totalPurchasedLines: reconciliation.summary.totalItems,
        summary: reconciliation.summary,
        items: reconciliation.reconciledItems,
        suppliers: updatedSuppliers,
        importedAt: new Date().toISOString(),
      };

      await saveDailySession(sessionData);

      setDailySession(sessionData);
      setDailyInwardItems(reconciliation.reconciledItems);
      setDailySuppliers(updatedSuppliers);
      setDailySummary(reconciliation.summary);
      setShowUploadSection(false);

      showToast(
        'Daily Inward Reconciled',
        `Successfully processed ${reconciliation.summary.totalItems} items across ${updatedSuppliers.length} distributors!`,
        'success'
      );
    } catch (err) {
      console.error('Error processing daily folder:', err);
      showToast('Processing Error', err.message || 'Failed to parse daily files.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Staff Rack Assignment Update (Optimized for HDD: incremental in-memory rack list update)
  const handleSaveRack = async (medicineCode, newRack) => {
    try {
      await saveRackAssignment(medicineCode, newRack, 'Dispensary Staff');
      const strCode = String(medicineCode);
      const cleanRack = String(newRack || '').trim().toUpperCase();

      setRackAssignments((prev) => {
        const next = new Map(prev);
        next.set(medicineCode, cleanRack);
        next.set(strCode, cleanRack);
        return next;
      });

      const isMatch = (item) =>
        item.matchedMasterCode === medicineCode ||
        String(item.matchedMasterCode) === strCode ||
        String(item.code) === strCode ||
        item.id === medicineCode ||
        `NEW-${item.id}` === strCode;

      setDailyInwardItems((prev) =>
        prev.map((item) => (isMatch(item) ? { ...item, rackLocation: cleanRack } : item))
      );

      setDailySuppliers((prev) =>
        prev.map((sup) => ({
          ...sup,
          items: sup.items.map((item) => (isMatch(item) ? { ...item, rackLocation: cleanRack } : item)),
        }))
      );

      if (cleanRack) {
        setStoreRacks((prev) => (prev.includes(cleanRack) ? prev : [...prev, cleanRack].sort()));
      }

      showToast('Rack Updated', `Location for code #${medicineCode} saved as ${cleanRack || 'UNASSIGNED'}`);
    } catch (err) {
      console.error('Failed to save rack:', err);
      showToast('Save Error', 'Failed to update rack location.', 'error');
    }
  };

  // Handle Adding New Medicine directly from Medicine Records
  const handleAddMedicine = async (medicineData) => {
    try {
      const record = await addSingleMasterMedicine(medicineData);
      if (medicineData.rack) {
        await saveRackAssignment(record.code, medicineData.rack, 'Staff Manual Entry');
      }

      const [updatedMeds, updatedAssignments] = await Promise.all([
        getAllMasterMedicines(),
        getAllRackAssignments(),
      ]);

      setMasterMedicines(updatedMeds);
      setRackAssignments(updatedAssignments);
      if (record.initialRack) {
        setStoreRacks((prev) =>
          prev.includes(record.initialRack) ? prev : [...prev, record.initialRack].sort()
        );
      }

      showToast('Medicine Added', `${record.name} registered (#${record.code})`);
      return record;
    } catch (err) {
      console.error('Failed to add medicine:', err);
      showToast('Add Error', err.message || 'Failed to add medicine.', 'error');
      throw err;
    }
  };

  // Handle Master Catalog Import
  const handleImportMasterCatalog = async (items) => {
    await saveMasterCatalog(items);
    setMasterMedicines(items);
    const racks = await getStoreRackList();
    setStoreRacks(racks);
    showToast('Catalog Loaded', `${items.length.toLocaleString()} medicines indexed into Master Catalog.`);
  };

  // Handle System Backup Export
  const handleExportBackup = async () => {
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        version: '3.0',
        masterMedicines,
        rackAssignments: Array.from(rackAssignments.entries()),
        dailySession,
        storeProfile,
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Sarita-Pharmacy-Backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup Exported', 'Full system backup downloaded successfully.');
    } catch (err) {
      showToast('Export Error', err.message, 'error');
    }
  };

  // Handle Backup Restore
  const handleRestoreBackup = async (data) => {
    if (data.masterMedicines) {
      await saveMasterCatalog(data.masterMedicines);
      setMasterMedicines(data.masterMedicines);
    }
    if (data.rackAssignments) {
      for (const [code, rack] of data.rackAssignments) {
        await saveRackAssignment(code, rack, 'Backup Restore');
      }
      setRackAssignments(new Map(data.rackAssignments));
    }
    if (data.storeProfile) {
      await saveSetting('store_profile', data.storeProfile);
      setStoreProfile(data.storeProfile);
    }
    const racks = await getStoreRackList();
    setStoreRacks(racks);
    showToast('Backup Restored', 'System restored successfully.');
  };

  // Handle Clear Daily Cache
  const handleClearDailyCache = async () => {
    if (window.confirm('Clear current daily inward data? Master catalog and saved rack coordinates will remain safe.')) {
      await clearDailySessions();
      setDailySession(null);
      setDailyInwardItems([]);
      setDailySuppliers([]);
      setDailySummary(null);
      setShowUploadSection(true);
      showToast('Daily Cache Cleared', 'Inward shipment session cleared.');
    }
  };

  // Toggle Edit Mode
  const handleToggleEditMode = () => {
    if (!isEditMode) {
      setIsEditMode(true);
      showToast('Edit Mode Enabled', 'Click any rack coordinate to modify shelf assignment.');
    } else {
      setIsEditMode(false);
      showToast('Edit Mode Locked', 'Rack modifications are now locked.');
    }
  };

  return (
    <div className="app-shell flex h-screen bg-canvas text-slate-900 overflow-hidden font-sans">
      {/* Opening Splash Screen Animation (Powered by Oasis Medteck) */}
      <SplashAnimation />

      {/* Toast Notification Provider */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Main Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tabId) => {
          setActiveTab(tabId);
          setSidebarOpen(false);
          if (tabId === 'dashboard' && !dailySession) {
            setShowUploadSection(true);
          }
        }}
        masterCount={masterMedicines.length}
        inwardCount={dailyInwardItems.length}
        readinessPercent={dailySummary ? dailySummary.readinessPercent : 0}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main App Workspace */}
      <div className="app-workspace flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <Topbar
          storeProfile={storeProfile}
          reportDate={dailySession ? dailySession.reportDate : null}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenUpload={() => {
            setShowUploadSection(true);
            setActiveTab('dashboard');
          }}
          onRefresh={() => window.location.reload()}
          onNavigateRecords={() => {
            if (activeTab !== 'records') setActiveTab('records');
          }}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />

        {/* Dynamic Viewport Container */}
        <main className="app-main flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth">
          {activeTab === 'dashboard' && (
            <div className="max-w-6xl mx-auto space-y-6">
              {showUploadSection && (
                <DailyDropzone
                  onProcessFolder={handleProcessFolder}
                  isProcessing={isProcessing}
                  activeSessionDate={dailySession ? dailySession.reportDate : null}
                />
              )}

              <DailySummary
                summary={dailySummary}
                reportDate={dailySession ? dailySession.reportDate : null}
                onOpenPrint={() => setActiveTab('print')}
                onOpenFilter={(filterKey) => {
                  setActiveFilter(filterKey);
                  setActiveTab('records');
                }}
              />

              <SupplierBreakdown
                suppliers={dailySuppliers}
                onSaveRack={handleSaveRack}
                isEditMode={true}
                storeRacks={storeRacks}
              />
            </div>
          )}

          {activeTab === 'records' && (
            <div className="max-w-7xl mx-auto">
              <MedicineTable
                masterMedicines={masterMedicines}
                dailyItems={dailyInwardItems}
                rackAssignments={rackAssignments}
                storeRacks={storeRacks}
                onSaveRack={handleSaveRack}
                onAddMedicine={handleAddMedicine}
                isEditMode={isEditMode}
                onToggleEditMode={handleToggleEditMode}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                adminPin={adminPin}
              />
            </div>
          )}

          {activeTab === 'print' && (
            <div className="print-outer-wrap max-w-5xl mx-auto">
              <A4PrintSheet
                reportDate={dailySession ? dailySession.reportDate : null}
                dailyInwardItems={dailyInwardItems}
                rackAssignments={rackAssignments}
                storeProfile={storeProfile}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsView
              masterCount={masterMedicines.length}
              onImportMasterCatalog={handleImportMasterCatalog}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
              onClearDailyCache={handleClearDailyCache}
              storeProfile={storeProfile}
              onSaveStoreProfile={async (p) => {
                await saveSetting('store_profile', p);
                setStoreProfile(p);
                showToast('Settings Saved', 'Pharmacy details and security PIN updated.');
              }}
              adminPin={adminPin}
              onSaveAdminPin={async (pin) => {
                await saveSetting('admin_pin', pin);
                setAdminPin(pin);
              }}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
