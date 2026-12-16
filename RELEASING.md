# Releasing WishSync safely

Client PCs hold live data in `%APPDATA%\WishSync` (`settings.json`, `sent_log.json`, `google_token.json`, `.wwebjs_auth`).
Every release must keep that data readable by the new version **and** by the previous one (for rollback).

## Data rules (never break these)

- Never rename or delete keys in `settings.json`, `sent_log.json` or `google_token.json`. Add new fields as optional with a default.
- Never change the default `WHATSAPP_CLIENT_ID` (`wishsync-session`). Doing so forces every client to scan the WhatsApp QR again.
- Anything that changes the shape of stored data must create a backup first (see `src/services/backup.js`).
- Test against a **copy** of real client data, never the live folder (`npm run smoke` does this automatically).

## 1. Pre-flight (on the dev PC)

```powershell
npm test          # syntax check, dashboard wiring, matcher, ledger/backup, updater, report tests
npm run smoke     # boots the real server on a COPY of client data and loads the dashboard in a browser
```

Both must pass. `npm run smoke` fails if the dashboard script errors, an API call returns 403/5xx, the dashboard
requests an external CDN, cross-site requests are not blocked, or the diagnostics report leaks a secret.

If you added or changed Tailwind classes in `index.html` / `app.js`, rebuild the bundled CSS and commit it:

```powershell
npm run build:assets     # writes src/public/vendor/tailwind.css and the local Font Awesome files
```

Optional (real Windows encryption check, needs the dev machine's Electron): `npm run test:electron`.
Do not launch a second full Electron copy on a PC that already runs WishSync (single-instance lock, and a dev
launch re-registers the `wishsync://` protocol handler).

## 2. Build

```powershell
npm run build            # or the project's electron-builder script
node scripts/make-checksums.js dist   # writes "<installer>.exe.sha256" next to every installer
```

## 3. Publish as a GitHub **pre-release** first

The in-app updater only follows `releases/latest`, which **ignores pre-releases**, so clients are not touched yet.

```powershell
gh release create vX.Y.Z --prerelease --title "WishSync vX.Y.Z" --notes-file RELEASE_NOTES_VX.Y.Z.md
gh release upload vX.Y.Z "dist\WishSync Setup X.Y.Z.exe" "dist\WishSync Setup X.Y.Z.exe.sha256" --clobber
```

Large uploads can stall. If so, create the release as `--draft`, upload each file separately (retry on failure),
verify the asset sizes with `gh release view`, then publish.

The updater verifies the installer SHA-256 using GitHub's asset `digest` or the `.sha256` sidecar file. A release
with neither still installs (with a warning in the log), so always upload the sidecar.

## 4. Pilot (1-2 days)

1. Install the pre-release manually on one or two real PCs (installer from the pre-release page).
2. Leave it running through at least one **midnight rollover** and one automatic birthday dispatch.
3. In Settings, use **Export diagnostics** to review the log (`%APPDATA%\WishSync\logs`).
4. Confirm: dashboard loads, WhatsApp stays linked (no QR prompt), Google Sheets syncs, sent history is unchanged.

## 5. Promote to latest

```powershell
gh release edit vX.Y.Z --prerelease=false --latest
```

Clients on the previous version will now see the update. Keep the previous installer on the release page: if a
problem appears, reinstalling it restores the old version without data loss.

## Rollback notes

- Settings, ledger and WhatsApp session are forwards/backwards compatible by design.
- If a version that encrypts the Google token (Windows `safeStorage`) was installed, the old version cannot read the
  encrypted token and the user has to sign in with Google once. A `google_token.json.pre-encryption.bak` copy is kept.
- Daily backups live in `%APPDATA%\WishSync\backups\<date>` (14 days). A damaged `sent_log.json` / `settings.json`
  is set aside as `*.corrupt-<time>.json` and the latest backup is restored automatically.

## Security prerequisites

- A Google service-account key was committed to the repository history in the past
  (`sheetpulse-reader@gen-lang-client-0933907136.iam.gserviceaccount.com`). Before revoking it in Google Cloud, confirm no
  client PC still depends on a `credentials.json` service account (clients using "Sign in with Google" are unaffected).
  After revoking, rewriting history is optional because the key is then useless.
- Code-signing the installer is recommended for the long term (removes SmartScreen warnings and gives a verifiable
  publisher). It is a purchasing decision and is not required for the steps above.
