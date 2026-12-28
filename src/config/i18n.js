// ═══════════════════════════════════════════════════════════════════════════
// Interfeys tillari — O'zbek / Rus
// ═══════════════════════════════════════════════════════════════════════════
// Ko'p o'zbek maktablarida darslar rus tilida olib boriladi. AI allaqachon
// ikkala tilda javob beradi — interfeys ham shunga moslashishi kerak.

export const LANGS = [
  { id: 'uz', label: "O'zbekcha", short: 'UZ' },
  { id: 'ru', label: 'Русский',   short: 'RU' },
];

const STR = {
  // Umumiy
  subtitle:      { uz: 'HUJAYRADAN KOINOTGACHA · AI', ru: 'ОТ КЛЕТКИ ДО КОСМОСА · ИИ' },
  quiz:          { uz: 'Test',        ru: 'Тест' },
  selectedPart:  { uz: 'TANLANGAN QISM', ru: 'ВЫБРАННАЯ ЧАСТЬ' },
  noInfo:        { uz: "Ma'lumot yo'q", ru: 'Нет данных' },
  cancelHint:    { uz: 'Esc yoki ✕ → bekor qilish', ru: 'Esc или ✕ → отменить' },
  askAI:         { uz: "AI ustozdan so'rash", ru: 'Спросить ИИ-учителя' },
  aiTeacher:     { uz: 'AI USTOZ',    ru: 'ИИ-УЧИТЕЛЬ' },
  preparing:     { uz: 'Dars tayyorlanmoqda…', ru: 'Готовлю урок…' },

  // Boshqaruv paneli
  controls:      { uz: 'BOSHQARUV',   ru: 'УПРАВЛЕНИЕ' },
  labels:        { uz: 'Yorliqlar',   ru: 'Метки' },
  crossSection:  { uz: 'Kesim',       ru: 'Разрез' },
  compare:       { uz: 'Taqqoslash',  ru: 'Сравнить' },
  animate:       { uz: 'Jonlantirish',ru: 'Анимация' },
  screenshot:    { uz: 'Rasmga olish',ru: 'Снимок' },
  projector:     { uz: 'Proyektor',   ru: 'Проектор' },
  speed:         { uz: 'Tezlik',      ru: 'Скорость' },
  off:           { uz: "O'chiq",      ru: 'Выкл' },

  // Dars
  lessons:       { uz: 'DARSLAR',     ru: 'УРОКИ' },
  chooseLesson:  { uz: 'Dars tanlang',ru: 'Выберите урок' },
  step:          { uz: 'qadam',       ru: 'шаг' },
  next:          { uz: 'Keyingi',     ru: 'Далее' },
  prev:          { uz: 'Oldingi',     ru: 'Назад' },
  exitLesson:    { uz: 'Darsni tugatish', ru: 'Завершить урок' },

  // Kamera
  camOff:        { uz: "Kamera o'chiq", ru: 'Камера выключена' },
  camOnHint:     { uz: 'yoqish uchun bosing', ru: 'нажмите, чтобы включить' },
  showHand:      { uz: "Qo'lingizni ko'rsating", ru: 'Покажите руку' },
  handCloser:    { uz: "Qo'lingizni kameraga yaqinroq tuting", ru: 'Держите руку ближе к камере' },

  // Harakatlar
  gestures:      { uz: '3 TA HARAKAT', ru: '3 ЖЕСТА' },
  gRotate:       { uz: 'Pinch + harakat → aylantir', ru: 'Щипок + движение → вращать' },
  gIdle:         { uz: 'Ochiq kaft → tinch', ru: 'Открытая ладонь → покой' },
  gSelect:       { uz: "Pinch turg'un 0.4s → tanlash", ru: 'Щипок 0.4с → выбрать' },
  gExplode:      { uz: "Musht → kaft och → ajrat", ru: 'Кулак → раскрыть → разобрать' },
  gZoom:         { uz: 'Ikki kaft → zoom', ru: 'Две ладони → масштаб' },
};

export function t(key, lang = 'uz') {
  const e = STR[key];
  if (!e) return key;
  return e[lang] ?? e.uz;
}
