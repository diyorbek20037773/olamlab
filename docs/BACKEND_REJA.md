# Backend: keyingi bosqich rejasi

## Hozir nima bor

`server/` — bitta Node 22 xizmati. AI kalitlarini yashiradi, so'rovlarni cheklaydi. Baza ham, akkaunt ham yo'q. Test natijalari faqat o'quvchining brauzerida saqlanadi: o'qituvchi ularni ko'ra olmaydi, kompyuter almashsa yo'qoladi.

## Maqsad

O'qituvchi sinf ochadi, o'quvchilar kod bilan kiradi, o'qituvchi test natijalarini ko'radi. Bitta maktabda sinab ko'rish uchun shu yetarli.

## Arxitektura

```
Brauzer → Caddy (HTTPS, statik fayllar) → /api/* → Node xizmati → PostgreSQL
                                                                → AI provayderlar
```

- Xizmat bitta bo'lib qoladi, unga yangi yo'llar qo'shiladi.
- PostgreSQL faqat ichki tarmoqda. Zaxira nusxa har kuni boshqa joyga ko'chiriladi va tiklab tekshiriladi.
- O'qituvchi email va parol bilan kiradi. Parol argon2id bilan xeshlanadi. Sessiya bazada, brauzerda `HttpOnly`, `Secure`, `SameSite=Lax` cookie.
- O'quvchi akkaunt ochmaydi: sinf kodi, ro'yxatdagi ismi va o'qituvchi bergan shaxsiy PIN bilan kiradi. Email, telefon va tug'ilgan sana so'ralmaydi.
- Har bir so'rovda egalik tekshiriladi: o'qituvchi faqat o'z sinfini ko'radi.

## Jadvallar

| Jadval | Ustunlar |
|---|---|
| `schools` | id, name, region, created_at |
| `users` | id, school_id, email (unikal), password_hash, full_name, role (`teacher` / `school_admin` / `admin`), created_at |
| `sessions` | token_hash, user_id yoki student_id, expires_at |
| `classes` | id, school_id, teacher_id, name, join_code (unikal), archived_at |
| `students` | id, class_id, display_name, pin_hash, created_at |
| `quiz_results` | id, student_id, quiz_type (`open` / `closed`), category, score (0–100), answers (jsonb), created_at |
| `ai_usage` | day, school_id, requests |

Indekslar: `quiz_results (student_id, created_at)`, `students (class_id)`, `classes (teacher_id)`. O'quvchi o'chirilsa, natijalari ham o'chadi. `answers` da ochiq testning tanlovlari turadi, yopiq testda yozilgan matn standart holatda saqlanmaydi.

## Ish tartibi

1. **Baza va zaxira nusxa.** PostgreSQL, migratsiyalar, tiklash sinovi.
2. **O'qituvchi kirishi.** Akkauntni avval admin ochadi. Kirish yo'liga alohida, qattiq limit. Saytdagi `talaba/talaba123` va `admin/admin123` olib tashlanadi: ular brauzerda tekshiriladi, himoya bermaydi.
3. **Sinf va o'quvchilar.** Ro'yxat, kod, PIN, qayta tiklash.
4. **Natijalar.** Ochiq test javobini server tekshiradi, brauzer yuborgan ballga ishonilmaydi. Internet uzilsa natija brauzerda kutib turadi.
5. **O'qituvchi sahifasi.** Sinf bo'yicha jadval, qiyin savollar, CSV.
6. **AI limiti maktab bo'yicha.** IP o'rniga akkaunt sanaladi, hisob bazada turadi. Tizim promptlari serverga ko'chadi: shunda `/api/ai/chat` dan boshqa maqsadda foydalanib bo'lmaydi.

1–5-bosqichlardan keyin bitta maktabda sinov o'tkaziladi, 6-bosqich maktablar ko'payishidan oldin tugashi kerak.

Boshlashdan oldin hal qilinadigan savol: bolalar ma'lumotini saqlash bo'yicha O'zbekiston qonuni talablari (ota-ona roziligi, ma'lumot qaysi davlatdagi serverda turishi). Buni yurist tasdiqlashi kerak. Javob server joylashuvini o'zgartirishi mumkin.

## Keyinga qoldiramiz

| Nima | Nega |
|---|---|
| Mikroservislar, navbat, Kubernetes | Bitta xizmat va bitta baza birinchi maktablar uchun yetadi |
| Redis | Hisoblagichlar bitta jarayon xotirasida. Ikkinchi server nusxasi kerak bo'lganda qo'shiladi |
| To'lov va obuna | Avval maktab pul to'lashga tayyorligini bilish kerak |
| Google / OneID orqali kirish | Email va parol sinov uchun yetarli |
| Ota-onalar kabineti, chat | Ko'proq shaxsiy ma'lumot va moderatsiya talab qiladi |
| AI suhbat tarixini saqlash | Bolalar yozgan matn, foydasi hozircha aniq emas |
| Mobil ilova | Sayt telefonda ham ochiladi |
