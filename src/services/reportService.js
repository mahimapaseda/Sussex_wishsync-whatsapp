const ExcelJS = require('exceljs');
const config = require('../config/env');
const ledger = require('./ledger');
const settings = require('./settings');
const googleSheets = require('./googleSheets');
const birthdayMatcher = require('./birthdayMatcher');

const OTHER_BUCKET_ID = '__other__';
const OTHER_BUCKET_NAME = 'Manual / Other';
const BRAND_NAVY = 'FF1B365D';

function normalizeName(str) {
  return String(str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function isWithinRange(dateString, from, to) {
  if (!dateString || typeof dateString !== 'string') return false;
  const day = dateString.substring(0, 10);
  return day >= from && day <= to;
}

function toDisplayDate(isoDate) {
  const [y, m, d] = String(isoDate).split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Resolves which summary row a ledger/student record belongs to.
 * Older ledger records have no branchId, so fall back to a case-insensitive branch name match.
 */
function resolveBucketId(record, branches) {
  if (record.branchId && branches.some(b => b.id === record.branchId)) {
    return record.branchId;
  }
  const recordName = normalizeName(record.branch);
  if (recordName) {
    const match = branches.find(b => normalizeName(b.name) === recordName);
    if (match) return match.id;
  }
  return OTHER_BUCKET_ID;
}

/**
 * Builds per-branch summary rows. Sent and failed counts respect the date range;
 * pending and upcoming counts are a point-in-time snapshot.
 */
function aggregateSummary({
  sentRecords = [],
  failedRecords = [],
  todayList = [],
  upcomingList = [],
  branches = [],
  from,
  to,
  branchFilter = 'ALL'
}) {
  const filterAll = !branchFilter || branchFilter === 'ALL';
  const rowsById = new Map();

  branches
    .filter(b => filterAll || b.id === branchFilter)
    .forEach(b => {
      rowsById.set(b.id, { id: b.id, branch: b.name, sent: 0, failed: 0, pendingToday: 0, upcoming: 0 });
    });

  if (filterAll) {
    rowsById.set(OTHER_BUCKET_ID, { id: OTHER_BUCKET_ID, branch: OTHER_BUCKET_NAME, sent: 0, failed: 0, pendingToday: 0, upcoming: 0 });
  }

  const addTo = (record, field) => {
    const row = rowsById.get(resolveBucketId(record, branches));
    if (row) row[field]++;
  };

  sentRecords
    .filter(r => r.status === 'SENT' && isWithinRange(r.dateSent, from, to))
    .forEach(r => addTo(r, 'sent'));

  failedRecords
    .filter(f => isWithinRange(f.date, from, to))
    .forEach(f => addTo(f, 'failed'));

  todayList
    .filter(s => s.status === 'PENDING_TODAY')
    .forEach(s => addTo(s, 'pendingToday'));

  upcomingList.forEach(s => addTo(s, 'upcoming'));

  let rows = Array.from(rowsById.values());
  const other = rows.find(r => r.id === OTHER_BUCKET_ID);
  if (other && other.sent + other.failed + other.pendingToday + other.upcoming === 0) {
    rows = rows.filter(r => r.id !== OTHER_BUCKET_ID);
  }

  const totals = rows.reduce((acc, r) => ({
    sent: acc.sent + r.sent,
    failed: acc.failed + r.failed,
    pendingToday: acc.pendingToday + r.pendingToday,
    upcoming: acc.upcoming + r.upcoming
  }), { sent: 0, failed: 0, pendingToday: 0, upcoming: 0 });

  return { rows, totals };
}

function formatColomboTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: config.TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
}

/**
 * Creates the styled "Summary" workbook.
 */
function buildSummaryWorkbook(summary, meta = {}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'WishSync';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Summary');
  sheet.columns = [
    { key: 'branch', width: 44 },
    { key: 'sent', width: 16 },
    { key: 'failed', width: 18 },
    { key: 'pendingToday', width: 18 },
    { key: 'upcoming', width: 20 }
  ];

  const titleRow = sheet.addRow(['WishSync Birthday Report - Sussex College Network']);
  titleRow.font = { bold: true, size: 14, color: { argb: BRAND_NAVY } };
  sheet.mergeCells(`A${titleRow.number}:E${titleRow.number}`);

  sheet.addRow(['Period', `${toDisplayDate(meta.from)} - ${toDisplayDate(meta.to)}`]);
  sheet.addRow(['Branch', meta.branchLabel || 'All Branches']);
  sheet.addRow(['Generated at', `${meta.generatedAt || formatColomboTimestamp()} (${config.TIMEZONE})`]);
  [2, 3, 4].forEach(n => { sheet.getRow(n).getCell(1).font = { bold: true }; });
  sheet.addRow([]);

  const headerRow = sheet.addRow(['Branch', 'Wishes Sent', 'Failed Attempts', 'Pending Today', 'Upcoming (7 Days)']);
  headerRow.eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_NAVY } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  headerRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };
  sheet.views = [{ state: 'frozen', ySplit: headerRow.number }];

  const thinBorder = { style: 'thin', color: { argb: 'FFD1D5DB' } };
  const border = { top: thinBorder, left: thinBorder, bottom: thinBorder, right: thinBorder };

  summary.rows.forEach(r => {
    const row = sheet.addRow([r.branch, r.sent, r.failed, r.pendingToday, r.upcoming]);
    row.eachCell(cell => { cell.border = border; });
  });

  const totalRow = sheet.addRow([
    'Total',
    summary.totals.sent,
    summary.totals.failed,
    summary.totals.pendingToday,
    summary.totals.upcoming
  ]);
  totalRow.eachCell(cell => {
    cell.font = { bold: true };
    cell.border = border;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
  });

  for (let r = headerRow.number + 1; r <= totalRow.number; r++) {
    for (let c = 2; c <= 5; c++) {
      const cell = sheet.getRow(r).getCell(c);
      cell.numFmt = '#,##0';
      cell.alignment = { horizontal: 'center' };
    }
  }

  sheet.addRow([]);
  const notes = [
    'Wishes Sent and Failed Attempts cover the selected period.',
    'Pending Today and Upcoming (7 Days) are a snapshot taken when this report was generated.'
  ];
  if (meta.snapshotWarning) {
    notes.push(`Snapshot unavailable: ${meta.snapshotWarning}`);
  }
  notes.forEach(text => {
    const row = sheet.addRow([text]);
    row.getCell(1).font = { italic: true, size: 9, color: { argb: 'FF6B7280' } };
    sheet.mergeCells(`A${row.number}:E${row.number}`);
  });

  return workbook;
}

/**
 * Loads ledger + live roster snapshot and returns the report as an .xlsx buffer.
 */
async function generateExcelReport({ from, to, branch = 'ALL' }) {
  const userSettings = settings.loadSettings();
  const branches = userSettings.branches || [];

  let todayList = [];
  let upcomingList = [];
  let snapshotWarning = null;

  try {
    const sheetData = await googleSheets.fetchStudentsFromSheet();
    if (sheetData.status === 'CONNECTED') {
      const processed = birthdayMatcher.processStudentRecords(sheetData.students, {
        carryOverMissedBirthdays: userSettings.carryOverMissedBirthdays !== false,
        includeSundayCatchUp: userSettings.carryOverMissedBirthdays !== false,
        lastRunDate: ledger.getLastRunDate()
      });
      todayList = processed.today;
      upcomingList = processed.upcoming;
    } else {
      snapshotWarning = sheetData.warning || sheetData.message || 'Google Sheets is not connected.';
    }
  } catch (err) {
    snapshotWarning = err.message;
  }

  const summary = aggregateSummary({
    sentRecords: ledger.getAllSentRecords(),
    failedRecords: ledger.getFailedRecords(),
    todayList,
    upcomingList,
    branches,
    from,
    to,
    branchFilter: branch
  });

  const selectedBranch = branches.find(b => b.id === branch);
  const workbook = buildSummaryWorkbook(summary, {
    from,
    to,
    branchLabel: selectedBranch ? selectedBranch.name : 'All Branches',
    snapshotWarning
  });

  return workbook.xlsx.writeBuffer();
}

module.exports = {
  aggregateSummary,
  buildSummaryWorkbook,
  generateExcelReport,
  OTHER_BUCKET_NAME
};
