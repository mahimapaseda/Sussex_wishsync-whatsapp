# WishSync v1.2.4 - Persistent WhatsApp Session (No More 4–5 Day Re-Link)

Release **v1.2.4** fixes the issue where a linked WhatsApp device would automatically disconnect after a few days and force a fresh QR scan on the phone.

### What's Changed

- **Session preserved on transient disconnects:**
  - Temporary network blips, Chromium restarts, and WhatsApp Web state changes no longer delete the LocalAuth session folder.
  - WishSync reconnects automatically using the saved session — **no phone re-link required**.
- **QR only when WhatsApp truly invalidates the device:**
  - Session wipe + fresh QR happens only for fatal reasons such as `LOGOUT`, `UNPAIRED`, or `UNPAIRED_IDLE` (device removed from the phone), or after repeated failed reconnects.
- **Keep-alive heartbeat:**
  - Soft `getState()` ping every 4 minutes while connected keeps the linked device active and reduces idle disconnects.
- **Smarter reconnect backoff:**
  - Exponential backoff (up to 2 minutes) when recovering from non-fatal disconnects or Chromium init crashes, while keeping credentials on disk.
- **Safer post-auth stall recovery:**
  - Stalled sync restarts preserve the session; a wipe is used only after several consecutive stalls on low-RAM PCs.

---

### Windows Desktop Packages

| Asset | Type | Architecture | Description |
|---|---|---|---|
| **WishSync Setup 1.2.4.exe** | **NSIS Setup Installer** | `x64` | Standard Windows setup installer with desktop and start menu shortcuts |
| **WishSync 1.2.4.exe** | **Standalone Portable** | `x64` | Standalone portable executable requiring zero installation |

---
**Engineering by Mahima Paseda** · [www.mahimapaseda.lk](https://www.mahimapaseda.lk)
