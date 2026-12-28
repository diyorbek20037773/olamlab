// Kanal postlari, vaqt ketma-ketligida (eskisidan yangisiga). Shu tartibda chiqariladi.
// names: guruhda buyruqni boshqacha yozishsa ham tushunish uchun (/Grand Final, /final ...)
export const EVENTS = [
  { key: 'edtech', title: 'EdTech hakatoni', names: ['ideaton'] },
  { key: 'navoiy', title: 'Navoiy hakatoni', names: ['navoi'] },
  { key: 'xitoy', title: 'Xitoy', names: ['china', 'hitoy'] },
  { key: 'final_start', title: 'Grand Final ochilishi, 25-dekabr', names: ['ochilish'] },
  { key: 'grand_final', title: 'Grand Final yakuni, 27-dekabr', names: ['grand', 'final', 'grandfinal'] },
];

// Bittadan beriladi. Javoblar data/state.json ga tushadi, saytga o'zi chiqmaydi.
export const QUESTIONS = [
  { id: 'ismlar', text: "Ismlar to'g'rimi: Bobojonova Shahzoda, Niyazov Umidjon, Xamrakulov Diyor?" },
  { id: 'domen', text: 'Sayt domeni qaysi?' },
  { id: 'pilot', text: "OlamLab qayerda sinalgan? Joyi, sanasi, nechta o'quvchi." },
];

const host = (...h) => (u) => h.includes(u.hostname.replace(/^(www|m|uz|ru)\./, ''));
const linkedin = host('linkedin.com');

// Guruhga tashlangan havolalar: bot o'zi taniydi va saytga chiqaradi.
// member: shaxsiy profil, egasi havoladagi, qatordagi yoki yuboruvchining ismidan aniqlanadi.
export const LINKS = [
  { id: 'shahzoda', label: 'Shahzoda LinkedIn', member: /sha(h|x)zoda|шахзода/i },
  { id: 'umidjon', label: 'Umidjon LinkedIn', member: /umid|умид/i },
  { id: 'diyor', label: 'Diyor LinkedIn', member: /diyor(?!bek)|диёр(?!бек)/i },
  { id: 'linkedin', label: 'OlamLab LinkedIn', match: (u) => linkedin(u) && /^\/(company|school|showcase)\/[^/]+/.test(u.pathname) },
  { id: 'youtube', label: 'OlamLab YouTube', match: (u) => host('youtube.com')(u) && /^\/(@|channel\/|c\/)/.test(u.pathname) },
  { id: 'instagram', label: 'OlamLab Instagram', match: (u) => host('instagram.com')(u) && /^\/[\w.]+\/?$/.test(u.pathname) },
];
export const isProfile = (u) => linkedin(u) && /^\/in\/[^/]+/.test(u.pathname);
