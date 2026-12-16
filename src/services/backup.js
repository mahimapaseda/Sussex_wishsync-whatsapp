const fs = require('fs');
const path = require('path');
const config = require('../config/env');

const BACKUP_ROOT = path.join(config.DATA_DIR, 'backups');
const BACKUP_FILES = ['settings.json', 'sent_log.json', 'google_token.json'];
const KEEP_DAYS = 14;

function todayStamp() {
  // Local calendar date of the PC (folder names only; not used for birthday logic)
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isValidJsonFile(filePath) {
  try {
    JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return true;
  } catch (e) {
    return false;
  }
}

function listBackupDays() {
  if (!fs.existsSync(BACKUP_ROOT)) return [];
  return fs.readdirSync(BACKUP_ROOT, { withFileTypes: true })
    .filter(e => e.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(e.name))
    .map(e => e.name)
    .sort();
}

function pruneOldBackups(keep = KEEP_DAYS) {
  const days = listBackupDays();
  days.slice(0, Math.max(0, days.length - keep)).forEach(day => {
    try {
      fs.rmSync(path.join(BACKUP_ROOT, day), { recursive: true, force: true });
    } catch (e) {}
  });
}

/**
 * Copies the client data files into backups/<date>/. A file is only copied if it is valid JSON,
 * so a corrupted file can never replace a good backup.
 */
function backupNow() {
  const result = { copied: [], skipped: [], dir: null };
  try {
    const dayDir = path.join(BACKUP_ROOT, todayStamp());
    fs.mkdirSync(dayDir, { recursive: true });
    result.dir = dayDir;

    for (const name of BACKUP_FILES) {
      const src = path.join(config.DATA_DIR, name);
      if (!fs.existsSync(src)) continue;
      if (!isValidJsonFile(src)) {
        result.skipped.push(name);
        console.warn(`[Backup] Skipped ${name}: file is not valid JSON.`);
        continue;
      }
      fs.copyFileSync(src, path.join(dayDir, name));
      result.copied.push(name);
    }
    pruneOldBackups();
  } catch (err) {
    console.warn('[Backup] Backup failed:', err.message);
  }
  return result;
}

/**
 * Returns the newest valid backup copy of a data file, or null.
 */
function getLatestBackup(fileName) {
  const days = listBackupDays().reverse();
  for (const day of days) {
    const candidate = path.join(BACKUP_ROOT, day, fileName);
    if (fs.existsSync(candidate) && isValidJsonFile(candidate)) {
      return candidate;
    }
  }
  return null;
}

module.exports = {
  BACKUP_ROOT,
  KEEP_DAYS,
  backupNow,
  getLatestBackup,
  pruneOldBackups,
  listBackupDays
};
