#!/bin/sh
# 用法：sh deploy/security.sh（root；需先完成手冊步驟 3、5）
set -e
SITE=/etc/nginx/sites-available/x7lab.net
GUARD=/etc/nginx/conf.d/x7-guard.conf
test -f /etc/nginx/snippets/x7-ssl.conf
# 分開下載，任一失敗就停止，避免清單不完整把訪客擋掉
V4=$(curl -fsS https://www.cloudflare.com/ips-v4)
V6=$(curl -fsS https://www.cloudflare.com/ips-v6)
echo "$V4" | grep -q /
echo "$V6" | grep -q /
IPS="$V4
$V6"
BK=/root/backup/nginx-$(date +%F-%H%M%S); mkdir -p "$BK"; cp -a /etc/nginx/. "$BK"/

{
  for ip in $IPS; do echo "set_real_ip_from $ip;"; done
  echo 'real_ip_header CF-Connecting-IP;'
  echo 'geo $realip_remote_addr $x7_allowed { default 0; 127.0.0.0/8 1; ::1 1; 10.0.0.0/24 1;'
  for ip in $IPS; do echo "  $ip 1;"; done
  echo '}'
  cat <<'CONF'
map $http_user_agent $x7_bad { default 0; "" 1; "~*(sqlmap|nikto|nuclei|masscan|zgrab|gobuster|dirbuster|wpscan)" 1; }
limit_req_zone $binary_remote_addr zone=x7_page:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=x7_api:10m rate=2r/s;
limit_conn_zone $binary_remote_addr zone=x7_conn:10m;
# 直接用 IP 掃描的連線一律中斷
server { listen 80 default_server; listen [::]:80 default_server; return 444; }
server { listen 443 ssl default_server; listen [::]:443 ssl default_server; ssl_reject_handshake on; }
CONF
} > "$GUARD"

cp "$(dirname "$0")/nginx-site.conf" "$SITE"
ln -sf "$SITE" /etc/nginx/sites-enabled/x7lab.net
rm -f /etc/nginx/sites-enabled/default

if nginx -t; then
  systemctl reload nginx; echo "OK，備份在 $BK"
else
  rm -f "$GUARD"; cp -a "$BK"/. /etc/nginx/; echo "設定有誤，已還原"; exit 1
fi
