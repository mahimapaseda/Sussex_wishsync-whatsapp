# WishSync v1.2.7 - Fix Dashboard Stuck on Loading

Release **v1.2.7** fixes the dashboard staying on **Loading...** after updating to v1.2.6.

### What's Changed

- **Dashboard loading fix:**
  - v1.2.6 shipped with a duplicated block of code in the dashboard script, which stopped the whole page from running. The roster, WhatsApp status, settings and updater never loaded.
  - The duplicate is removed, and the Excel **Generate Report** feature from v1.2.6 now works as intended.
- **Release safety check:**
  - The test suite now checks the dashboard script for syntax errors, so this kind of problem is caught before a release.

### Updating from v1.2.6

Because the v1.2.6 dashboard cannot run, its in-app updater cannot install this version. On PCs running v1.2.6, download **WishSync Setup 1.2.7.exe** below and run it. Your WhatsApp link, Google sign-in, branches and delivery log are kept.

PCs on v1.2.5 or earlier can update from inside the app as usual.

---

### Windows Desktop Packages

| Asset | Type | Architecture | Description |
|---|---|---|---|
| **WishSync Setup 1.2.7.exe** | **NSIS Setup Installer** | `x64` | Standard Windows setup installer with desktop and start menu shortcuts |
| **WishSync 1.2.7.exe** | **Standalone Portable** | `x64` | Standalone portable executable requiring zero installation |

---
**Engineering by Mahima Paseda** · [www.mahimapaseda.lk](https://www.mahimapaseda.lk)
