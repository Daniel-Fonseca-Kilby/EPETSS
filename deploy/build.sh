#!/usr/bin/env bash
# Instala dependencias y compila el front. Lo usan setup.sh y update.sh.
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$APP_DIR/server"
npm ci --omit=dev --no-audit --no-fund

cd "$APP_DIR/client"
npm ci --no-audit --no-fund
npm run build
