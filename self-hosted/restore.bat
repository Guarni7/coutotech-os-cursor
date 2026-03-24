@echo off
setlocal

:: ==============================================================
:: Coutotech-OS — Restaurar Backup (Windows)
:: ==============================================================

set SCRIPT_DIR=%~dp0
set DB_CONTAINER=coutotech-db

if "%~1"=="" (
    echo [ERRO] Especifique o arquivo de backup.
    echo.
    echo Uso: restore.bat arquivo_backup.sql.zip
    echo.
    echo Backups disponiveis:
    dir /B "%SCRIPT_DIR%backups\*.zip" 2>nul
    pause
    exit /b 1
)

set BACKUP_FILE=%~1

if not exist "%BACKUP_FILE%" (
    if exist "%SCRIPT_DIR%backups\%BACKUP_FILE%" (
        set BACKUP_FILE=%SCRIPT_DIR%backups\%BACKUP_FILE%
    ) else (
        echo [ERRO] Arquivo nao encontrado: %BACKUP_FILE%
        pause
        exit /b 1
    )
)

echo ==================================================
echo   Coutotech-OS — Restaurar Backup
echo ==================================================
echo.
echo ATENCAO: Isso ira SUBSTITUIR todos os dados atuais!
echo.
echo Arquivo: %BACKUP_FILE%
echo.
set /p CONFIRM="Tem certeza que deseja continuar? (S/N) "
if /i not "%CONFIRM%"=="S" (
    echo Operacao cancelada.
    pause
    exit /b 0
)

:: Verificar container
docker ps --format "{{.Names}}" | findstr /B /C:"%DB_CONTAINER%" >nul
if errorlevel 1 (
    echo [ERRO] Container %DB_CONTAINER% nao esta rodando.
    pause
    exit /b 1
)

echo.
echo [1/2] Descomprimindo backup...
set TEMP_SQL=%TEMP%\coutotech_restore.sql
powershell -Command "Expand-Archive -Path '%BACKUP_FILE%' -DestinationPath '%TEMP%\coutotech_restore' -Force"

echo [2/2] Restaurando banco de dados...
for %%f in ("%TEMP%\coutotech_restore\*.sql") do (
    docker exec -i %DB_CONTAINER% psql -U postgres -d postgres < "%%f"
)

rd /s /q "%TEMP%\coutotech_restore"

echo.
echo ==================================================
echo   Restauracao concluida!
echo.
echo   Reinicie o sistema: stop.bat e depois start.bat
echo ==================================================

pause
