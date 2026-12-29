#!/usr/bin/env python3
"""OlamLab qalqoni. SERVERDA, root nomidan, systemd taymerlari chaqiradi.

  qalqon.py watch         har daqiqa: sayt, API, bot, domen, xotira, disk (watchdog)
  qalqon.py audit         har kuni: ochiq portlar, firewall, SSH, kalitlar, yangilanishlar
  qalqon.py backup        har 6 soatda: zaxira nusxa va uni tiklab ko'rish sinovi
  qalqon.py restore FAYL  bot ma'lumotini zaxiradan tiklash
  qalqon.py status        hozirgi holat (JSON)
"""
import datetime as dt
import fcntl
import hashlib
import json
import os
import re
import shutil
import socket
import ssl
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path('/opt/olamlab')
DATA = ROOT / 'bot-data'
VAR = Path('/var/lib/olamlab')
BACKUPS = Path('/var/backups/olamlab')
STATE = VAR / 'state.json'
METRICS = VAR / 'metrics' / 'olamlab.prom'
LOCAL = 'http://127.0.0.1:8081'
CADDY_DATA = Path('/var/lib/docker/volumes/olamlab_caddy_data/_data')
OPEN = {('tcp', 22), ('tcp', 80), ('tcp', 443), ('udp', 443)}  # tashqariga ruxsat berilgan yagona portlar
KEEP = 28          # 6 soatda bitta: 7 kunlik zaxira
FAILS = 3          # ketma-ket shuncha daqiqa xato bo'lsa: chora va xabar
RESTART_GAP = 1800  # bitta xizmat 30 daqiqada ko'pi bilan bir marta qayta yoqiladi


def run(*cmd, timeout=120):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except (subprocess.TimeoutExpired, FileNotFoundError) as e:
        return subprocess.CompletedProcess(cmd, 127, '', str(e))


def write(path, text, mode=0o644):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix='.tmp-')
    with os.fdopen(fd, 'w') as f:
        f.write(text)
    os.chmod(tmp, mode)
    os.replace(tmp, path)


def load():
    try:
        return json.loads(STATE.read_text())
    except (FileNotFoundError, ValueError):
        return {}


def env():
    out = {}
    for line in (ROOT / '.env').read_text().splitlines():
        k, sep, v = line.partition('=')
        if sep and not k.lstrip().startswith('#'):
            out[k.strip()] = v.strip().strip('"\'')
    return out


def domain():
    return env().get('DOMAIN', '').split(',')[0].strip()


def now():
    return dt.datetime.now(dt.timezone.utc)


# ---------- Telegram: bot konteyneri o'chiq bo'lsa ham xabar boradi ----------
def alert(st, text):
    st.setdefault('pending', []).append(text)
    st['pending'] = st['pending'][-20:]
    print(text)


def flush(st):
    token = env().get('BOT_TOKEN')
    try:
        group = json.loads((DATA / 'state.json').read_text()).get('group')
    except (FileNotFoundError, ValueError):
        group = None
    while token and group and st.get('pending'):
        body = json.dumps({'chat_id': group, 'text': st['pending'][0]}).encode()
        req = urllib.request.Request(f'https://api.telegram.org/bot{token}/sendMessage', body, {'content-type': 'application/json'})
        try:
            urllib.request.urlopen(req, timeout=15).read()
        except Exception as e:  # noqa: BLE001  xato matnida token bo'lishi mumkin, shuning uchun faqat turi yoziladi
            print('telegram:', type(e).__name__)
            return
        st['pending'].pop(0)


# ---------- Watchdog ----------
def get(url, timeout=10):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status == 200, r.read()
    except Exception:  # noqa: BLE001
        return False, b''


def deploying():
    lock = ROOT / 'releases' / '.lock'
    if not lock.exists():
        return False
    with open(lock) as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return False
        except OSError:
            return True


def cert_days(host):
    try:
        with socket.create_connection((host, 443), 10) as s, ssl.create_default_context().wrap_socket(s, server_hostname=host) as t:
            return int((ssl.cert_time_to_seconds(t.getpeercert()['notAfter']) - time.time()) / 86400)
    except (OSError, ValueError):
        return None


def resources():
    mem = {k: int(v.split()[0]) for k, v in (x.split(':') for x in Path('/proc/meminfo').read_text().splitlines())}
    disk = shutil.disk_usage('/')
    return round(100 - 100 * mem['MemAvailable'] / mem['MemTotal']), round(100 * disk.used / disk.total)


NAMES = {
    'site': 'Sayt', 'api': 'API', 'bot': 'Telegram bot', 'domain': 'Domen (tashqi manzil)',
    'mem': 'Xotira', 'disk': 'Disk', 'monitoring': 'Kuzatuv paneli',
}
CONTAINER = {'site': 'olamlab-caddy-1', 'api': 'olamlab-api-1', 'bot': 'olamlab-bot-1'}


def watch(st):
    if float(Path('/proc/uptime').read_text().split()[0]) < 180:
        return  # server endi yondi
    busy = deploying()
    mem, disk = resources()
    host = domain()
    beat = DATA / 'heartbeat'
    ok = {
        'site': get(LOCAL + '/')[0] and get(LOCAL + '/lab/')[0],
        'api': get(LOCAL + '/api/health')[0],
        'bot': not env().get('BOT_TOKEN') or (beat.exists() and time.time() - beat.stat().st_mtime < 240),
        'mem': mem < 92,
        'disk': disk < 85,
        'monitoring': all(get(u)[0] for u in ('http://127.0.0.1:3000/api/health', 'http://127.0.0.1:9090/-/ready', 'http://127.0.0.1:3100/ready', 'http://127.0.0.1:12345/-/ready')),
    }
    if host:
        ok['domain'] = get(f'https://{host}/api/health', 20)[0]

    # Availability: o'tkazib yuborilgan daqiqalar (server o'chiq bo'lgan vaqt) ham uzilish hisoblanadi
    t = time.time()
    gap = max(1, round((t - st.get('last', t - 60)) / 60))
    st['last'] = t
    days = st.setdefault('days', {})
    day = days.setdefault(now().date().isoformat(), [0, 0])
    day[0] += ok['site'] and ok['api'] and ok.get('domain', True)
    day[1] += gap
    for old in sorted(days)[:-30]:
        del days[old]

    fails, down, restarted = (st.setdefault(k, {}) for k in ('fails', 'down', 'restarted'))
    for name, good in ok.items():
        if good:
            fails[name] = 0
            if name in down:
                mins = round((t - down.pop(name)) / 60)
                alert(st, f'✅ {NAMES[name]} yana joyida. Muammo {mins} daqiqa davom etdi.')
            continue
        if busy:
            continue  # deploy paytida qisqa uzilish kutilgan
        fails[name] = fails.get(name, 0) + 1
        if fails[name] < FAILS:
            continue
        action = ''
        box = CONTAINER.get(name)
        if box and t - restarted.get(name, 0) > RESTART_GAP:
            restarted[name] = t
            r = run('docker', 'restart', box)
            action = " O'zim qayta ishga tushirdim, natijani kuzatyapman." if r.returncode == 0 else ' Qayta ishga tushmadi, odam kerak.'
        if name not in down:
            down[name] = t - (FAILS - 1) * 60
            detail = {'mem': f' {mem}% band.', 'disk': f' {disk}% band.'}.get(name, ' ishlamayapti.')
            alert(st, f'🔴 {NAMES[name]}:{detail}{action}')
    for name in [n for n in down if n not in ok]:
        del down[name]
    st['now'] = {'ok': ok, 'mem': mem, 'disk': disk, 'domain': host}


# ---------- Xavfsizlik tekshiruvi ----------
def docker_firewall():
    """Docker UFW'ni chetlab o'tadi. Shu qoida konteyner xato bilan ochgan portni ham yopadi."""
    fixed = False
    for ipt in ('iptables', 'ip6tables'):
        cur = run(ipt, '-S', 'DOCKER-USER')
        if cur.returncode:
            continue  # IPv6 zanjiri yo'q: bunda trafik UFW'dan o'tadi
        for nic in ('eth0', 'eth1'):
            rules = [['-m', 'conntrack', '--ctstate', 'RELATED,ESTABLISHED', '-j', 'RETURN']]
            rules += [['-p', p, '-m', 'conntrack', '--ctorigdstport', str(n), '-j', 'RETURN'] for p, n in sorted(OPEN) if n != 22]
            rules += [['-j', 'DROP']]
            if all(run(ipt, '-C', 'DOCKER-USER', '-i', nic, *r).returncode == 0 for r in rules):
                continue
            for r in rules:
                while run(ipt, '-D', 'DOCKER-USER', '-i', nic, *r).returncode == 0:
                    pass
            for i, r in enumerate(rules, 1):
                run(ipt, '-I', 'DOCKER-USER', str(i), '-i', nic, *r)
            fixed = True
    return fixed


def ufw_close_extra():
    """Ruxsat etilmagan kirish qoidalarini oxiridan boshlab o'chiradi. Nimalar yopilganini qaytaradi."""
    closed = []
    for line in reversed(run('ufw', 'status', 'numbered').stdout.splitlines()):
        m = re.match(r'\[\s*(\d+)\]\s+(\S+).*?\b(?:ALLOW|LIMIT)\b', line)
        if not m or m[2] in {f'{n}/{p}' for p, n in OPEN}:
            continue
        run('ufw', '--force', 'delete', m[1])
        closed.append(re.sub(r'\s+', ' ', line.split(']', 1)[1]).strip())
    return closed


def listening():
    out = set()
    for line in run('ss', '-tulnH').stdout.splitlines():
        c = line.split()
        addr, _, port = c[4].rpartition(':')
        if not re.match(r'^(127\.|\[::1\]|.*%lo$)', addr):
            out.add((c[0], int(port)))
    return out


def audit(st):
    checks, fixed = [], []

    def check(name, good, detail=''):
        checks.append({'name': name, 'ok': bool(good), 'detail': '' if good else detail})

    if 'Status: active' not in run('ufw', 'status').stdout:
        run('ufw', '--force', 'enable')
        fixed.append('firewall qayta yoqildi')
    fixed += [f'ortiqcha ruxsat yopildi: {x}' for x in ufw_close_extra()]
    if docker_firewall():
        fixed.append('Docker firewall qoidalari tiklandi')
    ufw = run('ufw', 'status', 'verbose').stdout
    check('Firewall', 'Status: active' in ufw and 'deny (incoming)' in ufw, 'yoqilmagan')

    extra = listening() - OPEN
    check('Ochiq portlar', not extra, 'kutilmagan: ' + ', '.join(f'{p}/{n}' for p, n in sorted(extra)))

    ssh = run('sshd', '-T').stdout.lower()
    want = ['passwordauthentication no', 'kbdinteractiveauthentication no', 'x11forwarding no', 'permitemptypasswords no']
    check('SSH', all(w in ssh for w in want) and re.search(r'permitrootlogin (no|without-password|prohibit-password)', ssh),
          "sozlama bo'shashgan: " + ', '.join(w for w in want if w not in ssh))

    f2b = run('fail2ban-client', 'status', 'sshd').stdout
    nums = dict(re.findall(r'(Currently|Total) banned:\s+(\d+)', f2b))
    check('Hujumchilarni bloklash', nums, 'fail2ban ishlamayapti')

    # Kirish huquqi: kalitlar va root huquqli foydalanuvchilar o'zgarmaganmi
    files = [Path('/root/.ssh/authorized_keys'), Path('/home/deploy/.ssh/authorized_keys'), Path('/etc/sudoers')]
    files += sorted(Path('/etc/sudoers.d').glob('*'))
    mark = hashlib.sha256(b''.join(f.read_bytes() for f in files if f.is_file())).hexdigest()
    roots = [x.split(':')[0] for x in Path('/etc/passwd').read_text().splitlines() if x.split(':')[2] == '0']
    check('Kirish kalitlari', st.setdefault('access', mark) == mark and roots == ['root'],
          "SSH kalitlar yoki sudo o'zgargan. O'zingiz qilgan bo'lsangiz: bash deploy/deploy.sh qalqon tasdiq")

    mode = (ROOT / '.env').stat().st_mode & 0o777
    if mode != 0o600:
        os.chmod(ROOT / '.env', 0o600)
        fixed.append('.env fayli yopildi')

    ids = run('docker', 'ps', '-q').stdout.split()
    bad = []
    for c in json.loads(run('docker', 'inspect', *ids).stdout or '[]') if ids else []:
        h = c['HostConfig']
        if h['Privileged'] or any('docker.sock' in m['Source'] for m in c['Mounts']):
            bad.append(c['Name'].lstrip('/'))
        for port, binds in (h['PortBindings'] or {}).items():
            for b in binds or []:
                if b['HostIp'] != '127.0.0.1' and (port.split('/')[1], int(b['HostPort'])) not in OPEN:
                    bad.append(f"{c['Name'].lstrip('/')}:{b['HostPort']}")
    check('Konteynerlar', not bad, 'ortiqcha huquq yoki port: ' + ', '.join(bad))

    sec = [x for x in run('apt-get', '-s', 'upgrade').stdout.splitlines() if x.startswith('Inst') and '-security' in x]
    # Ubuntu ularni kechasi o'zi o'rnatadi. 2 kundan oshsa, o'rnatish ishlamayapti
    st.pop('sec_seen', None)
    st['sec_since'] = (st.get('sec_since') or time.time()) if sec else None
    check('Xavfsizlik yangilanishlari', not sec or time.time() - st['sec_since'] < 2 * 86400, f'{len(sec)} ta paket 2 kundan beri kutmoqda')

    leaks = [p for p in ('/.env', '/.git/config', '/feed/../.env', '/feed/state.json', '/feed/inbox.jsonl', '/feed/members.json')
             if re.search(rb'BOT_TOKEN|_KEY=|\[core\]|"offset"|"raw"', get(LOCAL + p)[1])]
    check('Maxfiy fayllar', not leaks, 'saytdan ochilyapti: ' + ', '.join(leaks))

    b = st.get('backup', {})
    check('Zaxira nusxa', b.get('ok') and time.time() - b['at'] < 8 * 3600, "oxirgi 8 soatda yangi va tiklab ko'rilgan nusxa yo'q")
    host = domain()
    if host:
        d = cert_days(host)
        check('HTTPS sertifikat', d is not None and d > 14, "muddati tugayapti yoki o'qib bo'lmadi")

    problems = [f"{c['name']}: {c['detail']}" for c in checks if not c['ok']]
    new = [p for p in problems if p not in st.get('audit', {}).get('problems', [])]
    if new or fixed:
        lines = [f'🔴 {p}' for p in new] + [f"🔧 O'zim tuzatdim: {f}" for f in fixed]
        alert(st, '🛡 Xavfsizlik tekshiruvi\n\n' + '\n'.join(lines))
    st['audit'] = {'at': time.time(), 'total': len(checks), 'passed': len(checks) - len(problems), 'problems': problems,
                   'banned': int(nums.get('Total', 0)), 'checks': checks}


# ---------- Zaxira ----------
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def backup(st):
    BACKUPS.mkdir(parents=True, exist_ok=True, mode=0o700)
    name = BACKUPS / f"olamlab-{now():%Y%m%d-%H%M%S}.tar.gz"
    src = [p for p in (ROOT / '.env', DATA, CADDY_DATA) if p.exists()]
    old = os.umask(0o077)
    r = run('tar', '-czf', str(name), '-C', '/', *(str(p.relative_to('/')) for p in src), timeout=600)
    os.umask(old)
    good = r.returncode in (0, 1)  # 1: nusxalash paytida jurnalga yangi qator qo'shildi, bu xato emas
    if good:
        write(Path(f'{name}.sha256'), sha(name), 0o600)
        try:
            secs = restore_test(name)
            st['backup'] = {'ok': True, 'at': time.time(), 'file': name.name, 'mb': round(name.stat().st_size / 1e6, 1), 'restore_sec': secs}
        except Exception as e:  # noqa: BLE001
            good = False
            r.stderr = f"tiklab bo'lmadi: {e}"
    if not good:
        st.setdefault('backup', {})['ok'] = False
        alert(st, f'🔴 Zaxira nusxa olinmadi yoki tiklanmadi. {r.stderr.strip()[:200]}')
        return
    # Eskilari faqat yangisi tiklab ko'rilgandan keyin o'chiriladi
    for f in sorted(BACKUPS.glob('olamlab-*.tar.gz'))[:-KEEP]:
        f.unlink()
        Path(f'{f}.sha256').unlink(missing_ok=True)


def restore_test(name):
    """Nusxani alohida papkaga ochib, undan saytni internetsiz konteynerda yoqib ko'radi."""
    start = time.time()
    if sha(name) != Path(f'{name}.sha256').read_text():
        raise RuntimeError('fayl buzilgan')
    box = 'olamlab-restore-test'
    with tempfile.TemporaryDirectory(prefix='olamlab-restore-') as tmp:
        os.chmod(tmp, 0o755)
        with tarfile.open(name) as t:
            t.extractall(tmp, filter='tar')
        data = Path(tmp, *DATA.parts[1:])
        for f in ('state.json', 'members.json', 'public/feed.json'):
            if (DATA / f).exists():
                json.loads((data / f).read_text())
        for line in (data / 'inbox.jsonl').read_text().splitlines()[:-1]:
            json.loads(line)
        if 'BOT_TOKEN=' not in Path(tmp, 'opt/olamlab/.env').read_text():
            raise RuntimeError(".env to'liq emas")
        run('docker', 'rm', '-f', box)
        image = run('docker', 'inspect', '-f', '{{.Config.Image}}', 'olamlab-caddy-1').stdout.strip()
        r = run('docker', 'run', '-d', '--name', box, '--network', 'none', '--memory', '128m',
                '-v', f"{ROOT / 'releases'}:/srv/releases:ro", '-v', f"{data / 'public'}:/srv/feed:ro", image,
                'caddy', 'run', '--config', '/srv/releases/current/deploy/Caddyfile', '--adapter', 'caddyfile')
        try:
            if r.returncode:
                raise RuntimeError('sinov konteyneri yonmadi')
            for path, want in (('/', ROOT / 'releases/current/dist_all/index.html'), ('/lab/', ROOT / 'releases/current/dist_all/lab/index.html'),
                               ('/feed/feed.json', data / 'public/feed.json')):
                for _ in range(15):
                    out = subprocess.run(['docker', 'exec', box, 'wget', '-qO-', LOCAL + path], capture_output=True, timeout=30).stdout
                    if out == want.read_bytes():
                        break
                    time.sleep(1)
                else:
                    raise RuntimeError(f'nusxadan {path} ochilmadi')
        finally:
            run('docker', 'rm', '-f', box)
    return round(time.time() - start)


def restore(name):
    name = BACKUPS / Path(name).name
    if sha(name) != Path(f'{name}.sha256').read_text():
        sys.exit('XATO: fayl buzilgan')
    with tempfile.TemporaryDirectory(dir=ROOT, prefix='.restore-') as tmp:
        with tarfile.open(name) as t:
            t.extractall(tmp, filter='tar', numeric_owner=True)
        run('docker', 'stop', 'olamlab-bot-1')
        old = ROOT / f'bot-data.old-{int(time.time())}'
        if DATA.exists():
            DATA.rename(old)  # hozirgi ma'lumot o'chirilmaydi, yonida qoladi
        shutil.move(Path(tmp, *DATA.parts[1:]), DATA)
        if not (ROOT / '.env').exists():
            shutil.move(Path(tmp, 'opt/olamlab/.env'), ROOT / '.env')
        # Caddy eski papkaga ulangan bo'ladi, shuning uchun ikkalasi qayta yoqiladi
        run('docker', 'restart', 'olamlab-caddy-1', 'olamlab-bot-1')
    print(f'TIKLANDI: {name.name}. Oldingi ma\'lumot: {old}')


# ---------- Natija: bot (/server) va Prometheus uchun ----------
def publish(st):
    good = sum(d[0] for d in st.get('days', {}).values())
    total = sum(d[1] for d in st.get('days', {}).values())
    up = round(100 * good / total, 2) if total else None
    a, b, n = st.get('audit', {}), st.get('backup', {}), st.get('now', {})
    pub = {'at': time.time(), **n, 'uptime': up, 'days': len(st.get('days', {})), 'backup': b,
           'audit': {k: a.get(k) for k in ('at', 'total', 'passed', 'problems', 'banned')}}
    if DATA.exists():
        write(DATA / 'server.json', json.dumps(pub))
    rows = [f'olamlab_up{{service="{k}"}} {int(v)}' for k, v in n.get('ok', {}).items()]
    rows += [f'olamlab_backup_ok {int(b.get("ok", False))}', f'olamlab_backup_timestamp_seconds {b.get("at", 0):.0f}',
             f'olamlab_audit_problems {len(a.get("problems", []))}', f'olamlab_ssh_banned_total {a.get("banned", 0)}',
             f'olamlab_availability_percent {up or 0}']
    write(METRICS, '\n'.join(rows) + '\n')
    return pub


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    VAR.mkdir(parents=True, exist_ok=True, mode=0o755)
    if cmd == 'restore':
        return restore(sys.argv[2])
    if cmd == 'firewall':
        docker_firewall()
        return None
    if cmd not in ('watch', 'audit', 'backup', 'status', 'accept', 'test-alert'):
        sys.exit(__doc__)
    with open(VAR / '.lock', 'w') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | (fcntl.LOCK_NB if cmd == 'watch' else 0))
        except OSError:
            return None  # zaxira olinmoqda, keyingi daqiqada
        st = load()
        if cmd == 'accept':
            st.pop('access', None)
            cmd = 'audit'
        if cmd == 'test-alert':
            alert(st, '🛡 Sinov xabari: server ogohlantirishlari shu guruhga keladi.')
        elif cmd != 'status':
            globals()[cmd](st)
        pub = publish(st)
        flush(st)
        write(STATE, json.dumps(st), 0o600)
    if cmd == 'status':
        print(json.dumps(pub, ensure_ascii=False, indent=1))
    elif cmd == 'audit':
        for c in st['audit']['checks']:
            print('OK  ' if c['ok'] else 'XATO', c['name'], c['detail'])
    return None


main()
