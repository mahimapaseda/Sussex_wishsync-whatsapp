const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const config = require('../config/env');
const settings = require('./settings');
const secureStore = require('./secureStore');

let embeddedSecrets = {};
try {
  embeddedSecrets = require('../config/oauth.secrets');
} catch (e) {}

const TOKEN_PATH = path.join(config.DATA_DIR, 'google_token.json');
const REDIRECT_URI = `http://localhost:${config.PORT}/auth/google/callback`;

// Default Google OAuth2 scopes for reading user email and spreadsheets
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  SHEETS_SCOPE
];

let cachedOAuth2Client = null;
let cachedCredentialsKey = null;
let refreshInFlight = null;

/**
 * Checks whether an OAuth token payload includes Google Sheets read permission.
 */
function hasSheetsScope(tokens) {
  if (!tokens || typeof tokens.scope !== 'string') return true;
  const granted = tokens.scope.split(/\s+/).filter(Boolean);
  return granted.includes(SHEETS_SCOPE) || granted.includes('https://www.googleapis.com/auth/spreadsheets');
}

function loadStoredTokens() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    return secureStore.readJson(TOKEN_PATH);
  } catch (e) {
    console.error('[GoogleAuth] Error reading token file:', e.message);
    return null;
  }
}

/**
 * Encrypts an existing plaintext token file at startup (Electron only; no-op elsewhere).
 */
function migrateTokenStorage() {
  secureStore.pruneMigrationBackup(TOKEN_PATH);
  return secureStore.migrateFile(TOKEN_PATH);
}

function isInvalidGrantError(err) {
  const msg = String(err?.message || err?.response?.data?.error || err || '');
  const code = err?.response?.data?.error || err?.code;
  return code === 'invalid_grant' || /invalid_grant|Token has been expired or revoked|invalid_rapt/i.test(msg);
}

function isAccessTokenExpired(tokens, skewMs = 60 * 1000) {
  if (!tokens || !tokens.expiry_date) return false;
  return Number(tokens.expiry_date) <= Date.now() + skewMs;
}

/**
 * Resolves OAuth client id/secret from settings, env, or embedded packaging secrets.
 */
function resolveOAuthCredentials() {
  const currentSettings = settings.loadSettings();
  const clientId = (
    currentSettings.googleClientId
    || process.env.GOOGLE_CLIENT_ID
    || embeddedSecrets.GOOGLE_CLIENT_ID
    || ''
  ).trim();
  const clientSecret = (
    currentSettings.googleClientSecret
    || process.env.GOOGLE_CLIENT_SECRET
    || embeddedSecrets.GOOGLE_CLIENT_SECRET
    || ''
  ).trim();
  return { clientId, clientSecret };
}

/**
 * Saves tokens securely to disk. Never drops refresh_token / userEmail / scope
 * when Google returns an access-token-only refresh payload.
 */
function saveTokens(partialTokens = {}) {
  try {
    const existing = loadStoredTokens() || {};

    // An encrypted token we cannot decrypt right now must not be replaced by a partial payload
    // (that would silently drop the refresh token). A complete new sign-in (with refresh token) may replace it.
    if (Object.keys(existing).length === 0 && fs.existsSync(TOKEN_PATH)
        && secureStore.isEncryptedFile(TOKEN_PATH) && !partialTokens.refresh_token) {
      console.warn('[GoogleAuth] Stored token is encrypted and currently unreadable; not overwriting it.');
      return null;
    }

    const merged = {
      ...existing,
      ...partialTokens,
      refresh_token: partialTokens.refresh_token || existing.refresh_token || undefined,
      userEmail: partialTokens.userEmail || existing.userEmail || undefined,
      signedInAt: existing.signedInAt || partialTokens.signedInAt || new Date().toISOString(),
      scope: partialTokens.scope || existing.scope || undefined,
      needsReauth: partialTokens.needsReauth === true ? true : (partialTokens.needsReauth === false ? false : Boolean(existing.needsReauth && !partialTokens.access_token))
    };

    // Successful token write clears reauth flag unless explicitly kept
    if (partialTokens.access_token && partialTokens.needsReauth !== true) {
      delete merged.needsReauth;
      delete merged.reauthReason;
    }
    if (partialTokens.reauthReason) {
      merged.reauthReason = partialTokens.reauthReason;
    }

    // Avoid persisting undefined keys
    Object.keys(merged).forEach((key) => {
      if (merged[key] === undefined) delete merged[key];
    });

    secureStore.writeJson(TOKEN_PATH, merged);
    console.log('[GoogleAuth] Google OAuth tokens saved successfully.');
    return merged;
  } catch (err) {
    console.error('[GoogleAuth] Failed to save tokens:', err.message);
    return null;
  }
}

function markNeedsReauth(reason) {
  const existing = loadStoredTokens();
  if (!existing) return;
  try {
    saveTokens({
      ...existing,
      needsReauth: true,
      reauthReason: reason || 'Google session expired. Please sign in again.'
    });
  } catch (e) {}
}

/**
 * Creates (or reuses) a configured OAuth2 client with durable token persistence.
 */
function getOAuth2Client() {
  const { clientId, clientSecret } = resolveOAuthCredentials();
  if (!clientId || !clientSecret) {
    return null;
  }

  const credentialsKey = `${clientId}::${clientSecret}::${REDIRECT_URI}`;
  if (cachedOAuth2Client && cachedCredentialsKey === credentialsKey) {
    const latest = loadStoredTokens();
    if (latest) {
      cachedOAuth2Client.setCredentials(latest);
    }
    return cachedOAuth2Client;
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    REDIRECT_URI
  );

  const stored = loadStoredTokens();
  if (stored) {
    oauth2Client.setCredentials(stored);
  }

  // Persist refreshed access tokens without wiping refresh_token / profile metadata
  oauth2Client.on('tokens', (newTokens) => {
    if (!newTokens) return;
    saveTokens(newTokens);
  });

  cachedOAuth2Client = oauth2Client;
  cachedCredentialsKey = credentialsKey;
  return oauth2Client;
}

/**
 * Ensures a usable access token exists (refreshing via refresh_token when needed).
 */
async function ensureValidAccessToken() {
  const stored = loadStoredTokens();
  if (!stored || (!stored.access_token && !stored.refresh_token)) {
    return { ok: false, reason: 'NOT_SIGNED_IN', message: 'Not signed in with Google.' };
  }

  if (stored.needsReauth) {
    return {
      ok: false,
      reason: 'REAUTH_REQUIRED',
      message: stored.reauthReason || 'Google session expired. Please sign in again.'
    };
  }

  const oauth2Client = getOAuth2Client();
  if (!oauth2Client) {
    return { ok: false, reason: 'NOT_CONFIGURED', message: 'Google OAuth client is not configured.' };
  }

  oauth2Client.setCredentials(stored);

  // Access token still fresh — no network call required
  if (stored.access_token && !isAccessTokenExpired(stored)) {
    return { ok: true, client: oauth2Client, tokens: stored };
  }

  if (!stored.refresh_token) {
    markNeedsReauth('Google access expired and no refresh token is stored. Please sign in again.');
    return {
      ok: false,
      reason: 'REAUTH_REQUIRED',
      message: 'Google access expired and no refresh token is stored. Please sign in again.'
    };
  }

  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const access = await oauth2Client.getAccessToken();
      const token = typeof access === 'string' ? access : access?.token;
      if (!token) {
        markNeedsReauth('Unable to refresh Google access token. Please sign in again.');
        return {
          ok: false,
          reason: 'REAUTH_REQUIRED',
          message: 'Unable to refresh Google access token. Please sign in again.'
        };
      }

      // google-auth-library emits 'tokens' on refresh; also merge defensively
      const latest = loadStoredTokens() || stored;
      saveTokens({
        ...latest,
        access_token: token,
        needsReauth: false
      });

      return { ok: true, client: oauth2Client, tokens: loadStoredTokens() || latest };
    } catch (err) {
      console.error('[GoogleAuth] Token refresh failed:', err.message);
      if (isInvalidGrantError(err)) {
        markNeedsReauth('Google sign-in expired or was revoked. Please sign in again.');
        return {
          ok: false,
          reason: 'REAUTH_REQUIRED',
          message: 'Google sign-in expired or was revoked. Please sign in again.'
        };
      }
      return {
        ok: false,
        reason: 'REFRESH_ERROR',
        message: err.message || 'Failed to refresh Google access token.'
      };
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

/**
 * Generates Google Sign-In consent URL.
 */
function getAuthUrl() {
  const oauth2Client = getOAuth2Client();
  if (!oauth2Client) {
    throw new Error('Google Client ID and Client Secret must be configured in Settings first.');
  }

  return oauth2Client.generateAuthUrl({
    access_type: 'offline', // Requests refresh_token
    prompt: 'consent',     // Ensures refresh_token & scope checkboxes are shown
    include_granted_scopes: true,
    scope: SCOPES
  });
}

/**
 * Exchanges authorization code for tokens and retrieves user info.
 */
async function handleCallback(code) {
  const oauth2Client = getOAuth2Client();
  if (!oauth2Client) {
    throw new Error('OAuth2 client not initialized');
  }

  const { tokens } = await oauth2Client.getToken(code);
  // Preserve an older refresh_token if Google omits it on re-consent edge cases
  const previous = loadStoredTokens();
  const mergedTokens = {
    ...tokens,
    refresh_token: tokens.refresh_token || previous?.refresh_token
  };
  oauth2Client.setCredentials(mergedTokens);

  // Fetch logged in user's profile info
  let userEmail = 'Google User';
  try {
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    userEmail = userInfo.data.email || 'Google User';
  } catch (e) {
    console.warn('[GoogleAuth] Could not fetch user profile:', e.message);
  }

  // Reject partial consent if user left "See all your Google Spreadsheets" unchecked
  if (!hasSheetsScope(mergedTokens)) {
    console.warn(`[GoogleAuth] Login for ${userEmail} lacked Google Spreadsheets scope.`);
    return { success: false, missingSheetsScope: true, email: userEmail };
  }

  if (!mergedTokens.refresh_token) {
    console.warn('[GoogleAuth] No refresh_token received. Session may require re-login when the access token expires.');
  }

  const tokenData = {
    ...mergedTokens,
    userEmail,
    signedInAt: new Date().toISOString(),
    needsReauth: false
  };

  saveTokens(tokenData);

  // Update settings with user email
  settings.updateSettings({
    googleUserEmail: userEmail,
    googleAuthConnected: true
  });

  return { success: true, email: userEmail };
}

/**
 * Checks current Google Sign-in status.
 */
function getAuthStatus() {
  const { clientId, clientSecret } = resolveOAuthCredentials();
  const hasClientId = Boolean(clientId);
  const hasSecret = Boolean(clientSecret);
  const tokens = loadStoredTokens();
  const hasToken = Boolean(tokens && (tokens.access_token || tokens.refresh_token));

  let userEmail = null;
  let sheetsScopeGranted = false;
  let needsReauth = false;
  let hasRefreshToken = false;

  const currentSettings = settings.loadSettings();
  userEmail = currentSettings.googleUserEmail || null;

  if (tokens) {
    if (!userEmail) userEmail = tokens.userEmail || null;
    sheetsScopeGranted = hasSheetsScope(tokens);
    needsReauth = Boolean(tokens.needsReauth);
    hasRefreshToken = Boolean(tokens.refresh_token);
    if (!hasRefreshToken && isAccessTokenExpired(tokens)) {
      needsReauth = true;
    }
  }

  const signedIn = hasToken && Boolean(userEmail) && !needsReauth;

  return {
    configured: hasClientId && hasSecret,
    signedIn,
    needsReauth,
    hasRefreshToken,
    hasSheetsScope: sheetsScopeGranted,
    userEmail,
    reauthReason: tokens?.reauthReason || null,
    clientIdConfigured: hasClientId,
    clientSecretConfigured: hasSecret
  };
}

/**
 * Signs out and deletes local Google OAuth tokens.
 */
function signOut() {
  try {
    if (fs.existsSync(TOKEN_PATH)) {
      fs.unlinkSync(TOKEN_PATH);
    }
    cachedOAuth2Client = null;
    cachedCredentialsKey = null;
    settings.updateSettings({
      googleUserEmail: null,
      googleAuthConnected: false
    });
    console.log('[GoogleAuth] Signed out and cleared local OAuth token.');
    return { success: true, message: 'Signed out successfully.' };
  } catch (err) {
    console.error('[GoogleAuth] Error signing out:', err.message);
    throw err;
  }
}

/**
 * Returns an authenticated sheets API client if user is signed in.
 * Prefer ensureValidAccessToken() before API calls so expired tokens are refreshed.
 */
function getAuthenticatedSheetsClient() {
  const oauth2Client = getOAuth2Client();
  const tokens = loadStoredTokens();
  if (!oauth2Client || !tokens || tokens.needsReauth) {
    return null;
  }
  oauth2Client.setCredentials(tokens);
  return google.sheets({ version: 'v4', auth: oauth2Client });
}

/**
 * Returns a Sheets client after ensuring the access token is valid/refreshed.
 */
async function getAuthenticatedSheetsClientAsync() {
  const ensured = await ensureValidAccessToken();
  if (!ensured.ok) {
    return { client: null, authError: ensured };
  }
  return {
    client: google.sheets({ version: 'v4', auth: ensured.client }),
    authError: null
  };
}

module.exports = {
  getOAuth2Client,
  getAuthUrl,
  handleCallback,
  getAuthStatus,
  signOut,
  getAuthenticatedSheetsClient,
  getAuthenticatedSheetsClientAsync,
  ensureValidAccessToken,
  isInvalidGrantError,
  migrateTokenStorage,
  saveTokens,
  loadStoredTokens,
  TOKEN_PATH
};
