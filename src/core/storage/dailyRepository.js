import { getDB } from './db.js';

export async function saveDailySession(sessionData) {
  const db = await getDB();
  const id = sessionData.id || `session_${sessionData.reportDate.replace(/\//g, '-')}`;
  const record = {
    ...sessionData,
    id,
    importedAt: sessionData.importedAt || new Date().toISOString(),
  };

  await db.put('daily_imports', record);
  // Store pointer to latest session
  await saveSetting('latest_session_id', id);
  return record;
}

export async function getDailySession(id) {
  const db = await getDB();
  return db.get('daily_imports', id);
}

export async function getLatestDailySession() {
  const db = await getDB();
  const latestId = await getSetting('latest_session_id');
  if (latestId) {
    const session = await db.get('daily_imports', latestId);
    if (session) return session;
  }
  // Fallback to highest importedAt
  const all = await db.getAllFromIndex('daily_imports', 'by_imported_at');
  return all.length ? all[all.length - 1] : null;
}

export async function getAllDailySessions() {
  const db = await getDB();
  return db.getAllFromIndex('daily_imports', 'by_imported_at');
}

export async function clearDailySessions() {
  const db = await getDB();
  await db.clear('daily_imports');
  await saveSetting('latest_session_id', null);
}

export async function getSetting(key, defaultValue = null) {
  const db = await getDB();
  const row = await db.get('app_settings', key);
  return row ? row.value : defaultValue;
}

export async function saveSetting(key, value) {
  const db = await getDB();
  await db.put('app_settings', { key, value });
  return value;
}
