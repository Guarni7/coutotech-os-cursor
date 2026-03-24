@echo off
setlocal EnableDelayedExpansion

:: ==============================================================
:: Coutotech-OS — Backup Automático do Banco de Dados (Windows)
:: ==============================================================

set SCRIPT_DIR=%~dp0
set BACKUP_DIR=%SCRIPT_DIR%backups
set TIMESTAMP=%date:~6,4%%date:~3,2%%date:~0,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%
set DB_CONTAINER=coutotech-db

echo ==================================================
echo   Coutotech-OS — Backup
echo ==================================================

:: Verificar se container está rodando
docker ps --format "{{.Names}}" | findstr /B /C:"%DB_CONTAINER%" >nul
if errorlevel 1 (
    echo [ERRO] Container %DB_CONTAINER% nao esta rodando.
    echo        Inicie o sistema com: start.bat
    pause
    exit /b 1
)

:: Criar pasta de backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

:: Backup do banco
set DB_BACKUP_FILE=%BACKUP_DIR%\db_backup_%TIMESTAMP%.sql
echo.
echo [1/2] Fazendo backup do banco de dados...

docker exec %DB_CONTAINER% pg_dump -U postgres --clean --if-exists > "%DB_BACKUP_FILE%"

if exist "%DB_BACKUP_FILE%" (
    echo       Banco salvo: %DB_BACKUP_FILE%
) else (
    echo [ERRO] Falha ao criar backup
    pause
    exit /b 1
)

:: Comprimir backup (PowerShell)
echo.
echo [2/2] Comprimindo backup...
powershell -Command "Compress-Archive -Path '%DB_BACKUP_FILE%' -DestinationPath '%DB_BACKUP_FILE%.zip' -Force"
del "%DB_BACKUP_FILE%"

echo.
echo ==================================================
echo   Backup concluido!
echo.
echo   Arquivo: %DB_BACKUP_FILE%.zip
echo.
echo   Para restaurar: restore.bat %DB_BACKUP_FILE%.zip
echo ==================================================

pause
