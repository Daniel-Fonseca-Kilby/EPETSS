#!/usr/bin/env bash
# Instala dependencias y compila el front. Lo usan setup.sh y update.sh.
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$APP_DIR/server"
npm ci --omit=dev --no-audit --no-fund

cd "$APP_DIR/client"
npm ci --no-audit --no-fund

# Guardar los archivos de la versión anterior: quien tenga la página abierta
# todavía los pide (PDF, QR) y no deben desaparecer al publicar.
OLD_ASSETS="$(mktemp -d)"
[ -d dist/assets ] && cp -a dist/assets/. "$OLD_ASSETS"/
npm run build
cp -an "$OLD_ASSETS"/. dist/assets/ 2>/dev/null || true
rm -rf "$OLD_ASSETS"
# Borrar los que tengan más de 30 días, para que la carpeta no crezca sin límite
find dist/assets -type f -mtime +30 -delete
