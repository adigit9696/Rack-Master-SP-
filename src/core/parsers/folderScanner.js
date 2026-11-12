/**
 * Single Folder Scanner & File Identification Engine
 * Powered by Oasis Medteck
 */

export async function scanDroppedItems(dataTransfer) {
  const files = [];

  if (dataTransfer.items && dataTransfer.items.length > 0) {
    const entries = [];
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (item.webkitGetAsEntry) {
        const entry = item.webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
    }

    if (entries.length > 0) {
      for (const entry of entries) {
        await readEntryRecursive(entry, files);
      }
    } else {
      // Fallback to standard files array
      for (let i = 0; i < dataTransfer.files.length; i++) {
        files.push(dataTransfer.files[i]);
      }
    }
  } else if (dataTransfer.files) {
    for (let i = 0; i < dataTransfer.files.length; i++) {
      files.push(dataTransfer.files[i]);
    }
  }

  return categorizeDailyFiles(files);
}

export function scanFileInput(fileList) {
  const files = Array.from(fileList || []);
  return categorizeDailyFiles(files);
}

async function readEntryRecursive(entry, fileList) {
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) => {
      entry.file(resolve, reject);
    });
    fileList.push(file);
  } else if (entry.isDirectory) {
    const dirReader = entry.createReader();
    const childEntries = await new Promise((resolve, reject) => {
      dirReader.readEntries(resolve, reject);
    });
    for (const child of childEntries) {
      await readEntryRecursive(child, fileList);
    }
  }
}

export function categorizeDailyFiles(files) {
  let pdfFile = null;
  let stockFile = null;
  const unknownFiles = [];

  for (const file of files) {
    const name = file.name.toUpperCase();
    if (name.endsWith('.PDF')) {
      // Priority to PURCHASE or SUPPLIER in name, otherwise any PDF
      if (!pdfFile || name.includes('PURCHASE') || name.includes('SUPPLIER')) {
        pdfFile = file;
      }
    } else if (name.endsWith('.XLS') || name.endsWith('.XLSX')) {
      // Priority to STOCK or CURRENT in name, otherwise any Excel
      if (!stockFile || name.includes('STOCK') || name.includes('CURRENT') || name.includes('CURENT')) {
        stockFile = file;
      }
    } else {
      unknownFiles.push(file);
    }
  }

  const errors = [];
  if (!pdfFile) {
    errors.push('Missing daily supply invoice PDF (e.g., PURCHASE BY SUPPLER.pdf)');
  }
  if (!stockFile) {
    errors.push('Missing daily closing stock Excel file (e.g., CURRENT STOCK.XLS)');
  }

  return {
    isValid: errors.length === 0,
    errors,
    pdfFile,
    stockFile,
    totalFilesFound: files.length,
    foundFiles: files.map(f => f.name),
  };
}
