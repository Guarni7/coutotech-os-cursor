#!/usr/bin/env bash
# ==============================================================
# Coutotech-OS — Backup Automático Agendado (Cron Job)
# ==============================================================
# Este script é executado pelo cron diariamente
# Configurar no crontab: 0 2 * * * /caminho/para/backup-cron.sh
# ==============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="$SCRIPT_DIR/backups/cron.log"

# Redirecionar output para log
exec >> "$LOG_FILE" 2>&1

echo ""
echo "========================================"
echo "Backup automático - $(date '+%Y-%m-%d %H:%M:%S')"
echo "========================================"

# Executar backup
"$SCRIPT_DIR/backup.sh"

echo "Backup cron concluído."
