#!/usr/bin/env bash
# Yangi Ubuntu 24.04 Droplet'da BIR MARTA, root sifatida. Qayta ishga tushirish xavfsiz.
# Kompyuterdan:  bash deploy/deploy.sh setup <IP>
set -Eeuo pipefail
trap 'echo "XATO: setup $LINENO-qatorda toxtadi" >&2' ERR

[[ $EUID -eq 0 ]] || { echo "root sifatida ishga tushiring" >&2; exit 1; }
# shellcheck source=/dev/null
. /etc/os-release
[[ "$ID" == ubuntu ]] || { echo "Faqat Ubuntu uchun" >&2; exit 1; }

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
USER_NAME=deploy
ROOT=/opt/olamlab
REPO_URL="${REPO_URL:-https://github.com/diyorbek20037773/olamlab.git}" # ochiq repo, token kerak emas
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
apt_get() { apt-get -o DPkg::Lock::Timeout=300 -o Dpkg::Options::=--force-confold -y "$@"; }

[[ -f "$HERE/.env.example" ]] || { echo ".env.example skript yonida bo'lishi kerak" >&2; exit 1; }
[[ -s /root/.ssh/authorized_keys ]] || { echo "root'da SSH kalit yo'q. Droplet'ni SSH kalit bilan yarating." >&2; exit 1; }

echo "[1/7] Tizim yangilanmoqda (bir necha daqiqa)"
cloud-init status --wait >/dev/null 2>&1 || true
apt_get update -q
apt_get upgrade -q
apt_get install -q ca-certificates curl git nano ufw unattended-upgrades

echo "[2/7] Docker"
if ! docker compose version >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  cat > /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: ${UBUNTU_CODENAME:-$VERSION_CODENAME}
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
  apt_get update -q
  apt_get install -q docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo "[3/7] '$USER_NAME' foydalanuvchisi"
id "$USER_NAME" >/dev/null 2>&1 || adduser --disabled-password --gecos '' "$USER_NAME"
# Diqqat: docker guruhi amalda root huquqiga teng. SSH kalitni ehtiyot qiling.
usermod -aG docker "$USER_NAME"
install -d -m 700 -o "$USER_NAME" -g "$USER_NAME" "/home/$USER_NAME/.ssh"
AUTH="/home/$USER_NAME/.ssh/authorized_keys"
touch "$AUTH"
while IFS= read -r key || [[ -n "$key" ]]; do
  [[ -z "$key" || "$key" == \#* ]] && continue
  grep -qxF -- "$key" "$AUTH" || printf '%s\n' "$key" >> "$AUTH"
done < /root/.ssh/authorized_keys
chown "$USER_NAME:$USER_NAME" "$AUTH"
chmod 600 "$AUTH"

echo "[4/7] Papkalar, .env va GitHub nusxasi"
install -d -m 755 -o "$USER_NAME" -g "$USER_NAME" "$ROOT" "$ROOT/releases"
if [[ ! -e "$ROOT/.env" ]]; then # mavjud kalitlar hech qachon ustidan yozilmaydi
  install -m 600 -o "$USER_NAME" -g "$USER_NAME" "$HERE/.env.example" "$ROOT/.env"
fi
if [[ ! -d "$ROOT/repo/.git" ]]; then
  runuser -u "$USER_NAME" -- git clone -q "$REPO_URL" "$ROOT/repo"
fi

echo "[5/7] Swap (build paytida xotira yetishi uchun)"
if [[ -z "$(swapon --show --noheadings)" ]]; then
  if [[ ! -f /swapfile ]]; then
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "[6/7] Firewall va SSH"
ufw allow 22/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 443/udp >/dev/null
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw --force enable >/dev/null
# Parol bilan kirish o'chiriladi, faqat kalit
cat > /etc/ssh/sshd_config.d/00-olamlab.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
mkdir -p /run/sshd
if sshd -t; then
  systemctl try-reload-or-restart ssh
else
  rm -f /etc/ssh/sshd_config.d/00-olamlab.conf
  echo "OGOHLANTIRISH: SSH sozlamasi qabul qilinmadi, eskisi qoldirildi" >&2
fi

echo "[7/7] Avtomatik xavfsizlik yangilanishlari"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF
# Kerak bo'lsa 22:00 UTC = Toshkent 03:00 da qayta yuklanadi, dars vaqtida emas
cat > /etc/apt/apt.conf.d/52olamlab <<'EOF'
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "22:00";
EOF
systemctl enable --now unattended-upgrades >/dev/null 2>&1

echo
echo "SERVER TAYYOR. Keyingi qadam (kompyuterda):  bash deploy/deploy.sh"
if [[ -f /var/run/reboot-required ]]; then
  echo "Yangilanishni yakunlash uchun server kechasi (Toshkent 03:00) o'zi qayta yuklanadi."
fi
