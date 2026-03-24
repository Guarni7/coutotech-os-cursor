# 🔄 Coutotech-OS — Guia de Atualização

---

## Atualização Automática (Recomendado)

### Linux/Mac
```bash
./update.sh
```

### Windows
```
update.bat
```

O script faz automaticamente:
1. ✅ Backup do banco antes de atualizar
2. ✅ Para os containers
3. ✅ Reconstrói o frontend com o novo código
4. ✅ Reinicia tudo

---

## Atualização Manual

### 1. Faça backup
```bash
./backup.sh
```

### 2. Pare o sistema
```bash
./stop.sh
```

### 3. Substitua os arquivos
Copie os novos arquivos da atualização para a pasta, **mantendo** o `.env.local`.

### 4. Aplique migrations SQL (se houver)
```bash
docker exec -i coutotech-db psql -U postgres < nova_migration.sql
```

### 5. Reconstrua e inicie
```bash
docker compose --env-file .env.local build --no-cache frontend
docker compose --env-file .env.local up -d
```

---

## Verificar a Versão

Após atualizar, acesse `http://localhost:3000` e verifique se tudo está funcionando.

Logs para diagnóstico:
```bash
docker compose --env-file .env.local logs -f frontend
```

---

## Rollback (Desfazer Atualização)

Se algo der errado:

1. Pare o sistema: `./stop.sh`
2. Restaure o backup: `./restore.sh backups/db_backup_XXXXX.sql.gz`
3. Restaure os arquivos anteriores da pasta `app/`
4. Reinicie: `./start.sh`

---

## ⚠️ Importante

- **Sempre faça backup antes de atualizar**
- Mantenha o `.env.local` — ele contém suas configurações
- Não altere o `docker-compose.yml` manualmente (será sobrescrito)
- Verifique se há novas variáveis no `.env.example` após atualização
