const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Isolated data folder: never touches real WishSync data
const tempAppData = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsync-test-ledger-'));
process.env.APPDATA = tempAppData;

const config = require('../src/config/env');
const backup = require('../src/services/backup');
const ledger = require('../src/services/ledger');
const settings = require('../src/services/settings');

console.log('--- Ledger, backup & recovery tests ---');

(function run() {
  assert.ok(config.DATA_DIR.startsWith(tempAppData), 'tests must use the temporary data dir');

  console.log('\n[Test 1] Backups copy only valid JSON:');
  {
    ledger.recordSent({
      phone: '94771230001', name: 'Backup Student', branch: 'College', branchId: 'b1',
      year: 2026, date: '2026-05-01', message: 'hi', method: 'unit-test'
    });
    const first = backup.backupNow();
    assert.ok(first.copied.includes('sent_log.json'));

    // Corrupt the ledger, then run another backup: the good backup must survive
    fs.writeFileSync(config.SENT_LOG_PATH, '{ this is not json', 'utf8');
    const second = backup.backupNow();
    assert.ok(second.skipped.includes('sent_log.json'));
    const latest = backup.getLatestBackup('sent_log.json');
    assert.ok(latest, 'a valid backup must still be available');
    assert.ok(JSON.parse(fs.readFileSync(latest, 'utf8')).records['94771230001_2026']);
    console.log('  ✓ Corrupted file was not copied over the good backup');
  }

  console.log('\n[Test 2] Corrupted ledger is restored from backup (history not lost):');
  {
    // The ledger on disk is currently corrupt
    assert.strictEqual(ledger.hasBeenSentThisYear('94771230001', 2026), true);
    const files = fs.readdirSync(config.DATA_DIR);
    assert.ok(files.some(f => /^sent_log\.corrupt-.*\.json$/.test(f)), 'damaged ledger should be preserved');
    console.log('  ✓ History restored and damaged file kept aside');
  }

  console.log('\n[Test 3] Corrupted ledger with no backup starts clean without crashing:');
  {
    fs.rmSync(backup.BACKUP_ROOT, { recursive: true, force: true });
    fs.writeFileSync(config.SENT_LOG_PATH, '', 'utf8');
    const data = ledger.readLedger();
    assert.deepStrictEqual(data.records, {});
    console.log('  ✓ Empty/invalid ledger without backup handled');
  }

  console.log('\n[Test 4] Corrupted settings.json is restored from backup:');
  {
    settings.updateSettings({ template: 'Backup template {first_name}' });
    backup.backupNow();
    fs.writeFileSync(path.join(config.DATA_DIR, 'settings.json'), '{{{{', 'utf8');
    const restored = settings.loadSettings();
    assert.strictEqual(restored.template, 'Backup template {first_name}');
    console.log('  ✓ Settings restored from backup after corruption');
  }

  console.log('\n[Test 5] Siblings sharing one phone number are tracked separately:');
  {
    fs.rmSync(backup.BACKUP_ROOT, { recursive: true, force: true });
    fs.writeFileSync(config.SENT_LOG_PATH, JSON.stringify({ records: {}, updatedAt: new Date().toISOString() }), 'utf8');
    const phone = '94771239999';
    const year = 2026;

    ledger.recordSent({ phone, name: 'Kasun Perera', year, date: '2026-05-01', message: 'hi' });
    // First student keeps the legacy key -> older WishSync versions can still read the data
    assert.ok(ledger.readLedger().records[`${phone}_${year}`], 'first student uses the legacy key');

    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Kasun Perera'), true);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'kasun  perera'), true, 'spacing/case tolerant');
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Nimali Perera'), false, 'sibling is still pending');
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year), true, 'name-less (legacy) lookups behave as before');

    ledger.recordSent({ phone, name: 'Nimali Perera', year, date: '2026-05-01', message: 'hi' });
    const keys = Object.keys(ledger.readLedger().records);
    assert.strictEqual(keys.length, 2, 'two separate records');
    assert.ok(keys.includes(ledger.getNamedRecordKey(phone, year, 'Nimali Perera')));
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Nimali Perera'), true);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Kasun Perera'), true);

    // Re-recording the same student must not create a third record
    ledger.recordSent({ phone, name: 'Nimali Perera', year, date: '2026-05-02', message: 'hi again' });
    assert.strictEqual(Object.keys(ledger.readLedger().records).length, 2);

    // Clearing one sibling leaves the other untouched
    assert.strictEqual(ledger.clearSentRecord(phone, year, 'Nimali Perera'), true);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Nimali Perera'), false);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, year, 'Kasun Perera'), true);
    console.log('  ✓ Sibling wishes are independent; first record keeps legacy key; clear by name works');
  }

  console.log('\n[Test 6] Legacy ledger entries keep matching after upgrade:');
  {
    const phone = '94770001111';
    const legacy = {
      records: {
        [`${phone}_2026`]: { key: `${phone}_2026`, phone, name: 'Amal Silva', year: 2026, dateSent: '2026-01-01', status: 'SENT' }
      }
    };
    fs.writeFileSync(config.SENT_LOG_PATH, JSON.stringify(legacy), 'utf8');
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, 2026, 'Amal Silva'), true);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, 2026, 'Amal S.'), true, 'same first name still matches');
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, 2026, 'Sunil Silva'), false);
    assert.strictEqual(ledger.clearSentRecord(phone, 2026, 'Amal Silva'), true);
    assert.strictEqual(ledger.hasBeenSentThisYear(phone, 2026, 'Amal Silva'), false);
    console.log('  ✓ Records written by older versions are still recognised');
  }

  console.log('\n[Test 7] Failure classification & earliest send time:');
  {
    const whatsapp = require('../src/services/whatsappClient');
    const matcher = require('../src/services/birthdayMatcher');
    assert.strictEqual(whatsapp.isRetryableFailure('Invalid phone number for student X: 123'), false);
    assert.strictEqual(whatsapp.isRetryableFailure('WhatsApp number +9477 is not registered on WhatsApp.'), false);
    assert.strictEqual(whatsapp.isRetryableFailure('WhatsApp client not ready (Status: INITIALIZING).'), true);
    assert.strictEqual(whatsapp.isRetryableFailure('Network error'), true);

    // 2026-06-15 03:30 UTC == 09:00 in Asia/Colombo (UTC+5:30)
    const now = new Date(Date.UTC(2026, 5, 15, 3, 30, 0));
    assert.strictEqual(matcher.getCurrentTimeInTimezone('Asia/Colombo', now), 9 * 60);
    assert.strictEqual(matcher.parseClockTime('08:30'), 510);
    assert.strictEqual(matcher.parseClockTime(''), null);
    assert.strictEqual(matcher.parseClockTime('25:00'), null);
    assert.strictEqual(matcher.isAfterEarliestSendTime('', 'Asia/Colombo', now), true, 'feature off by default');
    assert.strictEqual(matcher.isAfterEarliestSendTime('08:30', 'Asia/Colombo', now), true);
    assert.strictEqual(matcher.isAfterEarliestSendTime('09:00', 'Asia/Colombo', now), true);
    assert.strictEqual(matcher.isAfterEarliestSendTime('09:01', 'Asia/Colombo', now), false);

    assert.strictEqual(settings.updateSettings({ earliestSendTime: '8:30' }).earliestSendTime, '08:30');
    assert.throws(() => settings.updateSettings({ earliestSendTime: 'tomorrow' }), /HH:MM/);
    assert.strictEqual(settings.updateSettings({ earliestSendTime: '' }).earliestSendTime, '');
    console.log('  ✓ Retryable vs non-retryable failures, earliest-send-time maths and validation');
  }

  console.log('\n[Test 8] Pacing settings are honoured:');
  {
    const whatsapp = require('../src/services/whatsappClient');
    settings.updateSettings({ minDispatchDelayMs: 1000, maxDispatchDelayMs: 1000 });
    assert.strictEqual(whatsapp.getRandomDelay(), 1000);
    settings.updateSettings({ minDispatchDelayMs: 4000, maxDispatchDelayMs: 2000 });
    assert.ok(whatsapp.getRandomDelay() >= 4000, 'max below min is raised to min');
    assert.strictEqual(whatsapp.getRandomDelay(5, 5), 5, 'explicit arguments still win');
    console.log('  ✓ Delay between messages comes from settings');
  }

  console.log('\n==========================================');
  console.log('  ✅ LEDGER / BACKUP TESTS PASSED');
  console.log('==========================================');
})();
