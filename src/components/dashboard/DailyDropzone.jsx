import React, { useRef, useState, useEffect } from 'react';
import {
  FolderOpen,
  FilePdf,
  FileXls,
  CheckCircle,
  WarningCircle,
  ArrowRight,
  Lightning,
  CalendarBlank,
  ClockCounterClockwise,
} from '@phosphor-icons/react';
import { scanDroppedItems, scanFileInput } from '../../core/parsers/folderScanner.js';

export default function DailyDropzone({
  onProcessFolder,
  isProcessing,
  activeSessionDate,
  savedSessions = [],
  onLoadPreviousWork,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [scannedFiles, setScannedFiles] = useState(null);
  const [scanErrors, setScanErrors] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const folderInputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (savedSessions && savedSessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(savedSessions[0].id);
    }
  }, [savedSessions, selectedSessionId]);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    try {
      const result = await scanDroppedItems(e.dataTransfer);
      processScanResult(result);
    } catch (err) {
      setScanErrors([err.message || 'Error scanning dropped folder']);
    }
  };

  const handleFolderChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const result = scanFileInput(e.target.files);
      processScanResult(result);
    }
  };

  const handleFilesChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const result = scanFileInput(e.target.files);
      processScanResult(result);
    }
  };

  const handleQuickLoadSample = async () => {
    try {
      const [pdfRes, stockRes] = await Promise.all([
        fetch('/sample-data/PURCHASE BY SUPPLER.pdf'),
        fetch('/sample-data/CURENT STOCK.XLS'),
      ]);
      const pdfBlob = await pdfRes.blob();
      const stockBlob = await stockRes.blob();

      const pdfFile = new File([pdfBlob], 'PURCHASE BY SUPPLER.pdf', { type: 'application/pdf' });
      const stockFile = new File([stockBlob], 'CURENT STOCK.XLS', { type: 'application/vnd.ms-excel' });

      processScanResult({
        isValid: true,
        errors: [],
        pdfFile,
        stockFile,
        totalFilesFound: 2,
        foundFiles: ['PURCHASE BY SUPPLER.pdf', 'CURENT STOCK.XLS'],
      });
    } catch (e) {
      setScanErrors(['Failed to load sample files: ' + e.message]);
    }
  };

  const processScanResult = (result) => {
    setScannedFiles(result);
    if (!result.isValid) {
      setScanErrors(result.errors);
    } else {
      setScanErrors([]);
    }
  };

  const handleConfirmProcess = () => {
    if (scannedFiles && scannedFiles.isValid) {
      onProcessFolder(scannedFiles.pdfFile, scannedFiles.stockFile);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading">
            Daily Intake Station
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Drop today&apos;s Marg ERP folder containing the supply invoice PDF and closing stock Excel file.
          </p>
        </div>

        {activeSessionDate ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-900 w-fit">
            <CalendarBlank size={13} weight="bold" className="text-emerald-700" />
            <span className="font-semibold">Session: {activeSessionDate}</span>
          </div>
        ) : (
          savedSessions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {savedSessions.length > 1 && (
                <select
                  aria-label="Select saved work session"
                  value={selectedSessionId || savedSessions[0]?.id || ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="text-xs font-mono font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
                >
                  {savedSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.reportDate} ({s.totalPurchasedLines || (s.items || []).length} items)
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => onLoadPreviousWork && onLoadPreviousWork(selectedSessionId || savedSessions[0]?.id)}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-forest-900 hover:bg-forest-800 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 active:scale-[0.98]"
              >
                <ClockCounterClockwise size={14} weight="bold" className="text-emerald-400" />
                <span>
                  Load Previous Work
                  {savedSessions.length === 1 && savedSessions[0]?.reportDate
                    ? ` (${savedSessions[0].reportDate})`
                    : ''}
                </span>
              </button>
            </div>
          )
        )}
      </div>

      {/* Main Drag-and-Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => folderInputRef.current?.click()}
        className={`relative rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors cursor-pointer ${
          isDragOver
            ? 'border-emerald-600 bg-emerald-50/70'
            : 'border-slate-300 hover:border-emerald-500 bg-slate-50/60 hover:bg-emerald-50/20'
        }`}
      >
        <input
          type="file"
          ref={folderInputRef}
          onChange={handleFolderChange}
          webkitdirectory=""
          directory=""
          multiple
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 border transition-colors ${
              isDragOver
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-emerald-700 border-slate-200 shadow-xs'
            }`}
          >
            <FolderOpen size={26} weight="duotone" />
          </div>

          <h4 className="text-sm font-bold text-slate-900 mb-1 font-heading">
            Drag &amp; Drop Daily Folder or Click to Browse
          </h4>

          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-600 mb-2.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 font-mono">
              <FilePdf size={13} weight="fill" className="text-rose-600" />
              PURCHASE BY SUPPLER.pdf
            </span>
            <span className="text-slate-400">+</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 font-mono">
              <FileXls size={13} weight="fill" className="text-emerald-700" />
              CURRENT STOCK.XLS
            </span>
          </div>

          <p className="text-[11px] text-emerald-800 font-medium">
            यहाँ दैनिक फ़ोल्डर ड्रैग और ड्रॉप करें (या फ़ोल्डर चुनने के लिए क्लिक करें)
          </p>
        </div>
      </div>

      {/* Alternate File Picker & Sample Loader */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Files outside a folder?{' '}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="text-emerald-700 font-bold hover:text-emerald-800 hover:underline"
          >
            Select both files manually
          </button>
        </span>

        <button
          type="button"
          onClick={handleQuickLoadSample}
          disabled={isProcessing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-xs font-semibold border border-slate-200 hover:border-emerald-300 transition-colors disabled:opacity-50"
        >
          <Lightning size={14} weight="fill" className="text-emerald-700" />
          <span>Load Sample Data (12/10/2026)</span>
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFilesChange}
          multiple
          accept=".pdf,.xls,.xlsx"
          className="hidden"
        />
      </div>

      {/* Scanned Files Validation Preview */}
      {scannedFiles && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <h5 className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono mb-3">
            Detected Daily Files
          </h5>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {/* PDF File Card */}
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                scannedFiles.pdfFile
                  ? 'bg-white border-emerald-200 text-slate-800 shadow-xs'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  scannedFiles.pdfFile ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <FilePdf size={22} weight="duotone" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">
                  {scannedFiles.pdfFile ? scannedFiles.pdfFile.name : 'Missing Supply Invoice PDF'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {scannedFiles.pdfFile
                    ? `${(scannedFiles.pdfFile.size / 1024).toFixed(1)} KB · Daily Purchases`
                    : 'Required: PURCHASE BY SUPPLER.pdf'}
                </p>
              </div>
              {scannedFiles.pdfFile ? (
                <CheckCircle size={19} weight="fill" className="text-emerald-600 shrink-0" />
              ) : (
                <WarningCircle size={19} weight="fill" className="text-rose-600 shrink-0" />
              )}
            </div>

            {/* Excel Stock File Card */}
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                scannedFiles.stockFile
                  ? 'bg-white border-emerald-200 text-slate-800 shadow-xs'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  scannedFiles.stockFile ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <FileXls size={22} weight="duotone" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">
                  {scannedFiles.stockFile ? scannedFiles.stockFile.name : 'Missing Closing Stock Excel'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {scannedFiles.stockFile
                    ? `${(scannedFiles.stockFile.size / 1024).toFixed(1)} KB · Daily Closing Stock`
                    : 'Required: CURRENT STOCK.XLS'}
                </p>
              </div>
              {scannedFiles.stockFile ? (
                <CheckCircle size={19} weight="fill" className="text-emerald-600 shrink-0" />
              ) : (
                <WarningCircle size={19} weight="fill" className="text-rose-600 shrink-0" />
              )}
            </div>
          </div>

          {scanErrors.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs mb-3 space-y-1">
              {scanErrors.map((err, i) => (
                <p key={i} className="flex items-center gap-1.5 font-medium">
                  <WarningCircle size={15} weight="fill" className="text-rose-600 shrink-0" />
                  <span>{err}</span>
                </p>
              ))}
            </div>
          )}

          {scannedFiles.isValid && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConfirmProcess}
                disabled={isProcessing}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                <span>{isProcessing ? 'Reconciling Daily Stock...' : 'Process & Reconcile Inward'}</span>
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
