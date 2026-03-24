# Coutotech-OS — Sistema de Licenciamento v2

## Arquitetura

O sistema suporta **ativação online** (com internet) e **ativação offline** (sem internet).

### Componentes

| Componente | Localização | Função |
|---|---|---|
| **license-service** | `self-hosted/license-service/` | Microserviço Node.js no Docker. Gera Machine ID, valida assinaturas, persiste `license.json` |
| **Frontend** | `src/hooks/useLicense.ts` + `src/pages/LicenseActivation.tsx` | Tela de ativação com abas Online/Offline |
| **CLI Tools** | `self-hosted/tools/` | Scripts para gerar par de chaves e licenças assinadas |
| **Edge Functions** | `supabase/functions/validar-licenca/` | Validação online no servidor cloud |
| **Edge Functions** | `supabase/functions/gerar-licenca-offline/` | Geração de licença offline pelo painel admin |

---

## Fluxo de Ativação Online

```
Cliente informa chave → Frontend → license-service → Cloud (validar-licenca)
                                                    ↓
                                              Salva license.json no volume Docker
                                              Cache em localStorage
                                                    ↓
                                              Sistema liberado (funciona offline)
```

## Fluxo de Ativação Offline

```
1. Cliente vê o Machine ID na tela de ativação (ex: HWID-A1B2-C3D4-E5F6-7890)
2. Cliente envia o Machine ID para o administrador
3. Admin gera licença assinada:
   - Via CLI: node generate-license.mjs --machine HWID-... --chave CTOS-... ...
   - Via Edge Function: POST /gerar-licenca-offline (com private key)
4. Admin envia o arquivo .dat (base64) para o cliente
5. Cliente cola na aba "Offline" e clica "Ativar"
6. license-service valida assinatura RSA + binding de máquina
7. Salva license.json → sistema liberado
```

---

## Setup Inicial (Uma vez)

### 1. Gerar par de chaves

```bash
cd self-hosted/tools
node generate-keys.mjs --output ./keys
```

Isso gera:
- `keys/private-key.pem` → **GUARDE EM SEGURANÇA** (só você usa)
- `keys/public-key.pem` → Copiada automaticamente para `license-service/public-key.pem`

### 2. Verificar public key no license-service

```bash
cat self-hosted/license-service/public-key.pem
# Deve conter uma chave RSA válida, não o placeholder
```

---

## Gerar Licença Offline (CLI)

```bash
cd self-hosted/tools

node generate-license.mjs \
  --key ./keys/private-key.pem \
  --chave CTOS-ABCD-1234-5678 \
  --cliente "Empresa do Cliente" \
  --tipo vitalicia \
  --machine HWID-A1B2-C3D4-E5F6-7890 \
  --usuarios 10 \
  --plano pro \
  --manutencao 365
```

### Tipos de licença

| Tipo | Duração |
|---|---|
| `teste` | 7 dias |
| `mensal` | 30 dias |
| `trimestral` | 90 dias |
| `semestral` | 180 dias |
| `anual` | 365 dias |
| `vitalicia` | Sem expiração |
| `personalizada` | Custom (use `--validade N`) |

---

## Machine ID

O Machine ID é gerado pelo `license-service` a partir de:
- Hostname do container
- MAC address da interface de rede
- Modelo e quantidade de CPUs
- `/etc/machine-id` (Linux)
- Memória total

Formato: `HWID-XXXX-XXXX-XXXX-XXXX` (hash SHA-256 truncado)

O ID é **estável** enquanto o hardware/container não mudar significativamente.

---

## Segurança

- **Assinatura RSA-2048 + SHA-256**: Licenças são assinadas com chave privada
- **Validação local**: Public key embutida no license-service valida sem internet
- **Binding de hardware**: Licença vinculada ao Machine ID
- **Persistência em volume Docker**: `license.json` sobrevive a reinicializações
- **Cache em localStorage**: Performance no frontend
- **Tampering protection**: Editar o `license.json` invalida a assinatura

---

## Arquivos do Sistema

```
self-hosted/
├── license-service/
│   ├── Dockerfile
│   ├── index.js          # Microserviço de licença
│   ├── package.json
│   └── public-key.pem    # Chave pública (copiar após gerar)
├── tools/
│   ├── generate-keys.mjs    # Gera par de chaves
│   ├── generate-license.mjs # Gera licença assinada
│   └── package.json
├── docker-compose.yml     # Inclui serviço 'license'
└── nginx.conf             # Proxy /api/license/ → license-service

src/
├── hooks/useLicense.ts       # Hook refatorado (online + offline)
├── pages/LicenseActivation.tsx  # Tela com abas Online/Offline
└── components/LicenseGuard.tsx  # Guard (sem alteração na lógica)
```
