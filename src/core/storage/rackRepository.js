import { getDB } from './db.js';
import { normalize, stripPack } from '../matching/normalizer.js';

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

/**
 * Remaps existing staff rack assignments from old catalog codes to new catalog codes
 * by matching normalized medicine names when replacing the Master Catalog.
 * Prevents stale sequential code collisions while preserving manual staff rack edits.
 */
export async function remapRackAssignments(oldMedicines = [], newItems = []) {
  const db = await getDB();
  const allRecords = await db.getAll('rack_assignments');
  if (!allRecords || allRecords.length === 0) return new Map();

  const oldByCode = new Map();
  for (const m of oldMedicines || []) {
    oldByCode.set(String(m.code).trim(), m);
  }

  const newByNormName = new Map();
  const newByStrippedName = new Map();
  let idx = 1;
  for (const item of newItems || []) {
    const code =
      item.code != null && String(item.code).trim() !== ''
        ? String(item.code).trim()
        : String(idx);
    const norm = normalize(item.name);
    if (norm && !newByNormName.has(norm)) {
      newByNormName.set(norm, { ...item, code });
    }
    const stripped = stripPack(norm);
    if (stripped && !newByStrippedName.has(stripped)) {
      newByStrippedName.set(stripped, { ...item, code });
    }
    idx++;
  }

  const nextRecords = new Map();
  for (const rec of allRecords) {
    const code = String(rec.medicineCode || '').trim();
    if (!code) continue;

    if (code.startsWith('NEW-')) {
      nextRecords.set(code, rec);
      continue;
    }

    const oldMed = oldByCode.get(code);
    if (!oldMed) {
      if (rec.currentRack && oldByCode.size === 0) {
        nextRecords.set(code, rec);
      }
      continue;
    }

    const oldNorm = normalize(oldMed.name);
    const oldStripped = stripPack(oldNorm);
    const newMatch =
      newByNormName.get(oldNorm) ||
      (oldStripped ? newByStrippedName.get(oldStripped) : null);
    if (!newMatch) continue;

    const oldInit = String(oldMed.initialRack || oldMed.rack || '').trim().toUpperCase();
    const recRack = String(rec.currentRack || '').trim().toUpperCase();
    const isExplicitStaffEdit =
      recRack && (recRack !== oldInit || rec.updatedBy !== 'Legacy Migration');

    if (isExplicitStaffEdit && !nextRecords.has(newMatch.code)) {
      nextRecords.set(newMatch.code, {
        ...rec,
        medicineCode: newMatch.code,
        currentRack: recRack,
      });
    }
  }

  const tx = db.transaction('rack_assignments', 'readwrite');
  const store = tx.objectStore('rack_assignments');
  await store.clear();
  const outMap = new Map();
  for (const [code, rec] of nextRecords.entries()) {
    await store.put(rec);
    outMap.set(code, rec.currentRack);
  }
  await tx.done;
  return outMap;
}
