# My Truck — application de bureau (Windows)

Une « coque » Electron qui ouvre le site en ligne (`https://mytruck-transport.vercel.app`) dans sa propre fenêtre.
Le contenu vient du site : **chaque déploiement Vercel arrive dans l'application sans réinstallation**.
Un nouvel installateur n'est nécessaire que si cette coque change (fichiers de ce dossier).

> Les guides `BUILD_PRODUCTION.md`, `DISTRIBUTION_GUIDE.md`, `README_PRODUCTION.md` et `RELEASE_NOTES_v1.0.0.md`
> décrivent l'ancienne version 1.0.0 (copie du site embarquée) : ils sont obsolètes, ce fichier fait foi.

## Ce que fait la coque (`src/main.js`)

- Ouvre le site ; s'il n'a jamais été chargé et qu'il n'y a pas de connexion, affiche `src/offline.html`
  (bouton « Réessayer », nouvelle tentative toutes les 15 s). Une fois chargé, le site reste utilisable hors ligne grâce à son cache.
- Liens : le site, les fichiers `blob:` et les photos / documents Cloudinary s'ouvrent dans une fenêtre de l'app ;
  tout le reste (sites externes, `mailto:`, `tel:`) part dans le navigateur ou l'application du système.
- Sécurité : `contextIsolation`, `sandbox`, pas de Node dans la page ; le site n'obtient que les notifications,
  le plein écran et le presse-papiers. Le preload expose seulement `window.mytruckDesktop = { isDesktop, platform }`.
- Une seule instance, taille et position de la fenêtre mémorisées, menu en français (Accueil, Imprimer, Actualiser F5, zoom).
- L'agent utilisateur se termine par `MyTruckDesktop/<version>` (repérable dans les journaux).

## Commandes (dans ce dossier)

| Action | Commande |
| --- | --- |
| Installer les dépendances | `npm install` |
| Lancer en développement | `npm start` |
| Construire l'installateur | `BUILD.bat` ou `npm run make` |
| Ouvrir le dossier de l'installateur | `OPEN_INSTALLER_FOLDER.bat` |

L'installateur est produit dans `out/make/squirrel.windows/x64/MyTruck-<version> Setup.exe`.
Pour viser un autre déploiement (préproduction) : `set MYTRUCK_SITE_URL=https://...` avant le build.

## Nouvelle version de la coque

1. Augmenter `version` dans `package.json`.
2. `BUILD.bat`, puis distribuer le nouvel installateur (il remplace l'ancien sans désinstallation).

## Limites connues

- L'installateur n'est pas signé : Windows SmartScreen affiche « Windows a protégé votre ordinateur »
  (cliquer sur « Informations complémentaires » puis « Exécuter quand même »). Une signature de code supprime cet avertissement.
- Pas de version macOS distribuée (il faudrait un Mac et un compte développeur Apple).
