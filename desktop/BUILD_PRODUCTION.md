# 📦 Guide de Build Production - MyTruck Desktop

## 🎯 Créer l'Installateur Windows

### Étape 1 : Build de production

```bash
cd desktop
npm run make
```

Cette commande va :
1. ✅ Compiler l'application React (frontend)
2. ✅ Packager Electron avec tous les fichiers
3. ✅ Créer un installateur `.exe` pour Windows
4. ✅ Utiliser l'icône My Truck configurée

**Durée** : 2-5 minutes selon la machine

### Étape 2 : Récupérer l'installateur

L'installateur sera généré dans :
```
desktop/out/make/squirrel.windows/x64/MyTruck-1.0.0 Setup.exe
```

**Taille attendue** : ~150-200 MB (inclut Chromium + Node.js)

---

## 🚀 Distribuer l'Application

### Option 1 : Distribution Manuelle (Simple)

1. Copiez le fichier `MyTruck-1.0.0 Setup.exe`
2. Envoyez-le aux utilisateurs (email, clé USB, serveur)
3. L'utilisateur double-clique pour installer
4. L'app s'installe automatiquement dans `C:\Users\[User]\AppData\Local\MyTruck`

**Avantages** :
- ✅ Aucune configuration serveur
- ✅ Contrôle total sur la distribution
- ✅ Fonctionne hors ligne

**Inconvénients** :
- ❌ Pas de mise à jour automatique
- ❌ Distribution manuelle à chaque version

### Option 2 : Auto-Update avec Serveur (Avancé)

Utiliser **Electron Forge Publisher** pour héberger les mises à jour :

```bash
# Publier sur GitHub Releases
npm run publish
```

**Prérequis** :
- Repository GitHub configuré
- Token GitHub avec permissions releases
- Configuration dans `forge.config.js`

---

## 🏗️ Build Multi-Plateforme

### Windows (vous êtes ici ✅)
```bash
npm run make
```
Génère : `MyTruck-1.0.0 Setup.exe`

### macOS (nécessite un Mac)
```bash
npm run make -- --platform=darwin
```
Génère : `MyTruck-1.0.0.zip` (app macOS)

### Linux
```bash
npm run make -- --platform=linux
```
Génère : `.deb`, `.rpm`, ou `.AppImage`

---

## 📋 Checklist Avant Distribution

- [ ] Tests complets en mode dev (`npm start`)
- [ ] Build de production réussi (`npm run make`)
- [ ] Test de l'installateur sur machine vierge
- [ ] Vérification connexion API production (Railway)
- [ ] Logo My Truck visible dans taskbar
- [ ] Authentification fonctionnelle
- [ ] Messagerie temps réel opérationnelle

---

## 🔧 Configuration API Production

L'application desktop utilise les mêmes variables d'environnement que le frontend :

**Fichier** : `desktop/vite.renderer.config.mjs`

```javascript
define: {
  'import.meta.env.VITE_API_URL': JSON.stringify('https://your-api.railway.app'),
  'import.meta.env.VITE_MAPBOX_TOKEN': JSON.stringify('pk.<votre_cle_mapbox>'),
}
```

**⚠️ Important** : Pour le build de production, ajoutez cette configuration dans `vite.renderer.config.mjs` si vous voulez hardcoder les URLs production.

Ou créez `desktop/.env.production` :
```env
VITE_API_URL=https://mytruck-api.up.railway.app
VITE_MAPBOX_TOKEN=pk.<votre_cle_mapbox>
```

---

## 📊 Tailles des Fichiers

| Type | Taille |
|------|--------|
| **Installateur Windows** | ~150-200 MB |
| **App installée** | ~250-300 MB |
| **macOS .zip** | ~120-150 MB |
| **Linux .deb** | ~130-170 MB |

---

## 🐛 Dépannage

### "npm run make" échoue

**Solution** : Vérifier les logs dans `desktop/out/`

### Installateur ne démarre pas

**Solution** : Antivirus peut bloquer → Ajouter exception

### Logo ne s'affiche pas

**Solution** : Vérifier que `build-resources/icon.ico` existe

### Erreur "ASAR integrity"

**Solution** : Rebuild complet
```bash
rm -rf node_modules .vite out
npm install
npm run make
```

---

## 🎉 Utilisation Finale

1. **Développement** : `npm start` (hot reload)
2. **Test production** : `npm run package` (pas d'installateur)
3. **Distribution** : `npm run make` (installateur .exe)
4. **Publication** : `npm run publish` (GitHub Releases)

---

## 📅 Versioning

Pour changer la version :

**Fichier** : `desktop/package.json`
```json
{
  "version": "1.0.0"  // Changer ici
}
```

L'installateur sera renommé automatiquement : `MyTruck-[VERSION] Setup.exe`
