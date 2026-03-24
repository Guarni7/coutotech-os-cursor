#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=================================================="
echo "  Coutotech-OS — Iniciando (Linux/Mac)"
echo "=================================================="

# ── 1. Verificar Docker ──
if ! command -v docker &>/dev/null; then
  echo "[ERRO] Docker não encontrado. Instale em https://docs.docker.com/get-docker/"
  exit 1
fi

docker info &>/dev/null || {
  echo "[ERRO] Docker daemon não está rodando. Inicie o Docker e tente novamente."
  exit 1
}

cd "$SCRIPT_DIR"

# ── 2. Verificar estrutura ──
for f in docker-compose.yml .env.example volumes/kong/Dockerfile volumes/kong/kong.yml volumes/db/init/00-roles.sql; do
  if [ ! -f "$f" ]; then
    echo "[ERRO] Arquivo obrigatório ausente: $f"
    exit 1
  fi
done
echo "[OK] Estrutura de pastas verificada."

# ── 3. Criar .env.local ──
if [ ! -f ".env.local" ]; then
  cp .env.example .env.local
  echo "[OK] .env.local criado a partir de .env.example."
  echo "[AVISO] Configure as chaves no .env.local antes de continuar."
  echo "        Ou use generate-keys.ps1 no Windows."
fi

# ── 4. Verificar placeholders ──
if grep -q "GERAR_AUTOMATICAMENTE" .env.local; then
  echo "[ERRO] .env.local contém placeholders (GERAR_AUTOMATICAMENTE)."
  echo "       Gere as chaves manualmente ou via PowerShell."
  exit 1
fi

echo "[OK] .env.local validado."

# ── 5. Subir containers ──
echo ""
echo "[1/3] Subindo containers..."
docker compose --env-file .env.local up -d --build

echo ""
echo "[2/3] Aguardando serviços..."
sleep 15

echo ""
echo "[3/3] Verificando admin inicial..."
bash "$SCRIPT_DIR/setup-admin.sh"

echo ""
echo "=================================================="
echo "  Coutotech-OS está rodando!"
echo ""
echo "  Frontend:  http://localhost:${FRONTEND_PORT:-3000}"
echo "  API:       http://localhost:${KONG_HTTP_PORT:-8000}"
echo "=================================================="
echo ""
echo "  Para parar:    ./stop.sh"
echo "  Para resetar:  Execute reset-local.bat (Windows)"
echo "  Para logs:     docker compose --env-file .env.local logs -f"
echo "=================================================="
