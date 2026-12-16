// WishSync Frontend Client - Sussex College Network

let currentData = {
  today: [],
  upcoming: [],
  stats: {},
  todayInfo: {}
};

let currentStatus = {
  sheets: {},
  whatsapp: {},
  config: {}
};

let currentBranches = [];
let selectedBranchFilter = 'ALL';
let activeWorkspaceTab = 'today';
let currentTemplate = '';
let countdownInterval = null;
let countdownRemaining = 10;
let isDispatching = false;

// DOM Elements
const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeToggleIcon = document.getElementById('themeToggleIcon');
const themeToggleText = document.getElementById('themeToggleText');
const mobileThemeToggleBtn = document.getElementById('mobileThemeToggleBtn');
const mobileThemeToggleIcon = document.getElementById('mobileThemeToggleIcon');
const mobileThemeToggleText = document.getElementById('mobileThemeToggleText');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileMenuIcon = document.getElementById('mobileMenuIcon');
const mobileNavDrawer = document.getElementById('mobileNavDrawer');
const mobileQuickWaBtn = document.getElementById('mobileQuickWaBtn');
const mobileQuickWaDot = document.getElementById('mobileQuickWaDot');
const mobileSheetsStatusText = document.getElementById('mobileSheetsStatusText');
const mobileWhatsappStatusBtn = document.getElementById('mobileWhatsappStatusBtn');
const mobileWaStatusDot = document.getElementById('mobileWaStatusDot');
const mobileWaStatusText = document.getElementById('mobileWaStatusText');
const mobileManualSendBtn = document.getElementById('mobileManualSendBtn');
const mobileTemplateModalBtn = document.getElementById('mobileTemplateModalBtn');
const mobileBranchesModalBtn = document.getElementById('mobileBranchesModalBtn');
const mobileBranchCountBadge = document.getElementById('mobileBranchCountBadge');
const mobileSettingsModalBtn = document.getElementById('mobileSettingsModalBtn');
const headerDateDisplay = document.getElementById('headerDateDisplay');
const sheetsStatusText = document.getElementById('sheetsStatusText');
const waStatusText = document.getElementById('waStatusText');
const waStatusDot = document.getElementById('waStatusDot');
const whatsappStatusBtn = document.getElementById('whatsappStatusBtn');
const statTodayCount = document.getElementById('statTodayCount');
const statPendingCount = document.getElementById('statPendingCount');
const statSentCount = document.getElementById('statSentCount');
const statUpcomingCount = document.getElementById('statUpcomingCount');
const todayBadgeCount = document.getElementById('todayBadgeCount');
const upcomingBadgeCount = document.getElementById('upcomingBadgeCount');
const todayBirthdaysList = document.getElementById('todayBirthdaysList');
const upcomingBirthdaysList = document.getElementById('upcomingBirthdaysList');
const refreshDataBtn = document.getElementById('refreshDataBtn');
const sendAllBtn = document.getElementById('sendAllBtn');

// Workspace Tabs
const tabBtnToday = document.getElementById('tabBtnToday');
const tabBtnUpcoming = document.getElementById('tabBtnUpcoming');
const tabBtnLedger = document.getElementById('tabBtnLedger');
const tabPanelToday = document.getElementById('tabPanelToday');
const tabPanelUpcoming = document.getElementById('tabPanelUpcoming');
const tabPanelLedger = document.getElementById('tabPanelLedger');
const branchFilterStrip = document.getElementById('branchFilterStrip');

// Countdown Banner Elements
const countdownBanner = document.getElementById('countdownBanner');
const countdownSecondsBadge = document.getElementById('countdownSecondsBadge');
const countdownTargetCount = document.getElementById('countdownTargetCount');
const countdownProgressBar = document.getElementById('countdownProgressBar');
const cancelCountdownBtn = document.getElementById('cancelCountdownBtn');
const dispatchNowBtn = document.getElementById('dispatchNowBtn');

// Ledger Elements
const toggleLedgerBtn = document.getElementById('toggleLedgerBtn');
const ledgerContainer = document.getElementById('ledgerContainer');
const ledgerList = document.getElementById('ledgerList');

// Branch Management Modal Elements
const branchesModal = document.getElementById('branchesModal');
const openBranchesModalBtn = document.getElementById('openBranchesModalBtn');
const closeBranchesModalBtn = document.getElementById('closeBranchesModalBtn');
const closeBranchesFooterBtn = document.getElementById('closeBranchesFooterBtn');
const addNewBranchBtn = document.getElementById('addNewBranchBtn');
const branchFormDrawer = document.getElementById('branchFormDrawer');
const branchFormTitle = document.getElementById('branchFormTitle');
const cancelBranchFormBtn = document.getElementById('cancelBranchFormBtn');
const saveBranchBtn = document.getElementById('saveBranchBtn');
const editBranchId = document.getElementById('editBranchId');
const branchInputName = document.getElementById('branchInputName');
const branchInputTab = document.getElementById('branchInputTab');
const branchInputUrl = document.getElementById('branchInputUrl');
const branchInputTemplate = document.getElementById('branchInputTemplate');
const branchesListContainer = document.getElementById('branchesListContainer');
const navBranchCountBadge = document.getElementById('navBranchCountBadge');
const branchFilterSelect = document.getElementById('branchFilterSelect');
const clearBranchFilterBtn = document.getElementById('clearBranchFilterBtn');
const branchFilterSummary = document.getElementById('branchFilterSummary');

// Settings Modal Elements
const settingsModal = document.getElementById('settingsModal');
const openSettingsModalBtn = document.getElementById('openSettingsModalBtn');
const closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const settingsOpenBranchesBtn = document.getElementById('settingsOpenBranchesBtn');
const settingsBranchCountBadge = document.getElementById('settingsBranchCountBadge');
const settingAutoSendOnBoot = document.getElementById('settingAutoSendOnBoot');
const settingSundayCatchUp = document.getElementById('settingSundayCatchUp');
const settingCountdownSeconds = document.getElementById('settingCountdownSeconds');
const settingMinDelay = document.getElementById('settingMinDelay');
const settingMaxDelay = document.getElementById('settingMaxDelay');

// Google OAuth 2.0 Elements
const googleAuthStatusPill = document.getElementById('googleAuthStatusPill');
const googleUserDisplayTitle = document.getElementById('googleUserDisplayTitle');
const googleUserDisplaySubtitle = document.getElementById('googleUserDisplaySubtitle');
const googleSignInBtn = document.getElementById('googleSignInBtn');
const googleSignOutBtn = document.getElementById('googleSignOutBtn');

// WhatsApp QR Modal Elements
const qrModal = document.getElementById('qrModal');
const closeQrModalBtn = document.getElementById('closeQrModalBtn');
const doneQrModalBtn = document.getElementById('doneQrModalBtn');
const resetSessionBtn = document.getElementById('resetSessionBtn');
const qrImageElement = document.getElementById('qrImageElement');
const qrPlaceholder = document.getElementById('qrPlaceholder');

// Template Modal Elements
const templateModal = document.getElementById('templateModal');
const openTemplateModalBtn = document.getElementById('openTemplateModalBtn');
const closeTemplateModalBtn = document.getElementById('closeTemplateModalBtn');
const cancelTemplateBtn = document.getElementById('cancelTemplateBtn');
const saveTemplateBtn = document.getElementById('saveTemplateBtn');
const templateTextarea = document.getElementById('templateTextarea');
const templatePreviewText = document.getElementById('templatePreviewText');
const toastContainer = document.getElementById('toastContainer');

// Excel Report Elements
const openReportModalBtn = document.getElementById('openReportModalBtn');
const reportModal = document.getElementById('reportModal');
const closeReportModalBtn = document.getElementById('closeReportModalBtn');
const cancelReportBtn = document.getElementById('cancelReportBtn');
const reportForm = document.getElementById('reportForm');
const reportFromDate = document.getElementById('reportFromDate');
const reportToDate = document.getElementById('reportToDate');
const reportBranchSelect = document.getElementById('reportBranchSelect');
const downloadReportBtn = document.getElementById('downloadReportBtn');

// Manual Phone Number Dispatch Elements
const openManualSendModalBtn = document.getElementById('openManualSendModalBtn');
const navManualSendBtn = document.getElementById('navManualSendBtn');
const manualSendModal = document.getElementById('manualSendModal');
const closeManualSendModalBtn = document.getElementById('closeManualSendModalBtn');
const cancelManualSendBtn = document.getElementById('cancelManualSendBtn');
const manualSendForm = document.getElementById('manualSendForm');
const manualInputPhone = document.getElementById('manualInputPhone');
const manualPhoneStatusBadge = document.getElementById('manualPhoneStatusBadge');
const manualInputName = document.getElementById('manualInputName');
const manualInputBranch = document.getElementById('manualInputBranch');
const manualInputMessage = document.getElementById('manualInputMessage');
const manualResetTemplateBtn = document.getElementById('manualResetTemplateBtn');
const manualDesktopAppLink = document.getElementById('manualDesktopAppLink');
const submitManualSendBtn = document.getElementById('submitManualSendBtn');

// Software Auto-Updater Elements
const navUpdatePill = document.getElementById('navUpdatePill');
const navUpdatePillText = document.getElementById('navUpdatePillText');
const mobileNavUpdatePill = document.getElementById('mobileNavUpdatePill');
const mobileNavUpdatePillText = document.getElementById('mobileNavUpdatePillText');
const updateModal = document.getElementById('updateModal');
const closeUpdateModalBtn = document.getElementById('closeUpdateModalBtn');
const laterUpdateBtn = document.getElementById('laterUpdateBtn');
const startUpdateBtn = document.getElementById('startUpdateBtn');
const installUpdateBtn = document.getElementById('installUpdateBtn');
const cancelUpdateBtn = document.getElementById('cancelUpdateBtn');
const updateModalTagBadge = document.getElementById('updateModalTagBadge');
const updateModalSubtitle = document.getElementById('updateModalSubtitle');
const updateCurrentVersionText = document.getElementById('updateCurrentVersionText');
const updateNewVersionText = document.getElementById('updateNewVersionText');
const updatePublishedDateText = document.getElementById('updatePublishedDateText');
const updateReleaseNotesBox = document.getElementById('updateReleaseNotesBox');
const updateProgressContainer = document.getElementById('updateProgressContainer');
const updateProgressBar = document.getElementById('updateProgressBar');
const updateProgressPercent = document.getElementById('updateProgressPercent');
const updateProgressBytes = document.getElementById('updateProgressBytes');
const updateProgressSpeed = document.getElementById('updateProgressSpeed');
const updateProgressStatusText = document.getElementById('updateProgressStatusText');
const updateErrorBanner = document.getElementById('updateErrorBanner');
const updateErrorText = document.getElementById('updateErrorText');
const checkUpdateBtn = document.getElementById('checkUpdateBtn');
const checkUpdateBtnText = document.getElementById('checkUpdateBtnText');
const forceReinstallBtn = document.getElementById('forceReinstallBtn');
const updaterCurrentVerDisplay = document.getElementById('updaterCurrentVerDisplay');
const updaterStatusSummary = document.getElementById('updaterStatusSummary');
const settingGithubToken = document.getElementById('settingGithubToken');
const toggleGithubTokenVisibility = document.getElementById('toggleGithubTokenVisibility');
const githubTokenEyeIcon = document.getElementById('githubTokenEyeIcon');

let updaterPollingInterval = null;
let currentUpdaterState = null;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setMobileMenuOpen(isOpen) {
  if (!mobileNavDrawer || !mobileMenuBtn) return;
  mobileNavDrawer.classList.toggle('hidden', !isOpen);
  mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  if (mobileMenuIcon) {
    mobileMenuIcon.className = isOpen
      ? 'fa-solid fa-xmark text-sm text-[var(--text-primary)]'
      : 'fa-solid fa-bars text-sm text-[var(--text-primary)]';
  }
}

function syncBranchBadgeCount(count) {
  if (navBranchCountBadge) navBranchCountBadge.textContent = count;
  if (mobileBranchCountBadge) mobileBranchCountBadge.textContent = count;
}

// Theme Management (Light default desktop palette, optional Dark mode)
function updateThemeUI(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);

  const iconClass = isDark
    ? 'fa-solid fa-sun text-[11px] text-amber-400'
    : 'fa-solid fa-moon text-[11px] text-[var(--text-muted)]';
  const label = isDark ? 'Dark' : 'Light';

  if (themeToggleIcon) themeToggleIcon.className = iconClass;
  if (themeToggleText) themeToggleText.textContent = label;
  if (mobileThemeToggleIcon) mobileThemeToggleIcon.className = iconClass;
  if (mobileThemeToggleText) mobileThemeToggleText.textContent = label;
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  const newTheme = isDark ? 'light' : 'dark';
  localStorage.setItem('wishsync_theme', newTheme);
  updateThemeUI(newTheme);
  showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} appearance`, 'info');
}

// Workspace Tab Switching
function switchWorkspaceTab(tabName) {
  activeWorkspaceTab = tabName;

  const tabs = [
    { name: 'today', btn: tabBtnToday, panel: tabPanelToday },
    { name: 'upcoming', btn: tabBtnUpcoming, panel: tabPanelUpcoming },
    { name: 'ledger', btn: tabBtnLedger, panel: tabPanelLedger }
  ];

  tabs.forEach(t => {
    const isActive = t.name === tabName;
    if (t.panel) {
      t.panel.classList.toggle('hidden', !isActive);
    }
    if (t.btn) {
      t.btn.className = isActive
        ? 'workspace-tab px-3.5 py-3 text-xs font-semibold border-b-2 border-[#1B365D] dark:border-blue-400 text-[#1B365D] dark:text-white flex items-center gap-2 whitespace-nowrap'
        : 'workspace-tab px-3.5 py-3 text-xs font-medium border-b-2 border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-2 whitespace-nowrap';
    }
  });

  if (branchFilterStrip) {
    branchFilterStrip.classList.toggle('hidden', tabName === 'ledger');
  }

  if (tabName === 'ledger') {
    loadLedgerRecords();
  } else {
    updateBranchFilterPills();
  }
}

// Utility: Toast Notification
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  const styles = type === 'success'
    ? 'bg-emerald-700 border-emerald-800 text-white'
    : type === 'error'
    ? 'bg-red-700 border-red-800 text-white'
    : type === 'warning'
    ? 'bg-amber-600 border-amber-700 text-white'
    : 'bg-[#1B365D] border-[#152A4A] text-white';

  toast.className = `px-3.5 py-2.5 rounded-md text-xs shadow-lg border flex items-center gap-2 transition-all transform duration-200 opacity-0 translate-y-2 ${styles}`;
  toast.innerHTML = `
    <i class="fa-solid ${type === 'success' ? 'fa-check' : type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info'} text-xs shrink-0"></i>
    <span>${escapeHtml(message)}</span>
  `;

  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.remove('opacity-0', 'translate-y-2');
  }, 10);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 220);
  }, 4000);
}

// Fetch Full Application State
async function fetchAllState(forceRefresh = false) {
  try {
    const birthdaysUrl = forceRefresh ? '/api/birthdays?refresh=1' : '/api/birthdays';
    const [birthdaysRes, statusRes, templateRes, branchesRes] = await Promise.all([
      fetch(birthdaysUrl).then(r => r.json()),
      fetch('/api/status').then(r => r.json()),
      fetch('/api/template').then(r => r.json()),
      fetch('/api/branches').then(r => r.json())
    ]);

    if (branchesRes.success && Array.isArray(branchesRes.branches)) {
      currentBranches = branchesRes.branches;
      syncBranchBadgeCount(currentBranches.length);
    }

    updateStatusUI(statusRes);
    updateBirthdaysUI(birthdaysRes);
    updateBranchFilterPills();
    updateTemplateUI(templateRes);

    if (activeWorkspaceTab === 'ledger') {
      loadLedgerRecords();
    }

    if (statusRes.autoSendActive && !countdownInterval && birthdaysRes.stats.pendingTodayCount > 0) {
      startCountdown(statusRes.autoSendDelaySeconds || 10, birthdaysRes.stats.pendingTodayCount);
    }

    // Check Auto-Updater Status
    fetchUpdaterStatus().catch(() => {});
  } catch (err) {
    console.error('Failed to load application state:', err);
    showToast('Failed to load application data', 'error');
  }
}

// Update Status Badges & Date
function updateStatusUI(data) {
  currentStatus = data;

  if (data.today) {
    headerDateDisplay.textContent = `${data.today.displayString} (${data.today.dateString})`;
  }

  // Google Sheets Status
  const sheets = data.sheets || {};
  let sheetsLabel = 'Sync error';
  let sheetsClass = 'font-medium text-red-700 dark:text-red-400';
  let sheetsTooltip = sheets.message || sheets.warning || sheets.error || 'Connection error';

  if (sheets.status === 'CONNECTED') {
    sheetsLabel = `Connected (${sheets.count || 0} rows)`;
    sheetsClass = 'font-medium text-emerald-700 dark:text-emerald-400';
    sheetsTooltip = sheetsLabel;
  } else if (sheets.status === 'NOT_CONFIGURED') {
    sheetsLabel = 'Not linked';
    sheetsClass = 'font-medium text-[var(--text-muted)]';
    sheetsTooltip = 'Add your Google Sheet link in Branches';
  } else if (sheets.status === 'REAUTH_REQUIRED') {
    sheetsLabel = 'Re-sign in needed';
    sheetsClass = 'font-medium text-amber-700 dark:text-amber-400';
    sheetsTooltip = sheets.message || sheets.error || 'Google sign-in expired. Open Settings and sign in again.';
  } else if (sheets.status === 'AUTH_REQUIRED') {
    sheetsLabel = 'Sign in required';
    sheetsClass = 'font-medium text-amber-700 dark:text-amber-400';
    sheetsTooltip = sheets.message || sheets.warning || 'Sign in with Google in Settings';
  }

  [sheetsStatusText, mobileSheetsStatusText].forEach(el => {
    if (!el) return;
    el.textContent = sheetsLabel;
    const widthClass = el === sheetsStatusText
      ? 'inline-block align-bottom truncate max-w-[135px] xl:max-w-[170px]'
      : 'truncate';
    el.className = `${sheetsClass} ${widthClass}`;
    el.title = sheetsTooltip;
  });

  updateWhatsAppUI(data.whatsapp);
}

// Dedicated WhatsApp UI Updater
function updateWhatsAppUI(wa) {
  if (!wa) return;
  if (!currentStatus) currentStatus = {};
  currentStatus.whatsapp = wa;

  let waLabel = wa.status || 'Starting...';
  let waTextClass = 'font-medium text-[var(--text-muted)]';
  let waDotClass = 'w-2 h-2 rounded-full bg-gray-400 shrink-0';

  if (wa.status === 'READY') {
    waLabel = wa.user?.pushname ? `Connected (${wa.user.pushname})` : 'Connected';
    waTextClass = 'font-medium text-emerald-700 dark:text-emerald-400';
    waDotClass = 'w-2 h-2 rounded-full bg-emerald-600 shrink-0';
    if (!qrModal.classList.contains('hidden')) {
      qrModal.classList.add('hidden');
      showToast('WhatsApp connected and ready.', 'success');
    }
  } else if (wa.status === 'QR_READY') {
    waLabel = 'Scan QR required';
    waTextClass = 'font-medium text-amber-700 dark:text-amber-400';
    waDotClass = 'w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0';
    if (wa.qrDataUrl) {
      qrImageElement.src = wa.qrDataUrl;
      qrImageElement.classList.remove('hidden');
      qrPlaceholder.classList.add('hidden');
    }
  } else if (wa.status === 'AUTHENTICATED') {
    const pct = Number.isFinite(Number(wa.loadingPercent)) ? ` (${wa.loadingPercent}%)` : '';
    waLabel = `Authenticating${pct}...`;
    waTextClass = 'font-medium text-[#1B365D] dark:text-blue-400';
    waDotClass = 'w-2 h-2 rounded-full bg-[#1B365D] dark:bg-blue-400 animate-pulse shrink-0';
    if (qrImageElement && qrPlaceholder) {
      qrImageElement.classList.add('hidden');
      qrPlaceholder.classList.remove('hidden');
      const p = qrPlaceholder.querySelector('p');
      if (p) p.textContent = `QR scanned! Syncing WhatsApp${pct}... Please wait.`;
    }
  } else if (wa.status === 'INITIALIZING') {
    waLabel = 'Starting...';
    waTextClass = 'font-medium text-amber-700 dark:text-amber-400';
    waDotClass = 'w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0';
    if (qrImageElement && qrPlaceholder) {
      qrImageElement.classList.add('hidden');
      qrPlaceholder.classList.remove('hidden');
      const p = qrPlaceholder.querySelector('p');
      if (p) p.textContent = 'Generating QR code...';
    }
  } else if (wa.status === 'ERROR' || wa.status === 'DISCONNECTED') {
    waLabel = 'Click to reconnect';
    waTextClass = 'font-medium text-red-700 dark:text-red-400';
    waDotClass = 'w-2 h-2 rounded-full bg-red-600 shrink-0';
  }

  [waStatusText, mobileWaStatusText].forEach(el => {
    if (!el) return;
    el.textContent = waLabel;
    const widthClass = el === waStatusText
      ? 'inline-block align-bottom truncate max-w-[145px] xl:max-w-[190px]'
      : 'truncate';
    el.className = `${waTextClass} ${widthClass}`;
    el.title = waLabel;
  });
  [waStatusDot, mobileWaStatusDot, mobileQuickWaDot].forEach(el => {
    if (el) el.className = waDotClass;
  });
}

function normalizeBranchLabel(str) {
  return (str || '').toString().toLowerCase().replace(/\s+/g, ' ').trim();
}

function matchesStudentBranch(student, branchFilterValue) {
  if (!branchFilterValue || branchFilterValue === 'ALL') return true;
  if (!student) return false;
  if (student.branchId && student.branchId === branchFilterValue) return true;
  if (student.id && student.id.startsWith(branchFilterValue)) return true;

  const normStudentBranch = normalizeBranchLabel(student.branch);
  const targetBranch = currentBranches.find(b => b.id === branchFilterValue);
  if (targetBranch) {
    const normTarget = normalizeBranchLabel(targetBranch.name);
    if (normStudentBranch === normTarget) return true;
    if (normStudentBranch && normTarget && (normStudentBranch.includes(normTarget) || normTarget.includes(normStudentBranch))) {
      return true;
    }
  }

  const normFilter = normalizeBranchLabel(branchFilterValue);
  if (normStudentBranch === normFilter) return true;
  if (normStudentBranch && normFilter && (normStudentBranch.includes(normFilter) || normFilter.includes(normStudentBranch))) {
    return true;
  }
  return false;
}

// Update Branch Filter Dropdown with counts matching active workspace tab
function updateBranchFilterPills() {
  if (!branchFilterSelect) return;

  const activeRecords = activeWorkspaceTab === 'upcoming'
    ? (currentData.upcoming || [])
    : (currentData.today || []);
  const totalCount = activeRecords.length;

  const hasSelectedBranch = selectedBranchFilter === 'ALL' || currentBranches.some(
    b => b.id === selectedBranchFilter || normalizeBranchLabel(b.name) === normalizeBranchLabel(selectedBranchFilter)
  );
  if (!hasSelectedBranch) {
    selectedBranchFilter = 'ALL';
  }

  const optionsHtml = [
    `<option value="ALL">All Branches (${totalCount})</option>`
  ];

  currentBranches.forEach(b => {
    const branchCount = activeRecords.filter(s => matchesStudentBranch(s, b.id)).length;
    const statusPrefix = b.enabled ? '' : '[Paused] ';
    optionsHtml.push(
      `<option value="${escapeHtml(b.id)}">${statusPrefix}${escapeHtml(b.name)} (${branchCount})</option>`
    );
  });

  branchFilterSelect.innerHTML = optionsHtml.join('');

  if (selectedBranchFilter !== 'ALL') {
    const matchedBranch = currentBranches.find(
      b => b.id === selectedBranchFilter || normalizeBranchLabel(b.name) === normalizeBranchLabel(selectedBranchFilter)
    );
    branchFilterSelect.value = matchedBranch ? matchedBranch.id : 'ALL';
  } else {
    branchFilterSelect.value = 'ALL';
  }

  if (clearBranchFilterBtn) {
    clearBranchFilterBtn.classList.toggle('hidden', selectedBranchFilter === 'ALL');
  }

  if (branchFilterSummary) {
    const shownCount = selectedBranchFilter === 'ALL'
      ? totalCount
      : activeRecords.filter(s => matchesStudentBranch(s, selectedBranchFilter)).length;
    const scopeLabel = activeWorkspaceTab === 'upcoming' ? 'upcoming' : "today's";
    branchFilterSummary.textContent = `Showing ${shownCount} of ${totalCount} ${scopeLabel}`;
  }
}

// Render Today & Upcoming Student Tables
function updateBirthdaysUI(data) {
  currentData = data;

  let displayToday = data.today || [];
  let displayUpcoming = data.upcoming || [];

  if (selectedBranchFilter !== 'ALL') {
    displayToday = displayToday.filter(s => matchesStudentBranch(s, selectedBranchFilter));
    displayUpcoming = displayUpcoming.filter(s => matchesStudentBranch(s, selectedBranchFilter));
  }

  const pendingCount = displayToday.filter(s => s.status === 'PENDING_TODAY').length;
  const rosterSentCount = displayToday.filter(s => s.status === 'SENT_TODAY').length;

  // Include Manual Birthday Wishes delivered today in the "Delivered today" KPI
  const rosterSentPhones = new Set(
    displayToday.filter(s => s.status === 'SENT_TODAY' && s.phone).map(s => s.phone)
  );
  const manualSentToday = (data.sentTodayLedger || []).filter(rec => {
    if (!rec || !rec.phone || rosterSentPhones.has(rec.phone)) return false;
    if (selectedBranchFilter !== 'ALL') {
      return matchesStudentBranch(rec, selectedBranchFilter);
    }
    return true;
  });
  const totalDeliveredToday = rosterSentCount + manualSentToday.length;

  statTodayCount.textContent = displayToday.length;
  statPendingCount.textContent = pendingCount;
  statSentCount.textContent = totalDeliveredToday;
  statUpcomingCount.textContent = displayUpcoming.length;

  todayBadgeCount.textContent = displayToday.length;
  upcomingBadgeCount.textContent = displayUpcoming.length;

  const canResendToday = pendingCount === 0 && rosterSentCount > 0;
  sendAllBtn.disabled = (displayToday.length === 0) || isDispatching;
  sendAllBtn.dataset.mode = canResendToday ? 'resend' : 'pending';
  sendAllBtn.innerHTML = canResendToday
    ? `<i class="fa-solid fa-rotate-right text-sm"></i><span>Resend Today's Wishes (${rosterSentCount})</span>`
    : '<i class="fa-brands fa-whatsapp text-sm"></i><span>Send All Pending Wishes</span>';

  // Render Today's Table
  if (displayToday.length === 0) {
    todayBirthdaysList.innerHTML = `
      <div class="p-10 text-center text-[var(--text-muted)]">
        <p class="text-sm font-semibold text-[var(--text-primary)]">No birthdays today ${selectedBranchFilter !== 'ALL' ? 'for this branch' : 'across active branches'}</p>
        <p class="text-xs mt-1">All enabled sheets are synced in Asia/Colombo timezone. Check the Upcoming tab for the next 7 days.</p>
      </div>
    `;
  } else {
    const missedCarryoverCount = displayToday.filter(s => s.isMissedCarryOver || s.isSundayCatchUp).length;
    const rowsHtml = displayToday.map(student => {
      const isSent = student.status === 'SENT_TODAY';
      const statusBadge = isSent
        ? '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Delivered</span>'
        : '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">Pending</span>';

      const isMissed = Boolean(student.isMissedCarryOver || student.isSundayCatchUp);
      const missedLabel = student.missedDayLabel ? `Missed (${student.missedDayLabel})` : (student.missedDateDisplay ? `Missed (${student.missedDateDisplay})` : 'Missed');
      const missedBadge = isMissed
        ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800" title="Missed birthday from ${escapeHtml(student.birthdayDateDisplay || student.missedDateDisplay || '')}">${escapeHtml(missedLabel)}</span>`
        : '';

      const previewMsg = formatPreview(student);

      const actionBtnClass = isSent
        ? 'send-single-btn btn-neutral px-3 py-1.5 text-xs font-semibold rounded-md transition flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed'
        : 'send-single-btn px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-600 text-white transition flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed';

      const rowLedgerYear = student.ledgerYear || (currentStatus.today && currentStatus.today.year) || new Date().getFullYear();

      return `
        <tr class="hover:bg-[var(--bg-toolbar)] transition">
          <td class="px-4 py-3 align-top">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-[var(--text-primary)]">${escapeHtml(student.name)}</span>
              ${missedBadge}
            </div>
            <div class="text-xs text-[var(--text-muted)] mt-0.5 max-w-md truncate" title="${escapeHtml(previewMsg)}">${escapeHtml(previewMsg)}</div>
          </td>
          <td class="px-4 py-3 align-top whitespace-nowrap">
            <span class="inline-block px-2 py-0.5 rounded text-xs font-medium bg-[var(--bg-toolbar)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
              ${escapeHtml(student.branch)}
            </span>
          </td>
          <td class="px-4 py-3 align-top whitespace-nowrap text-xs">
            <div class="font-mono text-[var(--text-primary)] tabular-nums">${escapeHtml(student.dobFormatted)}</div>
            <div class="text-[var(--text-muted)] mt-0.5">Turning ${escapeHtml(student.age || 'N/A')}</div>
          </td>
          <td class="px-4 py-3 align-top whitespace-nowrap font-mono text-xs text-[var(--text-primary)] tabular-nums">
            ${escapeHtml(student.phoneDisplay)}
          </td>
          <td class="px-4 py-3 align-top whitespace-nowrap">
            ${statusBadge}
          </td>
          <td class="px-4 py-3 align-top whitespace-nowrap text-right">
            <div class="inline-flex items-center gap-1.5">
              <button
                type="button"
                class="${actionBtnClass}"
                data-id="${escapeHtml(student.id)}"
                data-phone="${escapeHtml(student.phone)}"
                data-name="${escapeHtml(student.name)}"
                ${isDispatching ? 'disabled' : ''}
                title="${isSent ? 'Resend birthday wish via WhatsApp' : 'Send birthday card and message via WhatsApp'}"
              >
                <i class="${isSent ? 'fa-solid fa-rotate-right text-[var(--text-muted)]' : 'fa-brands fa-whatsapp'}"></i>
                <span>${isSent ? 'Resend' : 'Send Wish'}</span>
              </button>
              ${isSent ? `
                <button
                  type="button"
                  class="reset-sent-btn btn-neutral p-1.5 rounded-md text-xs text-[var(--text-muted)] hover:text-amber-700 dark:hover:text-amber-400"
                  data-phone="${escapeHtml(student.phone)}"
                  data-year="${escapeHtml(rowLedgerYear)}"
                  data-name="${escapeHtml(student.name)}"
                  title="Mark back as Pending so Send All includes this student"
                >
                  <i class="fa-solid fa-clock-rotate-left"></i>
                </button>
              ` : ''}
              <a
                href="whatsapp://send?phone=${encodeURIComponent(student.phone)}&text=${encodeURIComponent(previewMsg)}"
                class="btn-neutral p-1.5 rounded-md text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                title="Open in WhatsApp Desktop"
              >
                <i class="fa-solid fa-arrow-up-right-from-square"></i>
              </a>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    const carryoverNoticeHtml = missedCarryoverCount > 0
      ? `<div class="px-4 py-2 bg-amber-50/70 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2"><i class="fa-solid fa-calendar-day"></i><span>Includes <strong>${missedCarryoverCount}</strong> missed birthday${missedCarryoverCount === 1 ? '' : 's'} carried over from closed days / holidays.</span></div>`
      : '';

    todayBirthdaysList.innerHTML = `
      ${carryoverNoticeHtml}
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-[var(--border-hairline)] bg-[var(--bg-toolbar)] text-[11px] font-semibold text-[var(--text-muted)]">
              <th class="px-4 py-2.5">Student</th>
              <th class="px-4 py-2.5">Branch</th>
              <th class="px-4 py-2.5">Date of Birth</th>
              <th class="px-4 py-2.5">WhatsApp</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--border-hairline)] text-xs">
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;

    document.querySelectorAll('.send-single-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const studentId = btn.getAttribute('data-id');
        const targetStudent = currentData.today.find(s => s.id === studentId);
        if (targetStudent) {
          await dispatchSingle(targetStudent, btn);
        }
      });
    });

    document.querySelectorAll('.reset-sent-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const phone = btn.getAttribute('data-phone');
        const name = btn.getAttribute('data-name');
        const year = btn.getAttribute('data-year') || (currentStatus.today && currentStatus.today.year) || new Date().getFullYear();
        await clearSentLogEntry(phone, year, name);
      });
    });
  }

  // Render Upcoming 7 Days Table
  if (displayUpcoming.length === 0) {
    upcomingBirthdaysList.innerHTML = `
      <div class="p-10 text-center text-[var(--text-muted)] text-xs">
        No upcoming birthdays in the next 7 days${selectedBranchFilter !== 'ALL' ? ' for this branch' : ' across active branches'}.
      </div>
    `;
  } else {
    const upRows = displayUpcoming.map(student => {
      const inDaysText = student.daysUntil === 1 ? 'Tomorrow' : `In ${student.daysUntil} days`;
      return `
        <tr class="hover:bg-[var(--bg-toolbar)] transition">
          <td class="px-4 py-3 font-semibold text-[var(--text-primary)]">${escapeHtml(student.name)}</td>
          <td class="px-4 py-3 whitespace-nowrap">
            <span class="inline-block px-2 py-0.5 rounded text-xs font-medium bg-[var(--bg-toolbar)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
              ${escapeHtml(student.branch)}
            </span>
          </td>
          <td class="px-4 py-3 whitespace-nowrap font-mono text-[var(--text-primary)] tabular-nums">${escapeHtml(student.dobFormatted)}</td>
          <td class="px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">Turning ${escapeHtml(student.age || 'N/A')}</td>
          <td class="px-4 py-3 whitespace-nowrap text-right">
            <span class="inline-block px-2 py-0.5 rounded text-xs font-medium bg-[var(--bg-toolbar)] border border-[var(--border-hairline)] text-[#1B365D] dark:text-blue-300 font-mono">
              ${inDaysText}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    upcomingBirthdaysList.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-[var(--border-hairline)] bg-[var(--bg-toolbar)] text-[11px] font-semibold text-[var(--text-muted)]">
              <th class="px-4 py-2.5">Student</th>
              <th class="px-4 py-2.5">Branch</th>
              <th class="px-4 py-2.5">Date of Birth</th>
              <th class="px-4 py-2.5">Upcoming Age</th>
              <th class="px-4 py-2.5 text-right">Schedule</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--border-hairline)] text-xs">
            ${upRows}
          </tbody>
        </table>
      </div>
    `;
  }
}

// Update Message Template State & UI
function updateTemplateUI(res) {
  if (res.template) {
    currentTemplate = res.template;
    templateTextarea.value = currentTemplate;
    updateTemplatePreview();
  }
}

function formatPreview(student = null) {
  const sample = student || (currentData.today[0] || { name: 'Kavindu Perera', branch: 'College', age: 18 });
  const base = currentTemplate || 'Dear {name}, Happy Birthday! 🎂🎉';
  const firstName = sample.name ? sample.name.trim().split(' ')[0] : 'Student';
  return base
    .replace(/{name}/g, sample.name || 'Student')
    .replace(/{first_name}/g, firstName)
    .replace(/{branch}/g, sample.branch || 'Sussex')
    .replace(/{age}/g, sample.age ? `${sample.age}` : '18');
}

function updateTemplatePreview() {
  templatePreviewText.textContent = formatPreview();
}

// Auto-Send Countdown
function startCountdown(seconds = 10, targetCount = 0) {
  if (countdownInterval) clearInterval(countdownInterval);

  countdownRemaining = seconds;
  countdownTargetCount.textContent = targetCount;
  countdownBanner.classList.remove('hidden');

  function tick() {
    countdownSecondsBadge.textContent = `${countdownRemaining}s`;
    const percentage = (countdownRemaining / seconds) * 100;
    countdownProgressBar.style.width = `${percentage}%`;

    if (countdownRemaining <= 0) {
      clearInterval(countdownInterval);
      countdownInterval = null;
      countdownBanner.classList.add('hidden');
      showToast('Countdown finished. Starting automatic dispatch...', 'info');
      dispatchBatchAll();
    }
    countdownRemaining--;
  }

  tick();
  countdownInterval = setInterval(tick, 1000);
}

function cancelCountdown() {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
    countdownBanner.classList.add('hidden');
    showToast('Automatic dispatch cancelled.', 'warning');
  }
}

async function clearSentLogEntry(phone, year, name = 'this student') {
  try {
    const nameQuery = name && name !== 'this student' ? `?name=${encodeURIComponent(name)}` : '';
    const res = await fetch(`/api/ledger/${encodeURIComponent(phone)}/${encodeURIComponent(year)}${nameQuery}`, {
      method: 'DELETE'
    }).then(r => r.json());
    if (res.success) {
      showToast(`${name} marked back as Pending.`, 'info');
      fetchAllState();
    } else {
      showToast(res.error || 'Could not reset status', 'error');
    }
  } catch (err) {
    showToast(`Failed to reset status: ${err.message}`, 'error');
  }
}

// Send Single Student Wish
async function dispatchSingle(student, btnElement) {
  if (isDispatching) return;
  const isResend = student.status === 'SENT_TODAY';
  btnElement.disabled = true;
  btnElement.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Sending...</span>';

  try {
    const res = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: student.id,
        phone: student.phone,
        name: student.name,
        branch: student.branch,
        branchCustomTemplate: student.branchCustomTemplate || null,
        age: student.age,
        template: (student.branchCustomTemplate && student.branchCustomTemplate.trim()) ? student.branchCustomTemplate : currentTemplate,
        force: true
      })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Birthday wish ${isResend ? 'resent' : 'sent'} to ${student.name}.`, 'success');
      fetchAllState();
    } else {
      showToast(res.error || 'Failed to send message', 'error');
      btnElement.disabled = false;
      btnElement.innerHTML = '<i class="fa-brands fa-whatsapp"></i><span>Retry</span>';
    }
  } catch (err) {
    showToast(err.message, 'error');
    btnElement.disabled = false;
    btnElement.innerHTML = '<i class="fa-brands fa-whatsapp"></i><span>Retry</span>';
  }
}

// Send Batch Wishes (Pending, or Force Resend when all today's wishes are marked Delivered)
async function dispatchBatchAll(explicitForce = null) {
  const todayList = (currentData.today || []).filter(s => matchesStudentBranch(s, selectedBranchFilter));
  const pendingStudents = todayList.filter(s => s.status === 'PENDING_TODAY');
  const forceMode = explicitForce !== null ? explicitForce : (pendingStudents.length === 0 && todayList.length > 0);

  if (todayList.length === 0) {
    showToast('No birthdays today for selected branch.', 'info');
    return;
  }

  if (forceMode && !confirm(`All ${todayList.length} birthday wish(es) today are already marked Delivered. Resend via WhatsApp now?`)) {
    return;
  }

  isDispatching = true;
  sendAllBtn.disabled = true;
  sendAllBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Sending Batch...</span>';

  const targetCount = forceMode ? todayList.length : pendingStudents.length;
  showToast(`Sending wishes to ${targetCount} student(s)...`, 'info');

  try {
    const res = await fetch('/api/send-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template: currentTemplate,
        branchFilter: selectedBranchFilter,
        force: forceMode
      })
    }).then(r => r.json());

    if (res.success) {
      if (res.failed > 0) {
        const firstErr = (res.details || []).find(d => d.status === 'FAILED')?.error || 'Delivery error';
        showToast(`Sent ${res.successful}, Failed ${res.failed}: ${firstErr}`, 'error');
      } else {
        showToast(`Batch complete: ${res.successful} sent, ${res.skipped} skipped.`, 'success');
      }
    } else {
      showToast(res.error || 'Batch dispatch encountered errors', 'error');
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    isDispatching = false;
    sendAllBtn.disabled = false;
    fetchAllState();
  }
}

// Multi-Branch Management Panel Logic
async function loadBranchesManager() {
  branchesListContainer.innerHTML = `
    <div class="p-8 text-center text-[var(--text-muted)] text-xs">
      <i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Loading branch sheets...
    </div>
  `;

  try {
    const res = await fetch('/api/branches').then(r => r.json());
    if (res.success && Array.isArray(res.branches)) {
      currentBranches = res.branches;
      syncBranchBadgeCount(currentBranches.length);
      renderBranchesList(currentBranches);
      updateBranchFilterPills();
    }
  } catch (err) {
    branchesListContainer.innerHTML = `<div class="p-4 text-center text-red-600 text-xs">Error loading branches: ${escapeHtml(err.message)}</div>`;
  }
}

function renderBranchesList(branches) {
  if (branches.length === 0) {
    branchesListContainer.innerHTML = `
      <div class="p-8 rounded-lg app-toolbar border border-[var(--border-hairline)] text-center text-xs space-y-2">
        <p class="font-semibold text-[var(--text-primary)] text-sm">No branch sheets configured</p>
        <p class="text-[var(--text-muted)] max-w-md mx-auto">Add your Sussex branches along with their Google Sheet links and worksheet tab names.</p>
        <button id="emptyAddBranchBtn" type="button" class="btn-primary mt-2 px-4 py-2 rounded-md font-semibold">
          + Add Branch Sheet
        </button>
      </div>
    `;
    const btn = document.getElementById('emptyAddBranchBtn');
    if (btn) btn.addEventListener('click', openAddBranchForm);
    return;
  }

  branchesListContainer.innerHTML = branches.map(b => {
    const isEnabled = b.enabled !== false;
    const shortUrl = b.spreadsheetUrl ? (b.spreadsheetUrl.length > 52 ? b.spreadsheetUrl.substring(0, 49) + '...' : b.spreadsheetUrl) : b.spreadsheetId;

    return `
      <div class="p-3.5 rounded-lg app-toolbar border border-[var(--border-hairline)] ${isEnabled ? '' : 'opacity-65'} flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h4 class="text-xs font-bold text-[var(--text-primary)] truncate">${escapeHtml(b.name)}</h4>
            <span class="px-2 py-0.5 text-[11px] font-medium rounded ${isEnabled ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' : 'bg-[var(--bg-panel)] border border-[var(--border-hairline)] text-[var(--text-muted)]'}">
              ${isEnabled ? 'Active' : 'Disabled'}
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)] mt-1">
            <span>Tab: <strong class="text-[var(--text-secondary)]">${escapeHtml(b.sheetName)}</strong></span>
            <span>·</span>
            <a href="${escapeHtml(b.spreadsheetUrl || '#')}" target="_blank" class="text-[#1B365D] dark:text-blue-400 hover:underline font-mono text-[11px]" title="${escapeHtml(b.spreadsheetUrl)}">
              ${escapeHtml(shortUrl)}
            </a>
          </div>
          ${b.customTemplate ? `<p class="text-[11px] text-[var(--text-muted)] mt-1">Custom template: "${escapeHtml(b.customTemplate.substring(0, 50))}..."</p>` : ''}
        </div>

        <div class="flex items-center gap-2 self-end md:self-center shrink-0">
          <button
            type="button"
            class="toggle-branch-btn btn-neutral px-2.5 py-1.5 rounded-md text-xs font-medium transition"
            data-id="${escapeHtml(b.id)}"
            data-enabled="${isEnabled}"
          >
            ${isEnabled ? 'Disable' : 'Enable'}
          </button>

          <button
            type="button"
            class="test-branch-btn btn-neutral px-2.5 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1.5"
            data-id="${escapeHtml(b.id)}"
          >
            <i class="fa-solid fa-plug text-[11px] text-[var(--text-muted)]"></i> Test
          </button>

          <button
            type="button"
            class="edit-branch-btn btn-neutral p-1.5 rounded-md text-xs"
            data-id="${escapeHtml(b.id)}"
            title="Edit Branch"
          >
            <i class="fa-solid fa-pen"></i>
          </button>

          <button
            type="button"
            class="delete-branch-btn btn-neutral p-1.5 text-red-600 dark:text-red-400 rounded-md text-xs"
            data-id="${escapeHtml(b.id)}"
            data-name="${escapeHtml(b.name)}"
            title="Delete Branch"
          >
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.toggle-branch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const curEnabled = btn.getAttribute('data-enabled') === 'true';
      await toggleBranchEnabled(id, !curEnabled);
    });
  });

  document.querySelectorAll('.test-branch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      await testSingleBranchConnection(id, btn);
    });
  });

  document.querySelectorAll('.edit-branch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const branch = currentBranches.find(b => b.id === id);
      if (branch) openEditBranchForm(branch);
    });
  });

  document.querySelectorAll('.delete-branch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const name = btn.getAttribute('data-name');
      if (confirm(`Remove "${name}" branch sheet from WishSync?`)) {
        await deleteBranchById(id);
      }
    });
  });
}

function openAddBranchForm() {
  editBranchId.value = '';
  branchInputName.value = '';
  branchInputTab.value = 'INQUIRY DETAILS 2026/27';
  branchInputUrl.value = '';
  branchInputTemplate.value = '';
  branchFormTitle.textContent = 'Add New Branch Sheet';
  branchFormDrawer.classList.remove('hidden');
  branchInputName.focus();
}

function openEditBranchForm(branch) {
  editBranchId.value = branch.id;
  branchInputName.value = branch.name || '';
  branchInputTab.value = branch.sheetName || 'INQUIRY DETAILS 2026/27';
  branchInputUrl.value = branch.spreadsheetUrl || branch.spreadsheetId || '';
  branchInputTemplate.value = branch.customTemplate || '';
  branchFormTitle.textContent = `Edit Branch: ${branch.name}`;
  branchFormDrawer.classList.remove('hidden');
}

function closeBranchForm() {
  branchFormDrawer.classList.add('hidden');
}

async function saveBranchRecord() {
  const name = branchInputName.value.trim();
  const url = branchInputUrl.value.trim();
  const tab = branchInputTab.value.trim() || 'INQUIRY DETAILS 2026/27';
  const tpl = branchInputTemplate.value.trim();
  const branchId = editBranchId.value;

  if (!name) {
    showToast('Branch name is required', 'warning');
    return;
  }
  if (!url) {
    showToast('Google Sheet URL or Spreadsheet ID is required', 'warning');
    return;
  }

  saveBranchBtn.disabled = true;
  saveBranchBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  try {
    let res;
    if (branchId) {
      res = await fetch(`/api/branches/${branchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, spreadsheetUrl: url, sheetName: tab, customTemplate: tpl })
      }).then(r => r.json());
    } else {
      res = await fetch('/api/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, spreadsheetUrl: url, sheetName: tab, customTemplate: tpl })
      }).then(r => r.json());
    }

    if (res.success) {
      showToast(`Branch "${name}" saved.`, 'success');
      closeBranchForm();
      await loadBranchesManager();
      fetchAllState(true);
    } else {
      showToast(res.error || 'Failed to save branch', 'error');
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saveBranchBtn.disabled = false;
    saveBranchBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Branch';
  }
}

async function toggleBranchEnabled(id, enabled) {
  try {
    const res = await fetch(`/api/branches/${id}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Branch ${enabled ? 'enabled' : 'disabled'}`, 'info');
      await loadBranchesManager();
      fetchAllState(true);
    }
  } catch (err) {
    showToast('Failed to update branch status', 'error');
  }
}

async function testSingleBranchConnection(id, btnElement) {
  btnElement.disabled = true;
  btnElement.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing...';

  try {
    const res = await fetch(`/api/branches/${id}/test`).then(r => r.json());
    if (res.success) {
      showToast(`Connected. Synced ${res.count} student rows.`, 'success');
      btnElement.className = 'test-branch-btn px-2.5 py-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium flex items-center gap-1.5';
      btnElement.innerHTML = `<i class="fa-solid fa-check"></i> ${res.count} rows`;
    } else {
      showToast(res.error || 'Branch connection failed', 'error');
      btnElement.className = 'test-branch-btn px-2.5 py-1.5 rounded-md bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-medium flex items-center gap-1.5';
      btnElement.innerHTML = '<i class="fa-solid fa-xmark"></i> Failed';
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setTimeout(() => {
      btnElement.disabled = false;
      btnElement.className = 'test-branch-btn btn-neutral px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5';
      btnElement.innerHTML = '<i class="fa-solid fa-plug text-[11px] text-[var(--text-muted)]"></i> Test';
    }, 4000);
  }
}

async function deleteBranchById(id) {
  try {
    const res = await fetch(`/api/branches/${id}`, { method: 'DELETE' }).then(r => r.json());
    if (res.success) {
      showToast('Branch removed', 'info');
      await loadBranchesManager();
      fetchAllState(true);
    }
  } catch (err) {
    showToast('Failed to delete branch', 'error');
  }
}

// Load Settings into Settings Modal
async function loadSettingsIntoModal() {
  try {
    const [settingsRes, authRes] = await Promise.all([
      fetch('/api/settings').then(r => r.json()),
      fetch('/api/auth/google/status').then(r => r.json())
    ]);

    if (settingsRes.success && settingsRes.settings) {
      const s = settingsRes.settings;
      const branches = s.branches || [];
      const activeCount = branches.filter(b => b.enabled !== false).length;
      if (settingsBranchCountBadge) {
        settingsBranchCountBadge.textContent = `${activeCount} / ${branches.length} Active`;
      }
      settingAutoSendOnBoot.checked = Boolean(s.autoSendOnBoot);
      if (settingSundayCatchUp) {
        settingSundayCatchUp.checked = s.carryOverMissedBirthdays !== false && s.sundayCatchUpOnMonday !== false;
      }
      settingCountdownSeconds.value = s.autoSendDelaySeconds || 10;
      settingMinDelay.value = Math.round((s.minDispatchDelayMs || 5000) / 1000);
      settingMaxDelay.value = Math.round((s.maxDispatchDelayMs || 12000) / 1000);
      const earliestSendTimeEl = document.getElementById('settingEarliestSendTime');
      if (earliestSendTimeEl) earliestSendTimeEl.value = s.earliestSendTime || '';
      if (updaterCurrentVerDisplay) {
        updaterCurrentVerDisplay.textContent = 'v' + (currentStatus?.version || '1.2.3');
      }
      fetchUpdaterStatus().catch(() => {});
    }

    if (authRes.needsReauth && authRes.userEmail) {
      googleAuthStatusPill.textContent = 'Session expired';
      googleAuthStatusPill.className = 'px-2 py-0.5 text-[11px] font-medium rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      googleUserDisplayTitle.textContent = authRes.userEmail;
      googleUserDisplaySubtitle.textContent = authRes.reauthReason || 'Google sign-in expired. Click Sign in with Google again (keep Spreadsheet access checked).';
      googleSignInBtn.classList.remove('hidden');
      googleSignOutBtn.classList.remove('hidden');
    } else if (authRes.signedIn && authRes.userEmail) {
      if (authRes.hasSheetsScope === false) {
        googleAuthStatusPill.textContent = 'Missing Sheets Permission';
        googleAuthStatusPill.className = 'px-2 py-0.5 text-[11px] font-medium rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
        googleUserDisplayTitle.textContent = authRes.userEmail;
        googleUserDisplaySubtitle.textContent = 'Signed in without Spreadsheet access. Sign out and re-sign in, checking "See all your Google Spreadsheets".';
        googleSignInBtn.classList.remove('hidden');
        googleSignOutBtn.classList.remove('hidden');
      } else {
        googleAuthStatusPill.textContent = 'Signed in';
        googleAuthStatusPill.className = 'px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
        googleUserDisplayTitle.textContent = authRes.userEmail;
        googleUserDisplaySubtitle.textContent = authRes.hasRefreshToken === false
          ? 'Connected, but missing refresh token — sign out and sign in once more for lasting access.'
          : 'Connected. Private Google Sheets access is active.';
        googleSignInBtn.classList.add('hidden');
        googleSignOutBtn.classList.remove('hidden');
      }
    } else {
      googleAuthStatusPill.textContent = 'Not signed in';
      googleAuthStatusPill.className = 'px-2 py-0.5 text-[11px] font-medium rounded bg-[var(--bg-panel)] border border-[var(--border-hairline)] text-[var(--text-muted)]';
      googleUserDisplayTitle.textContent = 'Not signed in';
      googleUserDisplaySubtitle.textContent = 'Sign in to read private Sussex branch spreadsheets.';
      googleSignInBtn.classList.remove('hidden');
      googleSignOutBtn.classList.add('hidden');
    }
  } catch (err) {
    console.error('Failed to load settings:', err);
    showToast('Failed to load settings', 'error');
  }
}

// Save Settings Handler
async function saveSettingsFromModal() {
  saveSettingsBtn.disabled = true;
  saveSettingsBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const autoSend = settingAutoSendOnBoot.checked;
  const countdown = parseInt(settingCountdownSeconds.value, 10) || 10;
  const minDelay = (parseInt(settingMinDelay.value, 10) || 5) * 1000;
  const maxDelay = (parseInt(settingMaxDelay.value, 10) || 12) * 1000;

  try {
    const payload = {
      autoSendOnBoot: autoSend,
      carryOverMissedBirthdays: settingSundayCatchUp ? settingSundayCatchUp.checked : true,
      sundayCatchUpOnMonday: settingSundayCatchUp ? settingSundayCatchUp.checked : true,
      autoSendDelaySeconds: countdown,
      minDispatchDelayMs: minDelay,
      maxDispatchDelayMs: maxDelay,
      earliestSendTime: (document.getElementById('settingEarliestSendTime') || { value: '' }).value || ''
    };

    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(r => r.json());

    if (res.success) {
      showToast('Settings saved.', 'success');
      settingsModal.classList.add('hidden');
      fetchAllState();
    } else {
      showToast(res.error || 'Failed to save settings', 'error');
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saveSettingsBtn.disabled = false;
    saveSettingsBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
  }
}

// Reset WhatsApp Session Handler
async function resetWhatsAppSession() {
  if (!confirm('Unlink the current WhatsApp session and generate a new QR code?')) {
    return;
  }

  showToast('Resetting WhatsApp session...', 'info');
  try {
    const res = await fetch('/api/whatsapp/reset', { method: 'POST' }).then(r => r.json());
    if (res.success) {
      showToast(res.message || 'Session reset. Scan the new QR code.', 'success');
      qrImageElement.classList.add('hidden');
      qrPlaceholder.classList.remove('hidden');
      fetchAllState();
    } else {
      showToast(res.error || 'Failed to reset session', 'error');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Load Delivery Log (`sent_log.json`)
async function loadLedgerRecords() {
  if (!ledgerList) return;
  try {
    const records = await fetch('/api/ledger').then(r => r.json());
    if (!records || records.length === 0) {
      ledgerList.innerHTML = '<div class="p-8 text-center text-xs text-[var(--text-muted)]">No delivered birthday wishes recorded yet.</div>';
    } else {
      ledgerList.innerHTML = records.map(rec => `
        <div class="px-5 py-3 flex items-center justify-between gap-4 text-xs hover:bg-[var(--bg-toolbar)] transition">
          <div class="min-w-0">
            <span class="font-mono text-emerald-700 dark:text-emerald-400 mr-2">[${escapeHtml(rec.dateSent)}]</span>
            <strong class="text-[var(--text-primary)]">${escapeHtml(rec.name)}</strong>
            <span class="font-mono text-[var(--text-secondary)] ml-1.5">(${escapeHtml(rec.phone)})</span>
            <span class="text-[var(--text-muted)] ml-2 text-[11px]">via ${escapeHtml(rec.method)}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-[var(--text-muted)] font-mono text-[11px]">${new Date(rec.timestamp).toLocaleTimeString()}</span>
            <button
              type="button"
              class="clear-ledger-entry-btn btn-neutral px-2 py-1 rounded text-[11px] font-medium text-[var(--text-muted)] hover:text-amber-700 dark:hover:text-amber-400"
              data-phone="${escapeHtml(rec.phone)}"
              data-year="${escapeHtml(rec.year)}"
              data-name="${escapeHtml(rec.name)}"
              title="Reset status back to Pending"
            >
              Reset
            </button>
          </div>
        </div>
      `).join('');

      document.querySelectorAll('.clear-ledger-entry-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          clearSentLogEntry(
            btn.getAttribute('data-phone'),
            btn.getAttribute('data-year'),
            btn.getAttribute('data-name')
          );
        });
      });
    }
  } catch (err) {
    showToast('Failed to load delivery log', 'error');
  }
}

// Manual Phone Number Dispatch Logic
function sanitizeClientPhone(rawPhone) {
  if (!rawPhone) return { digits: '', formatted: '', isValid: false };
  let digits = String(rawPhone).trim().replace(/\D/g, '');
  if (digits.startsWith('0094')) digits = digits.substring(2);
  else if (digits.startsWith('0') && digits.length === 10) digits = '94' + digits.substring(1);
  else if (digits.length === 9 && digits.startsWith('7')) digits = '94' + digits;

  const isSLMobile = /^947\d{8}$/.test(digits);
  const isValid = isSLMobile || (digits.length >= 10 && digits.length <= 15);
  let formatted = digits;
  if (isSLMobile) {
    formatted = `+${digits.substring(0, 2)} ${digits.substring(2, 4)} ${digits.substring(4, 7)} ${digits.substring(7)}`;
  } else if (digits) {
    formatted = `+${digits}`;
  }
  return { digits, formatted, isValid };
}

function updateManualPhoneValidation() {
  if (!manualInputPhone) return;
  const val = manualInputPhone.value.trim();
  const res = sanitizeClientPhone(val);

  if (!val) {
    manualPhoneStatusBadge.textContent = 'e.g. 077 123 4567';
    manualPhoneStatusBadge.className = 'text-[11px] font-mono text-[var(--text-muted)]';
  } else if (res.isValid) {
    manualPhoneStatusBadge.textContent = `Valid: ${res.formatted}`;
    manualPhoneStatusBadge.className = 'text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold';
  } else {
    manualPhoneStatusBadge.textContent = 'Invalid number format';
    manualPhoneStatusBadge.className = 'text-[11px] font-mono text-red-700 dark:text-red-400 font-semibold';
  }

  const msg = manualInputMessage ? (manualInputMessage.value.trim() || currentTemplate) : currentTemplate;
  if (manualDesktopAppLink) {
    manualDesktopAppLink.href = `whatsapp://send?phone=${res.digits}&text=${encodeURIComponent(msg)}`;
  }
}

function openManualSendModal() {
  if (!manualSendModal) return;

  if (manualInputBranch) {
    const opts = ['<option value="Sussex College Network">Sussex College Network</option>'];
    currentBranches.forEach(b => {
      opts.push(`<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`);
    });
    manualInputBranch.innerHTML = opts.join('');
  }

  if (manualInputMessage) {
    manualInputMessage.value = currentTemplate;
  }
  updateManualPhoneValidation();
  manualSendModal.classList.remove('hidden');
  setTimeout(() => {
    if (manualInputPhone) manualInputPhone.focus();
  }, 50);
}

function closeManualSendModal() {
  if (manualSendModal) manualSendModal.classList.add('hidden');
}

function getColomboTodayIso() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function openReportModal() {
  if (!reportModal) return;

  const todayIso = getColomboTodayIso();
  if (reportFromDate && !reportFromDate.value) reportFromDate.value = `${todayIso.substring(0, 8)}01`;
  if (reportToDate && !reportToDate.value) reportToDate.value = todayIso;

  if (reportBranchSelect) {
    const selected = reportBranchSelect.value || 'ALL';
    const opts = ['<option value="ALL">All Branches</option>'];
    currentBranches.forEach(b => {
      opts.push(`<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`);
    });
    reportBranchSelect.innerHTML = opts.join('');
    reportBranchSelect.value = currentBranches.some(b => b.id === selected) ? selected : 'ALL';
  }

  reportModal.classList.remove('hidden');
}

function closeReportModal() {
  if (reportModal) reportModal.classList.add('hidden');
}

async function handleReportSubmit(e) {
  e.preventDefault();
  const from = reportFromDate ? reportFromDate.value : '';
  const to = reportToDate ? reportToDate.value : '';
  const branch = reportBranchSelect ? reportBranchSelect.value : 'ALL';

  if (!from || !to) {
    showToast('Select both a From and a To date.', 'warning');
    return;
  }
  if (from > to) {
    showToast('The From date must be on or before the To date.', 'warning');
    return;
  }

  const params = new URLSearchParams({ from, to, branch });
  if (downloadReportBtn) downloadReportBtn.disabled = true;
  showToast('Generating Excel report...', 'info');

  try {
    const response = await fetch(`/api/reports/excel?${params.toString()}`);
    if (!response.ok) {
      let message = `Report generation failed (HTTP ${response.status}).`;
      try {
        const data = await response.json();
        if (data && data.error) message = data.error;
      } catch (parseErr) {}
      throw new Error(message);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `WishSync_Report_${from}_to_${to}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);

    showToast('Excel report downloaded.', 'success');
    closeReportModal();
  } catch (err) {
    showToast(err.message || 'Failed to generate report.', 'error');
  } finally {
    if (downloadReportBtn) downloadReportBtn.disabled = false;
  }
}

async function handleManualSendSubmit(e) {
  e.preventDefault();
  const phoneRaw = manualInputPhone.value.trim();
  const phoneInfo = sanitizeClientPhone(phoneRaw);
  if (!phoneInfo.isValid) {
    showToast('Enter a valid Sri Lankan mobile number (e.g. 07XXXXXXXX) or international number.', 'warning');
    manualInputPhone.focus();
    return;
  }

  const messageText = manualInputMessage.value.trim();
  if (!messageText) {
    showToast('Message text cannot be empty.', 'warning');
    return;
  }

  submitManualSendBtn.disabled = true;
  const originalBtnText = submitManualSendBtn.innerHTML;
  submitManualSendBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Sending...</span>';

  try {
    const res = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: phoneInfo.digits,
        name: manualInputName.value.trim() || 'Little Sunshine',
        branch: manualInputBranch.value || 'Sussex College Network',
        template: messageText
      })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Birthday wish sent to ${phoneInfo.formatted}.`, 'success');
      closeManualSendModal();
      manualInputPhone.value = '';
      manualInputName.value = '';
      fetchAllState();
    } else {
      showToast(res.error || 'Failed to send WhatsApp message', 'error');
    }
  } catch (err) {
    showToast(`Send error: ${err.message}`, 'error');
  } finally {
    submitManualSendBtn.disabled = false;
    submitManualSendBtn.innerHTML = originalBtnText;
  }
}

// ==========================================
// Software Auto-Updater UI & State Handlers
// ==========================================

async function fetchUpdaterStatus() {
  try {
    const res = await fetch('/api/updater/status').then(r => r.json());
    currentUpdaterState = res;
    renderUpdaterUI(res);
    return res;
  } catch (err) {
    console.warn('[Updater] Could not fetch updater status:', err);
    return null;
  }
}

function renderUpdaterUI(state) {
  if (!state) return;

  if (updaterCurrentVerDisplay) {
    updaterCurrentVerDisplay.textContent = `v${state.currentVersion}`;
  }

  // Update Settings Modal Status Summary
  if (updaterStatusSummary) {
    if (state.status === 'AVAILABLE') {
      updaterStatusSummary.textContent = `Update v${state.updateInfo?.version} available`;
      updaterStatusSummary.className = 'font-semibold text-emerald-600 dark:text-emerald-400';
      if (forceReinstallBtn) forceReinstallBtn.classList.add('hidden');
    } else if (state.status === 'DOWNLOADING') {
      updaterStatusSummary.textContent = `Downloading (${state.progress?.percent || 0}%)`;
      updaterStatusSummary.className = 'font-semibold text-blue-600 dark:text-blue-400';
    } else if (state.status === 'READY_TO_INSTALL') {
      updaterStatusSummary.textContent = 'Ready to install';
      updaterStatusSummary.className = 'font-semibold text-emerald-600 dark:text-emerald-400';
    } else if (state.status === 'ERROR') {
      updaterStatusSummary.textContent = state.error || 'Update check error';
      updaterStatusSummary.className = 'font-medium text-red-600 dark:text-red-400';
    } else if (state.status === 'CHECKING') {
      updaterStatusSummary.textContent = 'Checking for updates...';
      updaterStatusSummary.className = 'font-medium text-[var(--text-muted)]';
    } else {
      updaterStatusSummary.textContent = `Up to date (v${state.currentVersion})`;
      updaterStatusSummary.className = 'font-medium text-[var(--text-muted)]';
      if (forceReinstallBtn) forceReinstallBtn.classList.remove('hidden');
    }
  }

  // Navbar Badges & Pills
  const isAvailable = state.status === 'AVAILABLE' || state.status === 'DOWNLOADING' || state.status === 'READY_TO_INSTALL';
  if (navUpdatePill && navUpdatePillText) {
    if (isAvailable && state.updateInfo) {
      navUpdatePillText.textContent = `Update v${state.updateInfo.version}`;
      navUpdatePill.classList.remove('hidden');
    } else {
      navUpdatePill.classList.add('hidden');
    }
  }

  if (mobileNavUpdatePill && mobileNavUpdatePillText) {
    if (isAvailable && state.updateInfo) {
      mobileNavUpdatePillText.textContent = `Update v${state.updateInfo.version} Available`;
      mobileNavUpdatePill.classList.remove('hidden');
    } else {
      mobileNavUpdatePill.classList.add('hidden');
    }
  }

  // If Update Modal is visible, update its state
  if (updateModal && !updateModal.classList.contains('hidden')) {
    renderUpdateModalContent(state);
  }
}

function renderUpdateModalContent(state, force = false) {
  if (!state) return;
  const info = state.updateInfo;

  if (info) {
    if (updateModalTagBadge) updateModalTagBadge.textContent = `v${info.version}`;
    if (updateCurrentVersionText) updateCurrentVersionText.textContent = `v${state.currentVersion}`;
    if (updateNewVersionText) updateNewVersionText.textContent = `v${info.version}`;
    if (updatePublishedDateText) {
      try {
        const d = new Date(info.publishedAt);
        updatePublishedDateText.textContent = !isNaN(d.getTime()) ? d.toLocaleDateString() : (info.publishedAt || 'N/A');
      } catch (e) {
        updatePublishedDateText.textContent = 'N/A';
      }
    }
    if (updateReleaseNotesBox) {
      updateReleaseNotesBox.textContent = info.releaseNotes || 'No release notes provided.';
    }
    if (updateModalSubtitle) {
      updateModalSubtitle.textContent = (force || state.status === 'UP_TO_DATE')
        ? 'You are running the latest version. You can re-download and reinstall the update anytime.'
        : 'A new version of WishSync is available to install.';
    }
  }

  // Handle Progress & Download States
  if (state.status === 'DOWNLOADING') {
    if (updateProgressContainer) updateProgressContainer.classList.remove('hidden');
    if (startUpdateBtn) startUpdateBtn.classList.add('hidden');
    if (installUpdateBtn) installUpdateBtn.classList.add('hidden');
    if (cancelUpdateBtn) cancelUpdateBtn.classList.remove('hidden');
    if (updateErrorBanner) updateErrorBanner.classList.add('hidden');

    const prog = state.progress || {};
    if (updateProgressBar) updateProgressBar.style.width = `${prog.percent || 0}%`;
    if (updateProgressPercent) updateProgressPercent.textContent = `${prog.percent || 0}%`;
    if (updateProgressBytes) {
      const mbTransferred = prog.downloadedMB !== undefined
        ? prog.downloadedMB
        : (((prog.downloadedBytes || prog.transferred || 0) / (1024 * 1024)).toFixed(1));
      const mbTotal = prog.totalMB !== undefined
        ? prog.totalMB
        : (((prog.totalBytes || prog.total || 0) / (1024 * 1024)).toFixed(1));
      updateProgressBytes.textContent = `${mbTransferred} MB / ${mbTotal} MB`;
    }
    if (updateProgressSpeed) {
      const speed = prog.speedKBps !== undefined
        ? prog.speedKBps
        : Math.round((prog.bytesPerSecond || 0) / 1024);
      if (speed >= 1024) {
        updateProgressSpeed.textContent = `${(speed / 1024).toFixed(1)} MB/s`;
      } else {
        updateProgressSpeed.textContent = `${speed} KB/s`;
      }
    }
  } else if (state.status === 'READY_TO_INSTALL') {
    if (updateProgressContainer) updateProgressContainer.classList.remove('hidden');
    if (updateProgressBar) updateProgressBar.style.width = '100%';
    if (updateProgressPercent) updateProgressPercent.textContent = '100%';
    if (updateProgressStatusText) {
      updateProgressStatusText.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-600"></i><span>Download complete. Ready to install!</span>';
    }
    if (startUpdateBtn) startUpdateBtn.classList.add('hidden');
    if (cancelUpdateBtn) cancelUpdateBtn.classList.add('hidden');
    if (installUpdateBtn) installUpdateBtn.classList.remove('hidden');
    if (updateErrorBanner) updateErrorBanner.classList.add('hidden');
    stopUpdaterPolling();
  } else if (state.status === 'ERROR') {
    if (updateErrorBanner && updateErrorText) {
      updateErrorBanner.classList.remove('hidden');
      updateErrorText.textContent = state.error || 'Update failed.';
    }
    if (updateProgressContainer) updateProgressContainer.classList.add('hidden');
    if (startUpdateBtn) {
      startUpdateBtn.classList.remove('hidden');
      startUpdateBtn.disabled = false;
      startUpdateBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>Retry Download</span>';
    }
    if (installUpdateBtn) installUpdateBtn.classList.add('hidden');
    if (cancelUpdateBtn) cancelUpdateBtn.classList.add('hidden');
    stopUpdaterPolling();
  } else {
    // AVAILABLE, UP_TO_DATE (reinstall mode), or IDLE
    if (updateProgressContainer) updateProgressContainer.classList.add('hidden');
    if (updateErrorBanner) updateErrorBanner.classList.add('hidden');
    if (startUpdateBtn) {
      startUpdateBtn.classList.remove('hidden');
      startUpdateBtn.disabled = false;
      const isReinstall = force || state.status === 'UP_TO_DATE';
      startUpdateBtn.innerHTML = isReinstall
        ? '<i class="fa-solid fa-download"></i><span>Download &amp; Reinstall</span>'
        : '<i class="fa-solid fa-download"></i><span>Download &amp; Install Update</span>';
    }
    if (installUpdateBtn) installUpdateBtn.classList.add('hidden');
    if (cancelUpdateBtn) cancelUpdateBtn.classList.add('hidden');
  }
}

function openUpdateModal(force = false) {
  if (!currentUpdaterState || !currentUpdaterState.updateInfo) {
    showToast('Checking for updates...', 'info');
    checkForUpdatesManual(true);
    return;
  }
  setMobileMenuOpen(false);
  if (settingsModal) settingsModal.classList.add('hidden');
  renderUpdateModalContent(currentUpdaterState, force);
  if (updateModal) updateModal.classList.remove('hidden');
}

function closeUpdateModal() {
  if (updateModal) updateModal.classList.add('hidden');
}

function startUpdaterPolling() {
  stopUpdaterPolling();
  updaterPollingInterval = setInterval(async () => {
    const fresh = await fetchUpdaterStatus();
    if (fresh && (fresh.status === 'READY_TO_INSTALL' || fresh.status === 'ERROR')) {
      stopUpdaterPolling();
    }
  }, 600);
}

function stopUpdaterPolling() {
  if (updaterPollingInterval) {
    clearInterval(updaterPollingInterval);
    updaterPollingInterval = null;
  }
}

async function checkForUpdatesManual(openOnAvailable = false) {
  if (checkUpdateBtn) {
    checkUpdateBtn.disabled = true;
    if (checkUpdateBtnText) checkUpdateBtnText.textContent = 'Checking...';
    const icon = checkUpdateBtn.querySelector('i');
    if (icon) icon.className = 'fa-solid fa-rotate fa-spin text-[11px]';
  }

  try {
    const res = await fetch('/api/updater/check', { method: 'POST' }).then(r => r.json());
    if (res.success) {
      const statusRes = await fetchUpdaterStatus();
      if (res.updateAvailable) {
        showToast(`Update v${res.latestVersion} is available!`, 'success');
        if (openOnAvailable) {
          openUpdateModal(false);
        }
      } else {
        showToast(`WishSync is already on the latest version (v${res.currentVersion}).`, 'info');
        if (forceReinstallBtn) forceReinstallBtn.classList.remove('hidden');
        if (openOnAvailable) {
          const wantReinstall = confirm(`WishSync is already on the latest version (v${res.currentVersion}).\n\nWould you like to open the updater to download or reinstall it anyway?`);
          if (wantReinstall) {
            openUpdateModal(true);
          }
        }
      }
    } else {
      showToast(res.error || 'Failed to check for updates.', 'error');
      await fetchUpdaterStatus();
    }
  } catch (err) {
    showToast(`Update check error: ${err.message}`, 'error');
    await fetchUpdaterStatus();
  } finally {
    if (checkUpdateBtn) {
      checkUpdateBtn.disabled = false;
      if (checkUpdateBtnText) checkUpdateBtnText.textContent = 'Check for Updates';
      const icon = checkUpdateBtn.querySelector('i');
      if (icon) icon.className = 'fa-solid fa-rotate text-[11px]';
    }
  }
}

async function startDownloadUpdate() {
  if (startUpdateBtn) {
    startUpdateBtn.disabled = true;
    startUpdateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Starting download...</span>';
  }
  try {
    const res = await fetch('/api/updater/download', { method: 'POST' }).then(r => r.json());
    if (res.success) {
      showToast('Downloading update installer in background...', 'info');
      startUpdaterPolling();
    } else {
      showToast(res.error || 'Failed to start download.', 'error');
      if (startUpdateBtn) {
        startUpdateBtn.disabled = false;
        startUpdateBtn.innerHTML = '<i class="fa-solid fa-download"></i><span>Download &amp; Install Update</span>';
      }
    }
  } catch (err) {
    showToast(`Download error: ${err.message}`, 'error');
    if (startUpdateBtn) {
      startUpdateBtn.disabled = false;
      startUpdateBtn.innerHTML = '<i class="fa-solid fa-download"></i><span>Download &amp; Install Update</span>';
    }
  }
}

async function triggerInstallUpdate() {
  if (installUpdateBtn) {
    installUpdateBtn.disabled = true;
    installUpdateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Launching installer...</span>';
  }
  try {
    const res = await fetch('/api/updater/install', { method: 'POST' }).then(r => r.json());
    if (res.success) {
      showToast('Installer launched! WishSync will now close to update.', 'success');
      setTimeout(() => {
        document.body.innerHTML = `
          <div style="font-family: 'Segoe UI', system-ui, sans-serif; height: 100vh; display: flex; align-items: center; justify-content: center; background: #F4F5F7; text-align: center; padding: 20px;">
            <div style="background: #fff; padding: 32px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); max-width: 440px;">
              <h2 style="color: #1B365D; font-size: 18px; margin: 0 0 10px;">Updating WishSync...</h2>
              <p style="color: #4B5563; font-size: 13px; line-height: 1.5; margin: 0 0 16px;">The installer is completing the update. WishSync will reopen automatically once finished.</p>
              <div style="font-size: 11px; color: #9CA3AF;">You may safely close this window.</div>
            </div>
          </div>
        `;
      }, 1000);
    } else {
      showToast(res.error || 'Failed to launch installer.', 'error');
      if (installUpdateBtn) installUpdateBtn.disabled = false;
    }
  } catch (err) {
    showToast(`Install error: ${err.message}`, 'error');
    if (installUpdateBtn) installUpdateBtn.disabled = false;
  }
}

async function cancelDownloadUpdate() {
  try {
    await fetch('/api/updater/cancel', { method: 'POST' });
    stopUpdaterPolling();
    await fetchUpdaterStatus();
    showToast('Update download cancelled.', 'info');
  } catch (err) {
    showToast('Failed to cancel download', 'error');
  }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('wishsync_theme') || 'light';
  updateThemeUI(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }
  if (mobileThemeToggleBtn) {
    mobileThemeToggleBtn.addEventListener('click', () => {
      toggleTheme();
      setMobileMenuOpen(false);
    });
  }

  // Responsive Hamburger Drawer Controls
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = mobileNavDrawer && !mobileNavDrawer.classList.contains('hidden');
      setMobileMenuOpen(!isOpen);
    });
  }
  document.addEventListener('click', (e) => {
    if (!mobileNavDrawer || mobileNavDrawer.classList.contains('hidden')) return;
    if (mobileNavDrawer.contains(e.target) || (mobileMenuBtn && mobileMenuBtn.contains(e.target))) return;
    setMobileMenuOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMobileMenuOpen(false);
  });

  // Workspace tabs
  if (tabBtnToday) tabBtnToday.addEventListener('click', () => switchWorkspaceTab('today'));
  if (tabBtnUpcoming) tabBtnUpcoming.addEventListener('click', () => switchWorkspaceTab('upcoming'));
  if (tabBtnLedger) tabBtnLedger.addEventListener('click', () => switchWorkspaceTab('ledger'));

  // Branch filter dropdown
  if (branchFilterSelect) {
    branchFilterSelect.addEventListener('change', () => {
      selectedBranchFilter = branchFilterSelect.value || 'ALL';
      updateBirthdaysUI(currentData);
      updateBranchFilterPills();
    });
  }
  if (clearBranchFilterBtn) {
    clearBranchFilterBtn.addEventListener('click', () => {
      selectedBranchFilter = 'ALL';
      updateBirthdaysUI(currentData);
      updateBranchFilterPills();
    });
  }

  fetchAllState();

  setInterval(async () => {
    if (document.hidden) return;
    try {
      const waRes = await fetch('/api/whatsapp/status').then(r => r.json());
      updateWhatsAppUI(waRes);
    } catch (e) {}
  }, 5000);

  refreshDataBtn.addEventListener('click', () => {
    showToast('Syncing Google Sheets...', 'info');
    fetchAllState(true);
  });

  sendAllBtn.addEventListener('click', () => {
    cancelCountdown();
    dispatchBatchAll();
  });

  cancelCountdownBtn.addEventListener('click', cancelCountdown);
  dispatchNowBtn.addEventListener('click', () => {
    cancelCountdown();
    dispatchBatchAll(false);
  });

  if (toggleLedgerBtn) {
    toggleLedgerBtn.addEventListener('click', loadLedgerRecords);
  }

  // Branch Modal Triggers
  const openBranchesManager = () => {
    setMobileMenuOpen(false);
    loadBranchesManager();
    branchesModal.classList.remove('hidden');
  };
  if (openBranchesModalBtn) openBranchesModalBtn.addEventListener('click', openBranchesManager);
  if (mobileBranchesModalBtn) mobileBranchesModalBtn.addEventListener('click', openBranchesManager);
  if (closeBranchesModalBtn) {
    closeBranchesModalBtn.addEventListener('click', () => branchesModal.classList.add('hidden'));
  }
  if (closeBranchesFooterBtn) {
    closeBranchesFooterBtn.addEventListener('click', () => branchesModal.classList.add('hidden'));
  }
  if (addNewBranchBtn) {
    addNewBranchBtn.addEventListener('click', openAddBranchForm);
  }
  if (cancelBranchFormBtn) {
    cancelBranchFormBtn.addEventListener('click', closeBranchForm);
  }
  if (saveBranchBtn) {
    saveBranchBtn.addEventListener('click', saveBranchRecord);
  }

  // Settings Modal Triggers
  const openSettingsManager = () => {
    setMobileMenuOpen(false);
    loadSettingsIntoModal();
    settingsModal.classList.remove('hidden');
  };
  openSettingsModalBtn.addEventListener('click', openSettingsManager);
  if (mobileSettingsModalBtn) mobileSettingsModalBtn.addEventListener('click', openSettingsManager);
  closeSettingsModalBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  cancelSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  saveSettingsBtn.addEventListener('click', saveSettingsFromModal);

  if (settingsOpenBranchesBtn) {
    settingsOpenBranchesBtn.addEventListener('click', () => {
      settingsModal.classList.add('hidden');
      loadBranchesManager();
      branchesModal.classList.remove('hidden');
    });
  }

  // Google Sign-In OAuth Listeners
  window.addEventListener('message', (event) => {
    if (event.origin === window.location.origin && event.data && event.data.type === 'GOOGLE_AUTH_SUCCESS') {
      showToast(`Google account connected (${event.data.email}).`, 'success');
      loadSettingsIntoModal();
      fetchAllState();
    }
  });

  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', () => {
      let checks = 0;
      const pollInterval = setInterval(async () => {
        checks++;
        try {
          const authRes = await fetch('/api/auth/google/status').then(r => r.json());
          if (authRes.signedIn && authRes.userEmail) {
            clearInterval(pollInterval);
            showToast(`Connected to Google as ${authRes.userEmail}.`, 'success');
            loadSettingsIntoModal();
            fetchAllState();
          }
        } catch (e) {}
        if (checks > 60) clearInterval(pollInterval);
      }, 2000);
    });
  }

  if (googleSignOutBtn) {
    googleSignOutBtn.addEventListener('click', async () => {
      if (!confirm('Sign out from your Google Account?')) return;
      try {
        const res = await fetch('/api/auth/google/signout', { method: 'POST' }).then(r => r.json());
        if (res.success) {
          showToast('Signed out of Google account.', 'info');
          loadSettingsIntoModal();
          fetchAllState();
        }
      } catch (e) {
        showToast('Error signing out', 'error');
      }
    });
  }

  // QR Modal
  if (doneQrModalBtn) {
    doneQrModalBtn.addEventListener('click', () => qrModal.classList.add('hidden'));
  }
  if (resetSessionBtn) {
    resetSessionBtn.addEventListener('click', resetWhatsAppSession);
  }
  const openWhatsAppStatusModal = async () => {
    setMobileMenuOpen(false);
    const wa = currentStatus.whatsapp || {};
    if (wa.status === 'READY') {
      showToast(wa.user?.phone ? `WhatsApp connected (+${wa.user.phone})` : 'WhatsApp session is active.', 'success');
      return;
    }

    qrModal.classList.remove('hidden');

    if (wa.status === 'QR_READY' && wa.qrDataUrl) {
      qrImageElement.src = wa.qrDataUrl;
      qrImageElement.classList.remove('hidden');
      qrPlaceholder.classList.add('hidden');
    } else if (wa.status === 'AUTHENTICATED' || wa.status === 'INITIALIZING') {
      qrImageElement.classList.add('hidden');
      qrPlaceholder.classList.remove('hidden');
      const p = qrPlaceholder.querySelector('p');
      if (p) {
        p.textContent = wa.status === 'AUTHENTICATED'
          ? 'Syncing WhatsApp session... Please wait or click Reset Session below.'
          : 'Starting WhatsApp engine...';
      }
    } else {
      qrImageElement.classList.add('hidden');
      qrPlaceholder.classList.remove('hidden');
      try {
        showToast('Refreshing WhatsApp session...', 'info');
        await fetch('/api/whatsapp/reset', { method: 'POST' });
        const freshWa = await fetch('/api/whatsapp/status').then(r => r.json());
        updateWhatsAppUI(freshWa);
      } catch (err) {
        console.error('Error refreshing WhatsApp session:', err);
      }
    }
  };
  whatsappStatusBtn.addEventListener('click', openWhatsAppStatusModal);
  if (mobileQuickWaBtn) mobileQuickWaBtn.addEventListener('click', openWhatsAppStatusModal);
  if (mobileWhatsappStatusBtn) mobileWhatsappStatusBtn.addEventListener('click', openWhatsAppStatusModal);
  closeQrModalBtn.addEventListener('click', () => qrModal.classList.add('hidden'));

  // Template Modal
  const openTemplateManager = () => {
    setMobileMenuOpen(false);
    templateTextarea.value = currentTemplate;
    updateTemplatePreview();
    templateModal.classList.remove('hidden');
  };
  openTemplateModalBtn.addEventListener('click', openTemplateManager);
  if (mobileTemplateModalBtn) mobileTemplateModalBtn.addEventListener('click', openTemplateManager);
  closeTemplateModalBtn.addEventListener('click', () => templateModal.classList.add('hidden'));
  cancelTemplateBtn.addEventListener('click', () => templateModal.classList.add('hidden'));

  templateTextarea.addEventListener('input', () => {
    currentTemplate = templateTextarea.value;
    updateTemplatePreview();
  });

  document.querySelectorAll('.insert-tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tag = btn.getAttribute('data-tag');
      templateTextarea.value += ` ${tag}`;
      currentTemplate = templateTextarea.value;
      updateTemplatePreview();
    });
  });

  saveTemplateBtn.addEventListener('click', async () => {
    const newTemplate = templateTextarea.value.trim();
    if (!newTemplate) {
      showToast('Template cannot be empty', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template: newTemplate })
      }).then(r => r.json());

      if (res.success) {
        currentTemplate = newTemplate;
        templateModal.classList.add('hidden');
        showToast('Birthday message template saved.', 'success');
      }
    } catch (err) {
      showToast('Failed to save template', 'error');
    }
  });

  // Manual Send Modal
  if (openManualSendModalBtn) openManualSendModalBtn.addEventListener('click', openManualSendModal);
  if (navManualSendBtn) navManualSendBtn.addEventListener('click', openManualSendModal);
  if (mobileManualSendBtn) {
    mobileManualSendBtn.addEventListener('click', () => {
      setMobileMenuOpen(false);
      openManualSendModal();
    });
  }
  if (closeManualSendModalBtn) closeManualSendModalBtn.addEventListener('click', closeManualSendModal);
  if (cancelManualSendBtn) cancelManualSendBtn.addEventListener('click', closeManualSendModal);
  if (manualInputPhone) manualInputPhone.addEventListener('input', updateManualPhoneValidation);
  if (manualInputMessage) manualInputMessage.addEventListener('input', updateManualPhoneValidation);
  if (manualResetTemplateBtn) {
    manualResetTemplateBtn.addEventListener('click', () => {
      manualInputMessage.value = currentTemplate;
      updateManualPhoneValidation();
    });
  }
  if (manualSendForm) {
    manualSendForm.addEventListener('submit', handleManualSendSubmit);
  }

  // Excel Report Modal
  if (openReportModalBtn) openReportModalBtn.addEventListener('click', openReportModal);
  if (closeReportModalBtn) closeReportModalBtn.addEventListener('click', closeReportModal);
  if (cancelReportBtn) cancelReportBtn.addEventListener('click', closeReportModal);
  if (reportForm) reportForm.addEventListener('submit', handleReportSubmit);

  // Developer Modal
  const developerModal = document.getElementById('developerModal');
  const openDeveloperModalBtn = document.getElementById('openDeveloperModalBtn');
  const closeDeveloperModalBtn = document.getElementById('closeDeveloperModalBtn');
  const doneDeveloperModalBtn = document.getElementById('doneDeveloperModalBtn');

  if (developerModal) {
    const closeDeveloperModal = () => developerModal.classList.add('hidden');
    if (openDeveloperModalBtn) {
      openDeveloperModalBtn.addEventListener('click', () => developerModal.classList.remove('hidden'));
    }
    if (closeDeveloperModalBtn) closeDeveloperModalBtn.addEventListener('click', closeDeveloperModal);
    if (doneDeveloperModalBtn) doneDeveloperModalBtn.addEventListener('click', closeDeveloperModal);
  }

  // Auto-Updater Event Listeners
  if (navUpdatePill) navUpdatePill.addEventListener('click', openUpdateModal);
  if (mobileNavUpdatePill) mobileNavUpdatePill.addEventListener('click', openUpdateModal);
  if (closeUpdateModalBtn) closeUpdateModalBtn.addEventListener('click', closeUpdateModal);
  if (laterUpdateBtn) laterUpdateBtn.addEventListener('click', closeUpdateModal);
  if (checkUpdateBtn) checkUpdateBtn.addEventListener('click', () => checkForUpdatesManual(true));
  const clearEarliestSendTimeBtnEl = document.getElementById('clearEarliestSendTimeBtn');
  if (clearEarliestSendTimeBtnEl) {
    clearEarliestSendTimeBtnEl.addEventListener('click', () => {
      const input = document.getElementById('settingEarliestSendTime');
      if (input) input.value = '';
    });
  }
  const exportDiagnosticsBtnEl = document.getElementById('exportDiagnosticsBtn');
  if (exportDiagnosticsBtnEl) {
    exportDiagnosticsBtnEl.addEventListener('click', async () => {
      exportDiagnosticsBtnEl.disabled = true;
      try {
        const response = await fetch('/api/diagnostics?download=1');
        if (!response.ok) throw new Error('Server returned ' + response.status);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'wishsync-diagnostics-' + new Date().toISOString().slice(0, 10) + '.txt';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast('Diagnostics report downloaded.', 'success');
      } catch (err) {
        showToast('Could not export diagnostics: ' + err.message, 'error');
      } finally {
        exportDiagnosticsBtnEl.disabled = false;
      }
    });
  }
  if (forceReinstallBtn) forceReinstallBtn.addEventListener('click', () => openUpdateModal(true));
  if (startUpdateBtn) startUpdateBtn.addEventListener('click', startDownloadUpdate);
  if (installUpdateBtn) installUpdateBtn.addEventListener('click', triggerInstallUpdate);
  if (cancelUpdateBtn) cancelUpdateBtn.addEventListener('click', cancelDownloadUpdate);

  // GitHub Token Visibility Toggle
  if (toggleGithubTokenVisibility && settingGithubToken) {
    toggleGithubTokenVisibility.addEventListener('click', () => {
      const isPassword = settingGithubToken.type === 'password';
      settingGithubToken.type = isPassword ? 'text' : 'password';
      if (githubTokenEyeIcon) {
        githubTokenEyeIcon.className = isPassword
          ? 'fa-regular fa-eye-slash text-xs'
          : 'fa-regular fa-eye text-xs';
      }
    });
  }

  // Close open dialogs on backdrop click or Escape key
  [branchesModal, settingsModal, qrModal, templateModal, manualSendModal, reportModal, developerModal, updateModal].forEach(modal => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      [branchesModal, settingsModal, qrModal, templateModal, manualSendModal, reportModal, developerModal, updateModal].forEach(modal => {
        if (modal && !modal.classList.contains('hidden')) {
          modal.classList.add('hidden');
        }
      });
    }
  });
});
