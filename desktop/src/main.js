// Application de bureau My Truck : une « coque » qui ouvre le site en ligne.
// Le site est donc toujours à jour, sans réinstaller l'application.
import { app, BrowserWindow, Menu, shell, session, dialog } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import started from 'electron-squirrel-startup';

// Création / suppression des raccourcis Windows à l'installation et à la désinstallation
if (started) {
  app.quit();
}

// Adresse du site, fixée au build (MYTRUCK_SITE_URL), avec la production en repli
const SITE_URL = new URL(__SITE_URL__);
const SITE_ORIGIN = SITE_URL.origin;

// Photos et documents My Truck (compte Cloudinary de My Truck seulement) : ouverts dans une fenêtre de l'app
const PREFIXE_VISIONNEUSE = `https://res.cloudinary.com/${__CLOUDINARY_CLOUD__}/`;

const FICHIER_FENETRE = () => path.join(app.getPath('userData'), 'fenetre.json');

let mainWindow = null;

// Une seule instance : un second lancement remet la fenêtre existante au premier plan
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

const estDuSite = (url) => {
  try {
    return new URL(url).origin === SITE_ORIGIN;
  } catch {
    return false;
  }
};

// blob: créé par le site lui-même (PDF générés, aperçus)
const estBlobDuSite = (url) => {
  if (!url.startsWith('blob:')) return false;
  try {
    return new URL(url.slice(5)).origin === SITE_ORIGIN;
  } catch {
    return false;
  }
};

// Navigateur ou application du système, avec une limite contre les rafales d'ouvertures
let dernieresOuvertures = [];
const ouvrirAuDehors = (url) => {
  try {
    const { protocol } = new URL(url);
    if (!['https:', 'mailto:', 'tel:'].includes(protocol)) return;
    const maintenant = Date.now();
    dernieresOuvertures = dernieresOuvertures.filter((t) => maintenant - t < 10000);
    if (dernieresOuvertures.length >= 5) return;
    dernieresOuvertures.push(maintenant);
    shell.openExternal(url);
  } catch {
    // URL invalide : ignorée
  }
};

const lireEtatFenetre = () => {
  try {
    const etat = JSON.parse(fs.readFileSync(FICHIER_FENETRE(), 'utf-8'));
    if (Number.isFinite(etat.width) && Number.isFinite(etat.height)) return etat;
  } catch {
    // Premier lancement ou fichier illisible
  }
  return { width: 1400, height: 900 };
};

const enregistrerEtatFenetre = (fenetre) => {
  try {
    const etat = { ...fenetre.getNormalBounds(), maximized: fenetre.isMaximized() };
    fs.writeFileSync(FICHIER_FENETRE(), JSON.stringify(etat));
  } catch {
    // Sans conséquence : la taille par défaut sera reprise
  }
};

const pageHorsLigne = () =>
  path.join(app.isPackaged ? process.resourcesPath : path.join(__dirname, '../../src'), 'offline.html');

const URL_HORS_LIGNE = () => pathToFileURL(pageHorsLigne()).href;
const estPageHorsLigne = (url) => url.split('?')[0] === URL_HORS_LIGNE();

const afficherHorsLigne = (fenetre) => {
  fenetre.loadFile(pageHorsLigne(), { query: { site: SITE_URL.href } });
};

// Contenus affichés dans une fenêtre de l'application
const resteDansLApp = (url) => estDuSite(url) || estBlobDuSite(url) || url.startsWith(PREFIXE_VISIONNEUSE);

// Règle de navigation commune : fenêtre principale = site + page hors ligne ; visionneuses = contenus de l'app
const garderNavigation = (contenu, { principale }) => {
  const controler = (event, url) => {
    if (principale ? estDuSite(url) || estPageHorsLigne(url) : resteDansLApp(url)) return;
    event.preventDefault();
    ouvrirAuDehors(url);
  };
  contenu.on('will-navigate', controler);
  contenu.on('will-redirect', controler);
};

const preferencesWeb = {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
};

const createWindow = () => {
  const etat = lireEtatFenetre();

  mainWindow = new BrowserWindow({
    x: etat.x,
    y: etat.y,
    width: etat.width,
    height: etat.height,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#ffffff',
    title: 'My Truck',
    icon: path.join(__dirname, '../../build-resources/icon-256x256.png'),
    webPreferences: {
      ...preferencesWeb,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (etat.maximized) mainWindow.maximize();
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', () => enregistrerEtatFenetre(mainWindow));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const contenu = mainWindow.webContents;

  // Liens et window.open : le site et les visionneuses restent dans l'app, le reste part dans le navigateur
  contenu.setWindowOpenHandler(({ url }) => {
    if (resteDansLApp(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1100,
          height: 800,
          autoHideMenuBar: true,
          webPreferences: { ...preferencesWeb, plugins: true },
        },
      };
    }
    ouvrirAuDehors(url);
    return { action: 'deny' };
  });

  // Navigation de la fenêtre principale : seulement le site et la page hors ligne
  garderNavigation(contenu, { principale: true });

  // Pas de connexion ou site injoignable : page « Pas de connexion » avec bouton Réessayer
  contenu.on('did-fail-load', (_event, code, _description, url, isMainFrame) => {
    // -3 = chargement interrompu (navigation normale)
    if (!isMainFrame || code === -3 || !estDuSite(url)) return;
    afficherHorsLigne(mainWindow);
  });

  mainWindow.loadURL(SITE_URL.href);
};

// Droits accordés au site : notifications, plein écran et presse-papiers seulement
const configurerSession = () => {
  const autorises = new Set(['notifications', 'fullscreen', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((_contenu, permission, callback, details) => {
    callback(estDuSite(details.requestingUrl || '') && autorises.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_contenu, permission, origine) =>
    origine === SITE_ORIGIN && autorises.has(permission),
  );

  // Repérer l'application de bureau dans les journaux du site
  const agent = session.defaultSession.getUserAgent();
  session.defaultSession.setUserAgent(`${agent} MyTruckDesktop/${app.getVersion()}`);
};

const configurerMenu = () => {
  const fenetre = () => BrowserWindow.getFocusedWindow() || mainWindow;
  const modele = [
    {
      label: 'Fichier',
      submenu: [
        { label: 'Accueil', accelerator: 'Alt+Home', click: () => fenetre()?.loadURL(SITE_URL.href) },
        { label: 'Imprimer…', accelerator: 'CmdOrCtrl+P', click: () => fenetre()?.webContents.print() },
        { type: 'separator' },
        { label: 'Quitter', role: 'quit' },
      ],
    },
    {
      label: 'Édition',
      submenu: [
        { label: 'Annuler', role: 'undo' },
        { label: 'Rétablir', role: 'redo' },
        { type: 'separator' },
        { label: 'Couper', role: 'cut' },
        { label: 'Copier', role: 'copy' },
        { label: 'Coller', role: 'paste' },
        { label: 'Tout sélectionner', role: 'selectAll' },
      ],
    },
    {
      label: 'Affichage',
      submenu: [
        { label: 'Précédent', accelerator: 'Alt+Left', click: () => fenetre()?.webContents.navigationHistory.goBack() },
        { label: 'Suivant', accelerator: 'Alt+Right', click: () => fenetre()?.webContents.navigationHistory.goForward() },
        { label: 'Actualiser', accelerator: 'F5', click: () => fenetre()?.webContents.reload() },
        { type: 'separator' },
        { label: 'Zoom avant', role: 'zoomIn' },
        { label: 'Zoom arrière', role: 'zoomOut' },
        { label: 'Taille normale', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Plein écran', role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : [{ label: 'Outils de développement', role: 'toggleDevTools' }]),
      ],
    },
    {
      label: 'Aide',
      submenu: [
        { label: 'Ouvrir le site dans le navigateur', click: () => shell.openExternal(SITE_URL.href) },
        {
          label: 'À propos de My Truck',
          click: () =>
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'À propos',
              message: 'My Truck',
              detail: `Version ${app.getVersion()}\n${SITE_URL.host}`,
            }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(modele));
};

app.whenReady().then(() => {
  configurerSession();
  configurerMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Règles par défaut de toute fenêtre (visionneuses comprises) ; la fenêtre principale remplace
// ensuite le gestionnaire de window.open par le sien (createWindow)
app.on('web-contents-created', (_event, contenu) => {
  contenu.on('will-attach-webview', (event) => event.preventDefault());
  if (contenu.getType() === 'window' && !mainWindow) return; // la fenêtre principale a ses propres règles
  garderNavigation(contenu, { principale: false });
  contenu.setWindowOpenHandler(({ url }) => {
    ouvrirAuDehors(url);
    return { action: 'deny' };
  });
});
