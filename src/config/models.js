// Lab saytning /lab/ yo'lida turishi mumkin — shuning uchun public
// papkadagi barcha fayllar BASE_URL orqali chaqiriladi. Dev'da BASE_URL
// '/' bo'ladi, ya'ni hech narsa o'zgarmaydi.
const A = (p) => `${import.meta.env.BASE_URL}${p}`;

// ═══════════════════════════════════════════════════════════════════════════════
// OlamLab — Model konfiguratsiyasi
// Yo'nalishlar: anatomy (Anatomiya), biology (Biologiya), astronomy (Astronomiya)
// ═══════════════════════════════════════════════════════════════════════════════

import OLAM from '../olam/parts.json';

export const CATEGORIES = [
  { id: 'biology',   label: 'Biologiya',   icon: '🧬' },
  { id: 'anatomy',   label: 'Anatomiya',   icon: '🧍' },
  { id: 'chemistry', label: 'Kimyo',       icon: '🧪' },
  { id: 'astronomy', label: 'Astronomiya', icon: '🌌' },
];

export const MODELS = [
  // ═══ BIOLOGIYA ═══════════════════════════════════════════════════════════════
  {
    id: 'animal_cell',
    label: 'Hayvon hujayrasi',
    labelEn: 'Animal Cell',
    file: null,
    icon: '🦠',
    category: 'biology',
    // OlamLab yangi versiyasining modeli (src/olam) — har bir qism alohida tanlanadi
    olam: 'animal-cell',
    isProcedural: false,
    isExplodable: true,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: null,
    meshColors: null,
    parts: OLAM['animal-cell'].parts,
    aiContext: "Bu hayvon hujayrasi 3D modeli. Organoidlar: yadro (DNK saqlaydi), mitoxondriya (energiya), endoplazmatik to'r (oqsil/lipid sintezi), Golji apparati (saralash), lizosomalar (hazm), ribosomalar (oqsil sintezi), sentriolalar (bo'linish). Hujayra devori va xloroplast YO'Q — bu o'simlik hujayrasidan asosiy farqi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'plant_cell',
    label: "O'simlik hujayrasi",
    labelEn: 'Plant Cell',
    file: null,
    icon: '🌱',
    category: 'biology',
    // OlamLab yangi versiyasining modeli (src/olam) — har bir qism alohida tanlanadi
    olam: 'plant-cell',
    isProcedural: false,
    isExplodable: true,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: null,
    meshColors: null,
    parts: OLAM['plant-cell'].parts,
    // Savollar bankidagi eski kalitlar → yangi qismlar
    legacyKeys: { mesh_3:'vacuole', mesh_6:'cell_wall', mesh_8:'chloroplasts', mesh_14:'er', mesh_17:'mitochondria', mesh_19:'nucleus', mesh_22:'golgi' },
    aiContext: "Bu o'simlik hujayrasi 3D modeli (23 qism): hujayra devori (sellyuloza), plazma membrana, markaziy vakuola, xloroplastlar (fotosintez), yadro, yadrocha, xromatin, mitoxondriya, endoplazmatik to'r, Golji apparati, lizosomalar, ribosomalar, sitoskelet. Hayvon hujayrasidan farqi: hujayra devori, xloroplast va markaziy vakuola mavjud. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'dna', label: 'DNK', labelEn: 'DNA', file: null, icon: '🧬', category: 'biology',
    olam: 'dna', isProcedural: false, isExplodable: false, scale: 1.0, initialRotation: [0, 0, 0],
    meshNames: null, meshColors: null, parts: OLAM.dna.parts,
    aiContext: "Bu DNKdan xromosomagacha 4 o'lchamdagi 3D model: qo'sh spiral (2 nm), nukleosomalar (11 nm), xromatin tolasi (30 nm), xromosoma (1400 nm). Juftlar: A-T va G-C. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  // ═══ ANATOMIYA ═══════════════════════════════════════════════════════════════
  {
    id: 'skeleton',
    label: 'Skelet',
    labelEn: 'Human Skeleton',
    file: A('models/skeleton.glb'),
    icon: '🦴',
    category: 'anatomy',
    isProcedural: false,
    isExplodable: false,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: [
      {
        name: 'Inson skeleti',
        info: "Katta yoshli inson skeleti 206 suyakdan iborat. Tanaga tayanch beradi, ichki organlarni himoya qiladi, muskullar bilan birga harakatni ta'minlaydi. Suyak ko'migida qon hujayralari ishlab chiqariladi.",
      },
    ],
    meshColors: null,
    parts: {},
    aiContext: "Bu to'liq inson skeleti 3D modeli. 206 suyak: bosh suyagi (kranium), umurtqa pog'onasi (33 umurtqa), qovurg'alar (12 juft), to'sh suyagi, yelka va chanoq kamarlari, qo'l-oyoq suyaklari. Eng katta suyak — son suyagi (femur), eng kichigi — quloqdagi uzangi (stapes). Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'angiology',
    label: 'Qon tomirlar',
    labelEn: 'Vascular System',
    file: A('models/angiology.glb'),
    icon: '🩸',
    category: 'anatomy',
    isProcedural: false,
    isExplodable: false,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: [
      {
        name: 'Qon tomirlar tizimi',
        info: "Yurak-qon tomir tizimi: arteriyalar qonni yurakdan tanaga, venalar tanadan yurakka olib boradi. Barcha tomirlar uzunligi ~100 000 km — Yer ekvatoridan 2.5 marta uzun.",
      },
    ],
    meshColors: null,
    parts: {},
    aiContext: "Bu qon tomirlar tizimi (angiologiya) 3D modeli. Aorta — eng yirik arteriya, kapillyarlar — eng mayda tomirlar. Arteriyalar kislorodli qonni tanaga, venalar kislorodsiz qonni yurakka qaytaradi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'brain',
    label: 'Miya',
    labelEn: 'Brain 3D',
    file: A('models/brain.glb'),
    icon: '🧠',
    category: 'anatomy',
    isProcedural: false,
    isExplodable: false,
    scale: 1.0,
    initialRotation: [0, Math.PI, 0],
    meshNames: [
      {
        name: 'Miya (Encephalon)',
        info: "Markaziy asab tizimining asosiy organi. Og'irligi ~1400g, 86 milliard neyron. Fikrlash, xotira, harakat va barcha tana funksiyalarini boshqaradi.",
      },
    ],
    meshColors: null,
    parts: {},
    aiContext: "Bu 3D miya modeli. Asosiy qismlar: frontal lob (fikrlash), parietal (sezgi), temporal (xotira, nutq), oksipital (ko'rish), miyacha (muvozanat), miya poyasi (nafas, yurak). Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'heart',
    label: 'Yurak',
    labelEn: 'Heart',
    file: null,
    icon: '❤️',
    category: 'anatomy',
    // OlamLab yangi versiyasining modeli (src/olam) — har bir qism alohida tanlanadi
    olam: 'heart',
    isProcedural: false,
    isExplodable: true,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: null,
    meshColors: null,
    parts: OLAM['heart'].parts,
    aiContext: "Bu realistik yurak (Cor) 3D modeli. 4 ta kamera: o'ng va chap bo'lmalar, o'ng va chap qorinchalar. Minutiga 60-80 marta uradi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  {
    id: 'eye', label: "Ko'z", labelEn: 'Human Eye', file: null, icon: '👁️', category: 'anatomy',
    olam: 'eye', isProcedural: false, isExplodable: true, scale: 1.0, initialRotation: [0, 0, 0],
    meshNames: null, meshColors: null, parts: OLAM.eye.parts,
    aiContext: "Bu o'qi bo'ylab kesilgan inson ko'zi 3D modeli: shox parda, rangdor parda, gavhar, shishasimon tana, to'r parda, ko'rish nervi. Nurlar to'r pardada kichik va teskari tasvir hosil qiladi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  // ═══ KIMYO ═══════════════════════════════════════════════════════════════════
  {
    id: 'bench', label: 'Tajriba stoli', labelEn: 'Chemistry Bench', file: null, icon: '🧪', category: 'chemistry',
    olam: 'bench', isProcedural: false, isExplodable: true, scale: 1.0, initialRotation: [0, 0, 0],
    // "Ajrat" harakati (musht → kaft) bu yerda stakan ICHIGA kiradi
    openLabel: '🔬 Ichiga kirish', closeLabel: '🧪 Stolga qaytish',
    meshNames: null, meshColors: null, parts: {},
    aiContext: "Bu virtual kimyo tajriba stoli: sirka, soda, xlorid kislota, natriy gidroksid, fenolftalein, mis sulfat, kumush nitrat, osh tuzi, magniy, vodorod peroksid, kaliy yodid. Shisha tanlansa, stakanga quyiladi va reaksiya ko'rinadi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber. Xavfli tajribalar faqat o'qituvchi nazoratida bajarilishini eslat.",
  },
  {
    id: 'molecule', label: 'Molekulalar', labelEn: 'Molecules', file: null, icon: '⚛️', category: 'chemistry',
    olam: 'molecule', isProcedural: false, isExplodable: false, scale: 1.0, initialRotation: [0, 0, 0],
    meshNames: null, meshColors: null,
    parts: {
      'el-O': { label: 'Kislorod (O)', info: 'Ikkita kimyoviy bog‘ hosil qiladi. Suvda, havoda va deyarli barcha tirik moddalarda bor.' },
      'el-H': { label: 'Vodorod (H)', info: 'Eng yengil element. Faqat bitta bog‘ hosil qiladi.' },
      'el-C': { label: 'Uglerod (C)', info: 'To‘rtta bog‘ hosil qiladi, shuning uchun hayotning barcha katta molekulalari uglerod asosida qurilgan.' },
      'el-N': { label: 'Azot (N)', info: 'Uchta bog‘ hosil qiladi. Havoning 78 foizi — azot.' },
      bonds:  { label: 'Kimyoviy bog‘lar', info: 'Atomlar umumiy elektron juftlari orqali bog‘lanadi. Qo‘sh bog‘da ikki juft elektron umumiy bo‘ladi.' },
    },
    aiContext: "Bu molekulalar 3D modeli (suv, metan, ammiak, karbonat angidrid, etanol, glyukoza, benzol, kofein). Tuzilmalar PubChem ma'lumotlaridan. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },
  {
    id: 'reaction', label: 'Reaksiyalar', labelEn: 'Reactions', file: null, icon: '💥', category: 'chemistry',
    olam: 'reaction', isProcedural: false, isExplodable: false, scale: 1.0, initialRotation: [0, 0, 0],
    meshNames: null, meshColors: null, parts: {},
    aiContext: "Bu kimyoviy reaksiyalar animatsiyasi: eski bog'lar uziladi, atomlar qayta guruhlanadi, yangi bog'lar hosil bo'ladi. Atomlar soni o'zgarmaydi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },

  // ═══ ASTRONOMIYA ═════════════════════════════════════════════════════════════
  {
    id: 'solar_system',
    label: 'Quyosh Tizimi',
    labelEn: 'Solar System',
    file: null,
    icon: '🪐',
    category: 'astronomy',
    // Protsedural: GLB o'rniga kod bilan chizilgan tizim — har bir sayyora
    // alohida tanlanadi va "Hayvon hujayrasi" kabi ajraladi (explode).
    isProcedural: true,
    isExplodable: true,
    hasAnimation: false,
    scale: 1.0,
    initialRotation: [0, 0, 0],
    meshNames: null,
    meshColors: null,
    parts: {
      sun:      { label: 'Quyosh', info: "Markaziy yulduz. Yadrosida 15 mln °C haroratda vodorod geliyga aylanadi (termoyadro sintezi). Diametri 1.39 mln km — Yerdan 109 barobar katta, tizim massasining 99.86% i." },
      mercury:  { label: 'Merkuriy', info: "Quyoshga eng yaqin sayyora. Ulkan temir yadrosi hajmining ~85% ini egallaydi. Diametri 4880 km, yili 88 kun. Harorat -173°C dan +427°C gacha." },
      venus:    { label: 'Venera', info: "Eng issiq sayyora (+465°C) — qalin CO₂ atmosferasi issiqlikni tutib qoladi. Tuzilishi: temir yadro, mantiya, bazalt po'stloq. Teskari yo'nalishda aylanadi." },
      earth:    { label: 'Yer', info: "Hayot mavjud yagona sayyora. Tuzilishi: temir-nikel yadro (ichki qattiq, tashqi suyuq), mantiya va po'stloq. Yuzasining 71% i suv. Yili 365.25 kun." },
      moon:     { label: 'Oy', info: "Yerning tabiiy yo'ldoshi. Kichik yadro, qalin mantiya va po'stloqdan iborat. Diametri 3474 km, masofa 384 400 km. Okean suv ko'tarilishlarini boshqaradi." },
      mars:     { label: 'Mars', info: "'Qizil sayyora' — temir oksidi rangi. Yadrosi qisman suyuq, po'stlog'ida Olympus Mons — tizimdagi eng baland tog'. Ikki yo'ldosh: Fobos va Deymos." },
      jupiter:  { label: 'Yupiter', info: "Eng katta sayyora — gaz giganti. Qattiq yuzasi yo'q: metall vodorod qatlami va toshli yadro. Katta Qizil Dog' — 300 yillik bo'ron. Diametri 139 820 km." },
      saturn:   { label: 'Saturn', info: "Halqalari bilan mashhur gaz giganti. Yadrosi tosh-muz, ustida metall vodorod. Zichligi suvdan past — suvda suzib yurardi. 80+ yo'ldosh." },
      saturn_ring: { label: 'Saturn halqasi', info: "Muz va tosh bo'laklaridan tashkil topgan halqalar. Kengligi ~280 000 km, qalinligi esa atigi 10 m — 1 km." },
      uranus:   { label: 'Uran', info: "Muz giganti — suv, metan va ammiak muzlari, markazida tosh yadro. Yoniga ag'darilgan holda (98°) aylanadi. Metan tufayli havorang. -224°C." },
      neptune:  { label: 'Neptun', info: "Eng uzoq sayyora — muz giganti, tosh yadroli. Tizimdagi eng kuchli shamollar: 2100 km/soat. Quyosh atrofini 165 yilda aylanadi." },
      pluto:    { label: 'Pluton', info: "Mitti sayyora (2006-yildan). Kuiper kamarida, muz mantiyasi va tosh yadrosi bor. Diametri 2377 km — Oydan kichik. Yili 248 yil." },
    },
    aiContext: "Bu Quyosh tizimi 3D modeli: Quyosh, 8 sayyora, Pluton, Oy va Saturn halqalari. Har bir sayyorani tanlab, ichki tuzilishi (yadro, mantiya, po'stloq) haqida so'rash mumkin. Musht qilib ochilsa sayyoralar ajraladi. Savollarga 2-3 gapda O'ZBEK TILIDA javob ber.",
  },
];

export const DEFAULT_MODEL_ID = 'animal_cell';
