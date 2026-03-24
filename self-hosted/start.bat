@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo.
echo  ========================================================
echo    Coutotech-OS - Iniciando (Windows)
echo  ========================================================
echo.

set "SCRIPT_DIR=%~dp0"
set "LOG_DIR=%SCRIPT_DIR%logs"
set "LOG_FILE=%LOG_DIR%\start.log"

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
echo [%date% %time%] ====== Inicio da execucao ====== >> "%LOG_FILE%"

REM ================================================================
REM  ETAPA 1/8: Verificar Docker instalado
REM ================================================================
echo  [1/8] Verificando se o Docker esta instalado...
where docker >nul 2>&1
if !errorlevel! neq 0 (
    echo.
    echo  ERRO: Docker nao encontrado!
    echo  Baixe em: https://docker.com/products/docker-desktop
    echo.
    echo [%date% %time%] ERRO: Docker nao instalado >> "%LOG_FILE%"
    pause
    exit /b 1
)
echo       Docker encontrado. OK
echo [%date% %time%] Docker encontrado >> "%LOG_FILE%"

REM ================================================================
REM  ETAPA 2/8: Verificar Docker Desktop rodando
REM ================================================================
echo  [2/8] Verificando se o Docker Desktop esta em execucao...
docker info >nul 2>&1
if !errorlevel! neq 0 (
    echo       Docker Desktop nao esta em execucao. Tentando iniciar...
    echo [%date% %time%] Docker Desktop nao rodando, tentando iniciar >> "%LOG_FILE%"
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe" 2>nul
    echo       Aguardando Docker Desktop iniciar (ate 2 minutos)...
    set "DOCKER_RETRIES=0"
    :docker_wait_loop
    if !DOCKER_RETRIES! geq 60 (
        echo.
        echo  ERRO: Docker Desktop nao iniciou a tempo!
        echo  Abra o Docker Desktop manualmente e execute start.bat novamente.
        echo [%date% %time%] ERRO: Docker Desktop timeout >> "%LOG_FILE%"
        pause
        exit /b 1
    )
    docker info >nul 2>&1
    if !errorlevel! equ 0 goto docker_is_ready
    set /a DOCKER_RETRIES+=1
    timeout /t 2 /nobreak >nul
    goto docker_wait_loop
    :docker_is_ready
    echo       Docker Desktop iniciado com sucesso!
    echo [%date% %time%] Docker Desktop iniciado >> "%LOG_FILE%"
) else (
    echo       Docker Desktop em execucao. OK
)

REM ================================================================
REM  ETAPA 3/8: Verificar estrutura de pastas obrigatoria
REM ================================================================
echo  [3/8] Verificando estrutura de pastas...
cd /d "%SCRIPT_DIR%"

set "MISSING=0"

if not exist "docker-compose.yml" (
    echo       [ERRO] docker-compose.yml nao encontrado!
    set "MISSING=1"
)
if not exist ".env.example" (
    echo       [ERRO] .env.example nao encontrado!
    set "MISSING=1"
)
if not exist "generate-keys.ps1" (
    echo       [ERRO] generate-keys.ps1 nao encontrado!
    set "MISSING=1"
)
if not exist "volumes\kong\Dockerfile" (
    echo       [ERRO] volumes\kong\Dockerfile nao encontrado!
    set "MISSING=1"
)
if not exist "volumes\kong\kong.yml" (
    echo       [ERRO] volumes\kong\kong.yml nao encontrado!
    set "MISSING=1"
)
if not exist "volumes\db\init\00-roles.sql" (
    echo       [ERRO] volumes\db\init\00-roles.sql nao encontrado!
    set "MISSING=1"
)
if not exist "Dockerfile.frontend" (
    echo       [ERRO] Dockerfile.frontend nao encontrado!
    set "MISSING=1"
)

if "!MISSING!"=="1" (
    echo.
    echo  ERRO: Arquivos obrigatorios ausentes!
    echo  Verifique se voce extraiu o pacote corretamente.
    echo [%date% %time%] ERRO: Arquivos obrigatorios ausentes >> "%LOG_FILE%"
    pause
    exit /b 1
)

echo       Todos os arquivos obrigatorios encontrados. OK
echo [%date% %time%] Estrutura de pastas OK >> "%LOG_FILE%"

REM ================================================================
REM  ETAPA 4/8: Criar .env.local se nao existir
REM ================================================================
echo  [4/8] Verificando configuracao (.env.local)...

if not exist ".env.local" (
    echo       .env.local nao encontrado. Criando a partir de .env.example...
    copy ".env.example" ".env.local" >nul
    echo       .env.local criado.
    echo [%date% %time%] .env.local criado >> "%LOG_FILE%"
) else (
    echo       .env.local encontrado. OK
)

REM Garantir VITE_LICENSE_SERVER_URL
findstr /c:"VITE_LICENSE_SERVER_URL" ".env.local" >nul 2>&1
if !errorlevel! neq 0 (
    echo.>> ".env.local"
    echo VITE_LICENSE_SERVER_URL=https://fvgychreahregvhzhnmr.supabase.co/functions/v1/validar-licenca>> ".env.local"
    echo       VITE_LICENSE_SERVER_URL adicionado.
)

REM ================================================================
REM  ETAPA 5/8: Gerar chaves JWT
REM ================================================================
echo  [5/8] Verificando e gerando chaves JWT...
echo [%date% %time%] Verificando chaves JWT >> "%LOG_FILE%"

where powershell >nul 2>&1
if !errorlevel! neq 0 (
    echo  [ERRO] PowerShell nao encontrado. Impossivel gerar chaves.
    echo  Instale o PowerShell e tente novamente.
    echo [%date% %time%] ERRO: PowerShell nao disponivel >> "%LOG_FILE%"
    pause
    exit /b 1
)

echo [%date% %time%] Executando generate-keys.ps1... >> "%LOG_FILE%"
powershell -ExecutionPolicy Bypass -NoProfile -File "%SCRIPT_DIR%generate-keys.ps1" -EnvFile "%SCRIPT_DIR%.env.local"
if !errorlevel! neq 0 (
    echo.
    echo  ERRO: Falha ao gerar chaves!
    echo  Verifique o PowerShell e permissoes de escrita.
    echo [%date% %time%] ERRO: generate-keys.ps1 falhou >> "%LOG_FILE%"
    pause
    exit /b 1
)

REM ================================================================
REM  ETAPA 6/8: Validacao final do .env.local
REM ================================================================
echo  [6/8] Validando .env.local (verificacao final)...
set "VALIDATION_FAIL=0"

for %%K in (POSTGRES_PASSWORD JWT_SECRET ANON_KEY SERVICE_ROLE_KEY) do (
    findstr /c:"%%K=GERAR_AUTOMATICAMENTE" ".env.local" >nul 2>&1
    if !errorlevel! equ 0 (
        echo       [ERRO] %%K ainda contem placeholder!
        set "VALIDATION_FAIL=1"
    )
)

if "!VALIDATION_FAIL!"=="1" (
    echo.
    echo  ERRO: .env.local ainda contem placeholders!
    echo  Delete .env.local e execute start.bat novamente.
    echo [%date% %time%] ERRO: Validacao falhou >> "%LOG_FILE%"
    pause
    exit /b 1
)

echo       .env.local validado. OK
echo [%date% %time%] .env.local validado >> "%LOG_FILE%"

REM ================================================================
REM  ETAPA 7/8: Verificar conflito com volume antigo
REM ================================================================
echo  [7/8] Verificando volumes existentes...

docker volume ls --format "{{.Name}}" 2>nul | findstr "coutotech-db-data" >nul 2>&1
if !errorlevel! equ 0 (
    echo       [INFO] Volume do banco de dados existente detectado.
    echo       Se houver erro de autenticacao, execute: reset-local.bat
    echo [%date% %time%] Volume DB existente detectado >> "%LOG_FILE%"
) else (
    echo       Primeira inicializacao detectada. OK
    echo [%date% %time%] Primeira inicializacao >> "%LOG_FILE%"
)

REM ================================================================
REM  ETAPA 8/8: Subir containers
REM ================================================================
echo  [8/8] Subindo containers Docker (pode levar alguns minutos)...
echo [%date% %time%] Subindo containers >> "%LOG_FILE%"

docker compose --env-file .env.local up -d --build >> "%LOG_FILE%" 2>&1
if !errorlevel! neq 0 (
    echo.
    echo  ERRO: Falha ao iniciar os containers!
    echo.
    echo  Possiveis causas:
    echo    - Portas 3000, 5432 ou 8000 ja em uso
    echo    - Credenciais inconsistentes com volume antigo
    echo    - Falta de espaco em disco
    echo.
    echo  Se o erro for de autenticacao do banco:
    echo    Execute: reset-local.bat
    echo.
    echo  Log: logs\start.log
    echo [%date% %time%] ERRO: docker compose falhou >> "%LOG_FILE%"
    pause
    exit /b 1
)

echo       Containers iniciados. Aguardando frontend...

REM Aguardar frontend
set "FE_RETRIES=0"
:fe_wait_loop
if !FE_RETRIES! geq 45 (
    echo       [AVISO] Frontend ainda nao respondeu. Continuando...
    echo [%date% %time%] AVISO: Frontend timeout >> "%LOG_FILE%"
    goto fe_done
)
curl -sf "http://localhost:3000" >nul 2>&1
if !errorlevel! equ 0 (
    echo       Frontend pronto!
    goto fe_done
)
set /a FE_RETRIES+=1
timeout /t 2 /nobreak >nul
goto fe_wait_loop
:fe_done

REM ================================================================
REM  Criar admin inicial
REM ================================================================
echo.
echo  Configurando administrador inicial...
echo [%date% %time%] Executando setup-admin >> "%LOG_FILE%"
call "%SCRIPT_DIR%setup-admin.bat"

REM ================================================================
REM  Sucesso!
REM ================================================================
echo.
echo  ========================================================
echo.
echo   Coutotech-OS esta rodando!
echo.
echo   Acesse: http://localhost:3000
echo.
echo   Admin: verifique .env.local (ADMIN_EMAIL / ADMIN_PASSWORD)
echo.
echo   Para parar:   stop.bat
echo   Para resetar: reset-local.bat
echo   Para logs:    docker compose --env-file .env.local logs -f
echo.
echo  ========================================================
echo.
echo [%date% %time%] Sistema iniciado com sucesso >> "%LOG_FILE%"

echo  Abrindo navegador...
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

pause
