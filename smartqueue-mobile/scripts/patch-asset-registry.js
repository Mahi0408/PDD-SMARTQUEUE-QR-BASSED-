const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'node_modules', 'react-native', 'asset-registry.js');
const targetDir = path.dirname(target);

if (fs.existsSync(targetDir)) {
  fs.writeFileSync(target, "module.exports = require('@react-native/assets-registry/registry');\n", 'utf8');
  console.log('[smartqueue] Patched react-native/asset-registry.js');
}

