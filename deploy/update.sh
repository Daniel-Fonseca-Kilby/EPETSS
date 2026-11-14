#!/usr/bin/env bash
# Baja los últimos cambios de GitHub y reinicia la app.
# Uso (desde la carpeta del repo):   sudo bash deploy/update.sh
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$APP_DIR"
git pull --ff-only
bash deploy/build.sh
systemctl restart epets
sleep 3
systemctl is-active --quiet epets && echo "Actualizado y corriendo." || journalctl -u epets -n 20 --no-pager
