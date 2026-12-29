#!/usr/bin/env bash
# SERVERDA, root sifatida. Qayta ishga tushirish xavfsiz. Kompyuterdan: bash deploy/deploy.sh qalqon
set -Eeuo pipefail
trap 'echo "XATO: qalqon $LINENO-qatorda toxtadi" >&2' ERR
[[ $EUID -eq 0 ]] || { echo "root kerak" >&2; exit 1; }
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB=/usr/local/lib/olamlab
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a

echo "[1/6] Hujumchilarni bloklash (fail2ban)"
command -v fail2ban-client >/dev/null || { apt-get -o DPkg::Lock::Timeout=300 update -q >/dev/null; apt-get -o DPkg::Lock::Timeout=300 install -yq fail2ban >/dev/null; }
cat > /etc/fail2ban/jail.d/olamlab.conf <<'EOF'
[sshd]
enabled = true
backend = systemd
maxretry = 5
findtime = 10m
bantime = 1h
bantime.increment = true
bantime.maxtime = 1w
EOF
systemctl enable -q fail2ban
systemctl restart fail2ban

echo "[2/6] SSH va yadro sozlamalari"
cat > /etc/ssh/sshd_config.d/01-qalqon.conf <<'EOF'
X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding local
MaxAuthTries 4
LoginGraceTime 30
AllowUsers root deploy
EOF
mkdir -p /run/sshd
if sshd -t; then systemctl try-reload-or-restart ssh; else rm -f /etc/ssh/sshd_config.d/01-qalqon.conf; echo "SSH sozlamasi qabul qilinmadi" >&2; exit 1; fi
cat > /etc/sysctl.d/60-olamlab.conf <<'EOF'
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.all.secure_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.tcp_syncookies = 1
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
EOF
sysctl -q -p /etc/sysctl.d/60-olamlab.conf

echo "[3/6] Qalqon skripti va taymerlar"
install -d -m 755 "$LIB" /var/lib/olamlab /var/lib/olamlab/metrics
install -d -m 700 /var/backups/olamlab
install -m 755 "$HERE/qalqon.py" "$LIB/qalqon.py"
unit() { # nom, buyruq, jadval
  cat > "/etc/systemd/system/olamlab-$1.service" <<EOF
[Unit]
Description=OlamLab qalqon: $1
After=docker.service network-online.target
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I $LIB/qalqon.py $1
Nice=10
EOF
  cat > "/etc/systemd/system/olamlab-$1.timer" <<EOF
[Unit]
Description=OlamLab qalqon: $1
[Timer]
OnCalendar=$2
AccuracySec=1s
Persistent=true
[Install]
WantedBy=timers.target
EOF
}
unit watch '*-*-* *:*:00'
unit backup '*-*-* 03,09,15,21:10:00'
unit audit '*-*-* 21:30:00'
# Server yonganda Docker'dan keyin darhol
cat > /etc/systemd/system/olamlab-firewall.service <<EOF
[Unit]
Description=OlamLab qalqon: Docker firewall
After=docker.service
PartOf=docker.service
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/python3 -I $LIB/qalqon.py firewall
[Install]
WantedBy=multi-user.target docker.service
EOF
systemctl daemon-reload
systemctl enable -q olamlab-firewall.service
systemctl restart olamlab-firewall.service

echo "[4/6] Kuzatuv: Prometheus, Loki, Grafana (faqat serverning o'zidan ko'rinadi)"
rm -rf "$LIB/monitoring"
cp -r "$HERE/monitoring" "$LIB/monitoring"
chmod -R u=rwX,go=rX "$LIB/monitoring"
docker compose -f "$LIB/monitoring/docker-compose.yml" up -d --quiet-pull --remove-orphans 2>&1 | tail -n 5

echo "[5/6] Birinchi zaxira va tiklab ko'rish"
python3 -I "$LIB/qalqon.py" backup

echo "[6/6] Xavfsizlik tekshiruvi"
systemctl enable -q --now olamlab-watch.timer olamlab-backup.timer olamlab-audit.timer
python3 -I "$LIB/qalqon.py" audit
echo "QALQON TAYYOR"
