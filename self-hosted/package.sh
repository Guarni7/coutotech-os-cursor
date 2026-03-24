#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# Coutotech-OS — Script de empacotamento para distribuição
# Gera: CoutotechOS-Local.zip
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
OUTPUT_DIR="$PROJECT_ROOT/dist-local"
PACKAGE_NAME="CoutotechOS-Local"
ZIP_FILE="$PROJECT_ROOT/$PACKAGE_NAME.zip"

echo "=================================================="
echo "  Coutotech-OS — Empacotando versão local"
echo "=================================================="

# Clean previous builds
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR/$PACKAGE_NAME"

DEST="$OUTPUT_DIR/$PACKAGE_NAME"

echo "[1/5] Copiando arquivos de infraestrutura..."
cp "$SCRIPT_DIR/docker-compose.yml"   "$DEST/"
cp "$SCRIPT_DIR/.env.example"         "$DEST/"
cp "$SCRIPT_DIR/Dockerfile.frontend"  "$DEST/"
cp "$PROJECT_ROOT/nginx.conf"         "$DEST/"
cp "$SCRIPT_DIR/INSTALL.md"           "$DEST/"
cp "$SCRIPT_DIR/LICENSE.md"           "$DEST/"
cp "$SCRIPT_DIR/README.md"            "$DEST/"
cp "$SCRIPT_DIR/BACKUP.md"            "$DEST/"
cp "$SCRIPT_DIR/UPDATE.md"            "$DEST/"

echo "[2/6] Copiando scripts..."
cp "$SCRIPT_DIR/start.sh"   "$DEST/"
cp "$SCRIPT_DIR/start.bat"  "$DEST/"
cp "$SCRIPT_DIR/stop.sh"    "$DEST/"
cp "$SCRIPT_DIR/stop.bat"   "$DEST/"
cp "$SCRIPT_DIR/backup.sh"  "$DEST/"
cp "$SCRIPT_DIR/backup.bat" "$DEST/"
cp "$SCRIPT_DIR/restore.sh" "$DEST/"
cp "$SCRIPT_DIR/restore.bat" "$DEST/"
cp "$SCRIPT_DIR/update.sh"  "$DEST/"
cp "$SCRIPT_DIR/update.bat" "$DEST/"
cp "$SCRIPT_DIR/setup-admin.sh"  "$DEST/"
cp "$SCRIPT_DIR/setup-admin.bat" "$DEST/"
cp "$SCRIPT_DIR/backup-cron.sh" "$DEST/"
[ -f "$SCRIPT_DIR/generate-keys.ps1" ] && cp "$SCRIPT_DIR/generate-keys.ps1" "$DEST/"
[ -f "$SCRIPT_DIR/reset-local.bat" ]   && cp "$SCRIPT_DIR/reset-local.bat"   "$DEST/"
[ -f "$SCRIPT_DIR/reset-local.sh" ]    && cp "$SCRIPT_DIR/reset-local.sh"    "$DEST/"
[ -f "$SCRIPT_DIR/package.sh" ] && cp "$SCRIPT_DIR/package.sh" "$DEST/"
[ -f "$SCRIPT_DIR/package.bat" ] && cp "$SCRIPT_DIR/package.bat" "$DEST/"
chmod +x "$DEST"/*.sh 2>/dev/null || true

echo "[3/6] Copiando volumes e estrutura..."
mkdir -p "$DEST/volumes/kong"
cp "$SCRIPT_DIR/volumes/kong/kong.yml" "$DEST/volumes/kong/"
cp "$SCRIPT_DIR/volumes/kong/Dockerfile" "$DEST/volumes/kong/"

mkdir -p "$DEST/volumes/db/init"
cp "$SCRIPT_DIR/volumes/db/init/"* "$DEST/volumes/db/init/" 2>/dev/null || true

mkdir -p "$DEST/backups"
touch "$DEST/backups/.gitkeep"

mkdir -p "$DEST/logs"
touch "$DEST/logs/.gitkeep"

mkdir -p "$DEST/storage"
touch "$DEST/storage/.gitkeep"

mkdir -p "$DEST/scripts"
if [ -f "$SCRIPT_DIR/scripts/backup-docker.sh" ]; then
  cp "$SCRIPT_DIR/scripts/backup-docker.sh" "$DEST/scripts/"
fi

# Docker backup compose (optional)
if [ -f "$SCRIPT_DIR/docker-compose.backup.yml" ]; then
  cp "$SCRIPT_DIR/docker-compose.backup.yml" "$DEST/"
fi

echo "[4/6] Copiando código-fonte do frontend..."
# Copy the entire project source (needed for Dockerfile.frontend build)
mkdir -p "$DEST/app"
# Copy essential project files
for f in package.json tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts tailwind.config.ts postcss.config.js components.json index.html eslint.config.js; do
  [ -f "$PROJECT_ROOT/$f" ] && cp "$PROJECT_ROOT/$f" "$DEST/app/"
done
# Copy source directories
for d in src public; do
  [ -d "$PROJECT_ROOT/$d" ] && cp -r "$PROJECT_ROOT/$d" "$DEST/app/"
done

# Update Dockerfile context to use app/ subdirectory
sed -i.bak 's|context: \.\.|context: ./app|g' "$DEST/docker-compose.yml" 2>/dev/null || \
  sed -i '' 's|context: \.\.|context: ./app|g' "$DEST/docker-compose.yml"
sed -i.bak 's|dockerfile: self-hosted/Dockerfile.frontend|dockerfile: ../Dockerfile.frontend|g' "$DEST/docker-compose.yml" 2>/dev/null || \
  sed -i '' 's|dockerfile: self-hosted/Dockerfile.frontend|dockerfile: ../Dockerfile.frontend|g' "$DEST/docker-compose.yml"
# Update nginx.conf path in Dockerfile to use file inside build context (app/)
sed -i.bak 's|COPY self-hosted/nginx.conf|COPY nginx.conf|g' "$DEST/Dockerfile.frontend" 2>/dev/null || \
  sed -i '' 's|COPY self-hosted/nginx.conf|COPY nginx.conf|g' "$DEST/Dockerfile.frontend"
# Clean .bak files from sed
find "$DEST" -name "*.bak" -delete 2>/dev/null || true

# Copy bun.lock if exists
for f in bun.lock bun.lockb package-lock.json; do
  [ -f "$PROJECT_ROOT/$f" ] && cp "$PROJECT_ROOT/$f" "$DEST/app/"
done

# Copy nginx.conf into app/ so it's inside the Docker build context
cp "$PROJECT_ROOT/nginx.conf" "$DEST/app/"

echo "[5/6] Copiando nginx.conf do self-hosted..."
[ -f "$SCRIPT_DIR/nginx.conf" ] && cp "$SCRIPT_DIR/nginx.conf" "$DEST/"

echo "[6/6] Gerando CoutotechOS-Local.zip..."
cd "$OUTPUT_DIR"
rm -f "$ZIP_FILE"
zip -r "$ZIP_FILE" "$PACKAGE_NAME/" -x "*/node_modules/*" "*/.git/*"

# Cleanup
rm -rf "$OUTPUT_DIR"

SIZE=$(du -h "$ZIP_FILE" | cut -f1)
echo ""
echo "=================================================="
echo "  ✅ Pacote gerado com sucesso!"
echo ""
echo "  Arquivo: $ZIP_FILE"
echo "  Tamanho: $SIZE"
echo ""
echo "  Para distribuir:"
echo "  1. Envie o arquivo CoutotechOS-Local.zip ao cliente"
echo "  2. O cliente extrai, configura .env.local e executa start.bat/start.sh"
echo "=================================================="
