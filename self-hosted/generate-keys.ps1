# ============================================================
# Coutotech-OS - Gerador Automatico de Chaves Supabase
# ============================================================
# Uso: powershell -ExecutionPolicy Bypass -File generate-keys.ps1 [-EnvFile .env.local]
# ============================================================

param(
    [string]$EnvFile = ".env.local"
)

$ErrorActionPreference = "Stop"

# ── Helpers ──────────────────────────────────────────────────

function Generate-AlphanumericSecret {
    param([int]$Length = 64)
    # ONLY alphanumeric chars - safe for batch, YAML, JSON, env files
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $bytes = New-Object byte[] $Length
    $rng.GetBytes($bytes)
    return -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
}

function Base64Url-Encode {
    param([byte[]]$Data)
    $b64 = [Convert]::ToBase64String($Data)
    return $b64.Replace('+', '-').Replace('/', '_').TrimEnd('=')
}

function Create-JwtToken {
    param(
        [string]$Secret,
        [string]$Role,
        [string]$Issuer = "supabase",
        [long]$Exp = 1924992000
    )
    $header = '{"alg":"HS256","typ":"JWT"}'
    $iat = [long]([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
    $payload = '{"role":"' + $Role + '","iss":"' + $Issuer + '","iat":' + $iat + ',"exp":' + $Exp + '}'
    $headerB64  = Base64Url-Encode ([System.Text.Encoding]::UTF8.GetBytes($header))
    $payloadB64 = Base64Url-Encode ([System.Text.Encoding]::UTF8.GetBytes($payload))
    $signingInput = "$headerB64.$payloadB64"
    $hmac = New-Object System.Security.Cryptography.HMACSHA256
    $hmac.Key = [System.Text.Encoding]::UTF8.GetBytes($Secret)
    $sigBytes = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($signingInput))
    $signatureB64 = Base64Url-Encode $sigBytes
    return "$headerB64.$payloadB64.$signatureB64"
}

function Is-Placeholder {
    param([string]$Value)
    if ([string]::IsNullOrWhiteSpace($Value)) { return $true }
    if ($Value -match 'GERAR_AUTOMATICAMENTE') { return $true }
    if ($Value -match '^\.\.\.' ) { return $true }
    if ($Value -match 'sua-') { return $true }
    if ($Value.Length -lt 20) { return $true }
    return $false
}

# ── Main ─────────────────────────────────────────────────────

Write-Host ""
Write-Host "  Coutotech-OS - Gerador de Chaves" -ForegroundColor Cyan
Write-Host ""

$EnvFile = [System.IO.Path]::GetFullPath($EnvFile)
Write-Host "  Arquivo: $EnvFile" -ForegroundColor DarkGray

if (-not (Test-Path $EnvFile)) {
    Write-Host "  [ERRO] Arquivo nao encontrado: $EnvFile" -ForegroundColor Red
    exit 1
}

$rawContent = [System.IO.File]::ReadAllText($EnvFile, [System.Text.Encoding]::UTF8)
$lines = $rawContent -split "`r?`n"
Write-Host "  Linhas lidas: $($lines.Count)" -ForegroundColor DarkGray

$envMap = @{}
foreach ($line in $lines) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
        $envMap[$Matches[1]] = $Matches[2].Trim()
    }
}

$changed = $false

# 1. POSTGRES_PASSWORD (alphanumeric only, safe for all contexts)
$val = $envMap["POSTGRES_PASSWORD"]
if (Is-Placeholder $val) {
    $envMap["POSTGRES_PASSWORD"] = Generate-AlphanumericSecret 32
    Write-Host "  [OK] POSTGRES_PASSWORD gerado (32 chars alfanumerico)" -ForegroundColor Green
    $changed = $true
} else {
    Write-Host "  [OK] POSTGRES_PASSWORD ja configurado" -ForegroundColor DarkGray
}

# 2. JWT_SECRET (alphanumeric only)
$val = $envMap["JWT_SECRET"]
if (Is-Placeholder $val) {
    $envMap["JWT_SECRET"] = Generate-AlphanumericSecret 64
    Write-Host "  [OK] JWT_SECRET gerado (64 chars alfanumerico)" -ForegroundColor Green
    $changed = $true
} else {
    Write-Host "  [OK] JWT_SECRET ja configurado" -ForegroundColor DarkGray
}

$jwtSecret = $envMap["JWT_SECRET"]

# 3. ANON_KEY
$val = $envMap["ANON_KEY"]
if (Is-Placeholder $val) {
    $envMap["ANON_KEY"] = Create-JwtToken -Secret $jwtSecret -Role "anon"
    Write-Host "  [OK] ANON_KEY gerado (JWT HS256)" -ForegroundColor Green
    $changed = $true
} else {
    Write-Host "  [OK] ANON_KEY ja configurado" -ForegroundColor DarkGray
}

# 4. SERVICE_ROLE_KEY
$val = $envMap["SERVICE_ROLE_KEY"]
if (Is-Placeholder $val) {
    $envMap["SERVICE_ROLE_KEY"] = Create-JwtToken -Secret $jwtSecret -Role "service_role"
    Write-Host "  [OK] SERVICE_ROLE_KEY gerado (JWT HS256)" -ForegroundColor Green
    $changed = $true
} else {
    Write-Host "  [OK] SERVICE_ROLE_KEY ja configurado" -ForegroundColor DarkGray
}

# 5. Derived keys
$envMap["VITE_SUPABASE_PUBLISHABLE_KEY"] = $envMap["ANON_KEY"]

# 6. Save file
if ($changed) {
    $newLines = New-Object System.Collections.Generic.List[string]
    foreach ($line in $lines) {
        $matched = $false
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=') {
            $key = $Matches[1]
            if ($envMap.ContainsKey($key)) {
                $newLines.Add("$key=$($envMap[$key])")
                $matched = $true
            }
        }
        if (-not $matched) {
            $newLines.Add($line)
        }
    }
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllLines($EnvFile, $newLines.ToArray(), $utf8NoBom)
    Write-Host "  [OK] Arquivo salvo com sucesso (UTF-8 sem BOM)" -ForegroundColor Green
} else {
    Write-Host "  [OK] Nenhuma alteracao necessaria" -ForegroundColor Green
}

# 7. VALIDATION
Write-Host ""
Write-Host "  Validacao final..." -ForegroundColor Yellow
$finalContent = [System.IO.File]::ReadAllText($EnvFile, [System.Text.Encoding]::UTF8)
$hasError = $false
foreach ($key in @("POSTGRES_PASSWORD", "JWT_SECRET", "ANON_KEY", "SERVICE_ROLE_KEY")) {
    if ($finalContent -match "(?m)^\s*${key}\s*=\s*GERAR_AUTOMATICAMENTE") {
        Write-Host "  [ERRO] $key ainda contem placeholder!" -ForegroundColor Red
        $hasError = $true
    } else {
        Write-Host "  [OK] $key" -ForegroundColor Green
    }
}

if ($hasError) {
    Write-Host "  [ERRO CRITICO] Falha ao gerar chaves!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "  Todas as chaves validadas!" -ForegroundColor Green
Write-Host ""
exit 0
