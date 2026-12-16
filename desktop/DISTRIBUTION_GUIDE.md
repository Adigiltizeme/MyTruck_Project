# 📦 Guide de Distribution - MyTruck Desktop

## ✅ Installateur Créé avec Succès !

**Emplacement** :
```
desktop/out/make/squirrel.windows/x64/MyTruck-1.0.0 Setup.exe
```

**Taille** : ~134 MB

---

## 🚀 Étapes pour Distribuer l'Application

### 1️⃣ Récupérer l'Installateur

Le fichier à distribuer est :
```
MyTruck-1.0.0 Setup.exe
```

**Contient** :
- ✅ Application React MyTruck complète
- ✅ Electron + Chromium + Node.js
- ✅ Logo My Truck configuré
- ✅ Connexion à l'API Railway production
- ✅ Toutes les fonctionnalités (messagerie, commandes, tracking, etc.)

---

### 2️⃣ Distribuer aux Utilisateurs

#### Option A : Distribution Directe (Recommandé pour PME)

**Méthodes de distribution** :
1. **Email** : Envoyer le fichier .exe par email (si < 25 MB, utiliser WeTransfer/Google Drive pour 134 MB)
2. **Clé USB** : Copier sur clé USB et distribuer physiquement
3. **Serveur interne** : Héberger sur serveur entreprise (partage réseau)
4. **Cloud** : Google Drive, Dropbox, OneDrive, etc.

**Instructions pour l'utilisateur** :
```
1. Télécharger MyTruck-1.0.0 Setup.exe
2. Double-cliquer sur le fichier
3. L'installation se fait automatiquement (pas de questions)
4. L'application se lance automatiquement après installation
5. Icône MyTruck apparaît sur le Bureau et dans le Menu Démarrer
```

**Emplacement d'installation** :
```
C:\Users\[NomUtilisateur]\AppData\Local\MyTruck\MyTruck.exe
```

#### Option B : Hébergement avec Auto-Update (Avancé)

**Prérequis** :
- Repository GitHub public ou privé
- Token GitHub avec permissions releases

**Configuration requise** : Voir section "Configuration Auto-Update" ci-dessous

---

### 3️⃣ Tester l'Installation

**Sur machine de test** (idéalement sans Node.js/développeur) :

1. ✅ Double-cliquer sur `MyTruck-1.0.0 Setup.exe`
2. ✅ Vérifier installation automatique (barre de progression)
3. ✅ Application se lance automatiquement
4. ✅ Logo My Truck visible dans taskbar
5. ✅ Se connecter avec compte test
6. ✅ Vérifier fonctionnalités principales :
   - Authentification
   - Dashboard selon rôle
   - Création commande
   - Messagerie temps réel
   - Notifications

**⚠️ Antivirus** : Peut bloquer au premier lancement (normal pour exe non signé)

**Solution** : Ajouter exception dans Windows Defender / antivirus

---

## 🔐 Signature de Code (Optionnel mais Recommandé)

Pour éviter les avertissements Windows :

### Acheter un Certificat de Signature

**Fournisseurs** :
- **DigiCert** (~300€/an)
- **Sectigo (ex-Comodo)** (~100€/an)
- **GlobalSign** (~250€/an)

### Signer l'Installateur

Après achat du certificat :

```bash
# Installer electron-winstaller
npm install --save-dev electron-winstaller

# Signer avec certificat
electron-winstaller --certificateFile=cert.pfx --certificatePassword=PASSWORD
```

**Avantages** :
- ✅ Pas d'avertissement Windows SmartScreen
- ✅ Nom de l'entreprise affiché
- ✅ Confiance immédiate des utilisateurs

---

## 🔄 Mises à Jour

### Option 1 : Manuelle (Actuellement)

**Processus** :
1. Modifier version dans `desktop/package.json` : `"version": "1.0.1"`
2. Rebuild : `npm run make`
3. Redistribuer `MyTruck-1.0.1 Setup.exe`
4. Utilisateurs désinstallent ancienne version et installent nouvelle

**Avantages** :
- ✅ Simple
- ✅ Contrôle total

**Inconvénients** :
- ❌ Processus manuel pour utilisateurs
- ❌ Difficulté à suivre qui a quelle version

### Option 2 : Auto-Update avec Squirrel (Recommandé à terme)

**Architecture** :
```
GitHub Releases (hébergement gratuit)
    ↓
Application vérifie au démarrage
    ↓
Télécharge et installe automatiquement
    ↓
Redémarre avec nouvelle version
```

**Configuration requise** : Voir `AUTO_UPDATE_SETUP.md`

---

## 📊 Statistiques d'Utilisation

### Analyser les Installations

**Option 1 : Logs Backend**
- Suivre les connexions depuis app desktop vs web
- User-Agent : `Electron/39.2.7`

**Option 2 : Analytics (Google Analytics, Mixpanel)**
```javascript
// Dans frontend/src/App.tsx
if (window.mytruck) {
  analytics.track('Desktop App Launch', {
    version: '1.0.0',
    platform: window.mytruck.platform
  });
}
```

---

## 🐛 Support Utilisateurs

### Problèmes Courants

#### 1. "Windows a protégé votre ordinateur"

**Message** : SmartScreen bloque l'installation

**Solution** :
```
1. Cliquer "Informations complémentaires"
2. Cliquer "Exécuter quand même"
```

Ou : Signer le code (voir section Signature)

#### 2. Installation bloquée par antivirus

**Solution** :
```
1. Ouvrir Windows Defender
2. Protection contre virus et menaces
3. Paramètres de protection contre virus et menaces
4. Gérer les paramètres
5. Exclusions > Ajouter une exclusion
6. Fichier : MyTruck-1.0.0 Setup.exe
```

#### 3. Application ne démarre pas

**Causes possibles** :
- Windows trop ancien (nécessite Windows 10+)
- Mémoire insuffisante (minimum 4 GB RAM)
- Disque plein

**Vérifications** :
```
1. Vérifier version Windows : Win + R > winver
2. Vérifier espace disque : 500 MB minimum
3. Vérifier logs : %AppData%\MyTruck\logs
```

#### 4. Erreur "Cannot connect to server"

**Cause** : API Railway inaccessible

**Vérifications** :
```
1. Internet fonctionne ?
2. Railway API up ? https://mytruckprojectbackend-production.up.railway.app
3. Firewall bloque Electron ?
```

---

## 📝 Checklist Distribution

Avant de distribuer :

- [ ] ✅ Build production réussi (`npm run make`)
- [ ] ✅ Installateur testé sur machine vierge
- [ ] ✅ Connexion API production validée
- [ ] ✅ Authentification fonctionne
- [ ] ✅ Toutes fonctionnalités testées
- [ ] ✅ Logo My Truck visible
- [ ] ✅ Version documentée (changelog)
- [ ] ✅ Support préparé (FAQ, guide utilisateur)

---

## 🎯 Roadmap Futures Versions

### Version 1.1.0 (Suggérée)
- ⬜ Auto-update Squirrel
- ⬜ Notifications desktop natives
- ⬜ Mode hors ligne avancé
- ⬜ Raccourcis clavier globaux

### Version 1.2.0
- ⬜ Signature de code
- ⬜ Installateur multi-langue
- ⬜ Installation système (pas user)
- ⬜ Paramètres avancés (proxy, etc.)

---

## 📞 Contact Support

Pour questions techniques sur la distribution :
- **Email** : contact@mytruck.com
- **GitHub** : Issues du projet

---

**Dernière mise à jour** : 19 décembre 2025
**Version actuelle** : 1.0.0
