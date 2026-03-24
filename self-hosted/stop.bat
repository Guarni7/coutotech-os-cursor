@echo off
echo Parando Coutotech-OS...
cd /d "%~dp0"
docker compose --env-file .env.local down
echo Coutotech-OS parado.
pause
