import { openDB } from 'idb';

const DB_NAME = 'RackMasterDB';
const DB_VERSION = 1;

let dbPromise = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        // 1. Master Medicine Catalog (from LOCATION Master-List.xlsx)
        if (!db.objectStoreNames.contains('master_catalog')) {
          const catalogStore = db.createObjectStore('master_catalog', { keyPath: 'code' });
          catalogStore.createIndex('by_name', 'name', { unique: false });
          catalogStore.createIndex('by_company', 'company', { unique: false });
          catalogStore.createIndex('by_initial_rack', 'initialRack', { unique: false });
        }

        // 2. Persistent Rack Assignment Store (Staff Overrides & Audit Trail)
        if (!db.objectStoreNames.contains('rack_assignments')) {
          const rackStore = db.createObjectStore('rack_assignments', { keyPath: 'medicineCode' });
          rackStore.createIndex('by_rack', 'currentRack', { unique: false });
          rackStore.createIndex('by_updated_at', 'updatedAt', { unique: false });
        }

        // 3. Daily Import Sessions (Daily supply invoices + closing stock)
        if (!db.objectStoreNames.contains('daily_imports')) {
          const dailyStore = db.createObjectStore('daily_imports', { keyPath: 'id' });
          dailyStore.createIndex('by_date', 'reportDate', { unique: false });
          dailyStore.createIndex('by_imported_at', 'importedAt', { unique: false });
        }

        // 4. Application Configuration & Store Profile
        if (!db.objectStoreNames.contains('app_settings')) {
          db.createObjectStore('app_settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}
