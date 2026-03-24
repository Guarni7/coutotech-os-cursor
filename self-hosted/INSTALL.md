# 🖥️ Coutotech-OS — Guia de Instalação Local (Self-Hosted)

Este guia explica como instalar e rodar o Coutotech-OS em um computador ou servidor local usando Docker.

---

## 📋 Pré-requisitos

| Software | Versão mínima | Download |
|----------|---------------|----------|
| **Docker Desktop** | 24+ | [docker.com](https://www.docker.com/products/docker-desktop) |
| **Docker Compose** | v2+ | Já incluso no Docker Desktop |

> **Windows:** Instale o Docker Desktop e habilite o WSL 2 quando solicitado.
> **Linux:** `sudo apt install docker.io docker-compose-plugin`

---

## 🚀 Instalação (primeira vez)

### 1. Extraia o pacote

Extraia o arquivo `CoutotechOS-Local.zip` em uma pasta de sua preferência.

### 2. Configure o ambiente

```bash
cd CoutotechOS-Local/
cp .env.example .env.local
```

Edite o `.env.local` com um editor de texto e preencha:

| Variável | Descrição |
|----------|-----------|
| `POSTGRES_PASSWORD` | Senha forte para o banco de dados |
| `JWT_SECRET` | Chave secreta para tokens JWT (mín. 32 caracteres) |
| `ANON_KEY` | Chave anônima do Supabase (gerar conforme abaixo) |
| `SERVICE_ROLE_KEY` | Chave admin do Supabase (gerar conforme abaixo) |
| `ADMIN_EMAIL` | E-mail do primeiro administrador |
| `ADMIN_PASSWORD` | Senha do primeiro administrador |

#### Como gerar as chaves JWT:

Acesse [supabase.com/docs/guides/self-hosting/docker#api-keys](https://supabase.com/docs/guides/self-hosting/docker#api-keys) e siga as instruções para gerar `ANON_KEY`, `SERVICE_ROLE_KEY` e `JWT_SECRET`.

### 3. Inicie o sistema

**Windows:**
```
start.bat
```

**Linux/Mac:**
```bash
chmod +x *.sh
./start.sh
```

Na primeira execução, o sistema irá:
- Baixar e iniciar todos os containers Docker
- Criar o banco de dados automaticamente
- Criar o usuário administrador inicial (usando `ADMIN_EMAIL` / `ADMIN_PASSWORD`)

### 4. Ative a licença

Ao acessar o sistema pela primeira vez, será exibida a tela de **Ativação de Licença**.
Insira a chave no formato `CTOS-XXXX-XXXX-XXXX` fornecida pela Coutotech.

### 5. Acesse o sistema

| Serviço | URL |
|---------|-----|
| **Frontend** | [http://localhost:3000](http://localhost:3000) |
| **API** | [http://localhost:8000](http://localhost:8000) |
| **Banco de dados** | `localhost:5432` (PostgreSQL) |

> As portas podem ser alteradas no `.env.local` via `FRONTEND_PORT` e `KONG_HTTP_PORT`.

---

## 🛑 Como parar

**Windows:**
```
stop.bat
```

**Linux/Mac:**
```bash
./stop.sh
```

Seus dados são preservados nos volumes Docker mesmo após parar.

---

## 🔄 Como atualizar

Veja [UPDATE.md](UPDATE.md) para instruções completas.

Resumo rápido:
```bash
./update.sh    # Linux/Mac
update.bat     # Windows
```

O script faz backup automático antes de atualizar.

---

## 💾 Backup

Veja [BACKUP.md](BACKUP.md) para instruções completas.

### Backup manual rápido

```bash
./backup.sh          # Linux/Mac (banco)
./backup.sh --full   # Linux/Mac (banco + storage)
backup.bat           # Windows
```

Os backups são salvos em `backups/` com nome `db_backup_YYYYMMDD_HHMMSS.sql.gz`.

### Backup automático (agendado)

```bash
docker compose -f docker-compose.yml -f docker-compose.backup.yml --env-file .env.local up -d
```

Configurável via `BACKUP_SCHEDULE` e `BACKUP_RETENTION_DAYS` no `.env.local`.

---

## 🔧 Personalização de portas

No `.env.local`, altere:

```
FRONTEND_PORT=3000    # Porta do frontend (padrão: 3000)
KONG_HTTP_PORT=8000   # Porta da API (padrão: 8000)
```

Após alterar, reinicie: `./stop.sh && ./start.sh`

---

## 🏗️ Estrutura de arquivos

```
CoutotechOS-Local/
├── docker-compose.yml          # Orquestração dos containers
├── docker-compose.backup.yml   # Backup automático Docker
├── .env.example                # Modelo de configuração
├── Dockerfile.frontend         # Build do frontend
├── nginx.conf                  # Servidor web
├── start.bat / start.sh        # Iniciar sistema
├── stop.bat / stop.sh          # Parar sistema
├── update.bat / update.sh      # Atualizar sistema
├── backup.bat / backup.sh      # Backup manual
├── restore.bat / restore.sh    # Restaurar backup
├── setup-admin.bat / .sh       # Criar admin inicial
├── backup-cron.sh              # Backup via cron
├── app/                        # Código-fonte do frontend
├── volumes/kong/kong.yml       # Config do API Gateway
├── backups/                    # Backups do banco
├── logs/                       # Logs do sistema
├── storage/                    # Arquivos de storage
├── scripts/                    # Scripts auxiliares
├── INSTALL.md                  # Este arquivo
├── BACKUP.md                   # Guia de backup
├── UPDATE.md                   # Guia de atualização
├── LICENSE.md                  # Termos de licença
└── README.md                   # Visão geral
```

---

## 🔧 Solução de problemas

### "Porta já em uso"
Altere as portas no `.env.local`:
```
KONG_HTTP_PORT=8001
FRONTEND_PORT=3001
```

### "Erro de conexão com banco"
Verifique se o container do banco subiu:
```bash
docker compose --env-file .env.local logs db
```

### "Frontend não carrega"
Verifique se as variáveis `VITE_*` estão corretas no `.env.local` e rebuilde:
```bash
docker compose --env-file .env.local up -d --build frontend
```

### "Tela de licença aparece mas chave não valida"
Verifique se `VITE_LICENSE_SERVER_URL` está correto no `.env.local` e se há conexão com a internet.

### Ver logs de todos os serviços
```bash
docker compose --env-file .env.local logs -f
```

---

## ⚠️ Notas importantes

1. **Segurança:** Altere TODAS as senhas/chaves padrão antes de usar em produção.
2. **HTTPS:** Para acesso externo, configure um proxy reverso (Nginx/Caddy) com SSL.
3. **E-mail:** Configure as variáveis SMTP no `.env.local` para envio de e-mails.
4. **Licença:** O sistema requer uma chave de licença válida (`CTOS-XXXX-XXXX-XXXX`).
5. **Atualizações:** Sempre faça backup antes de atualizar.
6. **Suporte:** Email: suporte@coutotech.com.br
