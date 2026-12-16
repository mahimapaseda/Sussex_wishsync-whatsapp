/**
 * Writes "<file>.sha256" next to each installer in dist/ so the in-app updater can verify downloads.
 *
 * Usage:  node scripts/make-checksums.js [dir]     (default: ./dist)
 * Then upload the generated *.sha256 files to the GitHub release alongside the installers.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist'));

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(filePath)
      .on('data', c => hash.update(c))
      .on('error', reject)
      .on('end', () => resolve(hash.digest('hex')));
  });
}

(async () => {
  if (!fs.existsSync(dir)) {
    console.error(`Directory not found: ${dir}`);
    process.exit(1);
  }
  const exes = fs.readdirSync(dir).filter(f => /\.exe$/i.test(f));
  if (exes.length === 0) {
    console.error(`No .exe files found in ${dir}`);
    process.exit(1);
  }
  for (const name of exes) {
    const hash = await sha256File(path.join(dir, name));
    const out = path.join(dir, `${name}.sha256`);
    fs.writeFileSync(out, `${hash}  ${name}\n`, 'utf8');
    console.log(`${hash}  ${name}`);
  }
  console.log(`\nWrote ${exes.length} checksum file(s) to ${dir}`);
})();
