#!/bin/sh
set -e
cd "$(dirname "$0")/.."
WEB=/var/www/x7lab.net/html
git pull --ff-only
cp -r frontend/. "$WEB"/
# 版本號避免瀏覽器與 Cloudflare 用到舊的 JS/CSS
sed -i "s/?v=dev/?v=$(git rev-parse --short HEAD)/g" "$WEB"/index.html
TZ=Asia/Taipei git log -5 --date=format-local:'%Y/%m/%d %H:%M:%S UTC+8' --format='%cd  %h  %s' > "$WEB"/history.txt
chmod -R a+rX "$WEB"
docker compose up -d
docker compose restart api
echo "Updated: $(git log -1 --format='%h %s')"
