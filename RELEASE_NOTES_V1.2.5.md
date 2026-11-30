# WishSync v1.2.5 - Stable Google Sheets Sign-In (No Silent Disconnect)

Release **v1.2.5** fixes Google Sheets appearing disconnected even while Google Sign-In still looked active.

### What's Changed

- **Durable OAuth token refresh:**
  - Access-token refreshes no longer wipe the saved `refresh_token`, email, or spreadsheet scopes.
  - WishSync now uses a single reusable Google OAuth client and refreshes tokens proactively before Sheets sync.
- **Clear re-sign-in state:**
  - Expired/revoked Google sessions show **Re-sign in needed** instead of a generic Disconnected badge.
  - Settings explains when the Google session expired and prompts Sign in again.
- **Packaged credentials path fix:**
  - Service-account `credentials.json` is resolved from writable AppData (`%APPDATA%\WishSync`) so installed builds keep working after upgrades.
- **Safer API error mapping:**
  - HTTP 401 / `invalid_grant` responses are treated as auth expiry and guide the user to Settings → Sign in with Google.

### Tip for long-lived office PCs

In Google Cloud Console, set the OAuth app Publishing status to **Production**. Apps left in **Testing** invalidate refresh tokens after about 7 days and force another Google sign-in.

---

### Windows Desktop Packages

| Asset | Type | Architecture | Description |
|---|---|---|---|
| **WishSync Setup 1.2.5.exe** | **NSIS Setup Installer** | `x64` | Standard Windows setup installer with desktop and start menu shortcuts |
| **WishSync 1.2.5.exe** | **Standalone Portable** | `x64` | Standalone portable executable requiring zero installation |

---
**Engineering by Mahima Paseda** · [www.mahimapaseda.lk](https://www.mahimapaseda.lk)
