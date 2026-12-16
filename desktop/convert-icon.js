const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const logoPath = path.join(__dirname, '../frontend/public/my-truck-logo.jpg');
const buildResourcesDir = path.join(__dirname, 'build-resources');

// Créer le dossier build-resources s'il n'existe pas
if (!fs.existsSync(buildResourcesDir)) {
  fs.mkdirSync(buildResourcesDir, { recursive: true });
}

// Fonction pour générer une icône PNG à une taille spécifique
async function generatePngIcon(size) {
  const outputPath = path.join(buildResourcesDir, `icon-${size}x${size}.png`);

  await sharp(logoPath)
    .resize(size, size, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 0 }
    })
    .png()
    .toFile(outputPath);

  console.log(`✅ Généré: icon-${size}x${size}.png`);
}

// Fonction principale
async function convertIcon() {
  try {
    console.log('🎨 Conversion du logo My Truck en icônes Electron...\n');

    // Générer les tailles nécessaires pour Windows (.ico multi-résolution)
    // et macOS (.icns) et Linux
    const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024];

    for (const size of sizes) {
      await generatePngIcon(size);
    }

    // Copier le logo original pour référence
    fs.copyFileSync(
      logoPath,
      path.join(buildResourcesDir, 'my-truck-logo.jpg')
    );

    console.log('\n✅ Conversion terminée!');
    console.log('\n📁 Fichiers générés dans:', buildResourcesDir);
    console.log('\n📝 Prochaines étapes:');
    console.log('   1. Installer icon-gen: npm install --save-dev icon-gen');
    console.log('   2. Générer .ico et .icns avec icon-gen');
    console.log('   3. Mettre à jour forge.config.js avec les icônes');

  } catch (error) {
    console.error('❌ Erreur lors de la conversion:', error);
    process.exit(1);
  }
}

convertIcon();
