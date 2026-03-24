#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# Cria o primeiro usuário administrador via GoTrue API
# Chamado automaticamente pelo start.sh na primeira execução
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load env
if [ -f "$SCRIPT_DIR/.env.local" ]; then
  set -a
  source "$SCRIPT_DIR/.env.local"
  set +a
fi

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@coutotech.local}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin@123456}"
GOTRUE_URL="http://localhost:${KONG_HTTP_PORT:-8000}/auth/v1"
ANON="${ANON_KEY:-}"

if [ -z "$ANON" ]; then
  echo "[AVISO] ANON_KEY não configurada. Pule a criação do admin."
  exit 0
fi

# Check if admin already exists (flag file)
FLAG="$SCRIPT_DIR/.admin_created"
if [ -f "$FLAG" ]; then
  echo "[INFO] Admin já foi criado anteriormente. Pulando..."
  exit 0
fi

echo "[INFO] Criando usuário administrador: $ADMIN_EMAIL"

# Wait for auth service
for i in $(seq 1 30); do
  if curl -sf "$GOTRUE_URL/health" > /dev/null 2>&1; then
    break
  fi
  echo "  Aguardando serviço de autenticação... ($i/30)"
  sleep 2
done

# Create user via GoTrue signup
RESPONSE=$(curl -s -X POST "$GOTRUE_URL/signup" \
  -H "apikey: $ANON" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$ADMIN_EMAIL\",
    \"password\": \"$ADMIN_PASSWORD\",
    \"data\": {
      \"nome\": \"Administrador\",
      \"empresa_nome\": \"Coutotech\"
    }
  }")

if echo "$RESPONSE" | grep -q '"id"'; then
  echo "[OK] Usuário admin criado com sucesso!"
  echo "     Email: $ADMIN_EMAIL"
  echo "     Senha: $ADMIN_PASSWORD"
  echo ""
  echo "     ⚠️  ALTERE A SENHA APÓS O PRIMEIRO LOGIN!"
  touch "$FLAG"
else
  echo "[AVISO] Não foi possível criar o admin (pode já existir)."
  echo "        Resposta: $RESPONSE"
  touch "$FLAG"
fi
