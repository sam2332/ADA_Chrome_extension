const fs = require('fs');
const path = require('path');

// Copy axe-core minified build into the extension's lib folder
const src = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
const destDir = path.join(__dirname, '..', 'lib');
const dest = path.join(destDir, 'axe.min.js');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  console.log('✓ Copied axe-core to lib/axe.min.js');
} else {
  console.error('✗ axe-core not found. Run "npm install" first.');
  process.exit(1);
}
