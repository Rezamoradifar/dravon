#!/usr/bin/env bash
# Install WGDashboard for an existing host wg0, behind a dedicated HTTPS listener.
set -euo pipefail
umask 077

die() { echo "ERROR: $*" >&2; exit 1; }
[[ $EUID == 0 && $# == 1 ]] || die "Run as root: bash install-web-dashboard.sh PUBLIC_IPV4"
ip_addr=$(python3 -c 'from ipaddress import IPv4Address; import sys; print(IPv4Address(sys.argv[1]))' "$1")
[[ -s /etc/wireguard/wg0.conf ]] || die "Missing /etc/wireguard/wg0.conf"
server_key=$(wg show wg0 public-key)
[[ -n "$server_key" && "$server_key" != "(none)" ]] || die "wg0 must be running"
docker info >/dev/null
exec 9>/run/lock/dravon-wgdashboard.lock
flock -n 9 || die "Another dashboard installation is running"

image=ghcr.io/wgdashboard/wgdashboard:v4.3.4@sha256:8c5b550db4fda04eff06e96af801499be485c73e0912fcf0c1031babca0f7e7b
revision=0018a9b1e280f8a09a63d63d32866a56047d6570
name=dravon-wgdashboard
state=/var/lib/dravon-wgdashboard
data=$state/data
nginx_site=/etc/nginx/conf.d/dravon-wgdashboard.conf
cert=/etc/letsencrypt/live/marzban-ip
label=org.dravon.wgdashboard
backend=http://127.0.0.1:10086
managed='# Managed by install-web-dashboard.sh'
if [[ -e "$nginx_site" ]]; then
    [[ $(head -n 1 "$nginx_site") == "$managed" ]] || die "An unrelated Nginx file uses $nginx_site"
elif [[ -n $(ss -H -ltn 'sport = :8443') ]]; then
    die "TCP 8443 is already in use"
fi
existing=$(docker container ls -a --filter "name=^/${name}$" --format '{{.Names}}')
if [[ -n "$existing" ]]; then
    [[ $(docker inspect -f '{{index .Config.Labels "org.dravon.wgdashboard"}}' "$name") == 1 ]] || die "Unmanaged container with the same name"
elif [[ -n $(ss -H -ltn 'sport = :10086') ]]; then
    die "TCP 10086 is already in use"
fi

install -d -m 700 "$state" "$data"
[[ -s "$state/wg0.before-dashboard" ]] || install -m 600 /etc/wireguard/wg0.conf "$state/wg0.before-dashboard"
docker pull "$image"
[[ $(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image") == "$revision" ]] || die "Unexpected WGDashboard image revision"
image_id=$(docker image inspect -f '{{.Id}}' "$image")

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y nginx ca-certificates curl openssl python3-bcrypt
systemctl enable --now nginx
ufw_active() { command -v ufw >/dev/null && LC_ALL=C ufw status | grep -q '^Status: active'; }
if [[ ! -s "$cert/fullchain.pem" || ! -s "$cert/privkey.pem" ]] ||
   ! openssl x509 -in "$cert/fullchain.pem" -noout -checkend 3600 >/dev/null; then
    if ! command -v snap >/dev/null; then apt-get install -y snapd; fi
    if [[ ! -x /snap/bin/certbot ]]; then snap install --classic certbot; fi
    if ufw_active; then ufw allow 80/tcp; fi
    /snap/bin/certbot certonly --webroot -w /var/www/html --cert-name marzban-ip \
        --ip-address "$ip_addr" --preferred-profile shortlived --non-interactive \
        --agree-tos --register-unsafely-without-email --deploy-hook "systemctl reload nginx"
fi
openssl verify -verify_ip "$ip_addr" -untrusted "$cert/chain.pem" "$cert/cert.pem" >/dev/null

if [[ ! -s "$data/wg-dashboard.ini" ]]; then
    [[ -s "$state/initial-password" ]] || openssl rand -hex 18 > "$state/initial-password"
    /usr/bin/python3 - "$state" "$ip_addr" <<'PY'
import os
import sys
from pathlib import Path
import bcrypt

root = Path(sys.argv[1])
password = (root / "initial-password").read_bytes().strip()
digest = bcrypt.hashpw(password, bcrypt.gensalt()).decode()
config = f"""[Account]
username = wgadmin
password = {digest}
[Server]
app_ip = 127.0.0.1
app_port = 10086
auth_req = true
[Peers]
remote_endpoint = {sys.argv[2]}
peer_endpoint_allowed_ip = 0.0.0.0/0
[Other]
welcome_session = false
"""
temporary = root / "data/wg-dashboard.ini.new"
temporary.write_text(config)
os.replace(temporary, root / "data/wg-dashboard.ini")
PY
fi

if [[ -z "$existing" ]]; then
    docker run -d --name "$name" --label "$label=1" --restart unless-stopped \
        --network host --cap-add NET_ADMIN -e dynamic_config=false \
        -v /etc/wireguard:/etc/wireguard -v "$data:/data" "$image_id" >/dev/null
else
    docker start "$name" >/dev/null
fi

curl -fsS --noproxy '*' --retry 30 --retry-connrefused --retry-delay 2 \
    --max-time 8 "$backend/" -o /dev/null
protected_status=$(curl -sS --noproxy '*' -o /dev/null -w '%{http_code}' "$backend/api/getWireguardConfigurations")
[[ "$protected_status" == 401 ]] || die "Dashboard did not require login"
[[ $(wg show wg0 public-key) == "$server_key" ]] || die "wg0 identity changed"
# Verify that the initial login can actually see the existing interface.
if [[ ! -e "$state/verified-wg0" ]]; then
    /usr/bin/python3 - "$state/initial-password" "$backend" <<'PYTHON'
import http.cookiejar
import json
import sys
import urllib.request
from pathlib import Path

password_file, url = sys.argv[1:]
client = urllib.request.build_opener(urllib.request.ProxyHandler({}),
    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
credentials = {"username": "wgadmin", "password": Path(password_file).read_text().strip()}
login = urllib.request.Request(url + "/api/authenticate", json.dumps(credentials).encode(),
                              {"Content-Type": "application/json"})
with client.open(login, timeout=15) as result:
    if json.load(result).get("status") is not True:
        raise SystemExit("ERROR: initial dashboard login failed")
with client.open(url + "/api/getWireguardConfigurations", timeout=15) as result:
    configs = json.load(result)["data"]
    if not any(item.get("Name") == "wg0" and item.get("Status") for item in configs):
        raise SystemExit("ERROR: running wg0 was not found in the dashboard")
PYTHON
    touch "$state/verified-wg0"
fi


work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cat > "$work/site" <<NGINX
$managed
server {
    listen 8443 ssl;
    server_name $ip_addr;
    ssl_certificate $cert/fullchain.pem;
    ssl_certificate_key $cert/privkey.pem;
    access_log off;
    add_header Cache-Control "no-store" always;
    add_header Referrer-Policy "no-referrer" always;
    location / {
        proxy_pass $backend;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_cookie_flags ~ secure httponly samesite=lax;
    }
}
NGINX
if [[ -f "$nginx_site" ]]; then cp "$nginx_site" "$work/previous"; fi
install -m 644 "$work/site" "$nginx_site.new"
mv -f "$nginx_site.new" "$nginx_site"
if ! nginx -t || ! systemctl reload nginx; then
    if [[ -f "$work/previous" ]]; then install -m 644 "$work/previous" "$nginx_site"; else rm -f "$nginx_site"; fi
    die "Nginx rejected the dashboard listener"
fi
url="https://$ip_addr:8443"
# Reload is asynchronous.
curl -fsS --noproxy '*' --retry 8 --retry-connrefused --retry-delay 1 \
    --connect-to "$ip_addr:8443:127.0.0.1:8443" "$url/" -o /dev/null
if ufw_active; then ufw allow 8443/tcp; fi
echo "WG_WEB_READY $url/"
echo "Username: wgadmin"
echo "Read your initial password privately: cat $state/initial-password"
