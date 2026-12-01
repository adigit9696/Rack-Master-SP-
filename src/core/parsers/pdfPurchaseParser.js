import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  getCanonicalSupplierKey,
  consolidateSuppliers,
  extractPurchaseFromPdfDoc,
} from './pdfPurchaseCore.js';

// Configure PDF.js worker for browser environments
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
}

export { getCanonicalSupplierKey, consolidateSuppliers };

export async function parsePdfSupplyInvoice(fileOrBuffer) {
  let data;
  if (fileOrBuffer instanceof ArrayBuffer || ArrayBuffer.isView(fileOrBuffer)) {
    data = new Uint8Array(fileOrBuffer);
  } else if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    const arrayBuffer = await fileOrBuffer.arrayBuffer();
    data = new Uint8Array(arrayBuffer);
  } else {
    throw new Error('Unsupported input format for PDF');
  }

  const doc = await pdfjsLib.getDocument({ data }).promise;
  return extractPurchaseFromPdfDoc(doc);
}
