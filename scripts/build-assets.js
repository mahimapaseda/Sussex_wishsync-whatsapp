/**
 * Builds the local frontend assets so the dashboard works offline and never depends on CDNs:
 *   - src/public/vendor/tailwind.css            (compiled from index.html + app.js class names)
 *   - src/public/vendor/fontawesome/...          (Font Awesome Free css + woff2 fonts)
 *
 * Run `npm run build:assets` whenever index.html / app.js gain new Tailwind classes, then commit the output.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const vendorDir = path.join(root, 'src', 'public', 'vendor');

function buildTailwind() {
  const bin = require.resolve('tailwindcss/lib/cli.js');
  fs.mkdirSync(vendorDir, { recursive: true });
  execFileSync(process.execPath, [
    bin,
    '-c', path.join(root, 'tailwind.config.js'),
    '-i', path.join(root, 'src', 'public', 'tailwind.input.css'),
    '-o', path.join(vendorDir, 'tailwind.css'),
    '--minify'
  ], { stdio: 'inherit', cwd: root });
}

function copyFontAwesome() {
  const faRoot = path.dirname(require.resolve('@fortawesome/fontawesome-free/package.json'));
  const outCss = path.join(vendorDir, 'fontawesome', 'css');
  const outFonts = path.join(vendorDir, 'fontawesome', 'webfonts');
  fs.mkdirSync(outCss, { recursive: true });
  fs.mkdirSync(outFonts, { recursive: true });

  fs.copyFileSync(path.join(faRoot, 'css', 'all.min.css'), path.join(outCss, 'all.min.css'));
  fs.readdirSync(path.join(faRoot, 'webfonts'))
    .filter(f => f.endsWith('.woff2')) // Chromium/Electron always uses woff2
    .forEach(f => fs.copyFileSync(path.join(faRoot, 'webfonts', f), path.join(outFonts, f)));
  fs.copyFileSync(path.join(faRoot, 'LICENSE.txt'), path.join(vendorDir, 'fontawesome', 'LICENSE.txt'));
}

buildTailwind();
copyFontAwesome();
console.log('Local frontend assets built in src/public/vendor');
