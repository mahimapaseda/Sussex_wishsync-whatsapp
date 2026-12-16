const fs = require('fs');
const path = require('path');
const util = require('util');
const config = require('../config/env');

const LOG_DIR = path.join(config.DATA_DIR, 'logs');
const KEEP_DAYS = 7;
let installed = false;

function dateStamp(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function currentLogPath() {
  return path.join(LOG_DIR, `wishsync-${dateStamp()}.log`);
}

function pruneOldLogs() {
  try {
    const files = fs.readdirSync(LOG_DIR)
      .filter(f => /^wishsync-\d{4}-\d{2}-\d{2}\.log$/.test(f))
      .sort();
    files.slice(0, Math.max(0, files.length - KEEP_DAYS)).forEach(f => {
      try { fs.unlinkSync(path.join(LOG_DIR, f)); } catch (e) {}
    });
  } catch (e) {}
}

function writeLine(level, args) {
  try {
    const text = util.format(...args);
    fs.appendFileSync(currentLogPath(), `${new Date().toISOString()} [${level}] ${text}\n`, 'utf8');
  } catch (e) {
    // Logging must never break the app
  }
}

/**
 * Mirrors console output into a rotating daily log file in the WishSync data folder.
 * Console output itself is unchanged.
 */
function install() {
  if (installed) return;
  installed = true;
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  } catch (e) {
    return;
  }
  pruneOldLogs();

  ['log', 'info', 'warn', 'error'].forEach((method) => {
    const original = console[method].bind(console);
    const level = method === 'log' ? 'INFO' : method.toUpperCase();
    console[method] = (...args) => {
      writeLine(level, args);
      original(...args);
    };
  });
}

/**
 * Last N log lines (across today's and yesterday's file), with phone numbers partially masked
 * so the report can be shared for support.
 */
function readRecentLines(maxLines = 300, { maskPhones = true } = {}) {
  let lines = [];
  try {
    const files = fs.readdirSync(LOG_DIR)
      .filter(f => /^wishsync-\d{4}-\d{2}-\d{2}\.log$/.test(f))
      .sort()
      .slice(-2);
    for (const f of files) {
      lines = lines.concat(fs.readFileSync(path.join(LOG_DIR, f), 'utf8').split(/\r?\n/).filter(Boolean));
    }
  } catch (e) {
    return [];
  }
  lines = lines.slice(-maxLines);
  if (maskPhones) {
    lines = lines.map(line => line.replace(/\b(\d{2})\d{6,10}(\d{3})\b/g, '$1*******$2'));
  }
  return lines;
}

module.exports = { install, readRecentLines, LOG_DIR, currentLogPath };
