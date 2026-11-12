import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  FilePdf,
  FileXls,
  CheckCircle,
  WarningCircle,
  UploadSimple,
  ArrowRight,
} from '@phosphor-icons/react';
import { scanDroppedItems, scanFileInput } from '../../core/parsers/folderScanner.js';

export default function DailyDropzone({ onProcessFolder, isProcessing, activeSessionDate }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [scannedFiles, setScannedFiles] = useState(null);
  const [scanErrors, setScanErrors] = useState([]);
  const folderInputRef = useRef(null);
  const fileInputRef = useRef(null);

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
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
            <span>Daily Intake Station</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              One Folder Upload
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Drop the daily folder containing today's Marg ERP supply invoice PDF and current stock Excel statement.
          </p>
        </div>

        {activeSessionDate && (
          <div className="text-right">
            <span className="text-[11px] text-slate-400 font-mono">Current Active Session:</span>
            <p className="text-xs font-bold text-emerald-800 font-mono">{activeSessionDate}</p>
          </div>
        )}
      </div>

      {/* Main Drag-and-Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-all cursor-pointer ${
          isDragOver
            ? 'border-emerald-500 bg-emerald-50/50 scale-[1.005]'
            : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50/50 bg-slate-50/30'
        }`}
        onClick={() => folderInputRef.current?.click()}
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
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 transition-colors ${
              isDragOver ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <FolderOpen size={30} weight="duotone" />
          </div>

          <h4 className="text-sm font-bold text-slate-800 mb-1">
            Drag & Drop Daily Folder Here
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mb-3">
            Contains <span className="font-semibold text-slate-700">PURCHASE BY SUPPLER.pdf</span> and{' '}
            <span className="font-semibold text-slate-700">CURRENT STOCK.XLS</span>
          </p>
          <p className="text-[11px] text-emerald-700 font-medium">
            यहाँ दैनिक फ़ोल्डर ड्रैग और ड्रॉप करें (या फ़ोल्डर चुनने के लिए क्लिक करें)
          </p>
        </div>
      </div>

      {/* Alternate File Picker & Fallback */}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          Files found outside a folder?{' '}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="text-emerald-700 font-semibold hover:underline"
          >
            Select both files manually
          </button>
        </span>
        <button
          type="button"
          onClick={handleQuickLoadSample}
          disabled={isProcessing}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition-colors"
        >
          <span>⚡ Quick-Load Sample Files (12/10/2026)</span>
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
        <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono mb-3">
            Detected Daily Files
          </h5>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {/* PDF File Card */}
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                scannedFiles.pdfFile
                  ? 'bg-white border-emerald-200 text-slate-800 shadow-xs'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  scannedFiles.pdfFile ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-600'
                }`}
              >
                <FilePdf size={24} weight="duotone" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">
                  {scannedFiles.pdfFile ? scannedFiles.pdfFile.name : 'Missing Supply Invoice PDF'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {scannedFiles.pdfFile
                    ? `${(scannedFiles.pdfFile.size / 1024).toFixed(1)} KB · Daily Purchases`
                    : 'Required: PURCHASE BY SUPPLER.pdf'}
                </p>
              </div>
              {scannedFiles.pdfFile ? (
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0" />
              ) : (
                <WarningCircle size={20} weight="fill" className="text-rose-500 shrink-0" />
              )}
            </div>

            {/* Excel Stock File Card */}
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                scannedFiles.stockFile
                  ? 'bg-white border-emerald-200 text-slate-800 shadow-xs'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  scannedFiles.stockFile ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-600'
                }`}
              >
                <FileXls size={24} weight="duotone" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">
                  {scannedFiles.stockFile ? scannedFiles.stockFile.name : 'Missing Closing Stock Excel'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {scannedFiles.stockFile
                    ? `${(scannedFiles.stockFile.size / 1024).toFixed(1)} KB · Daily Closing Stock`
                    : 'Required: CURRENT STOCK.XLS'}
                </p>
              </div>
              {scannedFiles.stockFile ? (
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0" />
              ) : (
                <WarningCircle size={20} weight="fill" className="text-rose-500 shrink-0" />
              )}
            </div>
          </div>

          {/* Error List */}
          {scanErrors.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-100 border border-rose-200 text-rose-800 text-xs mb-3 space-y-1">
              {scanErrors.map((err, i) => (
                <p key={i} className="flex items-center gap-1.5 font-medium">
                  <WarningCircle size={15} weight="fill" />
                  <span>{err}</span>
                </p>
              ))}
            </div>
          )}

          {/* Action Trigger */}
          {scannedFiles.isValid && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConfirmProcess}
                disabled={isProcessing}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                <span>{isProcessing ? 'Reconciling Daily Stock...' : 'Process & Reconcile Today’s Inward'}</span>
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
