#!/usr/bin/env bash
# ==============================================================
# Coutotech-OS — Backup Automático do Banco de Dados
# ==============================================================
# Uso: ./backup.sh [--full]
#   --full: Inclui também os volumes de storage
# ==============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="$SCRIPT_DIR/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_CONTAINER="coutotech-db"
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-30}

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}=================================================="
echo "  Coutotech-OS — Backup"
echo -e "==================================================${NC}"

# Verificar se container está rodando
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
  echo -e "${RED}[ERRO] Container ${DB_CONTAINER} não está rodando.${NC}"
  echo "       Inicie o sistema com: ./start.sh"
  exit 1
fi

# Criar pasta de backups
mkdir -p "$BACKUP_DIR"

# ─── Backup do banco ───
DB_BACKUP_FILE="$BACKUP_DIR/db_backup_${TIMESTAMP}.sql.gz"
echo ""
echo -e "${YELLOW}[1/3] Fazendo backup do banco de dados...${NC}"

docker exec "$DB_CONTAINER" pg_dump -U postgres --clean --if-exists | gzip > "$DB_BACKUP_FILE"

if [ -f "$DB_BACKUP_FILE" ]; then
  DB_SIZE=$(du -h "$DB_BACKUP_FILE" | cut -f1)
  echo -e "${GREEN}      ✓ Banco salvo: $DB_BACKUP_FILE ($DB_SIZE)${NC}"
else
  echo -e "${RED}      ✗ Falha ao criar backup do banco${NC}"
  exit 1
fi

# ─── Backup do storage (opcional) ───
if [ "${1:-}" = "--full" ]; then
  STORAGE_BACKUP_FILE="$BACKUP_DIR/storage_backup_${TIMESTAMP}.tar.gz"
  echo ""
  echo -e "${YELLOW}[2/3] Fazendo backup do storage...${NC}"
  
  docker run --rm \
    -v coutotech-storage-data:/data:ro \
    -v "$BACKUP_DIR":/backup \
    alpine tar czf "/backup/storage_backup_${TIMESTAMP}.tar.gz" -C /data .
  
  if [ -f "$STORAGE_BACKUP_FILE" ]; then
    STORAGE_SIZE=$(du -h "$STORAGE_BACKUP_FILE" | cut -f1)
    echo -e "${GREEN}      ✓ Storage salvo: $STORAGE_BACKUP_FILE ($STORAGE_SIZE)${NC}"
  else
    echo -e "${RED}      ✗ Falha ao criar backup do storage${NC}"
  fi
else
  echo ""
  echo -e "${YELLOW}[2/3] Pulando backup do storage (use --full para incluir)${NC}"
fi

# ─── Limpeza de backups antigos ───
echo ""
echo -e "${YELLOW}[3/3] Removendo backups com mais de ${RETENTION_DAYS} dias...${NC}"

DELETED_COUNT=$(find "$BACKUP_DIR" -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
DELETED_STORAGE=$(find "$BACKUP_DIR" -name "storage_backup_*.tar.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)

echo "      Removidos: $DELETED_COUNT backups de banco, $DELETED_STORAGE backups de storage"

# ─── Resumo ───
echo ""
echo -e "${GREEN}=================================================="
echo "  Backup concluído!"
echo ""
echo "  Arquivo: $DB_BACKUP_FILE"
echo "  Tamanho: $DB_SIZE"
echo ""
echo "  Para restaurar: ./restore.sh $DB_BACKUP_FILE"
echo -e "==================================================${NC}"

# ─── Criar arquivo de log ───
echo "$TIMESTAMP | db_backup_${TIMESTAMP}.sql.gz | $DB_SIZE" >> "$BACKUP_DIR/backup.log"
