const icongen = require('icon-gen');
const path = require('path');

const options = {
  report: true,
  ico: {
    name: 'icon',
    sizes: [16, 24, 32, 48, 64, 128, 256]
  },
  icns: {
    name: 'icon',
    sizes: [16, 32, 64, 128, 256, 512, 1024]
  }
};

const inputDir = path.join(__dirname, 'build-resources');
const outputDir = path.join(__dirname, 'build-resources');

console.log('🎨 Génération des fichiers .ico et .icns...\n');

icongen(inputDir, outputDir, options)
  .then((results) => {
    console.log('✅ Icônes générées avec succès!');
    console.log('\n📁 Fichiers créés:');
    results.forEach(file => console.log(`   - ${path.basename(file)}`));
    console.log('\n✅ Prêt pour Electron Forge!');
  })
  .catch((err) => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });
