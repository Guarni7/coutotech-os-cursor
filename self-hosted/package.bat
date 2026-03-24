@echo off
setlocal enabledelayedexpansion

REM ============================================================
REM Coutotech-OS — Script de empacotamento para distribuicao
REM Gera: CoutotechOS-Local.zip
REM ============================================================

echo ==================================================
echo   Coutotech-OS — Empacotando versao local
echo ==================================================

set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%.."
set "OUTPUT_DIR=%PROJECT_ROOT%\dist-local"
set "PACKAGE_NAME=CoutotechOS-Local"
set "DEST=%OUTPUT_DIR%\%PACKAGE_NAME%"

REM Clean previous
if exist "%OUTPUT_DIR%" rmdir /s /q "%OUTPUT_DIR%"
mkdir "%DEST%"

echo [1/5] Copiando arquivos de infraestrutura...
copy "%SCRIPT_DIR%docker-compose.yml"   "%DEST%\" >nul
copy "%SCRIPT_DIR%.env.example"         "%DEST%\" >nul
copy "%SCRIPT_DIR%Dockerfile.frontend"  "%DEST%\" >nul
copy "%PROJECT_ROOT%\nginx.conf"        "%DEST%\" >nul
copy "%SCRIPT_DIR%INSTALL.md"           "%DEST%\" >nul
copy "%SCRIPT_DIR%LICENSE.md"           "%DEST%\" >nul
if exist "%SCRIPT_DIR%README.md"  copy "%SCRIPT_DIR%README.md"  "%DEST%\" >nul
if exist "%SCRIPT_DIR%BACKUP.md"  copy "%SCRIPT_DIR%BACKUP.md"  "%DEST%\" >nul
if exist "%SCRIPT_DIR%UPDATE.md"  copy "%SCRIPT_DIR%UPDATE.md"  "%DEST%\" >nul

echo [2/6] Copiando scripts...
copy "%SCRIPT_DIR%start.sh"    "%DEST%\" >nul
copy "%SCRIPT_DIR%start.bat"   "%DEST%\" >nul
copy "%SCRIPT_DIR%stop.sh"     "%DEST%\" >nul
copy "%SCRIPT_DIR%stop.bat"    "%DEST%\" >nul
copy "%SCRIPT_DIR%backup.sh"   "%DEST%\" >nul
copy "%SCRIPT_DIR%backup.bat"  "%DEST%\" >nul
copy "%SCRIPT_DIR%restore.sh"  "%DEST%\" >nul
copy "%SCRIPT_DIR%restore.bat" "%DEST%\" >nul
if exist "%SCRIPT_DIR%update.sh"  copy "%SCRIPT_DIR%update.sh"  "%DEST%\" >nul
if exist "%SCRIPT_DIR%update.bat" copy "%SCRIPT_DIR%update.bat" "%DEST%\" >nul
if exist "%SCRIPT_DIR%setup-admin.sh"  copy "%SCRIPT_DIR%setup-admin.sh"  "%DEST%\" >nul
if exist "%SCRIPT_DIR%setup-admin.bat" copy "%SCRIPT_DIR%setup-admin.bat" "%DEST%\" >nul
copy "%SCRIPT_DIR%backup-cron.sh" "%DEST%\" >nul
if exist "%SCRIPT_DIR%generate-keys.ps1" copy "%SCRIPT_DIR%generate-keys.ps1" "%DEST%\" >nul
if exist "%SCRIPT_DIR%reset-local.bat"   copy "%SCRIPT_DIR%reset-local.bat"   "%DEST%\" >nul
if exist "%SCRIPT_DIR%reset-local.sh"    copy "%SCRIPT_DIR%reset-local.sh"    "%DEST%\" >nul
if exist "%SCRIPT_DIR%package.sh"  copy "%SCRIPT_DIR%package.sh"  "%DEST%\" >nul
if exist "%SCRIPT_DIR%package.bat" copy "%SCRIPT_DIR%package.bat" "%DEST%\" >nul

echo [3/6] Copiando volumes e estrutura...
mkdir "%DEST%\volumes\kong" >nul 2>&1
copy "%SCRIPT_DIR%volumes\kong\kong.yml" "%DEST%\volumes\kong\" >nul
copy "%SCRIPT_DIR%volumes\kong\Dockerfile" "%DEST%\volumes\kong\" >nul

mkdir "%DEST%\volumes\db\init" >nul 2>&1
xcopy "%SCRIPT_DIR%volumes\db\init\*" "%DEST%\volumes\db\init\" /Q >nul 2>&1

mkdir "%DEST%\backups" >nul 2>&1
echo. > "%DEST%\backups\.gitkeep"

mkdir "%DEST%\logs" >nul 2>&1
echo. > "%DEST%\logs\.gitkeep"

mkdir "%DEST%\storage" >nul 2>&1
echo. > "%DEST%\storage\.gitkeep"

mkdir "%DEST%\scripts" >nul 2>&1
if exist "%SCRIPT_DIR%scripts\backup-docker.sh" copy "%SCRIPT_DIR%scripts\backup-docker.sh" "%DEST%\scripts\" >nul
if exist "%SCRIPT_DIR%docker-compose.backup.yml" copy "%SCRIPT_DIR%docker-compose.backup.yml" "%DEST%\" >nul

echo [4/6] Copiando codigo-fonte do frontend...
mkdir "%DEST%\app" >nul 2>&1
for %%f in (package.json tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts tailwind.config.ts postcss.config.js components.json index.html eslint.config.js) do (
  if exist "%PROJECT_ROOT%\%%f" copy "%PROJECT_ROOT%\%%f" "%DEST%\app\" >nul
)
if exist "%PROJECT_ROOT%\src" xcopy "%PROJECT_ROOT%\src" "%DEST%\app\src\" /E /I /Q >nul
if exist "%PROJECT_ROOT%\public" xcopy "%PROJECT_ROOT%\public" "%DEST%\app\public\" /E /I /Q >nul
for %%f in (bun.lock bun.lockb package-lock.json) do (
  if exist "%PROJECT_ROOT%\%%f" copy "%PROJECT_ROOT%\%%f" "%DEST%\app\" >nul
)

REM Update paths in docker-compose.yml and Dockerfile for standalone package
powershell -Command "(Get-Content '%DEST%\docker-compose.yml') -replace 'context: \.\.', 'context: ./app' -replace 'dockerfile: self-hosted/Dockerfile.frontend', 'dockerfile: ../Dockerfile.frontend' | Set-Content '%DEST%\docker-compose.yml'"
powershell -Command "(Get-Content '%DEST%\Dockerfile.frontend') -replace 'COPY self-hosted/nginx.conf', 'COPY nginx.conf' | Set-Content '%DEST%\Dockerfile.frontend'"

REM Copy nginx.conf into app/ so it's inside the Docker build context
copy "%PROJECT_ROOT%\nginx.conf" "%DEST%\app\" >nul

echo [5/6] Copiando nginx.conf do self-hosted...
if exist "%SCRIPT_DIR%nginx.conf" copy "%SCRIPT_DIR%nginx.conf" "%DEST%\" >nul

echo [6/6] Gerando CoutotechOS-Local.zip...
cd "%OUTPUT_DIR%"
powershell -Command "Compress-Archive -Path '%PACKAGE_NAME%' -DestinationPath '%PROJECT_ROOT%\%PACKAGE_NAME%.zip' -Force"

REM Cleanup
cd "%PROJECT_ROOT%"
rmdir /s /q "%OUTPUT_DIR%"

echo.
echo ==================================================
echo   Pacote gerado com sucesso!
echo.
echo   Arquivo: %PROJECT_ROOT%\%PACKAGE_NAME%.zip
echo.
echo   Para distribuir:
echo   1. Envie CoutotechOS-Local.zip ao cliente
echo   2. O cliente extrai, configura .env.local e executa start.bat
echo ==================================================

pause
