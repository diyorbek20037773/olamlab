# OlamLab'ni DigitalOcean'ga joylash

Bitta server (Droplet), unda ikkita konteyner: **Caddy** (sayt, laboratoriya, HTTPS) va **api** (AI kalitlari shu yerda turadi).
Buyruqlar kompyuterda **Git Bash**'da, loyiha papkasida yoziladi: `cd /d/myprojects/olamlab`

## Qisqa javoblar

**1. Serverni qanday ulaymiz?** Droplet yaratasiz, unga `olamlab_do.pub` ochiq kalitini qo'shasiz va bizga IP manzilni yuborasiz (1-qadam).

**2. Kod serverga qanday boradi?** GitHub orqali: `kompyuter → git push → GitHub → server o'zi oladi, build qiladi va almashtiradi`.
Repo ochiq (public), shuning uchun token ham, parol ham kerak emas: https://github.com/diyorbek20037773/olamlab
Push'ning o'zi saytni yangilamaydi: push'dan keyin `bash deploy/deploy.sh` ishga tushiriladi.

**3. IP statikmi yoki dinamik?** **Statik.** Droplet o'chirib yoqilganda ham IP o'zgarmaydi. Faqat Droplet butunlay o'chirib tashlansa (**Destroy**) IP yo'qoladi
([DigitalOcean hujjati](https://docs.digitalocean.com/support/how-do-i-get-a-droplets-dedicated-ip-address/)).
**Reserved IP hozir kerak emas.** U serverni keyinchalik boshqasiga almashtirganda manzilni saqlab qolish uchun. Droplet'ga ulangan holda bepul, ulanmay tursa oyiga $5
([narxi](https://docs.digitalocean.com/products/networking/reserved-ips/details/pricing/)).

## Bizga nima yuborasiz

- Droplet'ning **IP manzili**
- **Domen nomi** (bo'lsa)

**Hech qachon yubormang:** parol, DigitalOcean tokeni, AI kalitlari, `olamlab_do` fayli (`.pub` siz, u maxfiy kalit).

---

## 1-qadam. Droplet yaratish

> Droplet allaqachon bor bo'lsa: Ubuntu 24.04 ekanini va `olamlab_do.pub` kaliti qo'shilganini tekshiring. Kalitsiz yaratilgan va ichida hech narsa yo'q bo'lsa, eng osoni shu yo'riqnoma bilan yangisini yaratish.

Avval ochiq kalitni ekranga chiqarib, nusxalang (bitta qator, `ssh-` bilan boshlanadi):

```bash
cat ~/.ssh/olamlab_do.pub
```

Keyin https://cloud.digitalocean.com da **Create → Droplets**:

| Bo'lim | Tanlov |
|---|---|
| Choose a datacenter region | **Frankfurt (FRA1)** |
| Choose an image | **OS** → Ubuntu → **24.04 (LTS) x64** |
| Choose configuration type | **Bundled** |
| Choose a Droplet Plan | **SHARED CPU → Basic → Regular**, **2 GB / 1 CPU, $12/oy** |
| Backups | ixtiyoriy (haftalik: narxning 20%, ya'ni $2.40/oy). Hozir serverda baza yo'q, kod GitHub'da, shuning uchun shart emas |
| Choose an authentication method | **SSH Keys → Add SSH Key** → nusxalangan qatorni qo'ying, nomi `olamlab` |
| Networking | **Public IPv4 address** yoqilgan bo'lsin |
| Monitoring | **Improved Metrics and monitoring (free)** belgilang |
| Hostname | `olamlab` |

**Create Droplet** ni bosing. Tayyor bo'lgach, ro'yxatda IP chiqadi: shuni yuboring.

- **Nega Frankfurt?** O'zbekistondan o'lchadik (2026-12-29, bitta tarmoqdan): Frankfurt va Amsterdam ~0.12 s, Bangalor va Singapur ~0.22–0.24 s. Bangalor xaritada yaqinroq, lekin internet yo'li uzunroq.
- **Nega 2 GB?** Build serverda bo'ladi va bir o'zi ~0.7 GB xotira oladi. $6 lik 1 GB server saytni ko'rsatishga yetadi, lekin build paytida qiynaladi. Uni olsangiz, build'ni kompyuterda qiling: `bash deploy/deploy.sh upload`.
- Narxlar 2026-12-29 da tekshirilgan: https://www.digitalocean.com/pricing/droplets. To'lovdan oldin ekrandagi narxga qarang.

## 2-qadam. Serverni tayyorlash (bir marta)

```bash
bash deploy/deploy.sh setup 203.0.113.10
```

`203.0.113.10` o'rniga o'z IP'ingiz. Bir necha daqiqa oladi: Docker, firewall (22, 80, 443), `deploy` foydalanuvchisi, avtomatik xavfsizlik yangilanishlari, GitHub'dan nusxa. Parol bilan kirish o'chiriladi, faqat SSH kalit qoladi. Qayta ishga tushirsangiz zarar qilmaydi.

## 3-qadam. AI kalitlarini kiritish (o'zingiz)

```bash
bash deploy/deploy.sh env
```

Serverdagi `/opt/olamlab/.env` fayli ochiladi. Kalitni `=` dan keyin, bo'sh joysiz yozing:

```
GROQ_KEY=...
GEMINI_KEY=...
```

Saqlash: `Ctrl+O`, `Enter`. Chiqish: `Ctrl+X`. Kalit GitHub'ga ham, brauzerga ham tushmaydi. Kalitsiz ham sayt va 3D laboratoriya ishlaydi, faqat AI javob bermaydi.

## 4-qadam. Deploy

Kod GitHub'dagi `main` ga push qilingan bo'lishi kerak. Keyin:

```bash
bash deploy/deploy.sh
```

Server kodni oladi, build qiladi, yangi versiyaga o'tadi va `/`, `/lab/`, bitta 3D model, `/api/health` ni tekshiradi. Xato chiqsa **o'zi oldingi versiyaga qaytadi**. Oxirgi 3 ta versiya saqlanadi.

Endi `http://IP-manzil` ochiladi.

> **Diqqat:** `http://IP` orqali **kamera va mikrofon ishlamaydi**, brauzer ularga faqat HTTPS'da ruxsat beradi. Qo'l bilan boshqarish va ovoz uchun domen shart.

## 5-qadam. Domen va HTTPS

1. Domen panelida (olamlab.uz uchun eskiz.uz → DNS hosting) `olamlab.uz` nomli **A** yozuvini Droplet IP'siga o'zgartiring. `www` CNAME bo'lib `olamlab.uz` ga qarab tursa, unga tegmang.
2. Ulang:

   ```bash
   bash deploy/deploy.sh domen olamlab.uz
   ```

   Skript DNS'ni ikki serverdan tekshiradi. Hali tarqalmagan bo'lsa to'xtaydi, 1 soatgacha kutib qayta yozing. SSL sertifikat o'zi olinadi va yangilanadi, eski `http://IP` havolalar domenga o'tadi.
3. `https://` manzilni ochib, kamera va mikrofonni sinab ko'ring.

## 6-qadam. Qalqon: himoya, kuzatuv, zaxira

```bash
bash deploy/deploy.sh qalqon
```

| Nima | Qanday ta'minlangan |
|---|---|
| **Portlar** | Tashqariga faqat 22, 80, 443. Docker ham bu qoidani chetlab o'ta olmaydi |
| **Hujumchilar** | fail2ban: 5 marta xato kirgan manzil 1 soatga, takrorlansa 1 haftagacha bloklanadi |
| **Watchdog** | Har daqiqa. 3 daqiqa javob bo'lmasa xizmat qayta yoqiladi, guruhga xabar boradi |
| **Uptime (tashqi)** | GitHub Actions, taxminan har 15 daqiqada. Muammoda Issue ochiladi va email keladi |
| **Metrika, log** | Prometheus (30 kun), Loki (14 kun), ko'rish Grafana'da |
| **Zaxira** | Har 6 soatda, 7 kun saqlanadi: `.env`, bot ma'lumoti, sertifikatlar. Kod GitHub'da |
| **Restore test** | Har nusxa olingach, undan sayt alohida konteynerda yoqib ko'riladi |
| **RPO** | 6 soat: eng yomon holatda oxirgi 6 soatlik bot ma'lumoti yo'qoladi |
| **RTO** | Maqsad 1 soat: yangi Droplet, `setup`, `.env`, deploy, `tiklash` |
| **Pentest** | Har kuni ichkaridan (`audit`) va tashqaridan (`pentest.mjs`) |

Zaxira shu serverning o'zida turadi. Server butunlay yo'qolsa u ham yo'qoladi, shuning uchun vaqti-vaqti bilan `bash deploy/deploy.sh zaxira` ni ishga tushiring: nusxa kompyuterga ko'chadi.
Failover (tayyor turgan ikkinchi server) yo'q: u yana bitta Droplet narxini talab qiladi.

## Kundalik buyruqlar

| Buyruq | Nima qiladi |
|---|---|
| `bash deploy/deploy.sh` | GitHub'dagi oxirgi `main` ni joylaydi |
| `bash deploy/deploy.sh ref <commit>` | boshqa branch yoki commit'ni joylaydi |
| `bash deploy/deploy.sh rollback` | bitta oldingi versiyaga qaytaradi |
| `bash deploy/deploy.sh status` | versiyalar ro'yxati va holat |
| `bash deploy/deploy.sh rollback 20270101-090000` | ro'yxatdagi aniq versiyaga o'tkazadi |
| `bash deploy/deploy.sh xabar "matn"` | bot orqali Telegram guruhga ish hisobotini yuboradi (deploy hisoboti o'zi ketadi) |
| `bash deploy/deploy.sh qalqon holat` | sayt, zaxira va xavfsizlik holati (guruhda: `/server`) |
| `bash deploy/deploy.sh qalqon tekshir` | xavfsizlikni hozir tekshirish |
| `bash deploy/deploy.sh qalqon tasdiq` | SSH kalitni o'zingiz almashtirgan bo'lsangiz, yangisini qabul qilish |
| `bash deploy/deploy.sh pentest --full` | tashqaridan barcha portlarni tekshirish |
| `bash deploy/deploy.sh grafana` | grafiklar va loglar: http://localhost:3000 |
| `bash deploy/deploy.sh zaxira` | zaxirani shu kompyuterga ko'chirish |
| `bash deploy/deploy.sh tiklash <fayl>` | bot ma'lumotini zaxiradan tiklash |
| `bash deploy/deploy.sh logs` | oxirgi loglar |
| `bash deploy/deploy.sh restart` | qayta ishga tushiradi |
| `bash deploy/deploy.sh env` | `.env` ni tahrirlab, qayta ishga tushiradi |
| `bash deploy/deploy.sh upload` | zaxira yo'l: kompyuterda build qilib, GitHub'siz yuklaydi |

Deploy va restart paytida API bir necha soniya javob bermasligi mumkin. Restart paytida saytning o'zi ham.

## Muammolar

| Belgi | Nima qilish |
|---|---|
| `Permission denied (publickey)` | Droplet `olamlab_do.pub` kalitisiz yaratilgan. DigitalOcean'ga keyin qo'shilgan kalit mavjud serverga o'zi tushmaydi |
| `Connection timed out` | IP noto'g'ri yoki DigitalOcean'dagi **Cloud Firewall** 22, 80, 443 portlarni yopgan |
| Domen HTTPS'da ochilmayapti | DNS hali tarqalmagan yoki `DOMAIN` xato. `nslookup` bilan tekshiring, keyin `logs` ga qarang |
| `GitHub'da topilmadi: main` yoki `origin/main` xatosi | Kod hali `main` ga push qilinmagan |
| Build `Killed` yoki `heap out of memory` bilan to'xtadi | Xotira yetmadi: 2 GB server oling yoki `upload` ishlating |
| Kamera ishlamayapti | Manzil `https://` bilan boshlanganini va brauzer ruxsatini tekshiring |

## Bilib qo'ying

- 3D modellar brauzerda 1 yil keshlanadi. Modelni almashtirsangiz, faylga **yangi nom** bering, aks holda eski foydalanuvchilar eskisini ko'raveradi.
- `~/.ssh/olamlab_do` faylini yo'qotmang va hech kimga bermang: u serverga to'liq kirish beradi.
- Muhim yangilanishlardan keyin server Toshkent vaqti bilan 03:00 da o'zi qayta yuklanishi mumkin.
- Droplet o'chirib qo'yilgan (Power Off) bo'lsa ham pul yechiladi. To'lovni to'xtatish uchun uni Destroy qilish kerak, bunda IP va `.env` ham yo'qoladi.
