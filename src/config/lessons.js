// ═══════════════════════════════════════════════════════════════════════════
// Dars ketma-ketliklari — o'qituvchi tayyor rejadan qadam-baqadam yuradi
// ═══════════════════════════════════════════════════════════════════════════
// Har bir qadam: qaysi model ochiladi, qaysi qism tanlanadi va o'qituvchi
// uchun qisqa eslatma. Strelka tugmalari bilan boshqariladi — o'qituvchi
// dars o'rtasida menyulardan qism qidirib o'tirmaydi.
//
// partKey — protsedural modellarda parts kaliti, GLB larda "mesh<N>".
// null bo'lsa hech narsa tanlanmaydi (butun modelga umumiy qarash).

export const LESSONS = [
  {
    id: 'cell-basics',
    icon: '🦠',
    title:   { uz: 'Hujayra — hayot asosi', ru: 'Клетка — основа жизни' },
    subject: { uz: 'Biologiya · 7-sinf',    ru: 'Биология · 7 класс' },
    steps: [
      { modelId:'animal_cell', partKey:null,
        note:{ uz:'Hayvon hujayrasi bilan tanishtiring. Modelni aylantirib, umumiy shaklini ko\'rsating.',
               ru:'Познакомьте с животной клеткой. Поверните модель и покажите общую форму.' } },
      { modelId:'animal_cell', partKey:'nucleus',
        note:{ uz:'Hujayra qismlarini birma-bir oching — "ajrat" harakati bilan ichini ko\'rsating.',
               ru:'Раскройте части клетки — жестом «разобрать» покажите внутреннее строение.' } },
      { modelId:'plant_cell', partKey:null,
        note:{ uz:'Endi o\'simlik hujayrasi. Taqqoslash rejimini yoqib, farqni so\'rang.',
               ru:'Теперь растительная клетка. Включите сравнение и спросите об отличиях.' } },
      { modelId:'plant_cell', partKey:'cell_wall',
        note:{ uz:'Hujayra devori va xloroplast — o\'simlikda bor, hayvonda yo\'q. Nima uchun?',
               ru:'Клеточная стенка и хлоропласт есть у растений, но не у животных. Почему?' } },
    ],
  },
  {
    id: 'human-body',
    icon: '🧍',
    title:   { uz: 'Inson tanasi tizimlari', ru: 'Системы организма человека' },
    subject: { uz: 'Anatomiya · 8-sinf',     ru: 'Анатомия · 8 класс' },
    steps: [
      { modelId:'skeleton', partKey:null,
        note:{ uz:'Skelet — tananing tayanchi. 206 ta suyak. Kesim slayderi bilan ichini ko\'rsating.',
               ru:'Скелет — опора тела. 206 костей. Покажите разрез слайдером.' } },
      { modelId:'heart', partKey:null,
        note:{ uz:'Yurak — qo\'shaloq nasos. Jonlantirishni yoqing: yurak urishini ko\'rsating.',
               ru:'Сердце — двойной насос. Включите анимацию: покажите сердцебиение.' } },
      { modelId:'angiology', partKey:null,
        note:{ uz:'Qon tomirlar tarmog\'i — yurakdan butun tanaga. Umumiy uzunligi ~100 000 km.',
               ru:'Сосудистая сеть — от сердца ко всему телу. Общая длина ~100 000 км.' } },
      { modelId:'brain', partKey:null,
        note:{ uz:'Miya — boshqaruv markazi. Qismlarni tanlab, har birining vazifasini so\'rang.',
               ru:'Мозг — центр управления. Выбирайте части и спрашивайте об их функциях.' } },
    ],
  },
  {
    id: 'solar-system',
    icon: '🪐',
    title:   { uz: 'Quyosh tizimi', ru: 'Солнечная система' },
    subject: { uz: 'Astronomiya · 6-sinf', ru: 'Астрономия · 6 класс' },
    steps: [
      { modelId:'solar_system', partKey:'sun',
        note:{ uz:'Quyosh — markaziy yulduz, tizim massasining 99.86% i.',
               ru:'Солнце — центральная звезда, 99,86% массы системы.' } },
      { modelId:'solar_system', partKey:'earth',
        note:{ uz:'Yer — hayot mavjud yagona sayyora. Oy bilan birga aylanadi.',
               ru:'Земля — единственная планета с жизнью. Вращается вместе с Луной.' } },
      { modelId:'solar_system', partKey:'jupiter',
        note:{ uz:'Yupiter — eng katta sayyora, gaz giganti. Katta Qizil Dog\'i 300 yillik bo\'ron.',
               ru:'Юпитер — крупнейшая планета. Большое Красное Пятно — шторм 300 лет.' } },
      { modelId:'solar_system', partKey:'saturn',
        note:{ uz:'Saturn halqalari — muz va tosh. Ajratish harakati bilan orbitalarni keng oching.',
               ru:'Кольца Сатурна — лёд и камень. Жестом «разобрать» раздвиньте орбиты.' } },
    ],
  },
];

export function lessonTitle(lesson, lang) {
  return lesson.title[lang] ?? lesson.title.uz;
}
export function lessonSubject(lesson, lang) {
  return lesson.subject[lang] ?? lesson.subject.uz;
}
export function stepNote(step, lang) {
  return step.note?.[lang] ?? step.note?.uz ?? '';
}
