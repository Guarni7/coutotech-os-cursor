#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=================================================="
echo "  Coutotech-OS — Atualização"
echo "=================================================="

if [ ! -f "$SCRIPT_DIR/.env.local" ]; then
  echo "[ERRO] .env.local não encontrado."
  exit 1
fi

echo ""
echo "[1/4] Fazendo backup antes da atualização..."
if [ -f "$SCRIPT_DIR/backup.sh" ]; then
  bash "$SCRIPT_DIR/backup.sh"
fi

echo ""
echo "[2/4] Parando containers..."
cd "$SCRIPT_DIR"
docker compose --env-file .env.local down

echo ""
echo "[3/4] Reconstruindo containers com novo código..."
docker compose --env-file .env.local build --no-cache frontend

echo ""
echo "[4/4] Iniciando sistema atualizado..."
docker compose --env-file .env.local up -d

echo ""
echo "=================================================="
echo "  ✅ Atualização concluída!"
echo ""
echo "  Frontend:  http://localhost:${FRONTEND_PORT:-3000}"
echo "  API:       http://localhost:${KONG_HTTP_PORT:-8000}"
echo "=================================================="
echo ""
echo "  Se houver migrations SQL novas, execute:"
echo "  docker exec -i coutotech-db psql -U postgres < migration.sql"
echo "=================================================="
