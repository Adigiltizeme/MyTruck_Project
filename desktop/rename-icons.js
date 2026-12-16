const fs = require('fs');
const path = require('path');

const buildResourcesDir = path.join(__dirname, 'build-resources');

// Renommer icon-16x16.png → 16.png, etc.
const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024];

console.log('🔄 Renommage des icônes pour icon-gen...\n');

sizes.forEach(size => {
  const oldName = path.join(buildResourcesDir, `icon-${size}x${size}.png`);
  const newName = path.join(buildResourcesDir, `${size}.png`);

  if (fs.existsSync(oldName)) {
    fs.copyFileSync(oldName, newName);
    console.log(`✅ ${size}.png créé`);
  }
});

console.log('\n✅ Renommage terminé!');
