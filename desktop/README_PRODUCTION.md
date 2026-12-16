# 🚀 MyTruck Desktop - Mode Production

## 📦 Installateur Créé !

**Fichier à distribuer** :
```
desktop/out/make/squirrel.windows/x64/MyTruck-1.0.0 Setup.exe
```

**Taille** : 134 MB
**Plateforme** : Windows 10/11 (64-bit)

---

## 🎯 Comment Distribuer l'Application

### Pour vos utilisateurs :

1. **Récupérer le fichier** `MyTruck-1.0.0 Setup.exe`
2. **Envoyer via** :
   - 📧 Email (via WeTransfer/Google Drive)
   - 💾 Clé USB
   - ☁️ Serveur / Cloud (Dropbox, OneDrive, etc.)

3. **Instructions utilisateur** :
   ```
   1. Double-cliquer sur MyTruck-1.0.0 Setup.exe
   2. Attendre l'installation automatique (30 secondes)
   3. L'application se lance automatiquement
   4. Se connecter avec identifiants MyTruck
   ```

---

## 🛠️ Rebuild de l'Installateur

Si vous modifiez le code :

**Windows** :
```bash
cd desktop
BUILD.bat
```

**Ligne de commande** :
```bash
cd desktop
npm run make
```

**Durée** : 2-5 minutes

**Nouveau fichier généré** :
```
desktop/out/make/squirrel.windows/x64/MyTruck-1.0.0 Setup.exe
```

---

## ⚙️ Configuration Production

L'application est configurée pour se connecter à :

- **API Backend** : https://mytruckprojectbackend-production.up.railway.app
- **WebSocket** : wss://mytruckprojectbackend-production.up.railway.app
- **Mapbox** : Configured avec token production
- **Cloudinary** : dpxqbfxqq

**Fichier de config** : `desktop/vite.renderer.config.mjs`

---

## 🔄 Nouvelle Version

Pour créer une nouvelle version :

1. **Modifier la version** dans `desktop/package.json` :
   ```json
   {
     "version": "1.0.1"
   }
   ```

2. **Rebuild** :
   ```bash
   npm run make
   ```

3. **Nouveau fichier** :
   ```
   MyTruck-1.0.1 Setup.exe
   ```

---

## 📋 Modes Disponibles

| Mode | Commande | Utilisation |
|------|----------|-------------|
| **Développement** | `npm start` | Tests avec hot-reload |
| **Production** | `npm run make` | Créer installateur |
| **Package** | `npm run package` | Tester sans installateur |

---

## 🎨 Logo Configuré

✅ Logo My Truck intégré :
- Icône application Windows (.ico)
- Icône macOS (.icns)
- Icône fenêtre (256x256 PNG)

**Fichiers** : `desktop/build-resources/`

---

## 📚 Documentation Complète

- **[BUILD_PRODUCTION.md](./BUILD_PRODUCTION.md)** - Guide build complet
- **[DISTRIBUTION_GUIDE.md](./DISTRIBUTION_GUIDE.md)** - Guide distribution détaillé
- **[ELECTRON_GUIDE.md](./ELECTRON_GUIDE.md)** - Architecture Electron

---

## ⚠️ Important

1. **Antivirus** : Peut bloquer l'exe non signé → Utilisateur doit cliquer "Exécuter quand même"
2. **Signature de code** : Recommandée pour production (~100€/an) → Évite avertissements Windows
3. **Auto-update** : Non configuré dans v1.0.0 → Mises à jour manuelles

---

## ✅ Prêt pour Production

L'application MyTruck Desktop est prête à être distribuée ! 🎉

**Contact** : contact@mytruck.com
