const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const backup = require('./backup');

const LEDGER_PATH = config.SENT_LOG_PATH;

/**
 * Reads the ledger from disk safely.
 * Returns an object with records keyed by `${phone}_${year}` and an items array.
 */
function parseLedgerFile(filePath) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Ledger file does not contain a JSON object.');
  }
  if (!data.records) {
    data.records = {};
  }
  return data;
}

/**
 * A corrupted ledger must never be silently replaced by an empty one (that would allow duplicate wishes).
 * The damaged file is kept aside for inspection and the newest valid backup is restored.
 */
function recoverFromCorruptLedger(parseError) {
  console.error('[Ledger] Failed to read ledger file:', parseError.message);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const corruptPath = path.join(path.dirname(LEDGER_PATH), `sent_log.corrupt-${stamp}.json`);
  try {
    fs.renameSync(LEDGER_PATH, corruptPath);
    console.error(`[Ledger] Damaged ledger preserved as ${corruptPath}`);
  } catch (e) {
    console.error('[Ledger] Could not set aside damaged ledger:', e.message);
  }

  const backupPath = backup.getLatestBackup('sent_log.json');
  if (backupPath) {
    try {
      const restored = parseLedgerFile(backupPath);
      fs.copyFileSync(backupPath, LEDGER_PATH);
      console.warn(`[Ledger] Restored delivery history from backup: ${backupPath}`);
      return restored;
    } catch (e) {
      console.error('[Ledger] Backup restore failed:', e.message);
    }
  }

  console.error('[Ledger] No valid backup available; starting a new ledger.');
  return { records: {}, updatedAt: new Date().toISOString() };
}

function readLedger() {
  if (!fs.existsSync(LEDGER_PATH)) {
    const initial = { records: {}, updatedAt: new Date().toISOString() };
    try {
      fs.writeFileSync(LEDGER_PATH, JSON.stringify(initial, null, 2), 'utf8');
    } catch (err) {
      console.error('[Ledger] Could not create ledger file:', err.message);
    }
    return initial;
  }

  try {
    return parseLedgerFile(LEDGER_PATH);
  } catch (err) {
    return recoverFromCorruptLedger(err);
  }
}

/**
 * Writes the ledger data to disk safely.
 */
function saveLedger(data) {
  try {
    data.updatedAt = new Date().toISOString();
    const tempPath = `${LEDGER_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, LEDGER_PATH);
    return true;
  } catch (err) {
    console.error('[Ledger] Failed to save ledger:', err.message);
    try {
      fs.writeFileSync(LEDGER_PATH, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (innerErr) {
      console.error('[Ledger] Critical fallback save error:', innerErr.message);
      return false;
    }
  }
}

/**
 * Generates the unique deduplication key for a student wish.
 */
function getRecordKey(phone, year) {
  return `${phone}_${year}`;
}

/**
 * Normalizes a student name for comparison (case, spacing and punctuation insensitive).
 */
function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Key used when two different students share one phone number (e.g. siblings) in the same year.
 * The first student for a phone/year always keeps the legacy `${phone}_${year}` key so that data stays
 * readable by older WishSync versions.
 */
function getNamedRecordKey(phone, year, name) {
  return `${phone}_${year}_${normalizeName(name).replace(/\s/g, '-')}`;
}

/**
 * Decides whether two names refer to the same student. Deliberately tolerant (spelling/spacing edits in the
 * sheet must not cause a second wish), but different first names count as different people.
 */
function isSamePerson(nameA, nameB) {
  const a = normalizeName(nameA);
  const b = normalizeName(nameB);
  if (!a || !b) return true; // missing name information: behave like the legacy per-phone check
  if (a === b) return true;
  if (a.split(' ')[0] === b.split(' ')[0]) return true;
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  return shorter.length >= 4 && longer.includes(shorter);
}

/**
 * Locates the ledger record for this phone/year/student.
 * Returns { key, record } or { key: null, record: null }.
 */
function findRecord(ledgerData, phone, year, name) {
  const namedKey = name ? getNamedRecordKey(phone, year, name) : null;
  if (namedKey && ledgerData.records[namedKey]) {
    return { key: namedKey, record: ledgerData.records[namedKey] };
  }

  const legacyKey = getRecordKey(phone, year);
  const legacyRecord = ledgerData.records[legacyKey];
  if (legacyRecord && isSamePerson(legacyRecord.name, name)) {
    return { key: legacyKey, record: legacyRecord };
  }

  // Siblings sharing a phone: a differently-named record may have been stored under its own key
  if (name) {
    const prefix = `${legacyKey}_`;
    for (const [key, record] of Object.entries(ledgerData.records)) {
      if (key.startsWith(prefix) && isSamePerson(record.name, name)) {
        return { key, record };
      }
    }
  }
  return { key: null, record: null };
}

/**
 * Returns the stored ledger record for a phone/year (and optionally student name), or null if not present.
 */
function getSentRecord(phone, year, name) {
  if (!phone || !year) return null;
  const ledgerData = readLedger();
  return findRecord(ledgerData, phone, year, name).record;
}

/**
 * Checks if a birthday wish has already been sent to this phone (and student) in the given year.
 */
function hasBeenSentThisYear(phone, year, name) {
  const record = getSentRecord(phone, year, name);
  return Boolean(record && record.status === 'SENT');
}

/**
 * Records a successful birthday wish in the ledger.
 */
function recordSent({ phone, name, year, date, branch = null, branchId = null, message = '', method = 'whatsapp-web.js' }) {
  if (!phone || !year) {
    throw new Error('phone and year are required to record in sent_log');
  }

  const ledger = readLedger();
  // Same student already recorded -> update that entry; legacy key free -> use it (keeps old versions compatible);
  // legacy key held by a different student sharing this phone (sibling) -> use a name-specific key.
  const existing = findRecord(ledger, phone, year, name);
  let key;
  if (existing.key) {
    key = existing.key;
  } else if (!ledger.records[getRecordKey(phone, year)] || !name) {
    key = getRecordKey(phone, year);
  } else {
    key = getNamedRecordKey(phone, year, name);
  }

  ledger.records[key] = {
    key,
    phone,
    name,
    branch: branch || null,
    branchId: branchId || null,
    year: Number(year),
    dateSent: date || new Date().toISOString().split('T')[0],
    timestamp: new Date().toISOString(),
    status: 'SENT',
    method,
    messagePreview: message.length > 80 ? message.substring(0, 80) + '...' : message
  };

  saveLedger(ledger);
  console.log(`[Ledger] Recorded birthday wish for ${name} (${phone}) - Year: ${year}`);
  return ledger.records[key];
}

const MAX_FAILURE_RECORDS = 2000;

/**
 * Records a failed dispatch attempt so reports can count failures per branch.
 */
function recordFailed({ phone, name, year, date, branch = null, branchId = null, error = '' }) {
  const ledger = readLedger();
  if (!Array.isArray(ledger.failures)) {
    ledger.failures = [];
  }

  ledger.failures.push({
    phone: phone || null,
    name: name || null,
    branch: branch || null,
    branchId: branchId || null,
    year: year ? Number(year) : null,
    date: date || new Date().toISOString().split('T')[0],
    timestamp: new Date().toISOString(),
    error: String(error || '').substring(0, 200)
  });

  if (ledger.failures.length > MAX_FAILURE_RECORDS) {
    ledger.failures = ledger.failures.slice(-MAX_FAILURE_RECORDS);
  }

  saveLedger(ledger);
  return true;
}

function getFailedRecords() {
  const ledger = readLedger();
  return Array.isArray(ledger.failures) ? ledger.failures : [];
}

/**
 * Removes a specific sent record by phone and year so it returns to pending status.
 */
function clearSentRecord(phone, year, name) {
  if (!phone || !year) return false;
  const ledger = readLedger();
  const { key } = findRecord(ledger, String(phone), year, name);
  if (!key) {
    return false;
  }
  delete ledger.records[key];
  saveLedger(ledger);
  console.log(`[Ledger] Cleared sent record for ${phone} - Year: ${year}`);
  return true;
}

/**
 * Gets all sent records as an array, sorted newest first.
 */
function getAllSentRecords() {
  const ledger = readLedger();
  return Object.values(ledger.records).sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );
}

function getSentRecordsByDate(dateString) {
  if (!dateString) return [];
  return getAllSentRecords().filter(r => r.status === 'SENT' && r.dateSent === dateString);
}

/**
 * Gets the last date the birthday check/send job ran (YYYY-MM-DD), or null if not yet recorded.
 */
function getLastRunDate() {
  const ledger = readLedger();
  if (ledger.lastRunDate && typeof ledger.lastRunDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ledger.lastRunDate)) {
    return ledger.lastRunDate;
  }
  return null;
}

/**
 * Sets the last date the birthday check/send job ran and persists to disk.
 */
function setLastRunDate(dateString) {
  if (!dateString || typeof dateString !== 'string') return false;
  const ledger = readLedger();
  ledger.lastRunDate = dateString;
  saveLedger(ledger);
  console.log(`[Ledger] Updated lastRunDate to: ${dateString}`);
  return true;
}

module.exports = {
  readLedger,
  getRecordKey,
  getNamedRecordKey,
  normalizeName,
  isSamePerson,
  getSentRecord,
  hasBeenSentThisYear,
  recordSent,
  recordFailed,
  getFailedRecords,
  clearSentRecord,
  getAllSentRecords,
  getSentRecordsByDate,
  getLastRunDate,
  setLastRunDate
};

