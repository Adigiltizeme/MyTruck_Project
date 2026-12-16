# 🚀 MyTruck Desktop v1.0.0 - Release Notes

**Date de sortie** : 19 décembre 2025
**Type** : Version initiale
**Plateforme** : Windows 10/11 (64-bit)

---

## ✨ Nouveautés

### 🖥️ Application Desktop Native
- Application desktop complète basée sur Electron
- Même codebase que la version web (zéro duplication)
- Performance optimisée avec Vite
- Empaquetage avec Electron Forge

### 🎨 Interface Utilisateur
- Logo My Truck intégré dans l'application
- Icône personnalisée dans la barre des tâches Windows
- Interface responsive identique à la version web
- Support complet du dark mode

### 🔐 Authentification & Sécurité
- Connexion sécurisée à l'API Railway production
- JWT tokens avec localStorage
- Gestion multi-rôles (ADMIN, DIRECTION, MAGASIN, CHAUFFEUR)
- Context isolation Electron activé

### 📦 Fonctionnalités Métier

#### Gestion des Commandes
- ✅ Création de commandes complète
- ✅ Validation formulaire avec récapitulatif
- ✅ Calcul automatique tarifs et équipiers
- ✅ Support articles multiples avec dimensions
- ✅ Champ "Autres articles" pour articles non dimensionnés
- ✅ Génération PDF devis et bons de livraison

#### Messagerie Temps Réel
- ✅ WebSocket temps réel avec Socket.IO
- ✅ 3 types de conversations :
  - MAGASIN_DIRECTION : Communication direction ↔ magasin
  - COMMANDE_GROUP : Groupes automatiques (Magasin + Chauffeur + Direction)
  - PRIVATE : Conversations privées
- ✅ Indicateurs de frappe en temps réel
- ✅ Accusés de lecture
- ✅ Affichage intelligent selon rôle utilisateur

#### Dashboard Multi-Rôles
- ✅ Dashboard unifié avec filtrage automatique
- ✅ Métriques spécifiques par rôle
- ✅ Pagination intelligente
- ✅ RoleSelector pour simulation (admin)

#### Gestion Magasins & Chauffeurs
- ✅ CRUD complet magasins
- ✅ CRUD complet chauffeurs
- ✅ Système de comptes magasins
- ✅ Suivi géolocalisation chauffeurs

### 🗺️ Intégrations Externes
- ✅ Mapbox : Géolocalisation et calcul distances
- ✅ Cloudinary : Stockage documents PDF
- ✅ Railway : Backend PostgreSQL + NestJS

---

## 🔧 Configuration Technique

### Variables d'Environnement (Hardcodées en Production)
```
VITE_API_URL=https://mytruckprojectbackend-production.up.railway.app/api/v1
VITE_BACKEND_URL=https://mytruckprojectbackend-production.up.railway.app
VITE_WS_URL=https://mytruckprojectbackend-production.up.railway.app
VITE_MAPBOX_TOKEN=pk.<votre_cle_mapbox>
VITE_CLOUDINARY_CLOUD_NAME=dpxqbfxqq
```

### Stack Technique
- **Electron** : 39.2.7
- **Electron Forge** : 7.10.2
- **React** : 18.x
- **Vite** : 5.4.21
- **TailwindCSS** : 4.1.18
- **TypeScript** : Strict mode

---

## 📦 Installation

### Prérequis
- Windows 10 ou 11 (64-bit)
- 500 MB d'espace disque
- Connexion Internet

### Installation Automatique
1. Télécharger `MyTruck-1.0.0 Setup.exe`
2. Double-cliquer sur le fichier
3. L'installation se fait automatiquement (~30 secondes)
4. L'application se lance automatiquement

### Emplacement d'Installation
```
C:\Users\[NomUtilisateur]\AppData\Local\MyTruck\MyTruck.exe
```

---

## ⚠️ Problèmes Connus

### Windows SmartScreen
**Symptôme** : "Windows a protégé votre ordinateur"
**Cause** : L'installateur n'est pas signé avec certificat de code
**Solution** : Cliquer "Informations complémentaires" → "Exécuter quand même"

### Antivirus
**Symptôme** : Installation bloquée par antivirus tiers
**Solution** : Ajouter exception pour `MyTruck-1.0.0 Setup.exe`

### Connexion API
**Symptôme** : "Cannot connect to server"
**Cause** : Railway API inaccessible ou firewall
**Solution** : Vérifier connexion Internet et firewall

---

## 🔄 Mises à Jour

### Version 1.0.0
- ❌ Pas d'auto-update configuré
- ✅ Mises à jour manuelles uniquement

Pour mettre à jour :
1. Désinstaller ancienne version (Paramètres Windows > Applications)
2. Installer nouvelle version

---

## 🚧 Limitations

1. **Plateforme** : Windows uniquement (macOS/Linux prévus v1.1)
2. **Auto-update** : Pas encore implémenté
3. **Signature de code** : Exe non signé (avertissements Windows)
4. **Mode hors ligne** : Limité (nécessite connexion backend)

---

## 🎯 Roadmap v1.1.0 (Janvier 2026)

- [ ] Auto-update avec Squirrel
- [ ] Notifications desktop natives
- [ ] Support macOS et Linux
- [ ] Mode hors ligne avancé
- [ ] Raccourcis clavier globaux
- [ ] Signature de code Windows

---

## 📊 Métriques

- **Taille installateur** : 134 MB
- **Taille installée** : ~300 MB
- **Temps installation** : 30 secondes
- **Temps démarrage** : 2-3 secondes
- **Mémoire utilisée** : ~200-300 MB

---

## 🙏 Crédits

- **Développement** : Équipe MyTruck
- **Framework** : Electron + React + NestJS
- **Design** : TailwindCSS
- **Hosting** : Railway (backend) + Vercel (web)

---

## 📞 Support

- **Email** : contact@mytruck.com
- **Documentation** : Voir dossier `desktop/`
- **Logs** : `%AppData%\MyTruck\logs\`

---

**Bon déploiement ! 🚀**
