@echo off
echo ========================================
echo   MyTruck Desktop - Ouvrir Dossier Installateur
echo ========================================
echo.

set INSTALLER_PATH=%~dp0out\make\squirrel.windows\x64

if exist "%INSTALLER_PATH%" (
    echo Ouverture du dossier contenant l'installateur...
    echo.
    explorer "%INSTALLER_PATH%"
    echo ✅ Dossier ouvert !
    echo.
    echo Fichier à distribuer: MyTruck-1.0.0 Setup.exe
) else (
    echo ❌ Dossier d'installateur introuvable!
    echo.
    echo Vous devez d'abord créer le build de production:
    echo    Exécuter BUILD.bat ou "npm run make"
    echo.
    pause
)
