/**
 * Real DPAPI check. Run with:  npx electron test/electron-secure-store.js
 * (plain `node` cannot load Electron's safeStorage). Exits 0 on success.
 */
const { app } = require('electron');
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.APPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsync-test-electron-secure-'));

app.whenReady().then(() => {
  try {
    const secureStore = require('../src/services/secureStore');
    const config = require('../src/config/env');
    assert.strictEqual(secureStore.isEncryptionAvailable(), true, 'safeStorage should be available on Windows');

    const file = path.join(config.DATA_DIR, 'google_token.json');
    const sample = { access_token: 'ya29.real', refresh_token: '1//real-refresh', userEmail: 'client@sussex.lk' };
    fs.writeFileSync(file, JSON.stringify(sample, null, 2), 'utf8');

    assert.strictEqual(secureStore.migrateFile(file), true);
    const onDisk = fs.readFileSync(file, 'utf8');
    assert.ok(!onDisk.includes('real-refresh') && !onDisk.includes('ya29.real'), 'plaintext must not be on disk');
    assert.deepStrictEqual(secureStore.readJson(file), sample);
    assert.ok(fs.existsSync(file + secureStore.BACKUP_SUFFIX));

    console.log('ELECTRON SAFESTORAGE TEST PASSED');
    app.exit(0);
  } catch (err) {
    console.error('ELECTRON SAFESTORAGE TEST FAILED:', err);
    app.exit(1);
  }
});
