#!/usr/bin/env bash
# KOMPYUTERDA, Git Bash'da ishlaydi. Qo'llanma: deploy/README.md
#   bash deploy/deploy.sh setup <IP>      serverni tayyorlash (bir marta)
#   bash deploy/deploy.sh                 GitHub'dagi main: server o'zi oladi, build qiladi, tekshiradi
#   bash deploy/deploy.sh ref <commit>    boshqa branch yoki commit
#   bash deploy/deploy.sh upload          zaxira yo'l: shu kompyuterda build qilib yuklash
#   bash deploy/deploy.sh upload --no-build   tayyor dist_all/ ni yuklash
#   bash deploy/deploy.sh env             .env ni serverda ochish, keyin qayta ishga tushirish
#   bash deploy/deploy.sh rollback [reliz] | status | restart | logs
set -Eeuo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT="$(dirname "$HERE")"
KEY="${OLAMLAB_KEY:-$HOME/.ssh/olamlab_do}"
HOST_FILE="$HERE/.host"
ROOT=/opt/olamlab
REMOTE="bash $ROOT/releases/current/deploy/remote.sh"

say() { printf '\n== %s\n' "$*"; }
die() { printf 'XATO: %s\n' "$*" >&2; exit 1; }

SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -o ServerAliveInterval=15)
# shellcheck disable=SC2029  # o'zgaruvchilar ataylab shu yerda ochiladi
remote() { ssh "${SSH_OPTS[@]}" -o BatchMode=yes "deploy@$HOST" "$@"; }

need_host() {
  HOST="${OLAMLAB_HOST:-$(cat "$HOST_FILE" 2>/dev/null || true)}"
  [[ "$HOST" =~ ^[A-Za-z0-9.-]+$ ]] || die "server IP noma'lum. Avval: bash deploy/deploy.sh setup <IP>"
  [[ -f "$KEY" ]] || die "SSH kalit topilmadi: $KEY"
}

setup() {
  HOST="${1:-}"
  [[ "$HOST" =~ ^[A-Za-z0-9.-]+$ ]] || die "IP kerak: bash deploy/deploy.sh setup 203.0.113.10"
  [[ -f "$KEY" ]] || die "SSH kalit topilmadi: $KEY"
  say "Server tayyorlanmoqda: $HOST"
  ssh "${SSH_OPTS[@]}" "root@$HOST" 'mkdir -p /root/olamlab-setup'
  scp "${SSH_OPTS[@]}" "$HERE/setup-server.sh" "$HERE/.env.example" "root@$HOST:/root/olamlab-setup/"
  ssh "${SSH_OPTS[@]}" "root@$HOST" 'cd /root/olamlab-setup && sed -i "s/\r$//" setup-server.sh .env.example && bash setup-server.sh'
  printf '%s\n' "$HOST" > "$HOST_FILE"
}

deploy() {
  local ref="${1:-main}"
  [[ "$ref" =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ ]] || die "branch/commit nomi noto'g'ri"
  need_host
  if [[ -n "$(git -C "$PROJECT" status --porcelain 2>/dev/null || true)" ]]; then
    echo "ESLATMA: commit qilinmagan o'zgarishlar bor. Serverga faqat GitHub'ga push qilingan kod boradi."
  fi
  say "GitHub'dan deploy: $ref -> $HOST"
  remote "test -f $ROOT/.env && test -d $ROOT/repo/.git && docker info >/dev/null" ||
    die "server tayyor emas yoki ulanib bo'lmadi. Avval: bash deploy/deploy.sh setup $HOST"
  remote "cd $ROOT/repo && git fetch -q origin && git reset -q --hard origin/main && bash deploy/remote.sh deploy $ref"
  public_check
}

upload() {
  need_host
  cd "$PROJECT"
  [[ -f server/package.json && -f server/package-lock.json ]] || die "server/package.json yoki package-lock.json yo'q"

  say "Serverga ulanish tekshirilmoqda: $HOST"
  remote "test -w $ROOT/releases && test -f $ROOT/.env && docker info >/dev/null" ||
    die "server tayyor emas yoki ulanib bo'lmadi. Avval: bash deploy/deploy.sh setup $HOST"

  if [[ "${1:-}" != --no-build ]]; then
    say "Build"
    # Bo'sh qiymat .env.local dan ustun: kalitlar brauzer kodiga tushmaydi
    VITE_GROQ_KEY='' VITE_GEMINI_KEY='' VITE_CEREBRAS_KEY='' VITE_OPENROUTER_KEY='' VITE_OPENAI_KEY='' \
      npm run build:all
  fi
  bash "$HERE/remote.sh" check-dist dist_all

  local id
  id="$(date -u +%Y%m%d-%H%M%S)"
  # Windows muharrirlari CRLF qo'shib qo'yishi mumkin: serverda deploy/ fayllari LF ga keltiriladi
  say "Yuklanmoqda: $id ($(du -sh dist_all | cut -f1))"
  tar -czf - --owner=0 --group=0 --mode='u+rwX,go+rX' \
    --exclude=node_modules --exclude='.env*' --exclude=.host --exclude=.git --exclude='*.pem' --exclude='*.key' --exclude='*.log' \
    --exclude='bot/data' --exclude='bot/.env' dist_all server bot deploy |
    remote "set -e; t=$ROOT/releases/.incoming-$id; trap 'rm -rf \$t' EXIT; mkdir \$t; tar -xzf - --no-same-owner -C \$t; find \$t/deploy -type f -exec sed -i 's/\r\$//' {} +; mv -T \$t $ROOT/releases/$id"

  say "Almashtirish va tekshirish"
  remote "bash $ROOT/releases/$id/deploy/remote.sh activate $id"
  public_check
}

# Tashqi tekshiruv faqat ogohlantiradi: DNS yoki sertifikat hali tayyor bo'lmasligi mumkin.
public_check() {
  local domain base p ok=1
  domain="$(remote "sed -n 's/^DOMAIN=//p' $ROOT/.env" | tail -n1 | tr -d "\"' \r")"
  domain="${domain%%,*}"
  if [[ -n "$domain" ]]; then base="https://$domain"; else base="http://$HOST"; fi
  say "Tashqaridan tekshirish: $base"
  for p in / /lab/ /api/health; do
    if curl -fsS --max-time 20 --retry 4 --retry-delay 5 --retry-all-errors -o /dev/null "$base$p"; then
      echo "  OK    $p"
    else
      echo "  XATO  $p"; ok=0
    fi
  done
  if [[ $ok -eq 0 ]]; then
    echo "OGOHLANTIRISH: server ichida hammasi ishlayapti, lekin $base tashqaridan to'liq ochilmadi."
    echo "README'dagi 'Muammolar' bo'limiga qarang (DNS, domen nomi, firewall)."
    return 2
  fi
  if [[ -z "$domain" ]]; then echo "ESLATMA: HTTP'da kamera va mikrofon ishlamaydi. Domen ulang."; fi
}

case "${1:-}" in
  setup) setup "${2:-}" ;;
  '') deploy ;;
  ref) deploy "${2:?commit yoki branch kerak}" ;;
  upload) upload "${2:-}" ;;
  env)
    need_host
    # shellcheck disable=SC2029
    ssh -t "${SSH_OPTS[@]}" "deploy@$HOST" "nano $ROOT/.env"
    if remote "test -L $ROOT/releases/current"; then remote "$REMOTE restart"; public_check; fi ;;
  rollback)
    need_host
    [[ "${2:-}" =~ ^[0-9-]*$ ]] || die "reliz nomi noto'g'ri"
    remote "$REMOTE rollback ${2:-}"
    public_check ;;
  status | restart | logs) need_host; remote "$REMOTE $1" ;;
  xabar)
    # Guruhga hisobot: bash deploy/deploy.sh xabar "matn"   (<b>, <a href> mumkin; "-" bo'lsa stdin'dan)
    [[ -n "${2:-}" ]] || die "matn kerak"
    need_host
    # shellcheck disable=SC2029
    if [[ "$2" == - ]]; then cat; else printf '%s\n' "$2"; fi | remote "d=$ROOT/bot-data/outbox; f=\$(date -u +%Y%m%d-%H%M%S-%N); mkdir -p \$d && cat > \$d/.\$f && mv \$d/.\$f \$d/\$f.html" && say "Navbatga qo'yildi" ;;
  *) die "noma'lum buyruq: $1 (README'ga qarang)" ;;
esac
