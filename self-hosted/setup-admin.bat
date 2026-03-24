@echo off
setlocal enabledelayedexpansion

REM ============================================================
REM Coutotech-OS — Criacao do administrador inicial
REM ============================================================

set "SCRIPT_DIR=%~dp0"
set "FLAG=%SCRIPT_DIR%.admin_created"
set "LOG_DIR=%SCRIPT_DIR%logs"
set "LOG_FILE=%LOG_DIR%\setup-admin.log"

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo [%date% %time%] Inicio do setup-admin >> "%LOG_FILE%"

:: Verificar se admin ja foi criado
if exist "%FLAG%" (
    echo       Admin ja foi criado anteriormente. Pulando...
    echo [%date% %time%] Admin ja existe, pulando >> "%LOG_FILE%"
    exit /b 0
)

:: Carregar variaveis do .env.local
if not exist "%SCRIPT_DIR%.env.local" (
    echo  [AVISO] .env.local nao encontrado. Usando valores padrao.
    echo [%date% %time%] AVISO: .env.local nao encontrado >> "%LOG_FILE%"
)

for /f "usebackq tokens=1,* delims==" %%a in ("%SCRIPT_DIR%.env.local") do (
    set "line=%%a"
    if not "!line:~0,1!"=="#" (
        if not "%%b"=="" (
            set "%%a=%%b"
        )
    )
)

if not defined ADMIN_EMAIL set "ADMIN_EMAIL=admin@coutotech.local"
if not defined ADMIN_PASSWORD set "ADMIN_PASSWORD=Admin@123456"
if not defined KONG_HTTP_PORT set "KONG_HTTP_PORT=8000"

:: Verificar ANON_KEY
if not defined ANON_KEY (
    echo  [ERRO] ANON_KEY nao definida no .env.local
    echo [%date% %time%] ERRO: ANON_KEY nao definida >> "%LOG_FILE%"
    exit /b 1
)

:: Verificar se ANON_KEY e um placeholder
echo !ANON_KEY! | findstr /c:"GERAR_AUTOMATICAMENTE" >nul 2>&1
if !errorlevel! equ 0 (
    echo  [ERRO] ANON_KEY ainda e um placeholder. Execute start.bat primeiro.
    echo [%date% %time%] ERRO: ANON_KEY e placeholder >> "%LOG_FILE%"
    exit /b 1
)

echo       Criando usuario administrador: %ADMIN_EMAIL%
echo [%date% %time%] Criando admin: %ADMIN_EMAIL% >> "%LOG_FILE%"

:: Aguardar servico de autenticacao ficar pronto
set "READY=0"
echo       Aguardando servico de autenticacao...
for /L %%i in (1,1,30) do (
    if "!READY!"=="0" (
        curl -sf "http://localhost:%KONG_HTTP_PORT%/auth/v1/health" >nul 2>&1
        if !errorlevel! equ 0 (
            set "READY=1"
        ) else (
            <nul set /p "=."
            timeout /t 2 /nobreak >nul
        )
    )
)
echo.

if "%READY%"=="0" (
    echo  [ERRO] Servico de autenticacao nao respondeu apos 60 segundos.
    echo         Verifique se os containers estao rodando:
    echo           docker compose --env-file .env.local logs auth
    echo [%date% %time%] ERRO: Auth service timeout >> "%LOG_FILE%"
    exit /b 1
)

echo       Servico de autenticacao pronto.

:: Criar usuario admin
set "RESPONSE_FILE=%LOG_DIR%\admin-response.json"

curl -s -o "%RESPONSE_FILE%" -w "%%{http_code}" -X POST "http://localhost:%KONG_HTTP_PORT%/auth/v1/signup" ^
  -H "apikey: %ANON_KEY%" ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"%ADMIN_EMAIL%\",\"password\":\"%ADMIN_PASSWORD%\",\"data\":{\"nome\":\"Administrador\",\"empresa_nome\":\"Coutotech\"}}" > "%LOG_DIR%\admin-http-code.txt" 2>&1

set /p HTTP_CODE=<"%LOG_DIR%\admin-http-code.txt"

:: Verificar resposta
if "%HTTP_CODE%"=="200" (
    echo.
    echo  ╔══════════════════════════════════════════════════════╗
    echo  ║  Usuario administrador criado com sucesso!           ║
    echo  ║                                                      ║
    echo  ║  Email: %ADMIN_EMAIL%
    echo  ║  Senha: %ADMIN_PASSWORD%
    echo  ║                                                      ║
    echo  ║  ALTERE A SENHA APOS O PRIMEIRO LOGIN!              ║
    echo  ╚══════════════════════════════════════════════════════╝
    echo.
    echo [%date% %time%] Admin criado com sucesso >> "%LOG_FILE%"
    echo. > "%FLAG%"
) else if "%HTTP_CODE%"=="422" (
    echo       Usuario admin ja existe. Pulando criacao.
    echo [%date% %time%] Admin ja existe (HTTP 422) >> "%LOG_FILE%"
    echo. > "%FLAG%"
) else (
    echo  [AVISO] Resposta inesperada do servidor (HTTP %HTTP_CODE%)
    echo          Verifique o log em: logs\admin-response.json
    echo [%date% %time%] Resposta inesperada: HTTP %HTTP_CODE% >> "%LOG_FILE%"
    echo. > "%FLAG%"
)

:: Limpeza
del "%LOG_DIR%\admin-http-code.txt" 2>nul

exit /b 0
