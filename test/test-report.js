const assert = require('assert');
const ExcelJS = require('exceljs');
const { aggregateSummary, buildSummaryWorkbook, OTHER_BUCKET_NAME } = require('../src/services/reportService');

console.log('--- WishSync Excel Report Unit Tests ---');

const branches = [
  { id: 'branch_a', name: 'AMBALANGODA - New Admission Inquiries' },
  { id: 'branch_b', name: 'GALLE - New Admission Inquiries' }
];

const sentRecords = [
  { status: 'SENT', branchId: 'branch_a', branch: 'AMBALANGODA - New Admission Inquiries', dateSent: '2026-12-01' },
  { status: 'SENT', branchId: 'branch_a', branch: 'AMBALANGODA - New Admission Inquiries', dateSent: '2026-12-10' },
  { status: 'SENT', branchId: 'branch_a', branch: 'AMBALANGODA - New Admission Inquiries', dateSent: '2026-11-30' },
  // Older record without branchId, matched by name (case/spacing differences)
  { status: 'SENT', branch: 'galle  - new admission inquiries', dateSent: '2026-12-05' },
  // Manual send with no matching branch
  { status: 'SENT', branch: 'Sussex College Network', dateSent: '2026-12-06' },
  // Out of range
  { status: 'SENT', branchId: 'branch_b', dateSent: '2026-12-11' }
];

const failedRecords = [
  { branchId: 'branch_b', date: '2026-12-02' },
  { branchId: 'branch_b', date: '2026-12-10' },
  { branchId: 'branch_a', date: '2025-12-10' }
];

const todayList = [
  { status: 'PENDING_TODAY', branchId: 'branch_a' },
  { status: 'SENT_TODAY', branchId: 'branch_a' },
  { status: 'PENDING_TODAY', branchId: 'branch_b' }
];

const upcomingList = [
  { status: 'UPCOMING', branchId: 'branch_b' },
  { status: 'UPCOMING', branchId: 'branch_b' }
];

const base = { sentRecords, failedRecords, todayList, upcomingList, branches, from: '2026-12-01', to: '2026-12-10' };

// 1. All branches with date range boundaries
console.log('1. Testing aggregateSummary for all branches...');
const all = aggregateSummary({ ...base, branchFilter: 'ALL' });
const rowA = all.rows.find(r => r.id === 'branch_a');
const rowB = all.rows.find(r => r.id === 'branch_b');
const other = all.rows.find(r => r.branch === OTHER_BUCKET_NAME);
assert.deepStrictEqual(
  { sent: rowA.sent, failed: rowA.failed, pendingToday: rowA.pendingToday, upcoming: rowA.upcoming },
  { sent: 2, failed: 0, pendingToday: 1, upcoming: 0 }
);
assert.deepStrictEqual(
  { sent: rowB.sent, failed: rowB.failed, pendingToday: rowB.pendingToday, upcoming: rowB.upcoming },
  { sent: 1, failed: 2, pendingToday: 1, upcoming: 2 }
);
assert.ok(other, 'Manual / Other row should exist when it has data');
assert.strictEqual(other.sent, 1);
assert.deepStrictEqual(all.totals, { sent: 4, failed: 2, pendingToday: 2, upcoming: 2 });
console.log('   OK: date range, name fallback, Other bucket and totals are correct.');

// 2. Single branch filter
console.log('2. Testing branch filter...');
const onlyB = aggregateSummary({ ...base, branchFilter: 'branch_b' });
assert.strictEqual(onlyB.rows.length, 1);
assert.strictEqual(onlyB.rows[0].id, 'branch_b');
assert.deepStrictEqual(onlyB.totals, { sent: 1, failed: 2, pendingToday: 1, upcoming: 2 });
console.log('   OK: branch filter limits rows and totals.');

// 3. Empty Other bucket is hidden
console.log('3. Testing empty Other bucket is omitted...');
const noOther = aggregateSummary({ ...base, sentRecords: sentRecords.filter(r => r.branch !== 'Sussex College Network'), branchFilter: 'ALL' });
assert.ok(!noOther.rows.some(r => r.branch === OTHER_BUCKET_NAME));
console.log('   OK: Other row omitted when empty.');

// 4. Workbook generation
console.log('4. Testing buildSummaryWorkbook...');
(async () => {
  const workbook = buildSummaryWorkbook(all, { from: '2026-12-01', to: '2026-12-10', branchLabel: 'All Branches' });
  const buffer = await workbook.xlsx.writeBuffer();
  assert.ok(buffer && buffer.byteLength > 0, 'Workbook buffer should not be empty');

  const reloaded = new ExcelJS.Workbook();
  await reloaded.xlsx.load(buffer);
  const sheet = reloaded.getWorksheet('Summary');
  assert.ok(sheet, 'Summary sheet should exist');

  let totalRowValues = null;
  sheet.eachRow(row => {
    if (row.getCell(1).value === 'Total') totalRowValues = row.values.slice(1, 6);
  });
  assert.deepStrictEqual(totalRowValues, ['Total', 4, 2, 2, 2]);
  assert.strictEqual(sheet.getRow(2).getCell(2).value, '01/12/2026 - 10/12/2026');
  console.log('   OK: workbook contains Summary sheet with correct totals.');

  console.log('\n>>> All WishSync Excel report tests passed successfully! <<<');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
