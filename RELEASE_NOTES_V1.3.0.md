# WishSync v1.3.0 - Reliability, Security & Safer Updates

Release **v1.3.0** hardens WishSync for live client PCs. Your WhatsApp link, Google sign-in, branches and delivery log are kept.

### What's Changed

- **Data safety**
  - Daily automatic backups of settings, delivery history and Google sign-in (kept 14 days).
  - A damaged delivery log or settings file is set aside and restored from the latest backup automatically.
  - The "delay between messages" setting in Settings now really controls the pacing.
  - Your "Launch at Windows Startup" choice in the tray menu is remembered.
  - 29 February birthdays are wished on 28 February in non-leap years.
- **Correct delivery tracking**
  - Siblings who share one phone number are now tracked separately.
  - A day is only marked complete when there are no retryable failures, so temporary failures are offered again.
  - New optional setting: **Earliest automatic send time** (e.g. 08:30). Off by default.
- **Security**
  - The dashboard is reachable from this PC only, and other websites can no longer call it.
  - Update installers are verified with SHA-256 before they run.
  - The update source can no longer be changed from the dashboard.
  - The Google sign-in token is encrypted at rest with Windows protection.
  - Sign-in result pages escape their content.
- **Works offline**
  - Dashboard styles and icons are bundled; no internet CDN is needed to display the dashboard.
- **Support tools**
  - **Settings > Export diagnostics** downloads a report (secrets removed, phone numbers masked); daily logs are kept for 7 days.
  - Warnings when a Google Sheet column is renamed or the sheet tab is not found.
  - Tray menu: **Check for Updates / Install Update**, independent of the dashboard.

### Notes

- After this version the Google sign-in token is encrypted. If you ever reinstall an older version, sign in with Google once.
- Siblings sharing a phone number are detected by name; the first person keeps the existing history unchanged.

---

### Windows Desktop Packages

| Asset | Type | Architecture | Description |
|---|---|---|---|
| **WishSync Setup 1.3.0.exe** | **NSIS Setup Installer** | `x64` | Standard Windows setup installer with desktop and start menu shortcuts |
| **WishSync 1.3.0.exe** | **Standalone Portable** | `x64` | Standalone portable executable requiring zero installation |
| `*.sha256` | Checksums | - | Used by the in-app updater to verify downloads |

---
**Engineering by Mahima Paseda** · [www.mahimapaseda.lk](https://www.mahimapaseda.lk)
