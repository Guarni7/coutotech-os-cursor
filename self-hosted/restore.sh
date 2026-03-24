#!/usr/bin/env bash
# ==============================================================
# Coutotech-OS — Restaurar Backup do Banco de Dados
# ==============================================================
# Uso: ./restore.sh <arquivo_backup.sql.gz>
# ==============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_CONTAINER="coutotech-db"

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

if [ -z "${1:-}" ]; then
  echo -e "${RED}[ERRO] Especifique o arquivo de backup.${NC}"
  echo ""
  echo "Uso: ./restore.sh <arquivo_backup.sql.gz>"
  echo ""
  echo "Backups disponíveis:"
  ls -lh "$SCRIPT_DIR/backups/"*.sql.gz 2>/dev/null || echo "  Nenhum backup encontrado."
  exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
  # Tentar na pasta backups
  if [ -f "$SCRIPT_DIR/backups/$BACKUP_FILE" ]; then
    BACKUP_FILE="$SCRIPT_DIR/backups/$BACKUP_FILE"
  else
    echo -e "${RED}[ERRO] Arquivo não encontrado: $BACKUP_FILE${NC}"
    exit 1
  fi
fi

echo -e "${GREEN}=================================================="
echo "  Coutotech-OS — Restaurar Backup"
echo -e "==================================================${NC}"
echo ""
echo -e "${YELLOW}ATENÇÃO: Isso irá SUBSTITUIR todos os dados atuais!${NC}"
echo ""
echo "Arquivo: $BACKUP_FILE"
echo ""
read -p "Tem certeza que deseja continuar? (s/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Ss]$ ]]; then
  echo "Operação cancelada."
  exit 0
fi

# Verificar se container está rodando
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
  echo -e "${RED}[ERRO] Container ${DB_CONTAINER} não está rodando.${NC}"
  echo "       Inicie o sistema com: ./start.sh"
  exit 1
fi

echo ""
echo -e "${YELLOW}[1/2] Descomprimindo backup...${NC}"

# Restaurar
echo -e "${YELLOW}[2/2] Restaurando banco de dados...${NC}"

if [[ "$BACKUP_FILE" == *.gz ]]; then
  gunzip -c "$BACKUP_FILE" | docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres
else
  docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres < "$BACKUP_FILE"
fi

echo ""
echo -e "${GREEN}=================================================="
echo "  Restauração concluída!"
echo ""
echo "  Reinicie o sistema para garantir consistência:"
echo "  ./stop.sh && ./start.sh"
echo -e "==================================================${NC}"
