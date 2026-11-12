import { getDB } from './db.js';

export async function saveMasterCatalog(items, shouldClear = true) {
  const db = await getDB();
  const tx = db.transaction('master_catalog', 'readwrite');
  const store = tx.objectStore('master_catalog');

  if (shouldClear) {
    await store.clear();
  }

  let index = 1;
  for (const item of items) {
    const rawCode = item.code != null && String(item.code).trim() !== '' ? String(item.code).trim() : String(index);
    await store.put({
      code: rawCode,
      name: String(item.name || '').trim().toUpperCase(),
      unit: String(item.unit || '').trim(),
      company: String(item.company || '').trim(),
      initialRack: String(item.rack || item.initialRack || '').trim().toUpperCase(),
      rack: String(item.rack || item.initialRack || '').trim().toUpperCase(),
    });
    index++;
  }

  await tx.done;
  return items.length;
}

export async function addSingleMasterMedicine(medicine) {
  const db = await getDB();
  const tx = db.transaction('master_catalog', 'readwrite');
  const store = tx.objectStore('master_catalog');

  let code = medicine.code != null && String(medicine.code).trim() !== '' ? String(medicine.code).trim() : null;

  if (!code) {
    // Generate next sequential code by checking existing keys
    const allKeys = await store.getAllKeys();
    let maxNum = 0;
    for (const k of allKeys) {
      const num = parseInt(k, 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
    code = String(maxNum > 0 ? maxNum + 1 : (allKeys.length + 1));
  }

  const record = {
    code,
    name: String(medicine.name || '').trim().toUpperCase(),
    unit: String(medicine.unit || 'PCS').trim().toUpperCase(),
    company: String(medicine.company || '').trim().toUpperCase(),
    initialRack: String(medicine.rack || medicine.initialRack || '').trim().toUpperCase(),
    rack: String(medicine.rack || medicine.initialRack || '').trim().toUpperCase(),
  };

  await store.put(record);
  await tx.done;
  return record;
}

export async function getMasterMedicineByCode(code) {
  const db = await getDB();
  return db.get('master_catalog', String(code).trim());
}

export async function getAllMasterMedicines() {
  const db = await getDB();
  return db.getAll('master_catalog');
}

export async function getMasterCount() {
  const db = await getDB();
  return db.count('master_catalog');
}

export async function clearMasterCatalog() {
  const db = await getDB();
  return db.clear('master_catalog');
}

