@echo off
setlocal

echo ==================================================
echo   Coutotech-OS — Atualizacao
echo ==================================================

if not exist "%~dp0.env.local" (
    echo [ERRO] .env.local nao encontrado.
    pause
    exit /b 1
)

echo.
echo [1/4] Fazendo backup antes da atualizacao...
if exist "%~dp0backup.bat" call "%~dp0backup.bat"

echo.
echo [2/4] Parando containers...
cd /d "%~dp0"
docker compose --env-file .env.local down

echo.
echo [3/4] Reconstruindo containers com novo codigo...
docker compose --env-file .env.local build --no-cache frontend

echo.
echo [4/4] Iniciando sistema atualizado...
docker compose --env-file .env.local up -d

echo.
echo ==================================================
echo   Atualizacao concluida!
echo.
echo   Frontend:  http://localhost:3000
echo   API:       http://localhost:8000
echo ==================================================
echo.
echo   Se houver migrations SQL novas, execute:
echo   docker exec -i coutotech-db psql -U postgres ^< migration.sql
echo ==================================================

pause
