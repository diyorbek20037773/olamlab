#!/usr/bin/env bash
# SERVERDA ishlaydi (deploy.sh chaqiradi).
#   remote.sh deploy [branch|commit]   GitHub'dan olish, build, almashtirish (standart: main)
#   remote.sh activate <reliz> | rollback [reliz] | restart | status | logs
set -Eeuo pipefail

ROOT="${OLAMLAB_ROOT:-/opt/olamlab}"
REL="$ROOT/releases"
REPO="$ROOT/repo"
NODE_IMAGE=node:22-bookworm-slim
CHECK_URL="${CHECK_URL:-http://127.0.0.1:8081}"
HEALTH_TRIES="${HEALTH_TRIES:-30}"
KEEP=3

say() { printf '%s\n' "$*"; }
die() { printf 'XATO: %s\n' "$*" >&2; exit 1; }

current_id() { readlink "$REL/current" 2>/dev/null || true; }
# Eskidan yangiga. Nomlar vaqt bo'yicha (20260101-120000), shuning uchun tartib to'g'ri.
list_releases() { find "$REL" -mindepth 1 -maxdepth 1 -type d -name '[0-9]*-[0-9]*' -printf '%f\n' | sort; }

compose() {
  OLAMLAB_ROOT="$ROOT" API_TAG="$(current_id)" BOT_UID="$(id -u)" BOT_GID="$(id -g)" docker compose \
    --env-file "$ROOT/.env" -f "$REL/current/deploy/docker-compose.yml" "$@"
}

ensure_image() {
  docker image inspect "olamlab-api:$1" >/dev/null 2>&1 && return 0
  say "API image yig'ilmoqda: $1"
  docker build -q -t "olamlab-api:$1" -f "$REL/$1/deploy/Dockerfile" "$REL/$1/server" >/dev/null
}

reload_caddy() {
  local out='' i
  for ((i = 0; i < 10; i++)); do
    out="$(compose exec -T caddy caddy reload --config /srv/releases/current/deploy/Caddyfile --adapter caddyfile 2>&1)" && return 0
    sleep 1
  done
  say "$out"
  return 1
}

switch_to() {
  ensure_image "$1" || return 1
  # Oldindan yaratilmasa, Docker uni root nomidan ochadi va bot yoza olmaydi
  mkdir -p "$ROOT/bot-data/public" || return 1
  # Atomik almashtirish: rename() bitta amal
  ln -sfn "$1" "$REL/.current.new" && mv -Tf "$REL/.current.new" "$REL/current" || return 1
  compose up -d --remove-orphans || return 1
  reload_caddy
}

# Javob diskdagi reliz fayli bilan bayt-ma-bayt solishtiriladi.
same() { curl -fsS --max-time 20 "$CHECK_URL$1" 2>/dev/null | cmp -s - "$2"; }

FAILED=''
probe() {
  local dist glb
  dist="$REL/$1/dist_all"
  glb="$(find "$dist/lab/models" -name '*.glb' -printf '%s %P\n' 2>/dev/null | sort -n | head -n1 | cut -d' ' -f2-)" || true
  FAILED='/';           same / "$dist/index.html" || return 1
  FAILED='/lab/';       same /lab/ "$dist/lab/index.html" || return 1
  FAILED='.glb model';  [[ -n "$glb" ]] && same "/lab/models/$glb" "$dist/lab/models/$glb" || return 1
  FAILED='/api/health'; curl -fsS --max-time 10 -o /dev/null "$CHECK_URL/api/health" 2>/dev/null || return 1
  FAILED=''
}

health() {
  local i
  for ((i = 0; i < HEALTH_TRIES; i++)); do
    if probe "$1"; then say "Tekshiruv o'tdi: /  /lab/  .glb  /api/health"; return 0; fi
    sleep 2
  done
  say "Tekshiruv o'tmadi: $FAILED"
  return 1
}

remove_release() {
  [[ "$1" =~ ^[0-9]+-[0-9]+$ && "$1" != "$(current_id)" ]] || return 0
  rm -rf -- "${REL:?}/$1"
  docker image rm "olamlab-api:$1" >/dev/null 2>&1 || true
}

prune() {
  local id
  while read -r id; do
    [[ -n "$id" ]] && remove_release "$id"
  done < <(list_releases | grep -vxF "$(current_id)" | head -n "-$((KEEP - 1))")
  # Faqat nomsiz qatlamlar va bir haftadan eski build keshi
  docker image prune -f >/dev/null 2>&1 || true
  docker builder prune -f --filter until=168h >/dev/null 2>&1 || true
}

lock() {
  [[ -z "${OLAMLAB_LOCKED:-}" ]] || return 0
  exec 9>"$REL/.lock"
  flock -n 9 || die "boshqa deploy ketmoqda, birozdan keyin urinib ko'ring"
}

activate() {
  local id="$1" prev
  [[ "$id" =~ ^[0-9]+-[0-9]+$ && -d "$REL/$id" ]] || die "reliz topilmadi: $id"
  [[ -f "$ROOT/.env" ]] || die "$ROOT/.env yo'q, avval setup-server.sh ishga tushiring"
  prev="$(current_id)"

  if switch_to "$id" && health "$id"; then
    prune
    say "TAYYOR: $id"
    return 0
  fi

  say "--- oxirgi loglar ---"
  compose logs --tail 40 2>&1 || true
  say "---------------------"
  if [[ -n "$prev" && "$prev" != "$id" && -d "$REL/$prev" ]]; then
    say "Oldingi relizga qaytarilmoqda: $prev"
    if switch_to "$prev" && health "$prev"; then
      remove_release "$id"
      die "yangi reliz ishlamadi, sayt oldingi relizda ($prev) ishlayapti"
    fi
    die "yangi reliz ham, oldingi reliz ($prev) ham tekshiruvdan o'tmadi. SAYT ISHLAMAYAPTI"
  fi
  die "reliz ishlamadi, qaytadigan oldingi reliz yo'q"
}

# Brauzerga ketadigan fayllarda kalit bo'lmasligi shart. Kalitning o'zi ekranga chiqarilmaydi.
scan_secrets() {
  local dist="$1" hits
  hits="$(grep -rlE '\b(gsk_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,}|sk-or-v1-[A-Za-z0-9]{20,}|csk-[A-Za-z0-9]{20,}|sk-(proj-)?[A-Za-z0-9]{20,}|dop_v1_[a-f0-9]{20,})|BEGIN [A-Z ]*PRIVATE KEY' \
    --include='*.js' --include='*.html' --include='*.css' --include='*.json' --include='*.map' --include='*.txt' "$dist" || true)"
  [[ -z "$hits" ]] || die "build ichida maxfiy kalit topildi, deploy to'xtatildi:
$hits"
  hits="$(find "$dist" \( -name '.env*' -o -name '*.pem' -o -name '*.key' \) -print)"
  [[ -z "$hits" ]] || die "build ichida maxfiy fayl bor: $hits"
}

check_dist() {
  [[ -f "$1/index.html" && -f "$1/lab/index.html" ]] || die "dist_all/ to'liq emas"
  [[ -n "$(find "$1/lab/models" -name '*.glb' -print -quit 2>/dev/null)" ]] || die "dist_all/lab/models ichida .glb yo'q"
  scan_secrets "$1"
}

# Guruhga rasmiy hisobot: oldingi relizdan beri nima o'zgargan. Bot outbox/ ni o'qib yuboradi.
# Faqat tekshiruvdan o'tgan relizdan keyin chaqiriladi.
report() {
  local box="$ROOT/bot-data/outbox" list site
  list="$(git -C "$REPO" log --no-merges -n 15 --format='▪️ %s' "$1..$2" 2>/dev/null | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g' || true)"
  [[ -n "$1" && -n "$list" ]] || return 0
  site="$(sed -n 's/^MAIN_DOMAIN=//p' "$ROOT/.env" | tail -n1)"
  mkdir -p "$box"
  cat > "$box/.$3" <<EOF
🛰 <b>OLAMLAB PLATFORMASI: RASMIY AXBOROT</b>

<b>Pinnacle jamoasi</b> platformaning navbatdagi yangilanishini ishga tushirdi.

<b>Amalga oshirilgan ishlar:</b>
$list

<b>Nazorat natijasi:</b> sayt, 3D laboratoriya, modellar va API avtomatik tekshiruvdan to'liq o'tdi.
<b>Reliz raqami:</b> <code>$3</code>
${site:+
🌐 <a href="https://$site">Platformani ochish</a>}
EOF
  mv "$box/.$3" "$box/$3.html"
}

BUILD_DIR=''
deploy_git() {
  local ref="${1:-main}" commit id out before
  before="$(cat "$REL/current/REVISION" 2>/dev/null || true)"
  [[ "$ref" =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ ]] || die "branch/commit nomi noto'g'ri"
  git -C "$REPO" fetch -q --prune --tags origin
  commit="$(git -C "$REPO" rev-parse -q --verify "origin/$ref^{commit}" || git -C "$REPO" rev-parse -q --verify "$ref^{commit}")" ||
    die "GitHub'da topilmadi: $ref"
  id="$(date -u +%Y%m%d-%H%M%S)"
  say "Commit: $(git -C "$REPO" log -1 --format='%h %s' "$commit")"

  trap 'rm -rf -- "${BUILD_DIR:?}"' EXIT
  BUILD_DIR="$REL/.build-$id"
  mkdir -p "$BUILD_DIR/src" "$BUILD_DIR/out" "$ROOT/.npm-cache"
  git -C "$REPO" archive "$commit" | tar -x -C "$BUILD_DIR/src"

  say "Build (serverda, bir necha daqiqa)"
  # Konteynerga hech qanday kalit berilmaydi, shuning uchun ular brauzer kodiga tusha olmaydi
  docker run --rm --user "$(id -u):$(id -g)" -w /app -e HOME=/tmp -e npm_config_cache=/npm \
    -e NODE_OPTIONS=--max-old-space-size=768 -v "$BUILD_DIR/src:/app" -v "$ROOT/.npm-cache:/npm" \
    "$NODE_IMAGE" sh -c 'npm ci --include=dev --no-audit --no-fund && npm run build:all'
  check_dist "$BUILD_DIR/src/dist_all"

  out="$BUILD_DIR/out"
  mv "$BUILD_DIR/src/dist_all" "$BUILD_DIR/src/server" "$BUILD_DIR/src/bot" "$BUILD_DIR/src/deploy" "$out/"
  printf '%s\n' "$commit" > "$out/REVISION"
  mv -T "$out" "$REL/$id"
  # Yangi relizning o'z skripti ishlatiladi
  OLAMLAB_LOCKED=1 bash "$REL/$id/deploy/remote.sh" activate "$id"
  report "$before" "$commit" "$id" || say "Eslatma: guruhga hisobot yozilmadi"
}

case "${1:-}" in
  deploy)
    lock; deploy_git "${2:-}" ;;
  check-dist)
    check_dist "${2:?papka kerak}" ;;
  activate)
    lock; activate "${2:?reliz nomi kerak}" ;;
  rollback)
    lock
    cur="$(current_id)"
    target="${2:-$(list_releases | awk -v c="$cur" '$0 < c' | tail -n1)}"
    [[ -n "$target" ]] || die "bundan eski reliz yo'q"
    activate "$target" ;;
  restart)
    lock
    cur="$(current_id)"; [[ -n "$cur" ]] || die "hali deploy qilinmagan"
    if ! { compose up -d --force-recreate && health "$cur"; }; then die "qayta ishga tushirish muvaffaqiyatsiz"; fi ;;
  status)
    cur="$(current_id)"; [[ -n "$cur" ]] || die "hali deploy qilinmagan"
    say "Relizlar (* = hozirgi):"
    list_releases | while read -r id; do
      rev="$(cut -c1-7 "$REL/$id/REVISION" 2>/dev/null || true)"
      if [[ "$id" == "$cur" ]]; then say " * $id $rev"; else say "   $id $rev"; fi
    done
    compose ps
    HEALTH_TRIES=1; health "$cur" ;;
  logs)
    compose logs --tail 100 ;;
  *)
    die "buyruq: deploy [ref] | activate <reliz> | rollback [reliz] | restart | status | logs" ;;
esac
