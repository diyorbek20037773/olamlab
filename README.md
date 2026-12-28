# OlamLab — Hujayradan Koinotgacha

**Brauzerda ishlaydigan 3D ta'lim laboratoriyasi.** O'quvchi modelni qo'l
harakati bilan boshqaradi, istalgan qismini tanlaydi va AI ustozdan o'zbek
tilida tushuntirish oladi.

O'rnatish yo'q: oddiy maktab kompyuteri, veb-kamera va brauzer yetarli.
3D qism to'liq brauzerda ishlaydi, AI javoblari kichik server orqali keladi.

Qamrov: **hujayradan Quyosh tizimigacha**, 4 yo'nalishda 12 modul.

> **Sinab ko'rish:** saytdagi **«Labni ochish»** tugmasi `/lab/` ni ochadi,
> kirish yoki parol kerak emas. Serverga joylash: [deploy/README.md](deploy/README.md).

---

## Muammo

O'zbek maktablarida biologiya, anatomiya va astronomiya ko'pincha darslikdagi
yassi rasm orqali o'rgatiladi. Hujayra organoidlari, skelet tuzilishi yoki
sayyoralar masshtabi — bularning hammasi **fazoviy** tushunchalar, lekin
o'quvchi ularni ikki o'lchamda ko'radi. Laboratoriya jihozi esa qimmat va
har maktabda yo'q.

## Yechim

3D laboratoriya brauzer ichida ishlaydi:

- **Qo'l bilan boshqarish** — o'qituvchi doska oldida turib, sinfga qarab
  turib modelni aylantiradi. Sichqoncha ham, sensor ekran ham shart emas.
- **AI ustoz** — tanlangan qism haqida o'zbek (yoki rus) tilida dars beradi.
- **Testlar** — ochiq va yopiq turdagi, yopiq testda javobni AI baholaydi.
- **Taqqoslash** — ikkita modelni yonma-yon qo'yib, AI ularning **farqini**
  jadval ko'rinishida chiqaradi.

---

## Nimasi bilan ajralib turadi

| | |
|---|---|
| **Server juda kichik** | 3D, qo'l kuzatish va testlar brauzerda hisoblanadi. Server faqat AI kalitlarini yashiradi va so'rovlarni cheklaydi. Savol matni logga yozilmaydi. U o'chsa ham lab ishlayveradi. |
| **Qo'l kuzatish brauzerda** | MediaPipe WASM. Python ham, server ham, maxsus qurilma ham kerak emas — faqat veb-kamera. |
| **AI uzilmaydi** | To'rtta provayder navbat bilan sinaladi (Gemini → Groq → Cerebras → OpenRouter). Bittasining kunlik limiti tugasa, dars to'xtamaydi. |
| **Sekin internetga moslangan** | Modellar 270 MB dan **28 MB** gacha siqilgan (Draco + WebP). Draco dekoderi ham loyiha ichida — CDN ga bog'liq emas. |
| **Taqqoslash darsi** | AI ikkita modelni solishtirib, xususiyat bo'yicha jadval beradi — doskaga ko'chirishga tayyor. |
| **O'zbek tilida** | Interfeys ham, AI javoblari ham. Rus tili tugma bilan almashadi. |

---

## Tarkibi

| Papka | Nima | Texnologiya | Port |
|---|---|---|---|
| `/` (ildiz) | **Lab** — 3D sahna, qo'l kuzatish, AI, testlar | Vite + React + three.js | 5173 |
| `/server` | **AI server** — kalitlar, zaxira navbati, limitlar | Node 22, kutubxonasiz | 8080 |
| `/website` | **Sayt** — tanishtiruv, videolar, yangiliklar, jamoa (uz/ru/en) | Vite + React + Tailwind | 3000 |
| `/frontend` | Eski sayt, build qilinmaydi | Create React App | – |

Sayt labni `<iframe>` ichida ochadi va unga URL orqali sozlama uzatadi
(`?model=…&lesson=…&lang=…&embed=1`).

**12 ta bo'lim:** hayvon hujayrasi, o'simlik hujayrasi, DNK, skelet, miya,
yurak, ko'z, qon tomirlar, kimyo tajriba stoli, molekulalar, reaksiyalar,
quyosh tizimi.

### Yangi modellar (`src/olam`)

Hujayralar, DNK, yurak, ko'z va butun Kimyo bo'limi OlamLab'ning yangi
versiyasidan olingan. Ularni sahnaga `src/components/OlamModel.jsx` ulaydi,
namoyishlar (qon oqimi, nurlar, tajribalar) `src/components/OlamPanel.jsx` da.
Qo'l kuzatish kodi o'zgartirilmagan.

| Manba | Litsenziya |
|---|---|
| Yurak (`public/models/olam_heart.glb`) — [BodyParts3D](https://lifesciencedb.jp/bp3d/) © 2008 DBCLS | **CC BY-SA 2.1 JP** — manba ekranda ko'rsatiladi; shu modeldan yasalgan fayllar ham shu litsenziyada qoladi |
| Molekulalar (`src/olam/content/molecules.json`) — PubChem, NCBI / NIH | Ochiq (AQSH davlat ma'lumoti) |
| Hujayralar, DNK, ko'z, tajriba stoli | Kod bilan chizilgan, OlamLab |

---

## Ishga tushirish

```bash
npm install && npm --prefix website install
```

```bash
npm run dev
```

Sayt → `http://localhost:3000`, lab → `http://localhost:5173`.

Faqat labni ishga tushirish:

```bash
npm run dev:lab
```

### AI kaliti va server

Kalitlar faqat serverda turadi, brauzerga chiqmaydi. `server/.env` faylini
yarating (git'ga tushmaydi), kalitlarni yozing va serverni ishga tushiring:

```bash
cp .env.example server/.env
```

```bash
npm --prefix server start
```

Lab dev serveri `/api/...` so'rovlarini `localhost:8080` ga o'zi uzatadi.

| O'zgaruvchi | Qayerdan | Nima uchun |
|---|---|---|
| `GEMINI_KEY` | aistudio.google.com/apikey | Matn, mikrofon va ovozli javob |
| `GROQ_KEY` | console.groq.com | Matn |
| `CEREBRAS_KEY` | cloud.cerebras.ai | Matn (zaxira) |
| `OPENROUTER_KEY` | openrouter.ai | Matn (zaxira) |

Kamida **ikkita** kalit qo'ying: biri limitga yetsa server keyingisiga
o'tadi. Limit sozlamalari `.env.example` da. Kalitsiz yoki serversiz ham lab
ishlaydi: 3D, qo'l harakati va qismlarning yozma ta'rifi mustaqil. Faqat AI
javoblari o'chadi, yopiq test esa baho o'rniga to'g'ri javobni ko'rsatadi.

| Yo'l | Vazifasi |
|---|---|
| `GET /api/health` | Server holati va qaysi provayder sozlangani |
| `POST /api/ai/chat` | AI javobi |
| `POST /api/ai/stt` | Ovozdan matnga |
| `POST /api/ai/tts` | Matndan ovozga |

Server testlari (haqiqiy AI ga so'rov ketmaydi):

```bash
npm --prefix server test
```

---

## Ekranda nima qayerda

![OlamLab — hujayra modeli va qo'l kuzatish](docs/01-umumiy.png)

| Joy | Nima turadi |
|---|---|
| **Yuqori chap** | Logotip · **🧠 Quiz** tugmasi · **UZ / RU** tili |
| **Yuqori markaz** | Ochiq model nomi · zoom darajasi (`×1.00`) · qism tanlansa uning nomi va **✕ [Esc]** |
| **Yuqori o'ng** | **3 TA HARAKAT** — imo-ishora eslatmasi · **HAND TRACKING** — kamera oynasi, FPS va joriy holat |
| **Markaz** | 3D model (sinf stolining ustida) |
| **O'ng** | **Doska** — model nomi, fani, tanlangan qism va uning tushuntirishi |
| **Chap** | Qism tanlanganda — **TANLANGAN QISM** paneli: aylanuvchi 3D ko'rinish, ta'rif, **AI USTOZ** darsi |
| **Past markaz** | Fan va model tanlagich: Biologiya · Anatomiya · Astronomiya |
| **Past o'ng** | AI bilan gaplashish: mikrofon yoki matn maydoni |

---

## Qo'l harakatlari

Kamerani yoqish: **`C`** tugmasi yoki yuqori o'ngdagi kamera oynasidagi ⏻ tugmasi.
Brauzer ruxsat so'raydi — **Allow** bosing.

Qo'lingiz aniqlansa, kamera oynasida barmoq suyaklari chiziladi va pastda
joriy holat yoziladi: `ACTIVE 🤏 Tanlash / Aylantirish`.

### 1 · Aylantirish — chimdib suring

![Chimdish bilan aylantirish](docs/02-aylantirish.png)

Bosh barmoq va ko'rsatkich barmoq uchini **birlashtiring** (chimdish), so'ng
qo'lingizni suring. Model qo'l harakati ortidan aylanadi.

- Chapga/o'ngga surish → model gorizontal aylanadi
- Yuqoriga/pastga surish → vertikal ag'dariladi
- Barmoqlarni ajratsangiz aylantirish to'xtaydi

### 2 · Tanlash — chimdib **turing**

Barmoqlarni chimdilgan holda **0.4 soniya qimirlatmay ushlab turing**.
Chimdigan nuqtangizdagi qism tanlanadi.

Nima bo'ladi: qism yonib turadi, uning ustida yorliq chiqadi, chapda
**Tanlangan qism** paneli ochiladi va **doskaga** yoziladi. AI ustoz
o'sha zahoti shu qism haqida dars tayyorlaydi.

Bekor qilish: **`Esc`** yoki panelning ✕ tugmasi.

> Aylantirish va tanlash bitta harakat: **sursangiz** — aylanadi,
> **to'xtab tursangiz** — tanlanadi.

### 3 · Qismlarga ajratish — musht → kaft

![Musht ochilganda model qismlarga ajraladi](docs/03-ajratish.png)

**Mushtingizni yuming**, so'ng **kaftingizni oching**. Model organoidlarga
ajraladi — yadro, mitoxondriya, ribosomalar va boshqalar alohida uchib chiqadi.

Yana yig'ish uchun **yana musht qilib oching**. Klaviaturada: **`E`**.

### 4 · Kattalashtirish — ikki kaft

![Ikki kaft bilan zoom](docs/04-zoom.png)

**Ikkala kaftingizni** kameraga ko'rsating. Kaftlar orasidagi masofa
zoom darajasini boshqaradi:

- Kaftlarni **uzoqlashtiring** → model kattalashadi
- **Yaqinlashtiring** → kichrayadi

Yuqori markazda joriy daraja ko'rinadi (`×1.36`). **`R`** — boshlang'ich
holatga qaytaradi.

### Ishlamasa

| Muammo | Sabab / yechim |
|---|---|
| Kamera oynasi qora, `XATO` yozuvi | Brauzer ruxsat bermagan. Manzil satridagi 🎥 belgisini bosib **Allow** qiling |
| Qo'l aniqlanmayapti | Yorug'lik yetarli emas yoki qo'l juda uzoq. Kaftni kameraga **to'liq** ko'rsating |
| FPS past (10 dan kam) | Boshqa ilovalarni yoping; proyektor rejimida (`P`) yengilroq ishlaydi |
| Musht ishlamayapti | Bosh barmoqni kaft ichiga yig'ing — tashqariga chiqib tursa "chimdish" deb o'qiladi |

Kamera umuman bo'lmasa — hamma narsa **sichqoncha** bilan ham ishlaydi:
modelni sudrab aylantiring, qismni bosib tanlang.

---

## Klaviatura

| Tugma | Amal |
|---|---|
| `E` | Qismlarga ajratish / yig'ish |
| `R` | Aylanish va zoomni boshlang'ich holatga qaytarish |
| `C` | Kamerani yoqish / o'chirish |
| `P` | Proyektor rejimi (katta shrift — sinf uchun) |
| `Esc` | Tanlovni bekor qilish |
| `←` `→` | Modelni almashtirish |

---

## AI ustoz bilan ishlash

**Uchta yo'l bor:**

1. **Qismni tanlang** — AI avtomatik dars tayyorlaydi (chapdagi panelda).
2. **Past o'ngdagi maydonga savol yozing** — istalgan savol, o'zbek yoki rus tilida.
3. **Mikrofonni bosing** va savolni **gapiring** — AI ovoz bilan javob beradi.

AI siz qaysi tilda murojaat qilsangiz — **o'sha tilda** javob beradi.

---

## Panellar

Har panelning burchagida **▾** tugmasi bor — panelni yig'ib qo'yish mumkin.
Tanlov brauzerda saqlanadi, har dars qaytadan yopish shart emas.

**Boshqaruv** (yorliqlar, taqqoslash, rasmga olish, proyektor) ·
**Darslar** (tayyor ketma-ketliklar) · **Fanlar** (model tanlash) ·
**Harakatlar** (imo-ishora eslatmasi)

---

## Testlar

Yuqori chapdagi **🧠 Quiz** tugmasi:

- **Ochiq test** — 10 savol, variantlardan tanlash, har biriga 30 soniya
- **Yopiq test** — 5 savol, javobni **o'z so'zingiz** bilan yozasiz, AI uni
  foizda baholaydi va nima yetishmaganini aytadi

---

## Taqqoslash

**Boshqaruv → Taqqoslash** ni yoqing, so'ng ikkala tomonga model tanlang
(◧ chap, ◨ o'ng). Ikkala model yonma-yon chiqadi.

Chapda **"Farqi nimada"** paneli ochiladi — AI ikkisini solishtirib beradi:

```
UMUMIY   Ikkalasi ham eukariot hujayra…
FARQ     Hujayra devori   │ Yo'q          │ Bor, sellyulozadan
FARQ     Xloroplast       │ Yo'q          │ Bor, fotosintez
FARQ     Vakuola          │ Kichik, ko'p  │ Bitta markaziy
MUHIM    Shu farqlar o'simlikning tik turishini ta'minlaydi…
```

Har qator bitta xususiyat — doskaga ko'chirishga tayyor. Natija keshlanadi,
qayta yoqqanda so'rov ketmaydi.

Taqqoslash rejimida ham **ikkala** modelning qismlarini tanlash mumkin.

---

## Vercel'ga joylash

**Bitta loyiha yetarli.** Build ikkala ilovani yig'adi:

```
/       →  landing sayt
/lab    →  3D laboratoriya
```

| Sozlama | Qiymat |
|---|---|
| Root Directory | `.` (ildiz) |
| Build Command | `npm run build:all` |
| Output Directory | `dist_all` |

`vercel.json` repoda tayyor — Vercel buni o'zi oladi.

Vercel faqat statik qismni beradi: `server/` u yerda ishlamaydi, shuning uchun
AI o'chiq bo'ladi. AI bilan ishlatish uchun `server/` ni alohida serverda yoqib,
`/api/*` ni unga yo'naltiring. AI kalitlarini Vercel'ga `VITE_...` nomi bilan
**yozmang**.

`REACT_APP_LAB_URL` **kerak emas** — sayt labni avtomatik `/lab` dan
ochadi. Faqat labni alohida domenga chiqarsangiz o'shanda yozasiz.

Kamera faqat HTTPS da ishlaydi — Vercel buni beradi.

### Lokal tekshirish

```bash
npm run build:all && npx serve dist_all
```

---

## ⚠️ Kalit haqida

AI kalitlari faqat serverning muhit o'zgaruvchilarida turadi. Brauzer
`/api/ai/*` ga murojaat qiladi, server esa hajm, IP va kunlik limitlarni
tekshirib, provayderga o'zi so'rov yuboradi. Avval `VITE_...` nomi bilan
saytga chiqqan kalit bo'lsa, uni provayder kabinetida **bekor qilib,
yangisini oling**.

Keyingi bosqich rejasi: [docs/BACKEND_REJA.md](docs/BACKEND_REJA.md)

---

## Texnologiyalar

| Qism | Nima |
|---|---|
| 3D | three.js, @react-three/fiber, @react-three/drei |
| Qo'l kuzatish | MediaPipe Hands (WASM, brauzerda) |
| AI | Gemini · Groq · Cerebras · OpenRouter (zaxira navbati) |
| Ovoz | Web Speech API + Gemini TTS |
| Modellar | GLB, Draco + WebP (270 MB → 28 MB) |
| Server | Node 22, tashqi kutubxonasiz |
| Lab | React + Vite |
| Sayt | React (CRA) |

Ma'lumotlar bazasi va Python ishlatilmagan.

Dizayn tizimi: [DESIGN.md](DESIGN.md) · Litsenziya: [MIT](LICENSE)

---

## English summary

**OlamLab** is a browser-based 3D science lab for Uzbek schools, covering
biology, anatomy and astronomy — from the cell to the Solar System.

Students rotate and explode 3D models using **hand gestures** through a plain
webcam, select any part, and get an explanation from an **AI tutor in Uzbek**.
A compare mode places two models side by side and has the AI generate a
structured **difference table**.

The 3D lab is **client-side**, with no database and no Python. Hand tracking
runs as MediaPipe WASM in the browser. A small Node service (`server/`) keeps the
AI keys private, applies rate limits and falls back across four providers; the
lab keeps working without it. 3D assets were
compressed from 270 MB to 28 MB with a locally vendored Draco decoder, so it
works on slow school connections.

Run with `npm run dev`. See the sections above for setup and deployment.
