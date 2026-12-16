const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.APPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsync-test-secure-'));

const secureStore = require('../src/services/secureStore');
const config = require('../src/config/env');

console.log('--- Secure token storage tests ---');

// A fake "safeStorage" (reversible, obviously not secure) to exercise all code paths in plain Node
const fakeStorage = {
  available: true,
  isEncryptionAvailable() { return this.available; },
  encryptString(text) { return Buffer.from(Buffer.from(text, 'utf8').toString('base64').split('').reverse().join(''), 'utf8'); },
  decryptString(buf) { return Buffer.from(buf.toString('utf8').split('').reverse().join(''), 'base64').toString('utf8'); }
};

const filePath = path.join(config.DATA_DIR, 'test_token.json');
const sample = { access_token: 'ya29.secret', refresh_token: '1//refresh-secret', userEmail: 'a@b.lk', scope: 'x' };

console.log('\n[Test 1] Plain Node fallback (no Electron): behaves exactly like before');
secureStore.setSafeStorageForTests(null);
assert.strictEqual(secureStore.isEncryptionAvailable(), false);
secureStore.writeJson(filePath, sample);
const plainText = fs.readFileSync(filePath, 'utf8');
assert.ok(plainText.includes('ya29.secret'), 'stored in plaintext without Electron');
assert.deepStrictEqual(secureStore.readJson(filePath), sample);
assert.strictEqual(secureStore.migrateFile(filePath), false, 'no migration without encryption');
console.log('  ✓ plaintext fallback');

console.log('\n[Test 2] Migration encrypts plaintext and keeps a safety copy');
secureStore.setSafeStorageForTests(fakeStorage);
assert.strictEqual(secureStore.migrateFile(filePath), true);
const encryptedText = fs.readFileSync(filePath, 'utf8');
assert.ok(!encryptedText.includes('ya29.secret') && !encryptedText.includes('refresh-secret'), 'secrets are not visible on disk');
assert.ok(secureStore.isEncryptedFile(filePath));
assert.ok(fs.existsSync(filePath + secureStore.BACKUP_SUFFIX), 'pre-encryption backup exists');
assert.deepStrictEqual(secureStore.readJson(filePath), sample, 'decrypts to the original data');
assert.strictEqual(secureStore.migrateFile(filePath), false, 'migration is idempotent');
console.log('  ✓ migration + round trip');

console.log('\n[Test 3] Encrypted file that cannot be decrypted is reported, not mangled');
fakeStorage.available = false;
assert.throws(() => secureStore.readJson(filePath), (e) => e.code === 'ENCRYPTED_UNAVAILABLE');
fakeStorage.available = true;
assert.deepStrictEqual(secureStore.readJson(filePath), sample);
console.log('  ✓ ENCRYPTED_UNAVAILABLE signalled when decryption is not possible');

console.log('\n[Test 4] Old safety copy is pruned after 7 days');
const bak = filePath + secureStore.BACKUP_SUFFIX;
secureStore.pruneMigrationBackup(filePath);
assert.ok(fs.existsSync(bak), 'fresh copy is kept');
const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
fs.utimesSync(bak, old, old);
secureStore.pruneMigrationBackup(filePath);
assert.ok(!fs.existsSync(bak), 'old copy removed');
console.log('  ✓ safety copy expires');

console.log('\n[Test 5] googleAuth keeps working with plain and encrypted token files');
secureStore.setSafeStorageForTests(fakeStorage);
const googleAuth = require('../src/services/googleAuth');
fs.writeFileSync(googleAuth.TOKEN_PATH, JSON.stringify({ access_token: 'a1', refresh_token: 'r1', userEmail: 'x@y.lk', scope: 'https://www.googleapis.com/auth/spreadsheets.readonly' }), 'utf8');
assert.strictEqual(googleAuth.migrateTokenStorage(), true);
assert.ok(!fs.readFileSync(googleAuth.TOKEN_PATH, 'utf8').includes('r1'));
const status = googleAuth.getAuthStatus();
assert.strictEqual(status.userEmail, 'x@y.lk');
assert.strictEqual(status.signedIn, true);

// An access-token-only refresh payload must keep the stored refresh token (and stay encrypted)
googleAuth.saveTokens({ access_token: 'a2', expiry_date: Date.now() + 3600000 });
assert.ok(secureStore.isEncryptedFile(googleAuth.TOKEN_PATH), 'still encrypted after save');
const afterRefresh = googleAuth.loadStoredTokens();
assert.strictEqual(afterRefresh.access_token, 'a2');
assert.strictEqual(afterRefresh.refresh_token, 'r1');
assert.strictEqual(afterRefresh.userEmail, 'x@y.lk');

// An encrypted token that cannot be decrypted right now must not be overwritten by a partial payload
fakeStorage.available = false;
const before = fs.readFileSync(googleAuth.TOKEN_PATH, 'utf8');
assert.strictEqual(googleAuth.saveTokens({ access_token: 'a3' }), null, 'partial save is refused');
assert.strictEqual(fs.readFileSync(googleAuth.TOKEN_PATH, 'utf8'), before, 'file untouched');
fakeStorage.available = true;
assert.strictEqual(googleAuth.loadStoredTokens().refresh_token, 'r1', 'refresh token survived');
console.log('  ✓ googleAuth reads/migrates/saves encrypted tokens and never drops the refresh token');

secureStore.setSafeStorageForTests(undefined);
console.log('\n==========================================');
console.log('  ✅ SECURE STORE TESTS PASSED');
console.log('==========================================');
