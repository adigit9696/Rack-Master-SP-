import * as XLSX from 'xlsx';

/**
 * Parses LOCATION Master-List.xlsx
 * Powered by Oasis Medteck
 */
export async function parseMasterExcel(fileOrBuffer) {
  let workbook;
  if (fileOrBuffer instanceof ArrayBuffer || ArrayBuffer.isView(fileOrBuffer)) {
    workbook = XLSX.read(fileOrBuffer, { type: 'array' });
  } else if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    const arrayBuffer = await fileOrBuffer.arrayBuffer();
    workbook = XLSX.read(arrayBuffer, { type: 'array' });
  } else {
    throw new Error('Unsupported input format for Master Catalog');
  }

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error('No sheets found in Master Excel file');
  }

  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  if (!rawRows || rawRows.length === 0) {
    throw new Error('Master Excel sheet is empty');
  }

  // Discover header row by searching for "Product Name" (with optional "Code" / "Company" / "Rack No.")
  let headerIndex = -1;
  let codeCol = -1;
  let nameCol = -1;
  let unitCol = -1;
  let companyCol = -1;
  let rackCol = -1;

  for (let i = 0; i < Math.min(10, rawRows.length); i++) {
    const row = rawRows[i];
    if (!Array.isArray(row)) continue;

    const lower = row.map(cell => String(cell || '').trim().toLowerCase());
    const foundCode = lower.findIndex(c => c === 'code' || c.includes('code'));
    const foundName = lower.findIndex(c => c.includes('product name') || c.includes('item name') || c.includes('description'));
    const foundCompany = lower.findIndex(c => c.includes('company') || c.includes('mfg'));
    const foundRack = lower.findIndex(c => c.includes('rack') || c.includes('location'));

    if (foundName !== -1 && (foundCode !== -1 || foundCompany !== -1 || foundRack !== -1)) {
      headerIndex = i;
      codeCol = foundCode;
      nameCol = foundName;
      unitCol = lower.findIndex(c => c === 'unit' || c.includes('unit'));
      companyCol = foundCompany;
      rackCol = foundRack;
      break;
    }
  }

  if (headerIndex === -1) {
    throw new Error('Could not find catalog headers ("Product Name", "Company", "Rack No.") in the uploaded master file.');
  }

  const items = [];
  for (let i = headerIndex + 1; i < rawRows.length; i++) {
    const r = rawRows[i];
    if (!r || r.length === 0) continue;

    const code = r[codeCol] != null ? String(r[codeCol]).trim() : '';
    const name = r[nameCol] != null ? String(r[nameCol]).trim() : '';
    const unit = r[unitCol] != null ? String(r[unitCol]).trim() : '';
    const company = r[companyCol] != null ? String(r[companyCol]).trim() : '';
    const rack = r[rackCol] != null ? String(r[rackCol]).trim() : '';

    if (name) {
      items.push({
        code: code || String(items.length + 1),
        name,
        unit,
        company,
        rack,
      });
    }
  }

  return {
    totalItems: items.length,
    items,
  };
}
