// Kanal postlari, vaqt ketma-ketligida (eskisidan yangisiga). Shu tartibda chiqariladi.
// names: guruhda buyruqni boshqacha yozishsa ham tushunish uchun (/Grand Final, /final ...)
export const EVENTS = [
  { key: 'edtech', title: 'EdTech hakatoni', names: ['ideaton', 'ideathon'] },
  { key: 'navoiy', title: 'Navoiy hakatoni', names: ['navoi'] },
  { key: 'xitoy', who: 'shahzoda', title: 'Xitoy', names: ['china', 'hitoy'] },
  { key: 'final_start', title: 'Grand Final ochilishi, 25-dekabr', names: ['ochilish'] },
  { key: 'grand_final', title: 'Grand Final yakuni, 27-dekabr', names: ['grand', 'final', 'grandfinal'] },
];

// Domen ulangach shu yerda almashtiriladi
export const SITE = process.env.SITE || 'http://165.245.254.126';

// who: kim javob beradi. Username'lar data/members.json da: {"shahzoda": "@..."} (repoga yozilmaydi).
export const PEOPLE = { shahzoda: 'Shahzoda', umidjon: 'Umid', diyor: 'Diyor' };

// Bittadan beriladi. Javoblar data/state.json ga tushadi, saytga o'zi chiqmaydi.
export const QUESTIONS = [
  { id: 'logo', who: ['shahzoda', 'umidjon', 'diyor'], text: "Logotip varianti: qisqa, sodda, zamonaviy, bir ko'rishda esda qoladigan. Rasmga #logo deb yozing." },
  { id: 'ismlar', who: ['shahzoda', 'umidjon', 'diyor'], text: "Ismlar to'g'rimi: Bobojonova Shahzoda, Niyazov Umidjon, Xamrakulov Diyor?" },
  { id: 'domen', text: 'Sayt domeni qaysi?' },
  { id: 'pilot', who: ['shahzoda'], text: "OlamLab qayerda sinalgan? Joyi, sanasi, nechta o'quvchi." },
];

const host = (...h) => (u) => h.includes(u.hostname.replace(/^(www|m|uz|ru)\./, ''));
const linkedin = host('linkedin.com');

// Guruhga tashlangan havolalar: bot o'zi taniydi va saytga chiqaradi.
// member: shaxsiy profil, egasi havoladagi, qatordagi yoki yuboruvchining ismidan aniqlanadi.
export const LINKS = [
  { id: 'shahzoda', label: 'Shahzoda LinkedIn', member: /sha(h|x)zoda|шахзода/i },
  { id: 'umidjon', label: 'Umidjon LinkedIn', member: /umid|умид/i },
  { id: 'diyor', label: 'Diyor LinkedIn', member: /diyor(?!bek)|диёр(?!бек)/i },
  { id: 'linkedin', who: 'diyor', label: 'OlamLab loyihasining LinkedIn sahifasi', match: (u) => linkedin(u) && /^\/(company|school|showcase)\/[^/]+/.test(u.pathname) },
  { id: 'youtube', who: 'diyor', label: 'OlamLab loyihasining YouTube sahifasi', match: (u) => host('youtube.com')(u) && /^\/(@|channel\/|c\/)/.test(u.pathname) },
  { id: 'instagram', who: 'diyor', label: 'OlamLab loyihasining Instagram sahifasi', match: (u) => host('instagram.com')(u) && /^\/[\w.]+\/?$/.test(u.pathname) },
];
export const isProfile = (u) => linkedin(u) && /^\/in\/[^/]+/.test(u.pathname);
