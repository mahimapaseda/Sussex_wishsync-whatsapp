const fs = require('fs');
const path = require('path');

/**
 * Encrypts small JSON files (the Google sign-in token) at rest using Electron's safeStorage (Windows DPAPI,
 * tied to the Windows user). Outside Electron (tests, `node src/index.js`) it transparently falls back to the
 * previous plaintext behaviour, so nothing changes for those environments.
 *
 * On disk an encrypted file looks like: { "wishsyncEncrypted": 1, "data": "<base64>" }
 * Plain files written by older versions are still read, and migrated on startup (see migrateFile).
 */

const ENVELOPE_VERSION = 1;
const BACKUP_SUFFIX = '.pre-encryption.bak';
const BACKUP_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

let safeStorageOverride; // tests only

function getSafeStorage() {
  if (safeStorageOverride !== undefined) return safeStorageOverride;
  try {
    const electron = require('electron');
    // In plain Node, require('electron') is just the path to the executable (a string)
    if (electron && typeof electron === 'object' && electron.safeStorage) {
      return electron.safeStorage;
    }
  } catch (e) {}
  return null;
}

function setSafeStorageForTests(provider) {
  safeStorageOverride = provider;
}

function isEncryptionAvailable() {
  const storage = getSafeStorage();
  try {
    return Boolean(storage && storage.isEncryptionAvailable());
  } catch (e) {
    return false;
  }
}

function isEnvelope(value) {
  return Boolean(value && typeof value === 'object' && value.wishsyncEncrypted === ENVELOPE_VERSION && typeof value.data === 'string');
}

function isEncryptedFile(filePath) {
  try {
    return isEnvelope(JSON.parse(fs.readFileSync(filePath, 'utf8')));
  } catch (e) {
    return false;
  }
}

/**
 * Reads a JSON file that may be plain or encrypted. Returns null when the file does not exist.
 * Throws an Error with code ENCRYPTED_UNAVAILABLE if the file is encrypted but cannot be decrypted right now.
 */
function readJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!isEnvelope(parsed)) return parsed;

  if (!isEncryptionAvailable()) {
    const err = new Error('Encrypted data cannot be read in this environment.');
    err.code = 'ENCRYPTED_UNAVAILABLE';
    throw err;
  }
  try {
    const decrypted = getSafeStorage().decryptString(Buffer.from(parsed.data, 'base64'));
    return JSON.parse(decrypted);
  } catch (e) {
    const err = new Error(`Could not decrypt stored data: ${e.message}`);
    err.code = 'ENCRYPTED_UNAVAILABLE';
    throw err;
  }
}

/**
 * Writes JSON, encrypted when possible (atomic replace), plaintext otherwise.
 */
function writeJson(filePath, value) {
  let content = null;
  if (isEncryptionAvailable()) {
    try {
      const encrypted = getSafeStorage().encryptString(JSON.stringify(value));
      content = JSON.stringify({
        wishsyncEncrypted: ENVELOPE_VERSION,
        data: Buffer.from(encrypted).toString('base64')
      });
    } catch (err) {
      // Never lose a sign-in because encryption failed: fall back to the previous plaintext behaviour
      console.warn('[SecureStore] Encryption failed, storing without encryption:', err.message);
    }
  }
  if (content === null) {
    content = JSON.stringify(value, null, 2);
  }
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, filePath);
}

/**
 * One-time migration of a plaintext file to the encrypted format. A copy of the original is kept as
 * "<file>.pre-encryption.bak" (removed automatically after 7 days) in case the user needs to roll back.
 * Returns true when the file was migrated.
 */
function migrateFile(filePath) {
  try {
    if (!isEncryptionAvailable() || !fs.existsSync(filePath)) return false;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (isEnvelope(parsed)) return false;

    const backupPath = `${filePath}${BACKUP_SUFFIX}`;
    if (!fs.existsSync(backupPath)) {
      fs.copyFileSync(filePath, backupPath);
    }
    writeJson(filePath, parsed);

    // Verify the round trip before trusting it; otherwise restore the plaintext original
    const check = readJson(filePath);
    if (JSON.stringify(check) !== JSON.stringify(parsed)) {
      fs.copyFileSync(backupPath, filePath);
      console.warn(`[SecureStore] Round-trip check failed for ${path.basename(filePath)}; plaintext restored.`);
      return false;
    }
    console.log(`[SecureStore] ${path.basename(filePath)} is now encrypted at rest.`);
    return true;
  } catch (err) {
    console.warn(`[SecureStore] Migration skipped for ${path.basename(filePath)}:`, err.message);
    return false;
  }
}

/**
 * Deletes the plaintext safety copy once it is older than a week.
 */
function pruneMigrationBackup(filePath) {
  try {
    const backupPath = `${filePath}${BACKUP_SUFFIX}`;
    if (!fs.existsSync(backupPath)) return;
    if (Date.now() - fs.statSync(backupPath).mtimeMs > BACKUP_MAX_AGE_MS) {
      fs.unlinkSync(backupPath);
      console.log(`[SecureStore] Removed old plaintext safety copy ${path.basename(backupPath)}.`);
    }
  } catch (e) {}
}

module.exports = {
  isEncryptionAvailable,
  isEncryptedFile,
  isEnvelope,
  readJson,
  writeJson,
  migrateFile,
  pruneMigrationBackup,
  setSafeStorageForTests,
  BACKUP_SUFFIX
};
