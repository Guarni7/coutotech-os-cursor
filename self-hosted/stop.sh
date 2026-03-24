#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "Parando Coutotech-OS..."
cd "$SCRIPT_DIR"
docker compose --env-file .env.local down
echo "Coutotech-OS parado."
