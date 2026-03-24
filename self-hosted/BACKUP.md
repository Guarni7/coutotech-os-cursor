# 💾 Coutotech-OS — Guia de Backup e Restauração

---

## Backup Manual

### Linux/Mac
```bash
./backup.sh              # Apenas banco de dados
./backup.sh --full       # Banco + arquivos do storage
```

### Windows
```
backup.bat
```

Os backups são salvos em `backups/` com nome `db_backup_YYYYMMDD_HHMMSS.sql.gz`.

---

## Backup Automático

### Opção 1: Via Docker (recomendado)

```bash
docker compose -f docker-compose.yml -f docker-compose.backup.yml --env-file .env.local up -d
```

Configurações no `.env.local`:
```
BACKUP_SCHEDULE=0 2 * * *       # Horário (padrão: 2h da manhã)
BACKUP_RETENTION_DAYS=30        # Dias de retenção
```

### Opção 2: Via Cron (Linux/Mac)

```bash
crontab -e
# Adicione:
0 2 * * * /caminho/para/backup-cron.sh
```

---

## Restaurar Backup

⚠️ **ATENÇÃO:** A restauração substitui TODOS os dados atuais!

### Linux/Mac
```bash
./restore.sh backups/db_backup_20260315_020000.sql.gz
```

### Windows
```
restore.bat backups\db_backup_20260315_020000.sql.zip
```

---

## Backup Completo (Banco + Storage)

```bash
./backup.sh --full
```

Gera dois arquivos:
- `db_backup_*.sql.gz` — banco de dados
- `storage_backup_*.tar.gz` — arquivos do storage

---

## Recomendações

1. **Sempre faça backup antes de atualizar** (o script update.sh já faz automaticamente)
2. **Teste a restauração** periodicamente em ambiente separado
3. **Copie backups para outro local** (HD externo, nuvem) para segurança extra
4. **Monitore o espaço em disco** — backups diários consomem espaço

---

## Estrutura dos Backups

```
backups/
├── db_backup_20260301_020000.sql.gz
├── db_backup_20260302_020000.sql.gz
├── storage_backup_20260301_020000.tar.gz
└── backup.log
```
