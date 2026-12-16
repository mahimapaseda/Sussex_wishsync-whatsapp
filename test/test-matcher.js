const assert = require('assert');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Never touch real WishSync data: run against an isolated temporary APPDATA
if (!process.env.WISHSYNC_TEST_KEEP_APPDATA) {
  process.env.APPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsync-test-matcher-'));
}

const matcher = require('../src/services/birthdayMatcher');
const ledger = require('../src/services/ledger');
const googleSheets = require('../src/services/googleSheets');
const config = require('../src/config/env');

const originalLedger = fs.existsSync(config.SENT_LOG_PATH) ? fs.readFileSync(config.SENT_LOG_PATH, 'utf8') : null;

console.log('--- Starting SheetPulse Test Suite ---');

// 1. Phone Sanitization Tests
console.log('\n[Test 1] Sri Lankan Phone Number Sanitization:');
{
  const p1 = matcher.sanitizePhoneNumber('0771234567');
  assert.strictEqual(p1.sanitized, '94771234567');
  assert.strictEqual(p1.isValid, true);
  console.log('  ✓ 0771234567 -> 94771234567 (Valid)');

  const p2 = matcher.sanitizePhoneNumber('+94 71 234 5678');
  assert.strictEqual(p2.sanitized, '94712345678');
  assert.strictEqual(p2.isValid, true);
  console.log('  ✓ +94 71 234 5678 -> 94712345678 (Valid)');

  const p3 = matcher.sanitizePhoneNumber('076-987-6543');
  assert.strictEqual(p3.sanitized, '94769876543');
  assert.strictEqual(p3.isValid, true);
  console.log('  ✓ 076-987-6543 -> 94769876543 (Valid)');

  const p4 = matcher.sanitizePhoneNumber('785551234');
  assert.strictEqual(p4.sanitized, '94785551234');
  assert.strictEqual(p4.isValid, true);
  console.log('  ✓ 785551234 -> 94785551234 (Valid)');

  const p5 = matcher.sanitizePhoneNumber('invalid');
  assert.strictEqual(p5.isValid, false);
  console.log('  ✓ invalid string flagged as invalid');
}

// 2. Date of Birth Parser Tests
console.log('\n[Test 2] Multi-format Date of Birth Parsing:');
{
  const d1 = matcher.parseDateOfBirth('09/11/2006');
  assert.strictEqual(d1.day, 9);
  assert.strictEqual(d1.month, 11);
  assert.strictEqual(d1.year, 2006);
  assert.strictEqual(d1.isValid, true);
  console.log('  ✓ 09/11/2006 (DD/MM/YYYY) -> Day: 9, Month: 11, Year: 2006');

  const d2 = matcher.parseDateOfBirth('1998-11-09');
  assert.strictEqual(d2.day, 9);
  assert.strictEqual(d2.month, 11);
  assert.strictEqual(d2.year, 1998);
  assert.strictEqual(d2.isValid, true);
  console.log('  ✓ 1998-11-09 (ISO YYYY-MM-DD) -> Day: 9, Month: 11, Year: 1998');

  const d3 = matcher.parseDateOfBirth('25-03-2002');
  assert.strictEqual(d3.day, 25);
  assert.strictEqual(d3.month, 3);
  assert.strictEqual(d3.year, 2002);
  assert.strictEqual(d3.isValid, true);
  console.log('  ✓ 25-03-2002 (DD-MM-YYYY) -> Day: 25, Month: 3, Year: 2002');
}

// 3. Message Template Formatter
console.log('\n[Test 3] Template Token Replacement:');
{
  const template = 'Hello {first_name} ({name}), from {branch}! You are turning {age}.';
  const student = { name: 'Kavindu Perera', branch: 'College', age: 20 };
  const formatted = matcher.formatMessage(template, student);
  assert.strictEqual(formatted, 'Hello Kavindu (Kavindu Perera), from College! You are turning 20.');
  console.log('  ✓ Formatted output:', formatted);
}

// 4. Ledger Deduplication Tests
console.log('\n[Test 4] Ledger & Deduplication:');
{
  const testPhone = `9477${Math.floor(1000000 + Math.random() * 9000000)}`;
  const testYear = 2026;

  // Ensure clean start for random test phone
  assert.strictEqual(ledger.hasBeenSentThisYear(testPhone, testYear), false);
  console.log(`  ✓ Initially hasBeenSentThisYear is false for test phone ${testPhone}`);

  ledger.recordSent({
    phone: testPhone,
    name: 'Unit Test Student',
    branch: 'Kuliyapitiya',
    branchId: 'branch_kul',
    year: testYear,
    date: '2026-11-09',
    message: 'Test message',
    method: 'unit-test'
  });

  assert.strictEqual(ledger.hasBeenSentThisYear(testPhone, testYear), true);
  console.log('  ✓ After recordSent, hasBeenSentThisYear is true');

  // Check that records persist and can be retrieved by date and cleared back to pending
  const records = ledger.getAllSentRecords();
  const found = records.find(r => r.phone === testPhone && r.year === testYear);
  assert.ok(found);
  assert.strictEqual(found.branch, 'Kuliyapitiya');
  assert.strictEqual(found.branchId, 'branch_kul');
  const byDate = ledger.getSentRecordsByDate('2026-11-09');
  assert.ok(byDate.some(r => r.phone === testPhone));
  console.log('  ✓ Record retrieved from ledger file and filtered by date successfully');

  assert.strictEqual(ledger.clearSentRecord(testPhone, testYear), true);
  assert.strictEqual(ledger.hasBeenSentThisYear(testPhone, testYear), false);
  console.log('  ✓ clearSentRecord resets student back to pending');
}

// 5. Dynamic Header Matching
console.log('\n[Test 5] Dynamic Google Sheets Column Identification:');
{
  const header = ['ID', 'Student Name', 'Branch / Center', 'Date of Birth (DOB)', 'WhatsApp Contact Number'];
  const mapping = googleSheets.identifyColumns(header);
  assert.strictEqual(mapping.nameIdx, 1);
  assert.strictEqual(mapping.branchIdx, 2);
  assert.strictEqual(mapping.dobIdx, 3);
  assert.strictEqual(mapping.phoneIdx, 4);
  console.log('  ✓ Columns identified properly from complex header row');
}

// 6. Birthday Matching Engine with Today's Date
console.log('\n[Test 6] Student Processing & Categorization:');
{
  const testSentPhone = '0770001122';
  const sanitizedSentPhone = matcher.sanitizePhoneNumber(testSentPhone).sanitized;

  // Mark one student as sent in advance
  ledger.recordSent({
    phone: sanitizedSentPhone,
    name: 'Student Today 2 (Sent)',
    year: 2026,
    date: '2026-11-09',
    message: 'Pre-recorded sent',
    method: 'unit-test'
  });

  const mockStudents = [
    { name: 'Student Today 1', dob: '09/11/2006', phone: '0771112233', branch: 'College' },
    { name: 'Student Today 2 (Sent)', dob: '09/11/1998', phone: testSentPhone, branch: 'Head Office' },
    { name: 'Student Upcoming', dob: '12/11/2005', phone: '0774445566', branch: 'College' },
    { name: 'Student Other Month', dob: '15/05/2004', phone: '0778889900', branch: 'College' }
  ];

  const customToday = { day: 9, month: 11, year: 2026, dateString: '2026-11-09' };
  const results = matcher.processStudentRecords(mockStudents, customToday);

  assert.strictEqual(results.today.length, 2);
  assert.strictEqual(results.stats.pendingTodayCount, 1);
  assert.strictEqual(results.stats.sentTodayCount, 1);
  assert.strictEqual(results.upcoming.length, 1);

  console.log('  ✓ Correctly categorized: 1 Pending Today, 1 Sent Today, 1 Upcoming');
}

// 7. Extended Google Sheets Date Formats & Column Detection
console.log('\n[Test 7] Extended DOB Formats, Split Columns & Sheet Fetching:');
(async () => {
  // Apostrophe, spaces, ordinals, en-dash, commas, missing year, fractional serial, MDY hint
  const nov12Cases = [
    ["'12/11/2018", {}],
    ['12 / 11 / 2018', {}],
    ['12th Nov 2018', {}],
    ['12\u201311\u20132018', {}],
    ['12,11,2018', {}],
    ['12/11', {}],
    ['12-Nov', {}],
    ['43416.5', {}],
    ['11/12/2018', { dateOrder: 'MDY' }],
    ['2018-Nov-12', {}],
    ['DOB: 12.Nov.2018', {}]
  ];
  for (const [input, opts] of nov12Cases) {
    const parsed = matcher.parseDateOfBirth(input, opts);
    assert.strictEqual(parsed.isValid, true, `Expected valid date for ${input}`);
    assert.strictEqual(parsed.day, 12, `Expected day=12 for ${input}, got ${parsed.day}`);
    assert.strictEqual(parsed.month, 11, `Expected month=11 for ${input}, got ${parsed.month}`);
  }
  assert.strictEqual(matcher.parseDateOfBirth('2018').isValid, false, 'Bare year must not parse as 1905 serial');
  console.log('  ✓ Extended DOB formats (ordinals, en-dash, serials, no-year, MDY hint) parsed accurately');

  // Hierarchical 2-row sub-headers + Inquiry Date collision check
  const splitRows = [
    ['No', 'Date', 'Student Name', 'Contact No', 'Date of Birth', '', ''],
    ['', '', '', '', 'Date', 'Month', 'Year'],
    ['1', '10/01/2026', 'Nethmi', '0771112233', '12', 'November', '2019']
  ];
  const splitMap = googleSheets.identifyColumnsFromRows(splitRows);
  assert.strictEqual(splitMap.headerRowIdx, 1);
  assert.strictEqual(splitMap.dayIdx, 4);
  assert.strictEqual(splitMap.monthIdx, 5);
  assert.strictEqual(splitMap.yearIdx, 6);
  console.log('  ✓ 2-row split Date/Month/Year sub-headers mapped without Inquiry Date collision');

  // Late banner row + Child Name / T.P. / Birthday labels + early Day column (< 4)
  const lateBannerRows = [
    ['SUSSEX COLLEGE NETWORK'],
    ['INQUIRY REGISTER'],
    [],
    ['Child Name', 'Father T.P.', 'Day', 'Month', 'Year'],
    ['Kavisha', '0775556667', '12', '11', '2020']
  ];
  const lateMap = googleSheets.identifyColumnsFromRows(lateBannerRows);
  assert.strictEqual(lateMap.headerRowIdx, 3);
  assert.strictEqual(lateMap.nameIdx, 0);
  assert.strictEqual(lateMap.phoneIdx, 1);
  assert.strictEqual(lateMap.dayIdx, 2);
  assert.strictEqual(lateMap.monthIdx, 3);
  console.log('  ✓ Banner offset rows, Child Name / Father T.P., and early Day column detected');

  // Mock fetchBranchStudents: US-formatted real date cell (serial 43416) + text MDY + past column Z
  const header28 = Array(28).fill('');
  header28[0] = 'Student Name';
  header28[1] = 'Birthday';
  header28[27] = 'WhatsApp'; // Column AB (past Z!)
  const dataFormatted1 = Array(28).fill('');
  dataFormatted1[0] = 'US Sheet Serial Student';
  dataFormatted1[1] = '11/12/2018'; // Formatted as MM/DD in US locale
  dataFormatted1[27] = '0772223344';
  const dataUnformatted1 = Array(28).fill('');
  dataUnformatted1[0] = 'US Sheet Serial Student';
  dataUnformatted1[1] = 43416; // Exact serial for 12 Nov 2018
  dataUnformatted1[27] = 772223344;

  const mockSheetsClient = {
    authType: 'Test',
    client: {
      spreadsheets: {
        get: async () => ({ data: { sheets: [{ properties: { title: "Sussex's 2026" } }] } }),
        values: {
          get: async (params) => {
            assert.strictEqual(params.range, "'Sussex''s 2026'");
            if (params.valueRenderOption === 'UNFORMATTED_VALUE') {
              return { data: { values: [header28, dataUnformatted1] } };
            }
            return { data: { values: [header28, dataFormatted1] } };
          }
        }
      }
    }
  };

  const branchRes = await googleSheets.fetchBranchStudents(
    { id: 'test_b', name: 'Test Branch', spreadsheetId: 'mock_id', sheetName: "Sussex's 2026" },
    mockSheetsClient
  );
  assert.strictEqual(branchRes.status, 'CONNECTED');
  assert.strictEqual(branchRes.students.length, 1);

  const nov12Today = { day: 12, month: 11, year: 2026, dateString: '2026-11-12' };
  const matched = matcher.processStudentRecords(branchRes.students, nov12Today);
  assert.strictEqual(matched.today.length, 1, 'Expected US serial + col AB phone student to match Nov 12');
  assert.strictEqual(matched.today[0].phone, '94772223344');

  // Column inference for text-only MDY sheet
  const mdyOrder = googleSheets.inferColumnDateOrder(
    [['Name', 'DOB'], ['A', '11/25/2018'], ['B', '11/12/2018']],
    1,
    1
  );
  assert.strictEqual(mdyOrder, 'MDY');
  console.log('  ✓ Full-sheet fetch past column Z, serial dates, and MDY inference verified');

  // 8. Monday Catch-Up for Missed Sunday Birthdays
  console.log('\n[Test 8] Sunday-to-Monday Birthday Carryover:');
  const sundayUnsentPhone = '0779112201';
  const sundayAlreadySentPhone = '0779112202';
  const mondayStudentPhone = '0779112203';
  const sundayCaughtUpTodayPhone = '0779112204';
  const tuesdayStudentPhone = '0779112205';

  const sanSunUnsent = matcher.sanitizePhoneNumber(sundayUnsentPhone).sanitized;
  const sanSunSentYesterday = matcher.sanitizePhoneNumber(sundayAlreadySentPhone).sanitized;
  const sanSunSentToday = matcher.sanitizePhoneNumber(sundayCaughtUpTodayPhone).sanitized;
  ledger.clearSentRecord(sanSunUnsent, 2026);
  ledger.recordSent({
    phone: sanSunSentYesterday,
    name: 'Sunday Already Sent',
    year: 2026,
    date: '2026-11-15',
    message: 'Sent on Sunday',
    method: 'unit-test'
  });
  ledger.recordSent({
    phone: sanSunSentToday,
    name: 'Sunday Caught Up Monday',
    year: 2026,
    date: '2026-11-16',
    message: 'Caught up Monday',
    method: 'unit-test'
  });

  const mondayStudents = [
    { name: 'Sunday Missed', dob: '15/11/2008', phone: sundayUnsentPhone, branch: 'Matara' },
    { name: 'Sunday Already Sent', dob: '15/11/2007', phone: sundayAlreadySentPhone, branch: 'Matara' },
    { name: 'Sunday Caught Up Monday', dob: '15/11/2009', phone: sundayCaughtUpTodayPhone, branch: 'Galle' },
    { name: 'Monday Birthday', dob: '16/11/2010', phone: mondayStudentPhone, branch: 'Ampara' },
    { name: 'Tuesday Birthday', dob: '17/11/2011', phone: tuesdayStudentPhone, branch: 'Kandy' }
  ];

  // 2026-11-16 is a Monday
  const mondayToday = { day: 16, month: 11, year: 2026, dateString: '2026-11-16' };
  const mondayRes = matcher.processStudentRecords(mondayStudents, mondayToday, { includeSundayCatchUp: true });
  assert.strictEqual(mondayRes.todayInfo.isMonday, true);
  assert.strictEqual(mondayRes.today.length, 3, 'Expected Monday + Missed Sunday + Caught-up Sunday');
  assert.strictEqual(mondayRes.today[0].name, 'Monday Birthday', 'Monday birthdays sorted first');
  assert.strictEqual(mondayRes.today[0].isSundayCatchUp, false);
  const missedSunRow = mondayRes.today.find(s => s.name === 'Sunday Missed');
  const caughtUpSunRow = mondayRes.today.find(s => s.name === 'Sunday Caught Up Monday');
  assert.ok(missedSunRow && missedSunRow.isSundayCatchUp && missedSunRow.status === 'PENDING_TODAY');
  assert.ok(caughtUpSunRow && caughtUpSunRow.isSundayCatchUp && caughtUpSunRow.status === 'SENT_TODAY');
  assert.strictEqual(mondayRes.today.some(s => s.name === 'Sunday Already Sent'), false, 'Already sent Sunday student excluded on Monday');
  assert.strictEqual(mondayRes.stats.sundayCatchUpCount, 2);
  assert.strictEqual(mondayRes.stats.pendingTodayCount, 2);
  assert.strictEqual(mondayRes.stats.sentTodayCount, 1);

  // Disabled catch-up excludes Sunday
  const mondayDisabledRes = matcher.processStudentRecords(mondayStudents, mondayToday, { includeSundayCatchUp: false });
  assert.strictEqual(mondayDisabledRes.today.length, 1);
  assert.strictEqual(mondayDisabledRes.today[0].name, 'Monday Birthday');

  // Tuesday does NOT carry over Monday
  const tuesdayToday = { day: 17, month: 11, year: 2026, dateString: '2026-11-17' };
  const tuesdayRes = matcher.processStudentRecords(mondayStudents, tuesdayToday, { includeSundayCatchUp: true });
  assert.strictEqual(tuesdayRes.todayInfo.isMonday, false);
  assert.strictEqual(tuesdayRes.today.length, 1);
  assert.strictEqual(tuesdayRes.today[0].name, 'Tuesday Birthday');

  // Year boundary: Monday 2024-01-01 carries over Sunday 2023-12-31 with ledgerYear=2023
  const dec31Res = matcher.processStudentRecords(
    [{ name: 'NYE Sunday Student', dob: '31/12/2015', phone: '0779112209', branch: 'College' }],
    { day: 1, month: 1, year: 2024, dateString: '2024-01-01' },
    { includeSundayCatchUp: true }
  );
  assert.strictEqual(dec31Res.today.length, 1);
  assert.strictEqual(dec31Res.today[0].ledgerYear, 2023);
  assert.strictEqual(dec31Res.today[0].age, 8);
  console.log('  ✓ Unsent Sunday carryover, Sunday-sent deduplication, Tuesday isolation & Jan 1 boundary verified');

  // 9. Generalized Holiday & Machine Power-Off Carryover Across Any Day
  console.log('\n[Test 9] Generalized Multi-Day Missed Holiday & Shutdown Carryover:');
  {
    // Machine was last run on Wednesday 2026-11-18.
    // Closed on Thursday (Poya holiday), Friday (special holiday), Saturday and Sunday.
    // Machine turned back on Monday 2026-11-23.
    ledger.setLastRunDate('2026-11-18');
    assert.strictEqual(ledger.getLastRunDate(), '2026-11-18');

    const pThu = '0778000001';
    const pFri = '0778000002';
    const pSatSent = '0778000003';
    const pSun = '0778000004';
    const pMonToday = '0778000005';
    const pTueUpcoming = '0778000006';

    const sanSatSent = matcher.sanitizePhoneNumber(pSatSent).sanitized;
    const sanMonToday = matcher.sanitizePhoneNumber(pMonToday).sanitized;

    // Simulate Saturday wish sent earlier before shutdown
    ledger.recordSent({
      phone: sanSatSent,
      name: 'Saturday Student (Sent before shutdown)',
      year: 2026,
      date: '2026-11-21',
      message: 'Sent Saturday',
      method: 'unit-test'
    });

    const holidayStudents = [
      { name: 'Thursday Student', dob: '19/11/2012', phone: pThu, branch: 'Kurunegala' },
      { name: 'Friday Student', dob: '20/11/2011', phone: pFri, branch: 'Anuradhapura' },
      { name: 'Saturday Student (Sent)', dob: '21/11/2010', phone: pSatSent, branch: 'Kandy' },
      { name: 'Sunday Student', dob: '22/11/2009', phone: pSun, branch: 'Galle' },
      { name: 'Monday Student (Today)', dob: '23/11/2008', phone: pMonToday, branch: 'Matara' },
      { name: 'Tuesday Student (Upcoming)', dob: '24/11/2007', phone: pTueUpcoming, branch: 'Colombo' }
    ];

    const todayNov23 = { day: 23, month: 11, year: 2026, dateString: '2026-11-23' };
    const resNov23 = matcher.processStudentRecords(holidayStudents, todayNov23, {
      carryOverMissedBirthdays: true,
      lastRunDate: '2026-11-18'
    });

    // Expect Thursday, Friday, Sunday, and Monday students (4 total active today; Saturday was already delivered)
    assert.strictEqual(resNov23.today.length, 4, 'Expected 4 students: Thursday + Friday + Sunday + Monday');
    assert.strictEqual(resNov23.today[0].name, 'Monday Student (Today)', 'Today exact birthday appears first');
    assert.strictEqual(resNov23.today[0].isMissedCarryOver, false);

    // Verify carryover metadata
    const thuRecord = resNov23.today.find(s => s.name === 'Thursday Student');
    assert.ok(thuRecord);
    assert.strictEqual(thuRecord.isMissedCarryOver, true);
    assert.strictEqual(thuRecord.missedDayLabel, 'Thursday');
    assert.strictEqual(thuRecord.missedDate, '2026-11-19');
    assert.strictEqual(thuRecord.status, 'PENDING_TODAY');

    const friRecord = resNov23.today.find(s => s.name === 'Friday Student');
    assert.ok(friRecord);
    assert.strictEqual(friRecord.isMissedCarryOver, true);
    assert.strictEqual(friRecord.missedDayLabel, 'Friday');
    assert.strictEqual(friRecord.missedDate, '2026-11-20');

    // Upcoming should contain Tuesday student
    assert.strictEqual(resNov23.upcoming.length, 1);
    assert.strictEqual(resNov23.upcoming[0].name, 'Tuesday Student (Upcoming)');
    assert.strictEqual(resNov23.stats.pendingTodayCount, 4);

    // Idempotency: Dispatch / send wish to Monday student and record lastRunDate = 2026-11-23
    ledger.recordSent({
      phone: sanMonToday,
      name: 'Monday Student (Today)',
      year: 2026,
      date: '2026-11-23',
      message: 'Happy Birthday',
      method: 'unit-test'
    });
    ledger.setLastRunDate('2026-11-23');

    // Restart check on same day (2026-11-23):
    const resRestart = matcher.processStudentRecords(holidayStudents, todayNov23, {
      carryOverMissedBirthdays: true,
      lastRunDate: ledger.getLastRunDate()
    });

    // Range is now only today (2026-11-23), and Monday student is marked SENT_TODAY
    assert.strictEqual(resRestart.today.length, 1);
    assert.strictEqual(resRestart.today[0].name, 'Monday Student (Today)');
    assert.strictEqual(resRestart.today[0].status, 'SENT_TODAY');
    assert.strictEqual(resRestart.stats.pendingTodayCount, 0);
    assert.strictEqual(resRestart.stats.sentTodayCount, 1);

    console.log('  ✓ Multi-day unscheduled weekday holiday + weekend carryover verified');
    console.log('  ✓ Idempotent restart on same day correctly marks delivered without duplicate pending');
  }

  // 10. Leap-day birthdays
  console.log('\n[Test 10] 29 February birthdays in non-leap years:');
  {
    assert.strictEqual(matcher.isLeapYear(2024), true);
    assert.strictEqual(matcher.isLeapYear(2027), false);
    assert.strictEqual(matcher.isLeapYear(2100), false);
    assert.strictEqual(matcher.isLeapYear(2000), true);
    assert.strictEqual(matcher.getCelebrationDay(29, 2, 2027), 28);
    assert.strictEqual(matcher.getCelebrationDay(29, 2, 2028), 29);
    assert.strictEqual(matcher.getCelebrationDay(28, 2, 2027), 28);

    const leapStudent = [{ name: 'Leap Student', dob: '29/02/2004', phone: '0779001122', branch: 'College' }];
    const feb28 = matcher.processStudentRecords(leapStudent, { day: 28, month: 2, year: 2027, dateString: '2027-02-28' });
    assert.strictEqual(feb28.today.length, 1);
    assert.strictEqual(feb28.today[0].name, 'Leap Student');

    const feb28Leap = matcher.processStudentRecords(leapStudent, { day: 28, month: 2, year: 2028, dateString: '2028-02-28' });
    assert.strictEqual(feb28Leap.today.length, 0);
    const feb29Leap = matcher.processStudentRecords(leapStudent, { day: 29, month: 2, year: 2028, dateString: '2028-02-29' });
    assert.strictEqual(feb29Leap.today.length, 1);

    assert.strictEqual(matcher.getDaysUntilBirthday(29, 2, 27, 2, 2027), 1);
    console.log('  ✓ 29 Feb birthday is celebrated on 28 Feb in non-leap years and 29 Feb in leap years');
  }

  // Restore original ledger state
  if (originalLedger !== null) {
    fs.writeFileSync(config.SENT_LOG_PATH, originalLedger, 'utf8');
  }

  console.log('\n==========================================');
  console.log('  ✅ ALL TESTS PASSED SUCCESSFULLY!');
  console.log('==========================================');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
