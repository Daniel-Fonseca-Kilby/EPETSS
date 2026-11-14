#!/usr/bin/env bash
# Instala E-Pets en un servidor Ubuntu limpio o reutilizado.
# Uso (desde la carpeta del repo):   sudo bash deploy/setup.sh TU_DOMINIO
# Ejemplo:                           sudo bash deploy/setup.sh e-pets.duckdns.org
#
# Qué hace: instala Node 22 y Caddy, compila el front, crea el .env de producción,
# registra la app como servicio (systemd) y pone HTTPS automático con Caddy.
# Se puede correr varias veces sin romper nada.
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo "Uso: sudo bash deploy/setup.sh TU_DOMINIO   (ej. e-pets.duckdns.org)"
  exit 1
fi
if [ "$EUID" -ne 0 ]; then
  echo "Corre el script con sudo."
  exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER=epets
ENV_FILE="$APP_DIR/server/.env"
step() { printf '\n\033[1;32m==> %s\033[0m\n' "$1"; }

step "Revisando que los puertos 80 y 443 estén libres"
BUSY="$(ss -ltnpH '( sport = :80 or sport = :443 )' | grep -v caddy || true)"
if [ -n "$BUSY" ]; then
  echo "$BUSY"
  echo
  echo "Otro programa ya usa el puerto 80 o 443 (arriba dice cuál)."
  echo "No sigo para no romper lo que tengas. Mándale esta salida a quien te ayuda con el despliegue."
  exit 1
fi

step "Revisando que $DOMAIN apunte a este servidor"
MY_IP="$(curl -4 -fsS --max-time 10 https://api.ipify.org || true)"
DNS_IP="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
echo "IP de este servidor: ${MY_IP:-desconocida} · $DOMAIN apunta a: ${DNS_IP:-nada}"
if [ -n "$MY_IP" ] && [ "$MY_IP" != "$DNS_IP" ]; then
  echo "AVISO: el dominio todavía no apunta a este servidor. Caddy no podrá sacar el certificado HTTPS"
  echo "hasta que lo haga. Corrígelo en DuckDNS y vuelve a correr este script."
  read -rp "¿Seguir de todos modos? [s/N] " ans
  [[ "$ans" =~ ^[sS]$ ]] || exit 1
fi

step "Instalando paquetes base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git ca-certificates gnupg openssl debian-keyring debian-archive-keyring apt-transport-https >/dev/null

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  step "Instalando Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
echo "Node $(node -v)"

if ! command -v caddy >/dev/null; then
  step "Instalando Caddy"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq
  apt-get install -y -qq caddy >/dev/null
fi

step "Usuario del sistema para la app"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$APP_USER"

step "Archivo de configuración (server/.env)"
if [ -f "$ENV_FILE" ]; then
  echo "Ya existe, lo dejo como está."
else
  echo "Pega la cadena de conexión de MongoDB Atlas (la misma de tu server/.env local)."
  echo "No se mostrará en pantalla mientras la pegas."
  read -rsp "MONGODB_URI: " MONGO_URI
  echo
  [ -n "$MONGO_URI" ] || { echo "La cadena está vacía."; exit 1; }
  umask 077
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=4000
MONGODB_URI=$MONGO_URI
JWT_SECRET=$(openssl rand -hex 32)
EOF
  echo "Creado con un JWT_SECRET aleatorio."
fi
chown "$APP_USER" "$ENV_FILE"
chmod 600 "$ENV_FILE"

step "Instalando dependencias y compilando el front"
bash "$APP_DIR/deploy/build.sh"

step "Servicio systemd (arranca solo y se reinicia si se cae)"
cat > /etc/systemd/system/epets.service <<EOF
[Unit]
Description=E-Pets
After=network-online.target
Wants=network-online.target

[Service]
User=$APP_USER
WorkingDirectory=$APP_DIR/server
EnvironmentFile=$ENV_FILE
ExecStart=$(command -v node) src/index.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --quiet epets
systemctl restart epets

sleep 4
if ! systemctl is-active --quiet epets; then
  echo "La app no arrancó. Últimas líneas del registro:"
  journalctl -u epets -n 20 --no-pager
  echo
  echo "Si dice que no se pudo conectar a MongoDB: en Atlas > Network Access agrega la IP ${MY_IP:-de este servidor}."
  exit 1
fi
curl -fsS http://127.0.0.1:4000/api/health >/dev/null && echo "La app responde en el puerto 4000."

step "Caddy (HTTPS automático para $DOMAIN)"
CADDYFILE=/etc/caddy/Caddyfile
BLOCK="# E-Pets
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:4000
}"
if grep -q "^$DOMAIN {" "$CADDYFILE" 2>/dev/null; then
  echo "El Caddyfile ya tiene $DOMAIN."
elif [ ! -s "$CADDYFILE" ] || grep -q '/usr/share/caddy' "$CADDYFILE"; then
  [ -f "$CADDYFILE" ] && cp "$CADDYFILE" "$CADDYFILE.bak"
  printf '%s\n' "$BLOCK" > "$CADDYFILE"
else
  cp "$CADDYFILE" "$CADDYFILE.bak"
  printf '\n%s\n' "$BLOCK" >> "$CADDYFILE"
fi
caddy validate --config "$CADDYFILE" --adapter caddyfile >/dev/null
systemctl enable --quiet caddy
systemctl reload caddy || systemctl restart caddy

step "Listo"
echo "Abre https://$DOMAIN (el certificado puede tardar ~1 minuto la primera vez)."
echo "Ver registros:   sudo journalctl -u epets -f"
echo "Actualizar:      sudo bash deploy/update.sh"
