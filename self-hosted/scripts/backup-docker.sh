#!/bin/sh
# ==============================================================
# Coutotech-OS — Backup Script (para rodar dentro do Docker)
# ==============================================================

set -e

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
BACKUP_FILE="$BACKUP_DIR/db_backup_${TIMESTAMP}.sql.gz"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Iniciando backup..."

# Criar backup comprimido
pg_dump --clean --if-exists | gzip > "$BACKUP_FILE"

if [ -f "$BACKUP_FILE" ]; then
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✓ Backup criado: $BACKUP_FILE ($SIZE)"
  
  # Log
  echo "$TIMESTAMP | db_backup_${TIMESTAMP}.sql.gz | $SIZE" >> "$BACKUP_DIR/backup.log"
else
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✗ Falha ao criar backup"
  exit 1
fi

# Limpar backups antigos
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Removendo backups com mais de $RETENTION_DAYS dias..."
find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup concluído."
