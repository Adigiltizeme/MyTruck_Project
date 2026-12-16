const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
  packagerConfig: {
    asar: true,
    icon: './build-resources/icon',  // Electron Forge ajoutera automatiquement .ico/.icns selon la plateforme
    name: 'MyTruck',
    executableName: 'MyTruck',
    // Page « Pas de connexion », lue depuis process.resourcesPath
    extraResource: ['./src/offline.html'],
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'MyTruck',
        setupIcon: './build-resources/icon.ico',
        // iconUrl requis seulement pour auto-update
        // iconUrl: 'https://raw.githubusercontent.com/yourusername/mytruck/main/desktop/build-resources/icon.ico',
        loadingGif: './build-resources/icon-256x256.png'
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-vite',
      config: {
        build: [
          {
            entry: 'src/main.js',
            config: 'vite.main.config.mjs',
            target: 'main',
          },
          {
            entry: 'src/preload.js',
            config: 'vite.preload.config.mjs',
            target: 'preload',
          },
        ],
        // Pas de rendu embarqué : l'application ouvre le site en ligne (src/main.js)
        renderer: [],
      },
    },
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
    }),
  ],
};
