@echo off
echo ========================================
echo   MyTruck Desktop - Build Production
echo ========================================
echo.
echo Cette operation peut prendre 2-5 minutes...
echo.

cd /d "%~dp0"

echo [1/3] Nettoyage des anciens builds...
if exist "out" rmdir /s /q "out"
if exist ".vite" rmdir /s /q ".vite"

echo [2/3] Creation de l'installateur Windows...
call npm run make

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ Erreur lors du build!
    pause
    exit /b 1
)

echo.
echo ========================================
echo   ✅ Build termine avec succes!
echo ========================================
echo.
echo 📦 Installateur genere dans:
echo    desktop\out\make\squirrel.windows\x64\
echo.
echo Fichier: MyTruck-^<version^> Setup.exe
echo.
pause
