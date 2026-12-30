// Every sentence visitors read, in both languages. English is the default; Mongolian lives under /mn/.
export const LANGS = ['en', 'mn'];
const plural = (n) => `${n} ${n === 1 ? 'cheat' : 'cheats'}`;
const names = (t, n) => t.keys.slice(0, n).map((k) => k.name).join(', ');
export const T = {
  en: {
    brand: 'Ganbaa Elmer Trainer', nav: ['Games', 'Try it', 'How to use', 'FAQ'], other: 'Монгол', skip: 'Skip to games',
    homeTitle: 'Free Trainers for Single-Player PC Games | Ganbaa Elmer Trainer',
    homeAbout: 'Free trainers for single-player PC games. Unlimited health, ammo and more, switched on with one key. No installation, no account.',
    h1: 'Free trainers for single-player PC games',
    soonTitle: (t) => `${t.title} Trainer: Coming Soon${t.platform ? ` for ${t.platform}` : ''}`, soonAbout: (t) => `A free ${t.title} trainer is in the works${t.platform ? ` for ${t.platform}` : ''}. Single-player only. It will be here as soon as it is ready.`,
    title: (t) => `${t.title} Trainer ${t.version}: ${plural(t.keys.length)}${t.platform ? ` for ${t.platform}` : ''}`,
    about: (t) => `Free ${t.title} trainer for ${`${t.platform} version ${t.gameVersion}`.trim()}. ${names(t, 3)}${t.keys.length > 3 ? ` and ${t.keys.length - 3} more` : ''}. Single-player only, nothing to install.`,
    count: plural, status: { stable: 'Working', beta: 'In testing', broken: 'Being fixed', soon: 'Coming soon' }, making: 'In the works', download: 'Download trainer', soon: 'File coming soon', details: 'Details',
    pickGame: 'Choose a game', chosen: 'Selected game', cheats: 'Cheats', try: 'Press a numpad key to try the menu. This is only a preview; the cheats work in the trainer itself.',
    updated: { today: 'Updated today', yesterday: 'Updated yesterday', days: (n) => `Updated ${n} days ago`, on: (d) => `Updated ${d}` },
    games: 'Games', find: 'Search for a game', all: 'All', newest: 'Newest', az: 'A to Z', none: 'No trainer by that name yet. Try another word.',
    next: 'Next game', nextText: 'More trainers are on the way.', ask: 'Request a game', empty: 'The first trainer is coming soon',
    what: 'What is a trainer?', whatText: 'A trainer is a small Windows program that runs next to your game. It can stop your health from dropping, keep your ammo full or slow down time. Press a key to turn a cheat on and press it again to turn it off. Your game files are never changed.',
    play: {
      text: 'Try one here. Drones shoot at you and ammo is short. Press the lit keys, on this page or on your own numpad.', pad: 'Numpad', game: 'A small shooting game that shows what each cheat does', start: 'Play', again: 'Play again', resume: 'Continue', sound: ['Sound on', 'Sound off'],
      hp: 'Health', ammo: 'Ammo', score: 'Score', reloading: 'Reloading…', aim: 'Move to aim, hold to shoot.', low: 'Your health is running low. Press 1.', empty: 'You are out of ammo. Press 2.', reload: 'Reloading takes time. Press 3 to skip it.',
      on: (n) => `${n} is on.`, off: (n) => `${n} is off.`, speed: (x) => `Game speed is ${x}×.`, all: 'Everything is on. That is all a trainer does.', over: (s) => `You lasted ${s} seconds.`, overHint: 'Press 1 for Unlimited Health, then play again.', best: (n) => `Best without cheats: ${n}.`,
      keys: { 1: ['Health', 'Unlimited Health'], 2: ['Ammo', 'Unlimited Ammo'], 3: ['No reload', 'No Reload'], 4: ['Damage', 'Super Damage'], 5: ['Stealth', 'Stealth Mode'], 6: ['Big targets', 'Big Targets'], '+': ['Faster', 'Game Speed +'], '-': ['Slower', 'Game Speed −'] },
    },
    how: 'How to use it', steps: [['Download and unzip', 'There is one .exe file inside. Nothing to install.'], ['Start your game', 'Open the trainer before or after the game. The status changes to Active when you are in play.'], ['Press a numpad key', 'NumLock must be on. A high beep means on, a low beep means off.'], ['Close it when you finish', 'Closing the trainer turns every cheat off and puts the game back to normal.']],
    faq: 'FAQ', qa: [
      ['Why does Windows warn me about the file?', 'The file is not signed, and it writes to the memory of another program. Both make SmartScreen and antivirus programs suspicious. Compare the file’s SHA-256 with the one on the game’s page, and only open it if they match and you trust where it came from. You do not need to turn your antivirus off.'],
      ['Can I use a trainer online?', 'No. These trainers are for single-player only. Using one online spoils the game for other people and can get you banned.'],
      ['The trainer says access denied. What now?', 'Close it, right-click the .exe file and choose Run as administrator.'],
      ['My keyboard has no numpad. Can I still use it?', 'Yes. Click a cheat in the trainer window to turn it on or off.'],
      ['The game was updated and a cheat stopped working.', 'A cheat marked N/A does not fit the new version of the game. The game’s page shows which version the trainer was made for.'],
    ],
    contact: 'Contact', legal: 'A free personal project. Not affiliated with or endorsed by any game’s developer or publisher. Game names and pictures belong to their owners.', admin: 'Admin',
    notes: 'Before you use it', official: 'The game on Steam', film: 'Official trailer', watch: 'Watch the trailer', close: 'Close', file: 'File', news: 'What’s new', more: 'Other games', key: 'Numpad',
    specs: { store: 'Store', game: 'Game version', trainer: 'Trainer version', updated: 'Updated', system: 'System', file: 'File', sha: 'SHA-256' }, copy: 'Copy SHA-256', copied: 'Copied', copyFail: 'Could not copy', failed: 'The game could not be loaded. Check your connection and reload the page.',
  },
  mn: {
    brand: 'Ganbaa Elmer Trainer', nav: ['Тоглоом', 'Турших', 'Заавар', 'Асуулт'], other: 'English', skip: 'Тоглоомууд руу очих',
    homeTitle: 'Ганц тоглогчтой PC тоглоомын үнэгүй trainer | Ganbaa Elmer Trainer',
    homeAbout: 'Ганц тоглогчтой PC тоглоомын үнэгүй trainer. Дуусдаггүй амь, сум гэх мэт боломжийг нэг товчоор асаана. Суулгах, бүртгүүлэх шаардлагагүй.',
    h1: 'Ганц тоглогчтой PC тоглоомын үнэгүй trainer',
    soonTitle: (t) => `${t.title} trainer: удахгүй${t.platform ? `, ${t.platform}` : ''}`, soonAbout: (t) => `${t.title} тоглоомын үнэгүй trainer хийгдэж байна. Зөвхөн ганц тоглогчтой горимд. Бэлэн болмогц эндээс татна.`,
    title: (t) => `${t.title} trainer ${t.version}: ${t.keys.length} боломж${t.platform ? `, ${t.platform}` : ''}`,
    about: (t) => `${t.title} тоглоомын үнэгүй trainer, ${`${t.platform} ${t.gameVersion}`.trim()} хувилбарт. ${names(t, 3)} зэрэг ${t.keys.length} боломжтой. Зөвхөн ганц тоглогчтой горимд, суулгах шаардлагагүй.`,
    count: (n) => `${n} боломж`, status: { stable: 'Ажиллаж байгаа', beta: 'Туршилтын', broken: 'Засварлаж байгаа', soon: 'Удахгүй' }, making: 'Хийж байна', download: 'Trainer татах', soon: 'Файл удахгүй', details: 'Дэлгэрэнгүй',
    pickGame: 'Тоглоом сонгох', chosen: 'Сонгосон тоглоом', cheats: 'Боломжууд', try: 'Numpad-аа дараад цэсийг туршаад үзээрэй. Энд зөвхөн харагдана, жинхэнээсээ trainer дотор ажиллана.',
    updated: { today: 'Өнөөдөр шинэчилсэн', yesterday: 'Өчигдөр шинэчилсэн', days: (n) => `${n} хоногийн өмнө шинэчилсэн`, on: (d) => `Шинэчилсэн: ${d}` },
    games: 'Тоглоомууд', find: 'Тоглоомын нэрээр хайх', all: 'Бүгд', newest: 'Шинэ нь эхэндээ', az: 'Нэрээр', none: 'Ийм нэртэй trainer алга. Өөр үгээр хайгаад үзээрэй.',
    next: 'Дараагийн тоглоом', nextText: 'Удахгүй нэмэгдэнэ.', ask: 'Тоглоом санал болгох', empty: 'Эхний trainer удахгүй нэмэгдэнэ',
    what: 'Trainer гэж юу вэ?', whatText: 'Trainer бол тоглоомтой чинь зэрэг ажилладаг жижигхэн Windows программ. Амь багасахгүй, сум дуусахгүй, цаг удаан урсдаг болгож чадна. Товч дарахад асаж, дахин дарахад унтарна. Тоглоомын файлд огт хүрдэггүй.',
    play: {
      text: 'Эндээс шууд туршаад үз. Дронууд чам руу буудна, сум хязгаартай. Гэрэлтэй товчнуудыг эндээс эсвэл өөрийнхөө numpad-аас дараарай.', pad: 'Numpad', game: 'Боломж бүр юу хийдгийг харуулах жижиг буудлагын тоглоом', start: 'Тоглох', again: 'Дахин тоглох', resume: 'Үргэлжлүүлэх', sound: ['Дуутай', 'Дуугүй'],
      hp: 'Амь', ammo: 'Сум', score: 'Оноо', reloading: 'Цэнэглэж байна…', aim: 'Хулганаар онилж, дараад буудна.', low: 'Амь багасаж байна. 1-ийг дар.', empty: 'Сум дууслаа. 2-ыг дар.', reload: 'Цэнэглэхэд хугацаа ордог. 3-ыг дарвал цэнэглэхгүй.',
      on: (n) => `${n} аслаа.`, off: (n) => `${n} унтарлаа.`, speed: (x) => `Тоглоомын хурд ${x}×.`, all: 'Бүгд аслаа. Trainer яг ингэж ажилладаг.', over: (s) => `${s} секунд тэслээ.`, overHint: '1-ийг дарж Unlimited Health асаагаад дахин тогло.', best: (n) => `Cheat-гүй дээд оноо: ${n}.`,
      keys: { 1: ['Амь', 'Unlimited Health'], 2: ['Сум', 'Unlimited Ammo'], 3: ['Цэнэг', 'No Reload'], 4: ['Хүч', 'Super Damage'], 5: ['Далд', 'Stealth Mode'], 6: ['Том бай', 'Big Targets'], '+': ['Хурдан', 'Game Speed +'], '-': ['Удаан', 'Game Speed −'] },
    },
    how: 'Яаж ашиглах вэ', steps: [['Татаж аваад задал', 'Дотор нь нэг exe файл бий. Суулгах шаардлагагүй.'], ['Тоглоомоо асаа', 'Trainer-ээ өмнө нь ч, дараа нь ч нээж болно. Тоглолт эхлэхэд төлөв нь Active болно.'], ['Numpad дар', 'NumLock асаалттай байх ёстой. Өндөр дуу гарвал ассан, нам дуу гарвал унтарсан гэсэн үг.'], ['Дуусаад хаа', 'Trainer-ээ хаахад бүх өөрчлөлт буцаж, тоглоом хэвийн болно.']],
    faq: 'Асуулт', qa: [
      ['Windows яагаад анхааруулаад байна вэ?', 'Файл гарын үсэггүй, өөр программын санах ойд бичдэг болохоор SmartScreen, антивирус сэжиглэж болно. Файлын SHA-256 тоглоомын хуудсан дээрхтэй таарч байгааг шалгаад, хаанаас авснаа мэдэж байгаа үедээ л нээгээрэй. Антивирусээ унтраах хэрэггүй.'],
      ['Онлайнаар тоглож байхдаа ашиглаж болох уу?', 'Болохгүй. Эндэх trainer-ууд зөвхөн ганц тоглогчтой горимд зориулагдсан. Онлайнд ашиглавал бусдын тоглоомыг эвдэж, өөрөө бан авч магадгүй.'],
      ['Trainer дээр access denied гэж гарвал яах вэ?', 'Trainer-ээ хаагаад, exe дээр баруун товч дарж Run as administrator сонго.'],
      ['Гар дээр минь numpad байхгүй. Ашиглаж болох уу?', 'Болно. Trainer-ийн цонхон дээр боломжийн нэр дээр дарж асааж, унтраана.'],
      ['Тоглоом шинэчлэгдээд нэг боломж ажиллахаа больчихлоо.', 'N/A гэсэн мөр тоглоомын шинэ хувилбарт таарахгүй байна гэсэн үг. Ямар хувилбарт зориулсныг тоглоомын хуудсан дээр бичсэн байгаа.'],
    ],
    contact: 'Холбоо барих', legal: 'Хувийн, үнэгүй төсөл. Тоглоомуудын бүтээгч, эзэмшигчидтэй холбоогүй. Тоглоомын нэр, зураг нь эзэмшигчдийнх нь өмч.', admin: 'Админ',
    notes: 'Анхаарах зүйл', official: 'Тоглоом Steam дээр', film: 'Албан ёсны трейлер', watch: 'Трейлер үзэх', close: 'Хаах', file: 'Файл', news: 'Өөрчлөлтүүд', more: 'Бусад тоглоом', key: 'Numpad',
    specs: { store: 'Дэлгүүр', game: 'Тоглоомын хувилбар', trainer: 'Trainer-ийн хувилбар', updated: 'Шинэчилсэн', system: 'Систем', file: 'Файл', sha: 'SHA-256' }, copy: 'SHA-256 хуулах', copied: 'Хуулсан', copyFail: 'Хуулж чадсангүй', failed: 'Тоглоом ачаалагдсангүй. Интернэтээ шалгаад хуудсаа дахин ачаална уу.',
  },
};
/** Text can be a plain string or {en, mn}; a missing translation falls back to the other language. */
export const tx = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.en || v.mn || '' : v || '');
