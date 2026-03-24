# 📖 Coutotech-OS — Versão Local (Self-Hosted)

Sistema de gestão para assistências técnicas, rodando 100% local via Docker.

---

## 🚀 Início Rápido

```bash
# 1. Configure o ambiente
cp .env.example .env.local
# Edite .env.local com suas chaves (veja INSTALL.md)

# 2. Inicie
./start.sh        # Linux/Mac
start.bat          # Windows

# 3. Acesse
http://localhost:3000
```

## 📁 Estrutura

```
CoutotechOS-Local/
├── docker-compose.yml          # Orquestração dos containers
├── .env.example                # Modelo de configuração
├── Dockerfile.frontend         # Build do frontend
├── nginx.conf                  # Servidor web
├── start.bat / start.sh        # Iniciar sistema
├── stop.bat / stop.sh          # Parar sistema
├── update.bat / update.sh      # Atualizar sistema
├── backup.bat / backup.sh      # Backup manual
├── restore.bat / restore.sh    # Restaurar backup
├── backup-cron.sh              # Backup via cron
├── package.bat / package.sh    # Gerar pacote .zip
├── docker-compose.backup.yml   # Backup automático Docker
├── app/                        # Código-fonte do frontend
├── volumes/kong/kong.yml       # Config do API Gateway
├── backups/                    # Backups do banco
├── logs/                       # Logs do sistema
├── storage/                    # Arquivos de storage
├── scripts/                    # Scripts auxiliares
├── INSTALL.md                  # Guia de instalação
├── BACKUP.md                   # Guia de backup
├── UPDATE.md                   # Guia de atualização
├── LICENSE.md                  # Termos de licença
└── README.md                   # Este arquivo
```

## 📋 Documentação

| Documento | Conteúdo |
|-----------|----------|
| [INSTALL.md](INSTALL.md) | Instalação completa passo-a-passo |
| [BACKUP.md](BACKUP.md) | Backup e restauração do banco |
| [UPDATE.md](UPDATE.md) | Como atualizar o sistema |
| [LICENSE.md](LICENSE.md) | Termos de uso da licença |

## ⚡ Comandos Rápidos

| Ação | Linux/Mac | Windows |
|------|-----------|---------|
| Iniciar | `./start.sh` | `start.bat` |
| Parar | `./stop.sh` | `stop.bat` |
| Atualizar | `./update.sh` | `update.bat` |
| Backup | `./backup.sh` | `backup.bat` |
| Restaurar | `./restore.sh backup.sql.gz` | `restore.bat backup.sql.zip` |
| Ver logs | `docker compose logs -f` | `docker compose logs -f` |

## 🔑 Licença

Este software requer uma **chave de licença válida** (CTOS-XXXX-XXXX-XXXX) para funcionamento. Na primeira execução, o sistema solicitará a ativação.

## 🛠️ Requisitos

- **Docker Desktop** 24+ ([download](https://docker.com/products/docker-desktop))
- **4 GB RAM** mínimo
- **10 GB** de espaço em disco

## 📞 Suporte

- Email: suporte@coutotech.com.br
- Documentação: veja os arquivos .md inclusos

---

**© 2026 Coutotech. Todos os direitos reservados.**
