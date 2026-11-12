import React, { useRef, useState } from 'react';
import {
  FileXls,
  UploadSimple,
  DownloadSimple,
  ShieldCheck,
  CheckCircle,
  WarningCircle,
  FloppyDisk,
  Sparkle,
  Trash,
} from '@phosphor-icons/react';
import { parseMasterExcel } from '../../core/parsers/excelMasterParser.js';

export default function SettingsView({
  masterCount = 0,
  onImportMasterCatalog,
  onExportBackup,
  onRestoreBackup,
  onClearDailyCache,
  storeProfile,
  onSaveStoreProfile,
  adminPin,
  onSaveAdminPin,
}) {
  const masterFileRef = useRef(null);
  const backupFileRef = useRef(null);
  const [profile, setProfile] = useState(
    storeProfile || {
      name: 'SARITA PHARMACY',
      address: '5/1/1 Madhokunj Katra, Prayagraj - 211002',
      dlNo: 'UP/ALD/2022/10492',
      contact: '+91 94152 14352',
    }
  );
  const [pin, setPin] = useState(adminPin || '2002');
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState(null);

  const handleMasterFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      setImportStatus({ type: 'info', message: 'Parsing LOCATION Master-List.xlsx...' });
      const parsed = await parseMasterExcel(file);
      await onImportMasterCatalog(parsed.items);
      setImportStatus({
        type: 'success',
        message: `Successfully loaded ${parsed.totalItems.toLocaleString()} medicines into Master Medicine Catalog!`,
      });
    } catch (err) {
      setImportStatus({
        type: 'error',
        message: err.message || 'Failed to parse master catalog file.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleQuickLoadMaster = async () => {
    try {
      setIsImporting(true);
      setImportStatus({ type: 'info', message: 'Loading pre-installed LOCATION Master-List.xlsx...' });
      const res = await fetch('/sample-data/LOCATION Master-List.xlsx');
      const buf = await res.arrayBuffer();
      const parsed = await parseMasterExcel(buf);
      await onImportMasterCatalog(parsed.items);
      setImportStatus({
        type: 'success',
        message: `Successfully loaded ${parsed.totalItems.toLocaleString()} medicines into Master Medicine Catalog!`,
      });
    } catch (err) {
      setImportStatus({
        type: 'error',
        message: err.message || 'Failed to load pre-installed master catalog.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleBackupFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await onRestoreBackup(data);
      alert('System backup restored successfully!');
    } catch (err) {
      alert('Error restoring backup: ' + err.message);
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onSaveStoreProfile(profile);
    onSaveAdminPin(pin);
    alert('Settings saved successfully!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight font-heading">
          System Settings & Master Catalog
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Manage one-time catalog imports, pharmacy credentials, security PIN, and system backups.
        </p>
      </div>

      {/* 1. Master Catalog Ingestion Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
              <FileXls size={18} weight="duotone" className="text-emerald-600" />
              <span>One-Time Master Medicine Catalog Import</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload <span className="font-semibold text-slate-700">LOCATION Master-List.xlsx</span> containing 5,148+ medicines and their initial shelf locations.
            </p>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-400 font-mono">Catalog Records:</span>
            <p className="text-sm font-extrabold text-emerald-800 font-mono">
              {masterCount.toLocaleString()} SKUs
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              {masterCount > 0
                ? '✓ Master catalog is loaded and ready for daily operations.'
                : '⚠ Master catalog is empty. Please upload LOCATION Master-List.xlsx.'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Routine daily imports will NOT overwrite or erase this catalog.
            </p>
          </div>

          <input
            type="file"
            ref={masterFileRef}
            onChange={handleMasterFileSelect}
            accept=".xlsx,.xls"
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleQuickLoadMaster}
              disabled={isImporting}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition-all disabled:opacity-50 shrink-0"
            >
              <span>⚡ Load Pre-installed Master (5,148 SKUs)</span>
            </button>

            <button
              onClick={() => masterFileRef.current?.click()}
              disabled={isImporting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 shrink-0"
            >
              <UploadSimple size={16} weight="bold" />
              <span>{isImporting ? 'Processing...' : 'Upload LOCATION Master-List.xlsx'}</span>
            </button>
          </div>
        </div>

        {importStatus && (
          <div
            className={`mt-3 p-3 rounded-xl text-xs flex items-center gap-2 ${
              importStatus.type === 'error'
                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            {importStatus.type === 'error' ? (
              <WarningCircle size={16} weight="fill" className="text-rose-600 shrink-0" />
            ) : (
              <CheckCircle size={16} weight="fill" className="text-emerald-600 shrink-0" />
            )}
            <span>{importStatus.message}</span>
          </div>
        )}
      </div>

      {/* 2. Pharmacy Profile Configuration */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-900 font-heading mb-4">
          Pharmacy Information & Print Letterhead
        </h3>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store / Pharmacy Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Drug License No. (D.L. No.)
              </label>
              <input
                type="text"
                value={profile.dlNo}
                onChange={(e) => setProfile({ ...profile, dlNo: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Store Address (Appears on A4 Sheet Header)
            </label>
            <input
              type="text"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact / Phone Numbers
              </label>
              <input
                type="text"
                value={profile.contact}
                onChange={(e) => setProfile({ ...profile, contact: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Security PIN (For Rack Edits)
              </label>
              <input
                type="password"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="2002"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
            >
              <FloppyDisk size={16} weight="bold" />
              <span>Save Pharmacy Profile</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. Backup, Disaster Recovery & Storage Management */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-900 font-heading mb-1">
          Data Backup & Disaster Recovery
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          All data is stored 100% offline in your browser's local IndexedDB. Export regular backups to safeguard custom rack assignments.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onExportBackup}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition-all"
          >
            <DownloadSimple size={16} weight="bold" />
            <span>Export Full Backup (.json)</span>
          </button>

          <input
            type="file"
            ref={backupFileRef}
            onChange={handleBackupFileSelect}
            accept=".json"
            className="hidden"
          />

          <button
            onClick={() => backupFileRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition-all"
          >
            <UploadSimple size={16} weight="bold" />
            <span>Restore Backup Snapshot</span>
          </button>

          <button
            onClick={onClearDailyCache}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-all ml-auto"
          >
            <Trash size={16} />
            <span>Clear Daily Cache</span>
          </button>
        </div>
      </div>

      {/* Brand Footer Attribution */}
      <div className="text-center py-4 text-xs text-slate-400 font-mono">
        <p className="flex items-center justify-center gap-1.5 font-bold text-slate-700">
          <Sparkle size={13} weight="fill" className="text-emerald-600" />
          <span>Powered by Oasis Medteck · Pharmacy Intelligence Platform</span>
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Release v3.0 · Offline-First Dispensary Engine
        </p>
      </div>
    </div>
  );
}
