// Markaziy sozlamalar: havolalar, jamoa va raqamlar faqat shu yerda o'zgartiriladi.

// Lab manzili: bitta deployda /lab, ishlab chiqishda Vite dev serveri (npm run dev:lab)
const LAB_BASE = (import.meta.env.VITE_LAB_URL || (import.meta.env.DEV ? 'http://localhost:5173' : '/lab')).replace(/\/$/, '')

// Lab interfeysi hozircha o'zbek va rus tillarida; ingliz tilida o'zbekchasi ochiladi
export function labUrl({ lang = 'uz', model, embed = false } = {}) {
  const q = new URLSearchParams({ lang: lang === 'ru' ? 'ru' : 'uz' })
  if (model) q.set('model', model)
  if (embed) q.set('embed', '1')
  return `${LAB_BASE}/?${q}`
}

// Manba: Pinnacle_presentation.pdf, oxirgi slayd ("Hamkorlik uchun")
export const CONTACTS = {
  email: 'b.sh.pluviophile.258@gmail.com',
  phones: ['+998 50 545 28 05', '+998 94 535 00 23'],
}

// Ijtimoiy tarmoqlar: yangi qator qo'shilsa, sayt pastida o'zi chiqadi.
export const SOCIALS = [
  { name: 'Telegram', label: '@OlamLab', url: 'https://t.me/OlamLab' },
]

// Manba: team.pptx. linkedin bo'sh bo'lsa, Telegram bot yig'gan havola olinadi (id bo'yicha).
export const TEAM = [
  { id: 'shahzoda', name: 'Bobojonova Shahzoda', roleKey: 'ceo', years: 3, photo: '/team/shahzoda.jpg', linkedin: null },
  { id: 'umidjon', name: 'Niyazov Umidjon', roleKey: 'design', years: 3, photo: '/team/umidjon.jpg', linkedin: null },
  { id: 'diyor', name: 'Xamrakulov Diyor', roleKey: 'marketing', years: 3, photo: '/team/diyor.jpg', linkedin: null },
]

// Labning o'zidan yozib olingan kliplar: public/video/<key>.mp4 va .jpg
export const VIDEOS = ['cell', 'heart', 'chemistry', 'dna', 'solar']

// Yangiliklar: matn src/locales/*.json (news.posts.<key>), rasmlar public/news/<key>/1.jpg, 2.jpg ...
// Eng yangisi birinchi turadi.
export const NEWS = [{ key: 'grand_final', date: '2026-12-27' }]

// Kanal postlarida tadbir sanasi (post chiqqan kun emas). Kalitlar: bot/src/content.js, EVENTS
export const EVENT_DATES = { edtech: '2026-05-24', navoiy: '2026-08-13', final_start: '2026-12-25' }

// Litsenziya talabi (CC BY / CC BY-SA): labda ishlatilgan modellar mualliflari ko'rsatilishi shart.
// Manba: .glb fayllarining asset.extras maydoni.
const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']
export const CREDITS = [
  { key: 'skeleton', author: 'Ualde', url: 'https://sketchfab.com/3d-models/human-skeleton-esqueleto-humano-a8df3c936bdd4d5688b7827bcb7b2efd', license: BY },
  { key: 'brain', author: 'Michael_Corigliano1', url: 'https://sketchfab.com/3d-models/brain-and-tumors-2-different-time-points-505afd29b96b4916a9ae80d980e8cdc8', license: BY },
  { key: 'vessels', author: 'Z-Anatomy', url: 'https://sketchfab.com/3d-models/angiology-0caae8f894cc40b69f3f78adf14b9665', license: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'] },
  { key: 'heart', author: 'BodyParts3D © 2008 DBCLS', url: 'https://lifesciencedb.jp/bp3d/', license: ['CC BY-SA 2.1 JP', 'https://creativecommons.org/licenses/by-sa/2.1/jp/'] },
]

// Lab bo'limlari: ../src/config/models.js dagi id'lar
export const MODELS = [
  { subject: 'biology', ids: ['animal_cell', 'plant_cell', 'dna'] },
  { subject: 'anatomy', ids: ['skeleton', 'angiology', 'brain', 'heart', 'eye'] },
  { subject: 'chemistry', ids: ['bench', 'molecule', 'reaction'] },
  { subject: 'astronomy', ids: ['solar_system'] },
]

// Kodda sanab chiqilgan raqamlar; manbasi izohda
export const STATS = {
  modules: 12, // src/config/models.js MODELS
  subjects: 4, // src/config/models.js, yo'nalishlar
  parts: 65, // src/olam/parts.json (53) + solar_system.parts (12)
  experiments: 6, // src/olam/chem/bench/experiments.ts GUIDES
  molecules: 8, // src/olam/chem/library.ts FEATURED
  reactions: 5, // src/olam/chem/reactions.ts REACTIONS
  questions: 40, // src/config/questions.js QUESTIONS
  lessons: 3, // src/config/lessons.js LESSONS
}

export const TECH = ['three.js', 'React Three Fiber', 'MediaPipe Hands', 'React 18', 'Vite', 'Web Speech API', 'Gemini', 'Groq', 'Cerebras', 'OpenRouter', 'Draco + WebP']
