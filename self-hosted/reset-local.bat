@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo.
echo  ========================================================
echo    Coutotech-OS - Reset Completo do Ambiente Local
echo.
echo    ATENCAO: Isso ira APAGAR todos os dados locais!
echo    Banco de dados, arquivos e configuracoes serao
echo    removidos permanentemente.
echo  ========================================================
echo.

set /p "CONFIRM=Tem certeza que deseja continuar? (S/N): "
if /i not "!CONFIRM!"=="S" (
    echo.
    echo   Operacao cancelada.
    echo.
    exit /b 0
)

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

echo.
echo [1/5] Parando containers...
docker compose --env-file .env.local down -v --remove-orphans 2>nul
docker compose down -v --remove-orphans 2>nul
echo       Containers parados e volumes Docker removidos.

echo [2/5] Removendo volumes Docker nomeados...
docker volume rm coutotech-db-data 2>nul
docker volume rm coutotech-storage-data 2>nul
echo       Volumes Docker removidos.

echo [3/5] Removendo volumes locais...
if exist "volumes\db\data" (
    rmdir /s /q "volumes\db\data" 2>nul
    echo       Volume local do banco removido.
)
if exist "storage" (
    for /d %%d in (storage\*) do rmdir /s /q "%%d" 2>nul
    for %%f in (storage\*) do (
        if /i not "%%~nxf"==".gitkeep" del /q "%%f" 2>nul
    )
    echo       Volume de storage limpo.
)

echo [4/5] Removendo configuracoes geradas...
if exist ".env.local" (
    del /q ".env.local"
    echo       .env.local removido.
)
if exist ".admin_created" (
    del /q ".admin_created"
    echo       Flag de admin removido.
)
if exist "logs" (
    rmdir /s /q "logs" 2>nul
    echo       Logs removidos.
)

echo [5/5] Limpando imagens Docker do projeto...
docker rmi coutotech-kong 2>nul
docker image prune -f >nul 2>&1
echo       Imagens limpas.

echo.
echo  ========================================================
echo.
echo   Reset completo realizado com sucesso!
echo.
echo   Para iniciar novamente, execute:
echo     start.bat
echo.
echo   Um novo .env.local sera gerado automaticamente
echo   com novas chaves JWT.
echo.
echo  ========================================================
echo.

pause
