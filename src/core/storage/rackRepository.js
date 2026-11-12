import { getDB } from './db.js';

export async function saveRackAssignment(medicineCode, newRack, updatedBy = 'Staff') {
  const db = await getDB();
  const tx = db.transaction('rack_assignments', 'readwrite');
  const store = tx.objectStore('rack_assignments');

  const code = String(medicineCode).trim();
  const cleanRack = String(newRack || '').trim().toUpperCase();

  const existing = await store.get(code);
  const now = new Date().toISOString();

  const auditEntry = {
    previousRack: existing ? existing.currentRack : '',
    newRack: cleanRack,
    updatedAt: now,
    updatedBy,
  };

  const record = {
    medicineCode: code,
    currentRack: cleanRack,
    updatedAt: now,
    updatedBy,
    auditLog: existing && Array.isArray(existing.auditLog)
      ? [auditEntry, ...existing.auditLog.slice(0, 19)]
      : [auditEntry],
  };

  await store.put(record);
  await tx.done;
  return record;
}

export async function getAllRackAssignments() {
  const db = await getDB();
  const list = await db.getAll('rack_assignments');
  const map = new Map();
  for (const item of list) {
    map.set(item.medicineCode, item.currentRack);
  }
  return map;
}

export async function getAllRackRecords() {
  const db = await getDB();
  return db.getAll('rack_assignments');
}

export async function getRackAuditHistory(medicineCode) {
  const db = await getDB();
  const record = await db.get('rack_assignments', String(medicineCode).trim());
  return record ? record.auditLog || [] : [];
}

export async function getStoreRackList() {
  const db = await getDB();
  const assignments = await db.getAll('rack_assignments');
  const masterItems = await db.getAll('master_catalog');

  const rackSet = new Set();

  // Common Hindi landmarks & special storage zones
  const defaults = ['A1', 'A2', 'A3', 'A18', 'B1', 'B2', 'B4', 'BOX 2', 'BOX 4', 'INJ-01', 'PICHE', 'BAGAL', 'UPAR', 'NICHE'];
  defaults.forEach(r => rackSet.add(r));

  for (const m of masterItems) {
    if (m.initialRack) rackSet.add(m.initialRack);
  }

  for (const a of assignments) {
    if (a.currentRack) rackSet.add(a.currentRack);
  }

  return [...rackSet].filter(Boolean).sort();
}
