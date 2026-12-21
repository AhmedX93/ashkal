(() => {
  'use strict';

  const DATA = window.APP_DATA;
  const LETTERS = DATA.letters;
  const DIAC = /[ً-ْـ]/;
  const NONCONNECT = new Set('اأإآدذرزوؤةءى');
  const ZWJ = '‍';
  const T = 'ـ';
  const LOC_LABEL = { start: 'في أول الكلمة', middle: 'في وسط الكلمة', end: 'في آخر الكلمة' };
  const LOC_SHORT = { start: 'أول الكلمة', middle: 'وسط الكلمة', end: 'آخر الكلمة' };
  const CORE_GAMES = [
    { id: 'where', cls: 'm-where', ico: 'lens', title: 'أين الحرف؟', desc: 'هل الحرف في أول الكلمة أم وسطها أم آخرها؟' },
    { id: 'shape', cls: 'm-shape', ico: 'puzzle', title: 'أكمل الكلمة', desc: 'اختر شكل الحرف المناسب للمكان الفارغ' },
    { id: 'color', cls: 'm-color', ico: 'palette', title: 'لوّن الصورة', desc: 'لوّن رسمة الحرف بألوانها' },
    { id: 'sort', cls: 'm-sort', ico: 'basket', title: 'رتّب الكلمات', desc: 'اسحب كل صورة إلى السلة المناسبة' },
    { id: 'build', cls: 'm-build', ico: 'blocks', title: 'كوّن الكلمة', desc: 'اختر الحرف بحركته الصحيحة لتكوّن الكلمة' },
    { id: 'trace', cls: 'm-trace', ico: 'pencil', title: 'اكتب الحرف', desc: 'مرّر إصبعك على الحرف بكل أشكاله' },
    { id: 'maze', cls: 'm-maze', ico: 'maze', title: 'متاهة الكلمات', desc: 'امشِ في المتاهة إلى صورة الكلمة' },
    { id: 'room', cls: 'm-room', ico: 'room', title: 'رتّب غرفتك', desc: 'اكتب كلمات الحرف لترتّب الغرفة' },
    { id: 'farm', cls: 'm-farm', ico: 'farm', title: 'مزرعتي', desc: 'أجب عن أسئلة الحرف لتكسب الذهب وتبني مزرعتك' },
    { id: 'space', cls: 'm-space', ico: 'planet', title: 'صائد الكويكبات', desc: 'اضرب الكويكب الذي عليه صورة الكلمة' },
    { id: 'race', cls: 'm-race', ico: 'car', title: 'سباق الحروف', desc: 'سُق العربية على صور كلمات الحرف' },
    { id: 'puzzle', cls: 'm-jigsaw', ico: 'jigsaw', title: 'تركيب الصور', desc: 'رتّب القطع لتكتمل صورة الكلمة' },
    { id: 'memory', cls: 'm-memory', ico: 'memory', title: 'لعبة الذاكرة', desc: 'اقلب البطاقات وابحث عن الصورتين المتشابهتين' },
    { id: 'recall', cls: 'm-recall', ico: 'recall', title: 'تذكّر الصور', desc: 'شاهد خمس صور ثم اخترها من بين كل الصور' },
    { id: 'read', cls: 'm-read', ico: 'mic', title: 'اقرأ الكلمة', desc: 'اقرأ الكلمة بالتشكيل في الميكروفون' },
  ];
  const WORDS = window.WORDS_DATA || [];
  // the picture games of the PowerPoint file (scenes.js), available for every letter
  const SCENES = window.SCENES || { list: [] };
  const SCENE_GAMES = SCENES.list.map((g) => Object.assign({ scene: true }, g));
  const GAMES = CORE_GAMES.concat(SCENE_GAMES);
  // the colouring game and the maze are listed with the adventure games
  const ADVENTURE_CORE = ['color', 'maze', 'room', 'farm', 'space', 'race', 'puzzle', 'memory', 'recall', 'read'];
  // illustrated icon and card colours of every adventure game
  const SCENE_ART = {
    's-rabbits': ['rabbit', '#ffeef6', '#ffd3e6'], 's-ships': ['sailboat', '#e4f5ff', '#bfe6ff'],
    's-archery': ['archery', '#fff1e4', '#ffd8b5'],
    's-planes': ['plane', '#e8f4ff', '#c4e2ff'],
    's-sea': ['fish', '#e2f8ff', '#b6ecfb'], 's-goal': ['goal', '#e8fbef', '#c2f0d2'], 's-range': ['crosshair', '#ffeceb', '#ffcfcb'],
    's-space': ['planet', '#ece9ff', '#d3ccff'],
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const view = $('#view');
  const viewAppend = view.append.bind(view);
  view.append = (...kids) => viewAppend(...kids.flat().filter((k) => k != null));   // skip empty parts
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
    return e;
  };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- progress ---------------- */
  // the free sample (sample.js sets __SAMPLE): only the first FREE letters open, and it needs no activation
  const SAMPLE = !!window.__SAMPLE;
  const FREE = SAMPLE ? 3 : LETTERS.length;
  const KEY = SAMPLE ? 'hadiqat-alarabiya-sample-v1' : 'ashkal-alhuruf-v1';
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  if (store.sound === undefined) store.sound = true;
  // avatars are pictures from the games (old profiles may still hold an emoji)
  const AVATARS = ['rabbit_happy', 'rabbit', 'girl_happy', 'keeper', 'bee', 'bf_pink', 'bf_blue', 'bf_purple', 'bf_green', 'ship', 'plane1', 'ball', 'apple', 'planet3', 'planet6', 'flake'];
  const avatar = (a, cls = '') => (a === 'boy' || a === 'girl'
    ? el('span', { class: 'avatar face ' + cls }, el('img', { src: 'portraits/' + a + '_face.webp', alt: '' }))
    : /^[a-z0-9_]+$/.test(a || '')
    ? el('span', { class: 'avatar ' + cls }, el('img', { src: 'scenes/' + a + '.webp', alt: '' }))
    : el('span', { class: 'avatar emoji ' + cls }, a || ''));
  const iconEl = (name, cls = '') => el('span', { class: 'ic-wrap ' + cls, html: window.icon ? window.icon(name) : '' });
  const secTitle = (ic, text, extra) => el('h2', { class: 'section-title' }, iconEl(ic), el('span', {}, text), extra || null);
  // three small stars, filled up to n
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.8-4.5 6.5-.8z"/></svg>';
  const starRow = (n, cls = '') => el('span', { class: 'star-row ' + cls, 'aria-label': n + ' من 3 نجوم', html: [0, 1, 2].map((k) => `<i class="${k < n ? 'on' : ''}">${STAR}</i>`).join('') });
  const newProfile = (name, avatar, progress) => ({
    id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name, avatar, level: 'normal',
    progress: progress || {}, stats: { letters: {}, conf: {}, time: 0 }, stickers: [], created: Date.now(),
  });
  // children: every child has its own stars, stickers, level and mistakes
  store.profiles = store.profiles || [];
  if (!store.profiles.length) store.profiles.push(newProfile('بطل', 'rabbit_happy', store.progress));
  // the default name was «البطل» before; children who still have it get the new one
  store.profiles.forEach((p) => { if (p.name === 'البطل') p.name = 'بطل'; });
  delete store.progress;
  if (!store.profiles.some((p) => p.id === store.current)) store.current = store.profiles[0].id;
  // children saved with the old emoji avatars get the matching new picture
  const OLD_AV = ['🦁', '🐯', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵', '🦄', '🐢', '🐬', '🦋', '🐱', '🐶', '🐧', '🐝'];
  store.profiles.forEach((p) => { if (!AVATARS.includes(p.avatar) && p.avatar !== 'boy' && p.avatar !== 'girl') p.avatar = AVATARS[Math.max(0, OLD_AV.indexOf(p.avatar))]; });
  // the child's picture is the boy or the girl once that is known (older children keep their old picture until then)
  const avOf = (p) => p.gender || p.avatar;
  const prof = () => store.profiles.find((p) => p.id === store.current) || store.profiles[0];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode */ } };
  save();
  const gameStars = (li, gid, p = prof()) => (p.progress[li] || {})[gid] || 0;
  const letterStars = (li, p = prof()) => Math.floor(GAMES.reduce((s, g) => s + gameStars(li, g.id, p), 0) / GAMES.length);
  // a letter is finished when the child has 2+ stars in at least 8 of its games
  const letterDone = (li, p = prof()) => GAMES.filter((g) => gameStars(li, g.id, p) >= 2).length >= 8;
  const totalStars = (p = prof()) => LETTERS.reduce((s, _, i) => s + GAMES.reduce((t, g) => t + gameStars(i, g.id, p), 0), 0);
  // letters finished before the stickers existed still earn their sticker
  store.profiles.forEach((p) => LETTERS.forEach((_, i) => { if (letterDone(i, p) && !p.stickers.includes(i)) p.stickers.push(i); }));
  function recordStars(li, gid, stars) {
    const p = prof();
    const wasDone = letterDone(li);
    const lp = (p.progress[li] = p.progress[li] || {});
    const best = Math.max(lp[gid] || 0, stars);
    const improved = best > (lp[gid] || 0);
    lp[gid] = best;
    const newSticker = !wasDone && letterDone(li) && !p.stickers.includes(li);
    if (newSticker) p.stickers.push(li);
    save();
    updateTotal();
    return { improved, newSticker };
  }
  // every answer is remembered, so the report can show what the child confuses
  function track(li, ok, right, chosen) {
    if (li == null || li < 0) return;
    if (GP && GP.playing) groupAnswer(ok);
    const s = prof().stats;
    const r = (s.letters[li] = s.letters[li] || { ok: 0, bad: 0 });
    if (ok) r.ok++; else r.bad++;
    if (!ok && right && chosen && right !== chosen) { const k = right + '|' + chosen + '|' + li; s.conf[k] = (s.conf[k] || 0) + 1; }
    s.last = Date.now();
    save();
  }
  const updateTotal = () => {
    $('#starTotal b').textContent = totalStars();
    const p = prof();
    $('#btnChild').replaceChildren(avatar(avOf(p), 'av'), el('span', { class: 'nm' }, p.name));
    // the logo next to the title is the child's own character
    const g = heroOf(p);
    $('.brand').src = g ? `portraits/${g}_face.webp` : 'scenes/rabbit_happy.webp';
    $('.brand').classList.toggle('face', !!g);
  };
  // the boy or the girl the child chose (older profiles may have neither)
  const heroOf = (p) => (p.gender === 'boy' || p.gender === 'girl' ? p.gender : p.avatar === 'boy' || p.avatar === 'girl' ? p.avatar : null);
  // levels: easy = fewer and more different choices, slower; hard = more choices, faster
  const LEVELS = { easy: { name: 'سهل', n: -1, speed: 0.75, time: 60 }, normal: { name: 'متوسط', n: 0, speed: 1, time: 45 }, hard: { name: 'صعب', n: 1, speed: 1.3, time: 35 } };
  // the class room this device has joined (see group play); its game is played on the teacher's level
  let GP = null;
  const lvlId = () => (GP && GP.playing && LEVELS[GP.playing.level] ? GP.playing.level : prof().level);
  const level = () => LEVELS[lvlId()] || LEVELS.normal;
  const nOpts = (base) => Math.max(2, Math.min(4, base + level().n));

  /* ---------------- sound ---------------- */
  const sfx = {
    correct: new Audio('sounds/correct.mp3'),
    wrong: new Audio('sounds/wrong.mp3'),
  };
  sfx.correct.volume = 0.25;   // the "correct" jingle was too loud
  sfx.wrong.volume = 0.6;
  // looping background sounds of the picture games (sea, birds, ...)
  function ambient(name, vol = 0.18) {
    if (!store.sound) return null;
    const a = new Audio(`sounds/${name.includes('.') ? name : name + '.mp3'}`);
    a.loop = true; a.volume = vol;
    const p = a.play(); if (p) p.catch(() => {});
    return a;
  }
  function sound(name, vol = 0.5) {
    if (!store.sound) return;
    const a = new Audio(`sounds/${name}.mp3`);
    a.volume = vol;
    const p = a.play(); if (p) p.catch(() => {});
  }
  let actx = null;
  function tone(freqs, dur = 0.12, type = 'triangle', gap = 0.09, vol = 0.18) {
    if (!store.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        const t0 = actx.currentTime + i * gap;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g).connect(actx.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
      });
    } catch { /* no audio */ }
  }
  function play(name) {
    if (!store.sound) return;
    const a = sfx[name];
    if (a) {
      try { a.currentTime = 0; const p = a.play(); if (p) p.catch(() => tone(name === 'correct' ? [660, 880] : [220, 160], 0.18, 'triangle', 0.09, 0.08)); } catch { /* ignore */ }
    }
  }
  const pop = () => tone([520 + Math.random() * 200], 0.08, 'sine', 0, 0.2);
  const win = () => tone([523, 659, 784, 1046], 0.22, 'triangle', 0.12, 0.2);

  // The machine voice was removed. The games still call say(text) where something should be heard:
  // this is the one place to play the recorded voice-over. Until then nothing is spoken and the
  // "listen" buttons stay hidden (body.no-voice in theme.css); set HAS_VOICE to true with the recordings.
  const HAS_VOICE = false;
  document.body.classList.toggle('no-voice', !HAS_VOICE);
  function say(_text) { /* recorded voice-over goes here */ }

  /* ---------------- Arabic helpers ---------------- */
  const isMark = (c) => DIAC.test(c);
  const baseLetters = (w) => [...w].filter((c) => !isMark(c) && c.trim());
  // split a word around its n-th base letter: [before, letterWithMarks, after]
  function splitAt(word, idx) {
    const chars = [...word];
    let count = -1, start = -1, end = chars.length;
    for (let i = 0; i < chars.length; i++) {
      if (!isMark(chars[i]) && chars[i].trim()) {
        count++;
        if (count === idx) start = i;
        else if (count === idx + 1) { end = i; break; }
      }
    }
    if (start < 0) return [word, '', ''];
    return [chars.slice(0, start).join(''), chars.slice(start, end).join(''), chars.slice(end).join('')];
  }
  const connects = (ch) => !NONCONNECT.has(ch);
  function forms(ch) {
    const c = connects(ch);
    return { isolated: ch, initial: c ? ch + T : ch, medial: c ? T + ch + T : T + ch, final: T + ch };
  }
  // every shape that counts as "this letter" (the taa also has its marbuta ة ـة, the alif has إ)
  const EXTRA_FORMS = { 'ت': ['ة', T + 'ة'], 'أ': ['إ'] };
  // look-alikes that are not in the similar list but belong in the games
  const EXTRA_SIMILAR = { 'ي': ['ى'], 'ه': ['ة'], 'أ': ['ل'] };
  // on the easy level the wrong choices are letters that look very different
  const FAR = {};
  function similarFor(L) {
    if (lvlId() !== 'easy') return L.similar.concat(EXTRA_SIMILAR[L.letter] || []);
    if (!FAR[L.letter]) {
      const near = new Set(L.similar.concat(EXTRA_SIMILAR[L.letter] || [], [L.letter]));
      FAR[L.letter] = LETTERS.map((x) => x.letter).filter((c) => !near.has(c));
    }
    return shuffle(FAR[L.letter]).slice(0, 3);
  }
  const extraSimilar = (L) => (lvlId() === 'easy' ? [] : EXTRA_SIMILAR[L.letter] || []);
  function letterGlyphs(L) {
    return [...new Set(Object.values(forms(L.letter)).concat(EXTRA_FORMS[L.letter] || []))];
  }
  function otherGlyphs(L) {
    const mine = new Set(letterGlyphs(L));
    const all = similarFor(L).flatMap((s) => Object.values(forms(s)));
    return [...new Set(all)].filter((g) => !mine.has(g));
  }
  const LOC_FORM = { start: 'initial', middle: 'medial', end: 'final' };
  function targetChar(w, L) {
    const b = baseLetters(w.word);
    return b[w.index] || L.letter;
  }
  // render a word with the target letter in red; keeps joining with zero-width joiners
  function wordNode(w, opts = {}) {
    const [a, m, b] = splitAt(w.word, w.index ?? 0);
    const node = el('span', { class: 'word' });
    const prevJoin = a && connects(baseLetters(a).slice(-1)[0] || '');
    const nextJoin = b && connects(baseLetters(m)[0] || '');
    node.append(a + (prevJoin ? ZWJ : ''));
    if (opts.blank) node.append(el('span', { class: 'blank', 'aria-label': 'فراغ' }));
    else node.append(el('span', { class: opts.fillClass || 'red' }, (prevJoin ? ZWJ : '') + m + (nextJoin ? ZWJ : '')));
    node.append((nextJoin ? ZWJ : '') + b);
    return node;
  }
  const playable = (L) => L.words.filter((w) => w.loc && w.index != null);

  /* ---------------- routing ---------------- */
  let cleanup = null;
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function setTop(title, back) {
    $('#title').textContent = title;
    const b = $('#btnBack');
    b.hidden = !back;
    b.onclick = () => go(back);
  }
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    closeModal();
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    // a game gets the whole width of the screen
    document.body.classList.toggle('game-mode', parts[0] === 'game' || parts[0] === 'review');
    view.innerHTML = '';
    window.scrollTo(0, 0);
    const li = parts[1] != null ? Number(parts[1]) : -1;
    // a student who leaves the group game or its room leaves the room
    if (GP && !(parts[0] === 'join' || (GP.playing && parts[0] === 'game' && li === GP.playing.li && parts[2] === GP.playing.gid))) leaveGroup();
    // copy protection: the program runs only from its exe, and the web site is only for students in a class room
    if (!LAUNCHED) return lockedPage(false);
    if (SAMPLE && (['duel', 'group', 'join'].includes(parts[0]) || (['letter', 'learn', 'game'].includes(parts[0]) && li >= FREE)
      || (parts[0] === 'game' && parts[2] === 'read'))) return fullPage();
    if (!SAMPLE && onSite() && parts[0] !== 'join' && !(GP && GP.playing)) return lockedPage(true);
    if (parts[0] === 'group' && LETTERS[li] && GAMES.some((g) => g.id === parts[2] && !NO_GROUP.has(g.id))) return groupHost(li, parts[2]);
    if (parts[0] === 'join') return joinPage(parts[1] || '');
    if (parts[0] === 'letter' && LETTERS[li]) return letterPage(li);
    if (parts[0] === 'learn' && LETTERS[li]) return learnPage(li);
    if (parts[0] === 'game' && LETTERS[li] && GAME_FN[parts[2]]) return GAME_FN[parts[2]](li);
    if (parts[0] === 'game' && LETTERS[li] && SCENE_GAMES.some((g) => g.id === parts[2])) return SCENES.run(sceneApi, li, parts[2]);
    if (parts[0] === 'profiles') return profilesPage();
    if (parts[0] === 'review') return gameReview();
    if (parts[0] === 'duel') return duelPage();
    if (parts[0] === 'stickers') return stickersPage(parts[1]);
    if (parts[0] === 'cert') return certPage(parts[1]);
    if (parts[0] === 'report') return reportPage();
    if (parts[0] === 'words') return wordsPage(parts[1] || 0);
    return home();
  }
  window.addEventListener('hashchange', route);
  // the exe writes a fresh key into launch.js and opens index.html?k=<key>; opening the unpacked files by hand shows a lock
  const LAUNCHED = SAMPLE || location.protocol !== 'file:' || (!!window.__ASHKAL_K && new URLSearchParams(location.search).get('k') === window.__ASHKAL_K);
  // what the sample shows for a letter or a page that is only in the full program
  function fullPage() {
    setTop('حديقة العربية', '#/');
    document.body.classList.remove('game-mode');
    view.append(el('div', { class: 'du-wrap fade-in' }, el('section', { class: 'panel du-panel' },
      iconEl('lock', 'sample-lock'),
      el('h2', {}, 'في النسخة الكاملة'),
      el('p', {}, `هذه عينة مجانية من «حديقة العربية» فيها أول ثلاثة حروف بكل ألعابها. باقي الحروف والتحدي واللعب الجماعي وقراءة الكلمات في النسخة الكاملة.`),
      el('button', { class: 'btn green', onclick: () => go('#/') }, 'العب بحروف العينة'))));
  }
  function lockedPage(site) {
    setTop('حديقة العربية', null);
    document.body.classList.remove('game-mode');
    view.append(el('div', { class: 'du-wrap fade-in' }, el('section', { class: 'panel du-panel' },
      el('h2', {}, site ? 'اللعب الجماعي للطلاب' : 'افتح البرنامج من ملفه'),
      el('p', {}, site
        ? 'هذا الموقع للطلاب الذين يدخلون غرفة اللعب الجماعي برابط من المعلم. اطلب رابط الغرفة أو رقمها من معلمك.'
        : 'شغّل البرنامج من ملف «حديقة العربية» الذي حصلت عليه.'),
      site ? el('button', { class: 'btn green', onclick: () => go('#/join') }, 'ادخل غرفة برقمها') : '')));
  }

  /* ---------------- home ---------------- */
  function home() {
    setTop('حديقة العربية', null);
    const p = prof();
    const ALL = FREE;   // the sample counts only its own letters
    const done = LETTERS.filter((_, i) => i < ALL && letterDone(i)).length;
    const cur = Math.max(0, LETTERS.findIndex((_, i) => !letterDone(i)));
    const bar = el('i');
    view.append(
      el('section', { class: 'hero fade-in' },
        el('div', { class: 'hero-body' },
          el('span', { class: 'hero-kicker' }, avatar(avOf(p), 'sm'), 'مرحبًا بك'),
          el('h2', {}, `أهلًا يا ${p.name}!`),
          el('p', {}, done === ALL ? 'أنهيت كل الحروف! أنت بطل حقيقي.'
            : `أنهيت ${done} من ${ALL} ${ALL > 2 && ALL < 11 ? 'حروف' : 'حرفًا'}، ومحطتك التالية حرف ${LETTERS[cur].name}.`),
          el('div', { class: 'hero-progress' }, el('div', { class: 'progress' }, bar), el('b', {}, `${done} / ${ALL}`)),
          done < ALL ? el('button', { class: 'btn orange hero-cta', onclick: () => go('#/letter/' + cur) }, `تابع الرحلة: حرف ${LETTERS[cur].letter}`) : null)),
      el('div', { class: 'quick-row fade-in' },
        quickTile('bulb', 'مراجعة ذكية', 'أسئلة على الحروف الصعبة', 'q-review', () => go('#/review')),
        SAMPLE ? null : quickTile('trophy', 'تحدَّ صديقك', 'العب مع صديقك عبر الإنترنت', 'q-duel', () => go('#/duel')),
        SAMPLE ? null : quickTile('kids', 'اللعب الجماعي', 'ادخل غرفة الفصل برقمها', 'q-group', () => go('#/join')),
        quickTile('gift', 'ألبوم الملصقات', `${p.stickers.length} من ${ALL} ${ALL > 2 && ALL < 11 ? 'ملصقات' : 'ملصقًا'}`, 'q-stickers', () => go('#/stickers')),
        quickTile('kids', 'الأطفال', `${store.profiles.length} ${store.profiles.length > 2 && store.profiles.length < 11 ? 'أطفال' : 'طفل'}`, 'q-kids', () => go('#/profiles')),
        quickTile('report', 'تقرير ولي الأمر', 'للكبار فقط', 'q-report', () => parentGate(() => go('#/report')))),
      el('section', { class: 'panel journey-panel fade-in' },
        secTitle('map', 'رحلة الحروف', el('small', { class: 'sec-note' }, SAMPLE ? `في هذه العينة المجانية أول ثلاثة حروف` : 'اضغط على أي حرف لتبدأ')),
        journey(cur)));
    requestAnimationFrame(() => { bar.style.width = (100 * done / ALL) + '%'; });
  }

  function quickTile(ic, title, sub, cls, onclick) {
    return el('button', { class: 'quick ' + cls, onclick }, iconEl(ic, 'q-ic'), el('span', { class: 'q-text' }, el('b', {}, title), el('small', {}, sub)));
  }
  // the letters as stations on a winding road; the rabbit stands on the next letter to learn
  function journey(cur) {
    const wrap = el('div', { class: 'journey fade-in' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'road');
    const tiles = LETTERS.map((L, i) => {
      const s = letterStars(i);
      const locked = i >= FREE;
      return el('button', { class: 'station' + (letterDone(i) ? ' done' : '') + (i === cur && !locked ? ' current' : '') + (locked ? ' locked' : ''), 'aria-label': 'حرف ' + L.name, onclick: () => { pop(); go('#/letter/' + i); } },
        el('span', { class: 'glyph' }, L.letter),
        locked ? iconEl('lock', 'st-lock') : starRow(s, 'stars'));
    });
    // no character stands on the letter any more: the blue and violet ring shows it
    wrap.append(svg, ...tiles);
    function layout() {
      const W = wrap.clientWidth;
      if (!W) return;
      const cols = W < 520 ? 3 : W < 860 ? 5 : 7;
      const cell = W / cols, size = Math.min(110, cell * 0.72), rowH = size + 46;
      const pts = tiles.map((t, i) => {
        const r = Math.floor(i / cols), k = i % cols;
        const c = r % 2 === 0 ? k : cols - 1 - k;           // snake: right-to-left, then back
        const x = W - (c + 0.5) * cell;
        const y = r * rowH + size / 2 + 14 + (k % 2 ? 10 : 0);
        Object.assign(t.style, { width: size + 'px', height: size + 'px', left: x - size / 2 + 'px', top: y - size / 2 + 'px' });
        t.querySelector('.glyph').style.fontSize = size * 0.52 + 'px';
        return [x, y];
      });
      const H = Math.ceil(LETTERS.length / cols) * rowH + 30;
      wrap.style.height = H + 'px';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (Math.abs(y1 - y0) > 20) { const dx = (i / cols) % 2 ? 0.55 * cell : -0.55 * cell; d += ` C${x0 + dx},${y0} ${x1 + dx},${y1} ${x1},${y1}`; }
        else d += ` L${x1},${y1}`;
      }
      svg.innerHTML = `<path d="${d}" class="road-bg"/><path d="${d}" class="road-line"/>`;
    }
    const ro = new ResizeObserver(layout);
    ro.observe(wrap);
    cleanup = () => ro.disconnect();
    return wrap;
  }

  /* ---------------- children ---------------- */
  function profilesPage() {
    setTop('الأطفال', '#/');
    const list = el('div', { class: 'kids fade-in' });
    const draw = () => {
      list.replaceChildren(...store.profiles.map((p) => {
        const isCur = p.id === store.current;
        return el('div', { class: 'card kid' + (isCur ? ' current' : '') },
          el('button', { class: 'kid-main', onclick: () => { store.current = p.id; save(); updateTotal(); pop(); go('#/'); } },
            avatar(avOf(p), 'kid-av'),
            el('b', {}, p.name),
            el('div', { class: 'kid-stats' },
              el('span', {}, iconEl('star'), totalStars(p)),
              el('span', {}, iconEl('medal'), LETTERS.filter((_, i) => letterDone(i, p)).length),
              el('span', { class: 'lv' }, (LEVELS[p.level] || LEVELS.normal).name))),
          el('div', { class: 'kid-actions' },
            el('button', { class: 'btn ghost sm', onclick: () => kidForm(p, draw) }, 'تعديل'),
            store.profiles.length > 1 ? el('button', { class: 'btn ghost sm danger', onclick: (e) => {
              const b = e.currentTarget;
              if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'متأكد؟ اضغط مرة أخرى'; return; }
              store.profiles = store.profiles.filter((x) => x !== p);
              if (store.current === p.id) store.current = store.profiles[0].id;
              save(); updateTotal(); draw();
            } }, 'حذف') : null));
      }), el('button', { class: 'card kid add', onclick: () => kidForm(null, draw) }, el('span', { class: 'add-plus' }, '+'), el('b', {}, 'طفل جديد')));
    };
    draw();
    view.append(secTitle('kids', 'من سيلعب الآن؟', el('small', { class: 'sec-note' }, 'اضغط على اسمك')), list);
  }
  function kidForm(p, done) {
    let lvl = p ? p.level : 'normal';
    const name = el('input', { class: 'name-input', maxlength: '20', placeholder: 'اكتب الاسم', value: p ? p.name : '' });
    const lv = el('div', { class: 'levels' }, Object.entries(LEVELS).map(([k, v]) => el('button', { class: 'lv-btn' + (k === lvl ? ' on' : ''), onclick: (e) => { lvl = k; lv.querySelectorAll('.on').forEach((n) => n.classList.remove('on')); e.currentTarget.classList.add('on'); } }, v.name)));
    // boy or girl: it is the child's picture and the hero of the maze game
    let gen = p ? p.gender || null : null;
    const gn = el('div', { class: 'genders' }, [['boy', 'ولد'], ['girl', 'بنت']].map(([k, v]) => el('button', { class: 'gen-btn' + (k === gen ? ' on' : ''), onclick: (e) => { gen = k; gn.classList.remove('shake-it'); gn.querySelectorAll('.on').forEach((n) => n.classList.remove('on')); e.currentTarget.classList.add('on'); } },
      avatar(k, 'gen-av'), el('b', {}, v))));
    openModal(el('div', { class: 'card modal-box kid-form' },
      el('h2', {}, p ? 'تعديل بيانات الطفل' : 'طفل جديد'),
      name, el('p', {}, 'ولد ولا بنت؟'), gn, el('p', {}, 'المستوى:'), lv,
      el('div', { class: 'modal-actions', style: 'margin-top:18px' },
        el('button', { class: 'btn green', onclick: () => {
          const nm = name.value.trim();
          if (!nm) { name.focus(); name.classList.remove('shake-it'); void name.offsetWidth; name.classList.add('shake-it'); return; }
          if (!gen) { gn.classList.remove('shake-it'); void gn.offsetWidth; gn.classList.add('shake-it'); return; }
          if (p) Object.assign(p, { name: nm, level: lvl, gender: gen });
          else { const np = newProfile(nm, gen); np.level = lvl; np.gender = gen; store.profiles.push(np); store.current = np.id; }
          save(); updateTotal(); closeModal(); done();
        } }, 'حفظ'),
        el('button', { class: 'btn ghost', onclick: closeModal }, 'إلغاء'))));
    setTimeout(() => name.focus(), 50);
  }

  // a small question that only grown-ups can answer, to keep children out of the report
  function parentGate(then) {
    const a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 5);
    const inp = el('input', { class: 'name-input', inputmode: 'numeric', placeholder: '؟' });
    const check = () => { if (Number(inp.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) === a * b) { closeModal(); then(); } else { inp.value = ''; inp.classList.remove('shake-it'); void inp.offsetWidth; inp.classList.add('shake-it'); } };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    openModal(el('div', { class: 'card modal-box' },
      iconEl('report', 'modal-ic'), el('h2', {}, 'للكبار فقط'), el('p', {}, `كم حاصل ضرب ${a} × ${b}؟`), inp,
      el('div', { class: 'modal-actions', style: 'margin-top:18px' },
        el('button', { class: 'btn green', onclick: check }, 'دخول'), el('button', { class: 'btn ghost', onclick: closeModal }, 'إلغاء'))));
    setTimeout(() => inp.focus(), 50);
  }

  /* ---------------- letter page ---------------- */
  function formsStrip(L) {
    const ch = L.letter;
    const f = forms(ch);
    const items = connects(ch)
      ? [['منفصل', f.isolated], ['أول', f.initial], ['وسط', f.medial], ['آخر', f.final]]
      : [['منفصل', f.isolated], ['متصل', f.final]];
    if (ch === 'ت') items.push(['مربوطة', 'ة', 'marbuta'], ['مربوطة متصلة', T + 'ة', 'marbuta']);
    return el('div', { class: 'forms-strip' }, items.map(([lbl, g, cls]) => el('div', { class: 'form-chip ' + (cls || '') }, g, el('small', {}, lbl))));
  }
  function gameCard(li, g) {
    const s = gameStars(li, g.id);
    const stars = starRow(s, 'best');
    // adventure games get the same illustrated icon cards as the main games
    const art = g.scene ? SCENE_ART[g.id] || ['star', '#fff3d6', '#ffe0a3'] : null;
    const card = el('button', { class: 'menu-card ' + (g.cls || 'm-scene'), onclick: () => go(`#/game/${li}/${g.id}`) },
      el('div', { class: 'mc-art', style: art ? `background:linear-gradient(145deg, ${art[1]}, ${art[2]})` : null }, iconEl(art ? art[0] : g.ico, 'mc-ic'), stars),
      el('div', { class: 'mc-body' }, el('h3', {}, g.title), el('p', {}, g.desc)));
    // every game can also be played by a whole class: this opens a room for it
    return el('div', { class: 'mc-wrap' }, card, NO_GROUP.has(g.id) || SAMPLE ? null :
      el('button', { class: 'mc-group', title: 'العب مع مجموعة', 'aria-label': 'العب ' + g.title + ' مع مجموعة', onclick: () => go(`#/group/${li}/${g.id}`) },
        iconEl('kids'), el('span', {}, 'مع مجموعة')));
  }
  // the coloring and the farm have no end, and reading aloud has its own level and needs the microphone,
  // so these are not class games
  const NO_GROUP = new Set(['color', 'farm', 'read']);
  // the games a letter has (some need enough words or pictures) that a class can play together
  function gamesFor(li) {
    const L = LETTERS[li];
    return CORE_GAMES.filter((g) => !ADVENTURE_CORE.includes(g.id) && (g.id !== 'build' || buildWords(L).length))
      .concat(CORE_GAMES.filter((g) => ADVENTURE_CORE.includes(g.id) && ((g.id !== 'maze' && g.id !== 'room' && g.id !== 'space' && g.id !== 'race' && g.id !== 'puzzle' ) || wordsOf(L).filter((w) => w.image).length >= 2) && (g.id !== 'memory' || memoryWords(L).length >= 3) && (g.id !== 'recall' || memoryWords(L).length >= RECALL_MIN) && (g.id !== 'read' || readWords(L).length) && (g.id !== 'color' || colorPicsOf(L).length)), SCENE_GAMES).filter((g) => !NO_GROUP.has(g.id));
  }
  function letterPage(li) {
    const L = LETTERS[li];
    setTop('حرف ' + L.name, '#/');
    say('حرف ' + L.name);
    view.append(
      el('section', { class: 'card letter-head fade-in' },
        el('div', { class: 'big-letter' }, L.letter),
        el('div', {},
          el('h2', {}, 'حرف ' + L.name),
          el('p', {}, 'أشكال الحرف في الكلمة:'),
          formsStrip(L))),
      secTitle('book', 'تعلّم والعب'),
      el('div', { class: 'menu-grid fade-in' },
        el('button', { class: 'menu-card m-learn', onclick: () => go('#/learn/' + li) },
          el('div', { class: 'mc-art' }, iconEl('book', 'mc-ic')),
          el('div', { class: 'mc-body' }, el('h3', {}, 'تعلّم الحرف'), el('p', {}, 'شاهد أشكال الحرف وكلماته بالصور'))),
        CORE_GAMES.filter((g) => !ADVENTURE_CORE.includes(g.id) && (g.id !== 'build' || buildWords(L).length)).map((g) => gameCard(li, g))),
      secTitle('star', 'ألعاب المغامرات'),
      el('div', { class: 'menu-grid fade-in' },
        CORE_GAMES.filter((g) => ADVENTURE_CORE.includes(g.id) && !(SAMPLE && g.id === 'read') && ((g.id !== 'maze' && g.id !== 'room' && g.id !== 'space' && g.id !== 'race' && g.id !== 'puzzle' ) || wordsOf(L).filter((w) => w.image).length >= 2) && (g.id !== 'memory' || memoryWords(L).length >= 3) && (g.id !== 'recall' || memoryWords(L).length >= RECALL_MIN) && (g.id !== 'read' || readWords(L).length) && (g.id !== 'color' || colorPicsOf(L).length)).map((g) => gameCard(li, g)),
        SCENE_GAMES.map((g) => gameCard(li, g))));
  }

  /* ---------------- learn ---------------- */
  function learnPage(li) {
    const L = LETTERS[li];
    setTop('تعلّم حرف ' + L.name, '#/letter/' + li);
    const groups = { start: [], middle: [], end: [], marbuta: [] };
    const isMarbuta = (w) => targetChar(w, L) === 'ة';
    L.words.forEach((w) => { if (w.loc) groups[isMarbuta(w) ? 'marbuta' : w.loc].push(w); });
    const f = forms(L.letter);
    // harakat rows from the original lesson, placed by where the tatweel is
    const marks = { isolated: [], start: [], middle: [], end: [], marbuta: [] };
    const seen = new Set();
    for (const fm of L.forms) {
      const t0 = fm.items[0] || '';
      const lead = t0.startsWith(T), trail = t0.replace(/[ً-ْ]+$/, '').endsWith(T) && t0.replace(/^ـ+/, '').length > 2;
      const loc = t0.includes('ة') ? 'marbuta' : lead && trail ? 'middle' : lead ? 'end' : trail ? 'start' : 'isolated';
      const key = loc + fm.items.join();
      if (seen.has(key)) continue;
      seen.add(key);
      marks[loc].push(fm.items.map((t) => t.replace(/ـ{3,}/g, 'ـــ')));
    }
    const markRow = (rows) => rows.map((items) => el('div', { class: 'forms-strip', style: 'margin:0 0 14px' },
      items.map((t) => el('div', { class: 'form-chip' }, t))));
    view.append(el('section', { class: 'card letter-head fade-in' },
      el('div', { class: 'big-letter' }, L.letter),
      el('div', {}, el('h2', {}, 'حرف ' + L.name), el('p', {}, HAS_VOICE ? 'اضغط على أي صورة لتسمع الكلمة.' : 'انظر إلى الصور والكلمات.'), formsStrip(L),
        marks.isolated.length ? el('div', { style: 'margin-top:12px' }, el('p', {}, 'الحرف مع الحركات:'), markRow(marks.isolated)) : null)));
    for (const loc of ['start', 'middle', 'end', 'marbuta']) {
      if (!groups[loc].length) continue;
      const mb = loc === 'marbuta';
      const glyph = mb ? 'ة  ـة' : f[LOC_FORM[loc]];
      view.append(el('section', { class: 'card learn-section fade-in' + (mb ? ' marbuta-sec' : '') },
        el('h3', {}, el('span', { class: 'form-chip' }, glyph), mb ? 'التاء المربوطة' : 'الحرف ' + LOC_LABEL[loc]),
        el('p', { class: 'hint' }, mb
          ? 'التاء المربوطة تأتي في آخر الكلمة فقط: تُكتب «ة» بعد حرف لا يتصل، و«ـة» بعد حرف يتصل.'
          : `انظر إلى الحرف الأحمر ${LOC_LABEL[loc]}`),
        markRow(marks[loc]),
        el('div', { class: 'word-row' }, groups[loc].map((w) => {
          const card = el('button', { class: 'word-card', onclick: () => { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); pop(); say(w.word); } },
            el('img', { src: w.image, alt: w.word, loading: 'lazy' }), wordNode(w));
          return card;
        }))));
    }
    view.append(el('div', { style: 'text-align:center;margin-top:26px' },
      el('button', { class: 'btn orange', onclick: () => go(`#/game/${li}/where`) }, 'هيا نلعب!')));
  }

  /* ---------------- shared game shell ---------------- */
  function dotsBar(n) {
    const d = el('div', { class: 'dots' }, Array.from({ length: n }, () => el('i')));
    return { node: d, set(i, cls) { d.children[i].className = cls; } };
  }
  const starsFor = (score, total) => (score / total >= 0.9 ? 3 : score / total >= 0.6 ? 2 : 1);
  function rounds(L, n) {
    const ws = playable(L);
    if (!ws.length) return [];
    let out = [];
    while (out.length < n) out = out.concat(shuffle(ws));
    return out.slice(0, Math.min(n, Math.max(ws.length, 6)));
  }
  // the child's own hero (boy or girl), cheering on the result card
  function heroMascot(stars) {
    const who = heroOf(prof()) || 'boy';
    const anim = stars >= 2 ? 'happy' : 'sad';
    const n = HERO_FRAMES[anim];
    return el('div', { class: 'mascot-modal hero-modal', style: `background-image:url(${heroSrc(who, anim)});background-size:${n * 100}% 100%;--hero-end:${(n / (n - 1)) * 100}%;--hero-steps:${n}` });
  }
  function finish(li, gid, stars, line) {
    if (li == null || li < 0) return finishReview(stars, line);
    if (GP && GP.playing && GP.playing.li === li && GP.playing.gid === gid) { recordStars(li, gid, stars); return groupDone(stars); }
    const { improved, newSticker } = recordStars(li, gid, stars);
    if (stars >= 2) { win(); confetti(); }
    const L = LETTERS[li];
    const next = GAMES[GAMES.findIndex((g) => g.id === gid) + 1];
    openModal(el('div', { class: 'card modal-box' },
      heroMascot(stars),
      starRow(stars, 'big-stars'),
      el('h2', {}, stars === 3 ? 'ممتاز!' : stars === 2 ? 'أحسنت!' : 'محاولة جيدة!'),
      el('p', {}, line + (improved ? ' — رقم قياسي جديد!' : '')),
      newSticker ? el('button', { class: 'sticker-won', onclick: () => go('#/stickers/' + li) },
        el('img', { src: stickerImg(li), alt: '' }), el('span', {}, `حصلت على ملصق حرف ${L.name}! اضغط لتراه`), iconEl('gift', 'sw-ic')) : null,
      el('div', { class: 'modal-actions' },
        el('button', { class: 'btn green', onclick: () => { closeModal(); route(); } }, 'العب مرة أخرى'),
        next ? el('button', { class: 'btn orange', onclick: () => go(`#/game/${li}/${next.id}`) }, 'اللعبة التالية') : null,
        el('button', { class: 'btn ghost', onclick: () => go('#/letter/' + li) }, 'حرف ' + L.name))));
    say(newSticker ? 'حصلت على ملصق جديد' : stars === 3 ? 'ممتاز' : 'أحسنت');
  }
  function finishReview(stars, line) {
    if (stars >= 2) { win(); confetti(); }
    openModal(el('div', { class: 'card modal-box' },
      heroMascot(stars),
      starRow(stars, 'big-stars'),
      el('h2', {}, stars === 3 ? 'مراجعة ممتازة!' : stars === 2 ? 'أحسنت!' : 'محاولة جيدة!'),
      el('p', {}, line),
      el('div', { class: 'modal-actions' },
        el('button', { class: 'btn green', onclick: () => { closeModal(); route(); } }, 'راجع مرة أخرى'),
        el('button', { class: 'btn ghost', onclick: () => go('#/') }, 'الرئيسية'))));
  }
  const stickerImg = (li) => (LETTERS[li].words[0] || {}).image || '';

  /* ---------------- game 1: where is the letter ---------------- */
  function gameWhere(li) {
    const L = LETTERS[li];
    setTop('أين الحرف؟ — ' + L.name, '#/letter/' + li);
    const qs = rounds(L, 6);
    const dots = dotsBar(qs.length);
    let i = 0, score = 0;
    const prompt = el('p', { class: 'prompt' });
    const stage = el('section', { class: 'card stage' });
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt, stage);
    function show() {
      const w = qs[i];
      dots.set(i, 'now');
      prompt.textContent = `أين حرف ${L.name} في كلمة «${w.word}»؟`;
      say(`أين حرف ${L.name} في كلمة ${w.word}`);
      const fb = el('div', { class: 'feedback' });
      let tried = false, locked = false;
      const opts = ['start', 'middle', 'end'].map((loc) => el('button', {
        class: 'opt', onclick: async (e) => {
          if (locked) return;
          const b = e.currentTarget;
          if (loc === w.loc) {
            locked = true;
            b.classList.add('right'); play('correct');
            fb.className = 'feedback good'; fb.textContent = 'صحيح! الحرف ' + LOC_LABEL[loc];
            if (!tried) score++;
            track(li, !tried);
            dots.set(i, tried ? 'bad' : 'ok');
            opts.forEach((o) => (o.disabled = true));
            await wait(1300);
            i++;
            if (i < qs.length) show(); else finish(li, 'where', starsFor(score, qs.length), `أجبت ${score} من ${qs.length} من أول محاولة.`);
          } else {
            if (!tried) track(li, false);
            tried = true; b.classList.add('wrong'); b.disabled = true; play('wrong');
            fb.className = 'feedback bad'; fb.textContent = 'حاول مرة أخرى';
          }
        },
      }, LOC_LABEL[loc]));
      stage.replaceChildren(
        el('img', { class: 'main-pic', src: w.image, alt: w.word }),
        wordNode(w),
        el('div', { class: 'options' }, opts),
        fb);
    }
    if (!qs.length) return emptyGame(stage);
    show();
  }

  /* ---------------- game 2: complete the word ---------------- */
  function gameShape(li) {
    const L = LETTERS[li];
    setTop('أكمل الكلمة — ' + L.name, '#/letter/' + li);
    const qs = rounds(L, 6);
    const dots = dotsBar(qs.length);
    let i = 0, score = 0;
    const prompt = el('p', { class: 'prompt' });
    const stage = el('section', { class: 'card stage' });
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt, stage);
    function options(w) {
      const ch = targetChar(w, L);
      const right = forms(ch)[w.form || LOC_FORM[w.loc]];
      const set = new Set([right]);
      if (ch === 'ة') set.add(forms('ت')[w.form || LOC_FORM[w.loc]]);   // ة or ت?
      const N = nOpts(3);
      for (const s of shuffle(similarFor(L))) if (set.size < N) set.add(forms(s)[w.form || LOC_FORM[w.loc]]);
      for (const g of shuffle(Object.values(forms(ch)))) if (set.size < N) set.add(g);
      return { right, list: shuffle([...set]) };
    }
    function show() {
      const w = qs[i];
      dots.set(i, 'now');
      prompt.textContent = 'اختر شكل الحرف الذي يكمل الكلمة';
      say('اختر شكل الحرف الذي يكمل كلمة ' + w.word);
      const { right, list } = options(w);
      const fb = el('div', { class: 'feedback' });
      const wordHolder = el('div', {}, wordNode(w, { blank: true }));
      let tried = false, locked = false;
      const opts = list.map((g) => el('button', {
        class: 'opt glyph', onclick: async (e) => {
          if (locked) return;
          const b = e.currentTarget;
          if (g === right) {
            locked = true;
            b.classList.add('right'); play('correct');
            wordHolder.replaceChildren(wordNode(w, { fillClass: 'red filled' }));
            fb.className = 'feedback good'; fb.textContent = 'رائع! ' + w.word;
            if (!tried) { score++; track(li, true); }
            dots.set(i, tried ? 'bad' : 'ok');
            opts.forEach((o) => (o.disabled = true));
            say(w.word);
            await wait(1500);
            i++;
            if (i < qs.length) show(); else finish(li, 'shape', starsFor(score, qs.length), `أكملت ${score} من ${qs.length} كلمات من أول محاولة.`);
          } else {
            if (!tried) track(li, false, right, g);
            tried = true; b.classList.add('wrong'); b.disabled = true; play('wrong');
            fb.className = 'feedback bad'; fb.textContent = 'ليس هذا الشكل، جرّب غيره';
          }
        },
      }, g));
      stage.replaceChildren(el('img', { class: 'main-pic', src: w.image, alt: w.word }), wordHolder, el('div', { class: 'options' }, opts), fb);
    }
    if (!qs.length) return emptyGame(stage);
    show();
  }

  /* ---------------- game 3: sort into baskets ---------------- */
  function gameSort(li) {
    const L = LETTERS[li];
    setTop('رتّب الكلمات — ' + L.name, '#/letter/' + li);
    const ws = shuffle(playable(L)).slice(0, 9);
    if (!ws.length) return emptyGame(view);
    const f = forms(L.letter);
    const locs = ['start', 'middle', 'end'].filter((loc) => ws.some((w) => w.loc === loc));
    const baskets = {};
    const basketRow = el('div', { class: 'baskets' }, locs.map((loc) => {
      const items = el('div', { class: 'b-items' });
      const b = el('div', { class: 'basket', 'data-loc': loc },
        el('div', { class: 'b-glyph' }, f[LOC_FORM[loc]] + (loc === 'end' && L.letter === 'ت' ? '  ـة' : '')),
        el('div', { class: 'b-label' }, 'الحرف ' + LOC_LABEL[loc]), items);
      b.addEventListener('click', () => { if (selected) drop(selected, loc); });
      baskets[loc] = { el: b, items };
      return b;
    }));
    const tray = el('div', { class: 'card tray' });
    let left = ws.length, mistakes = 0, selected = null;
    view.append(el('p', { class: 'prompt' }, `اسحب كل صورة إلى السلة التي فيها مكان حرف ${L.name} في الكلمة (أو اضغط الصورة ثم السلة)`),
      el('div', { class: 'sort-wrap' }, basketRow, tray));

    function drop(card, loc) {
      const w = card._w;
      card.style.outline = '';
      selected = null;
      if (loc === w.loc) {
        play('correct'); say(w.word); track(li, true);
        baskets[loc].items.append(el('img', { src: w.image, alt: w.word, title: w.word }));
        card.remove();
        left--;
        if (left === 0) {
          const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
          setTimeout(() => finish(li, 'sort', stars, mistakes ? `رتّبت كل الكلمات! المحاولات الخاطئة: ${mistakes}` : 'رتّبت كل الكلمات بدون أي خطأ!'), 500);
        }
      } else {
        mistakes++; play('wrong'); track(li, false);
        card.classList.remove('back'); void card.offsetWidth; card.classList.add('back');
      }
    }
    for (const w of ws) {
      const card = el('div', { class: 'drag-card', role: 'button', tabindex: '0', 'aria-label': w.word },
        el('img', { src: w.image, alt: '' }), wordNode(w));
      card._w = w;
      tray.append(card);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') select(card); });
      card.addEventListener('pointerdown', (e) => startDrag(e, card));
    }
    function select(card) {
      if (selected) selected.style.outline = '';
      selected = card; card.style.outline = '5px solid var(--orange)'; pop();
    }
    function startDrag(e, card) {
      e.preventDefault();
      const r = card.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY;
      let moved = false, ghost = null, over = null;
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 8) return;
        if (!moved) {
          moved = true;
          ghost = card.cloneNode(true); ghost.classList.add('drag-ghost');
          card.after(ghost);
          card.classList.add('dragging');
          card.style.width = r.width + 'px';
        }
        card.style.left = r.left + dx + 'px'; card.style.top = r.top + dy + 'px';
        const hit = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.classList && n.classList.contains('basket'));
        if (over !== hit) { if (over) over.classList.remove('over'); over = hit; if (over) over.classList.add('over'); }
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!moved) { select(card); return; }
        card.classList.remove('dragging'); card.style.left = card.style.top = card.style.width = '';
        if (ghost) ghost.remove();
        if (over) { over.classList.remove('over'); drop(card, over.dataset.loc); }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }
  }

  /* ---------------- game 5: build the word (from the words file) ---------------- */
  const wordsOf = (L) => WORDS.filter((w) => w.letter === L.letter);
  // the build game needs the harakat: words typed without them are left out of it
  const buildWords = (L) => wordsOf(L).filter((w) => w.steps && w.steps.length);
  const joins = (piece) => { const b = baseLetters(piece); return b.length && connects(b[b.length - 1]); };
  function gameBuild(li) {
    const L = LETTERS[li];
    setTop('كوّن الكلمة — ' + L.name, '#/letter/' + li);
    const ws = shuffle(buildWords(L)).slice(0, 5);
    const stage = el('section', { class: 'card stage' });
    const dots = dotsBar(Math.max(1, ws.length));
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)),
      el('p', { class: 'prompt' }, 'انظر إلى الصورة واختر الحرف بحركته الصحيحة لتكوّن الكلمة'), stage);
    if (!ws.length) return emptyGame(stage);
    let i = 0, mistakes = 0;
    function show() {
      const w = ws[i];
      dots.set(i, 'now');
      // which pieces the child chooses (some pieces such as a long alif come by themselves)
      const slots = [];
      let j = 0;
      w.pieces.forEach((p, k) => {
        const st = w.steps[j];
        if (st && (st.right === p || baseLetters(st.right).join() === baseLetters(p).join())) { slots.push({ k, step: st }); j++; }
      });
      let s = 0, wordMistakes = 0;
      const wordBox = el('div', { class: 'build-word' });
      const opts = el('div', { class: 'options' });
      const fb = el('div', { class: 'feedback' });
      say(w.word.replace(/[ًٌٍ]/g, ''));
      function drawWord() {
        if (s >= slots.length) { wordBox.replaceChildren(el('span', { class: 'word built' }, w.word)); return; }
        const upto = slots[s].k;
        const done = w.pieces.slice(0, upto).join('');
        const kids = [];
        if (done) kids.push(el('span', { class: 'word built' }, done + (joins(w.pieces[upto - 1]) ? ZWJ : '')));
        for (let k = s; k < slots.length; k++) kids.push(el('span', { class: 'slot' + (k === s ? ' now' : '') }, '؟'));
        wordBox.replaceChildren(...kids);
      }
      function drawOptions() {
        if (s >= slots.length) { opts.replaceChildren(); return; }
        const st = slots[s].step;
        let list = st.options.slice();
        if (lvlId() === 'easy') list = [st.right, pick(list.filter((o) => o !== st.right))].filter(Boolean);
        let tried = false;
        opts.replaceChildren(...shuffle(list).map((o) => el('button', {
          class: 'opt glyph', onclick: async (e) => {
            const b = e.currentTarget;
            if (o === st.right) {
              opts.querySelectorAll('button').forEach((x) => (x.disabled = true));
              b.classList.add('right'); pop();
              if (!tried) track(li, true);
              s++; drawWord();
              if (s >= slots.length) {
                play('correct'); say(w.word);
                fb.className = 'feedback good'; fb.textContent = 'أحسنت! ' + w.word;
                dots.set(i, wordMistakes ? 'bad' : 'ok');
                await wait(1700);
                i++;
                if (i < ws.length) show();
                else finish(li, 'build', mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1, mistakes ? `كوّنت ${ws.length} كلمات! الأخطاء: ${mistakes}` : `كوّنت ${ws.length} كلمات بدون أي خطأ!`);
              } else { await wait(350); drawOptions(); }
            } else {
              if (!tried) track(li, false, st.right, o);
              tried = true; mistakes++; wordMistakes++;
              b.classList.add('wrong'); b.disabled = true; play('wrong');
              fb.className = 'feedback bad'; fb.textContent = 'انتبه للحركة! جرّب مرة أخرى';
            }
          },
        }, o)));
      }
      drawWord(); drawOptions();
      stage.replaceChildren(el('img', { class: 'main-pic', src: w.image, alt: w.word }), wordBox, opts, fb);
    }
    show();
  }

  /* ---------------- game 6: trace the letter ---------------- */
  function gameTrace(li) {
    const L = LETTERS[li];
    setTop('اكتب الحرف — ' + L.name, '#/letter/' + li);
    const glyphs = letterGlyphs(L);
    const dots = dotsBar(glyphs.length);
    const W = 640, H = 400, FONT = `bold 250px ${getComputedStyle(document.body).fontFamily}`;
    const cv = el('canvas', { class: 'trace-canvas', width: W, height: H });
    const g2 = cv.getContext('2d');
    const label = el('p', { class: 'prompt' });
    const fb = el('div', { class: 'feedback' });
    let i = 0, retries = 0, tries = 0, mask = null, zone = null, ink = null, drawing = false, lastPt = null, pending = false;
    const pcts = [];
    // the pen: its size and colour, kept for next time
    const SIZES = [{ w: 16, t: 'رفيع' }];
    const COLORS = ['#ff6f3c', '#e63946', '#8e44ad', '#2f80ed', '#27ae60', '#f2b705', '#ff5fa2', '#2b2350'];
    const saved = (() => { try { return JSON.parse(localStorage.getItem('trace-pen')) || {}; } catch { return {}; } })();
    let BRUSH = 16, COLOR = COLORS.includes(saved.c) ? saved.c : COLORS[0];
    const keepPen = () => { try { localStorage.setItem('trace-pen', JSON.stringify({ w: BRUSH, c: COLOR })); } catch { /* storage off */ } };
    const off = (draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); draw(x); return x.getImageData(0, 0, W, H).data; };
    const text = (x, g) => { x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(g, W / 2, H / 2 + 10); };
    const inkCv = document.createElement('canvas'); inkCv.width = W; inkCv.height = H;
    const ix = inkCv.getContext('2d');
    function paint() {
      g2.clearRect(0, 0, W, H);
      g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, H);
      g2.fillStyle = '#d9e4f2'; text(g2, glyphs[i]);
      g2.drawImage(inkCv, 0, 0);
    }
    function load() {
      const g = glyphs[i];
      dots.set(i, 'now'); tries = 0;
      label.textContent = `مرّر إصبعك على الحرف «${g}» حتى تلوّنه كله`;
      fb.className = 'feedback'; fb.textContent = '';
      mask = off((x) => { x.fillStyle = '#000'; text(x, g); });
      makeZone();
      ix.clearRect(0, 0, W, H);
      paint(); meter();
      say('اكتب حرف ' + L.name);
    }
    // how far outside the letter still counts as on it: wider for a thicker pen
    function makeZone() {
      const g = glyphs[i];
      zone = off((x) => { x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = Math.max(30, BRUSH) * 2.2; x.lineJoin = 'round'; x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(g, W / 2, H / 2 + 10); x.strokeText(g, W / 2, H / 2 + 10); });
    }
    // the live percentage: how much of the letter is coloured
    const pctNum = el('b', { class: 'tr-pct' }, '0%');
    const pctBar = el('i');
    const pctBox = el('div', { class: 'tr-meter' }, el('span', {}, 'نسبة التلوين'), el('div', { class: 'tr-bar' }, pctBar), pctNum);
    function meter() {
      pending = false;
      const n = mask ? Math.round(score().cover * 100) : 0;
      pctNum.textContent = n + '%';
      pctBar.style.width = n + '%';
      pctBox.dataset.lv = n >= 80 ? 'top' : n >= 60 ? 'ok' : 'low';
    }
    const meterSoon = () => { if (!pending) { pending = true; requestAnimationFrame(meter); } };
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    function line(a, b) {
      ix.strokeStyle = COLOR; ix.lineWidth = BRUSH; ix.lineCap = ix.lineJoin = 'round';
      ix.beginPath(); ix.moveTo(a[0], a[1]); ix.lineTo(b[0], b[1]); ix.stroke();
      paint(); meterSoon();
    }
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; cv.setPointerCapture(e.pointerId); lastPt = pt(e); line(lastPt, [lastPt[0] + 0.1, lastPt[1]]); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pt(e); line(lastPt, p); lastPt = p; });
    const stop = () => { drawing = false; };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    function score() {
      const d = ix.getImageData(0, 0, W, H).data;
      let m = 0, mc = 0, inkN = 0, out = 0;
      for (let p = 3; p < d.length; p += 16) {
        const on = d[p] > 60;
        if (mask[p] > 100) { m++; if (on) mc++; }
        if (on) { inkN++; if (zone[p] < 60) out++; }
      }
      return { cover: m ? mc / m : 0, outside: inkN ? out / inkN : 1, inkN };
    }
    async function check() {
      const { cover, outside, inkN } = score();
      if (!inkN) { fb.className = 'feedback bad'; fb.textContent = 'مرّر إصبعك على الحرف أولًا'; return; }
      const pc = Math.round(cover * 100);
      if (cover >= 0.6 && outside <= 0.3) {
        play('correct'); track(li, true); pcts.push(pc);
        fb.className = 'feedback good'; fb.textContent = (cover > 0.8 ? 'رائع! كتابة ممتازة' : 'أحسنت!') + ` — نسبتك ${pc}%`;
        dots.set(i, tries ? 'bad' : 'ok');
        await wait(1200);
        i++;
        if (i < glyphs.length) load();
        else {
          const avg = Math.round(pcts.reduce((a, b) => a + b, 0) / Math.max(1, pcts.length));
          finish(li, 'trace', retries === 0 ? 3 : retries <= 2 ? 2 : 1, (retries ? `كتبت كل أشكال الحرف! المحاولات الإضافية: ${retries}` : 'كتبت كل أشكال الحرف من أول محاولة!') + ` — متوسط نسبتك ${avg}%`);
        }
      } else {
        play('wrong'); track(li, false); retries++; tries++;
        fb.className = 'feedback bad';
        fb.textContent = outside > 0.3 ? 'حاول أن تبقى داخل الحرف' : `نسبتك ${pc}% — لوّن الحرف كله، ما زال هناك جزء فارغ`;
        if (tries >= 3) {   // do not block the child: show the letter filled and move on
          ix.globalCompositeOperation = 'source-over'; ix.fillStyle = '#ffb38a'; text(ix, glyphs[i]); paint();
          dots.set(i, 'bad'); await wait(1400); i++;
          if (i < glyphs.length) load();
          else finish(li, 'trace', 1, 'أكملت التمرين، تدرّب أكثر لتحصل على نجوم أكثر.');
        } else { await wait(900); ix.clearRect(0, 0, W, H); paint(); meter(); }
      }
    }
    // the pen panel: size and colour
    const sizeBtns = SIZES.map((x) => el('button', { class: 'tr-size', title: x.t, 'aria-label': 'قلم ' + x.t, onclick: () => { BRUSH = x.w; keepPen(); mark(); makeZone(); pop(); } },
      el('i', { style: `width:${x.w * 0.62}px;height:${x.w * 0.62}px` }), el('small', {}, x.t)));
    const colorBtns = COLORS.map((c) => el('button', { class: 'tr-color', style: `background:${c}`, 'aria-label': 'لون القلم', onclick: () => { COLOR = c; keepPen(); mark(); pop(); } }));
    function mark() {
      sizeBtns.forEach((b, k) => { b.classList.toggle('on', SIZES[k].w === BRUSH); b.querySelector('i').style.background = COLOR; });
      colorBtns.forEach((b, k) => b.classList.toggle('on', COLORS[k] === COLOR));
    }
    mark();
    const panel = el('div', { class: 'tr-panel' },
      el('div', { class: 'tr-group' }, el('span', {}, 'لون القلم'), el('div', { class: 'tr-row tr-colors' }, colorBtns)));
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), label,
      el('section', { class: 'card stage trace-stage' }, pctBox, el('div', { class: 'tr-main' }, cv, panel),
        el('div', { class: 'options' },
          el('button', { class: 'btn ghost', onclick: () => { ix.clearRect(0, 0, W, H); paint(); meter(); } }, 'امسح'),
          el('button', { class: 'btn green', onclick: check }, 'انتهيت')), fb));
    // the guide letter is drawn with the program font, so wait until it is ready
    (document.fonts ? document.fonts.load(FONT).catch(() => {}) : Promise.resolve()).then(load);
  }

  /* ---------------- smart review ---------------- */
  function reviewLetters() {
    const p = prof();
    const played = LETTERS.map((_, i) => i).filter((i) => i < FREE && p.stats.letters[i] || (p.progress[i] && Object.keys(p.progress[i]).length));
    const pool = played.length ? played : [0, 1, 2];
    // letters with more mistakes come up more often
    return pool.flatMap((i) => {
      const r = p.stats.letters[i] || { ok: 0, bad: 0 };
      const w = 1 + Math.round(6 * (r.bad + 1) / (r.ok + r.bad + 2));
      return Array(w).fill(i);
    });
  }
  function gameReview() {
    setTop('مراجعة ذكية', '#/');
    const pool = reviewLetters();
    const N = 10;
    const dots = dotsBar(N);
    const prompt = el('p', { class: 'prompt' });
    const stage = el('section', { class: 'card stage' });
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt, stage);
    let q = 0, score = 0;
    function question() {
      const li = pick(pool), L = LETTERS[li];
      const kinds = ['form', 'pic'];
      if (playable(L).length) kinds.push('where');
      const kind = pick(kinds);
      if (kind === 'where') {
        const w = pick(playable(L));
        return { li, text: `أين حرف ${L.name} في كلمة «${w.word}»؟`, pic: w.image, word: wordNode(w),
          opts: ['start', 'middle', 'end'].map((loc) => ({ label: LOC_LABEL[loc], ok: loc === w.loc })) };
      }
      if (kind === 'pic') {
        const w = pick(L.words);
        const fam = { 'ت': ['ت', 'ة'], 'أ': ['أ', 'ا', 'إ', 'آ'], 'ي': ['ي', 'ى'] }[L.letter] || [L.letter];
        const others = shuffle(LETTERS.filter((x, k) => k !== li && x.words.length && !similarFor(L).includes(x.letter)))
          .map((x) => pick(x.words)).filter((x) => !baseLetters(x.word).some((c) => fam.includes(c))).slice(0, nOpts(3) - 1);
        return { li, text: `أي صورة في كلمتها حرف ${L.name}؟`, pics: true,
          opts: shuffle([{ img: w.image, label: w.word, ok: true }].concat(others.map((x) => ({ img: x.image, label: x.word, ok: false })))) };
      }
      const right = pick(letterGlyphs(L));
      const wrong = shuffle(otherGlyphs(L)).slice(0, nOpts(3) - 1);
      return { li, text: `أي شكل من أشكال حرف ${L.name}؟`, glyph: true,
        opts: shuffle([{ label: right, ok: true }].concat(wrong.map((g) => ({ label: g, ok: false })))), right };
    }
    function show() {
      dots.set(q, 'now');
      const Q = question();
      prompt.textContent = Q.text; say(Q.text.replace(/[«»؟]/g, ''));
      const fb = el('div', { class: 'feedback' });
      let tried = false, locked = false;
      const btns = Q.opts.map((o) => el('button', {
        class: Q.pics ? 'opt pic-opt' : 'opt' + (Q.glyph ? ' glyph' : ''), onclick: async (e) => {
          if (locked) return;
          const b = e.currentTarget;
          if (o.ok) {
            locked = true; b.classList.add('right'); play('correct');
            if (!tried) score++;
            track(Q.li, !tried);
            dots.set(q, tried ? 'bad' : 'ok');
            fb.className = 'feedback good'; fb.textContent = 'صحيح!';
            if (Q.pics) say(o.label);
            btns.forEach((x) => (x.disabled = true));
            await wait(1200);
            q++;
            if (q < N) show(); else finish(-1, 'review', starsFor(score, N), `أجبت ${score} من ${N} من أول محاولة.`);
          } else {
            if (!tried) track(Q.li, false, Q.right || LETTERS[Q.li].letter, Q.glyph ? o.label : null);
            tried = true; b.classList.add('wrong'); b.disabled = true; play('wrong');
            fb.className = 'feedback bad'; fb.textContent = 'حاول مرة أخرى';
          }
        },
      }, Q.pics ? [el('img', { src: o.img, alt: o.label }), el('span', {}, o.label)] : o.label));
      stage.replaceChildren(...[Q.pic ? el('img', { class: 'main-pic', src: Q.pic, alt: '' }) : null, Q.word || null,
        el('div', { class: 'options' + (Q.pics ? ' pic-options' : '') }, btns), fb].filter(Boolean));
    }
    show();
  }

  /* ---------------- challenge a friend: two children, two devices, over the internet ----------------
     PeerJS joins the two browsers directly; its free public server only introduces them by the room number.
     The child who makes the room (the host) chooses the letters and writes the questions, so both answer
     the very same ones; each one answers at their own pace and sees the friend's score grow. */
  const DUEL_N = 10;
  const DUEL_ID = 'ashkal-alhuruf-duel-';
  const PEER_SRC = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const NO_NET = 'تعذّر الاتصال. تأكد من أن الإنترنت يعمل، ثم حاول مرة أخرى.';
  let peerLib = null;
  let duelNote = '';   // a message for the next challenge page (the friend left, the room was full, ...)
  const loadPeer = () => peerLib || (peerLib = new Promise((res, rej) => {
    if (window.Peer) return res(window.Peer);
    const s = el('script', { src: PEER_SRC });
    s.onload = () => (window.Peer ? res(window.Peer) : rej(new Error('peer')));
    s.onerror = () => { peerLib = null; s.remove(); rej(new Error('net')); };
    document.head.append(s);
  }));
  const westernDigits = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const shakeIt = (n) => { n.classList.remove('shake-it'); void n.offsetWidth; n.classList.add('shake-it'); };
  const clock = (ms) => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // one question as plain data, so it can travel to the friend's device
  function duelQuestion(li) {
    const L = LETTERS[li];
    const kinds = ['form'];
    if (L.words.length) kinds.push('pic');
    if (playable(L).length) kinds.push('where', 'where');
    const kind = pick(kinds);
    if (kind === 'where') {
      const w = pick(playable(L));
      return { li, kind, text: `أين حرف ${L.name} في كلمة «${w.word}»؟`, pic: w.image, w: { word: w.word, index: w.index },
        opts: ['start', 'middle', 'end'].map((loc) => ({ label: LOC_LABEL[loc], ok: loc === w.loc })) };
    }
    if (kind === 'pic') {
      const w = pick(L.words);
      const fam = { 'ت': ['ت', 'ة'], 'أ': ['أ', 'ا', 'إ', 'آ'], 'ي': ['ي', 'ى'] }[L.letter] || [L.letter];
      const others = shuffle(LETTERS.filter((x, k) => k !== li && x.words.length && !similarFor(L).includes(x.letter)))
        .map((x) => pick(x.words)).filter((x) => !baseLetters(x.word).some((c) => fam.includes(c))).slice(0, nOpts(3) - 1);
      return { li, kind, text: `أي صورة في كلمتها حرف ${L.name}؟`, pic: w.image,
        opts: shuffle([{ img: w.image, label: w.word, ok: true }].concat(others.map((x) => ({ img: x.image, label: x.word, ok: false })))) };
    }
    const right = pick(letterGlyphs(L));
    const wrong = shuffle(otherGlyphs(L)).slice(0, nOpts(3) - 1);
    return { li, kind, text: `أي شكل من أشكال حرف ${L.name}؟`, right,
      opts: shuffle([{ label: right, ok: true }].concat(wrong.map((g) => ({ label: g, ok: false })))) };
  }
  // ten different questions on the chosen letters, each letter in turn so none is left out
  function duelSet(letters) {
    const out = [], seen = new Set();
    let order = [];
    for (let tries = 0; out.length < DUEL_N && tries < 80; tries++) {
      if (!order.length) order = shuffle(letters);
      const Q = duelQuestion(order.pop());
      const key = Q.text + '|' + (Q.pic || '') + '|' + (Q.right || '');
      if (seen.has(key) && tries < 60) continue;
      seen.add(key); out.push(Q);
    }
    return out;
  }
  // what comes from the other device is checked before it is shown
  const cleanQuestion = (q) => ({
    li: Number.isInteger(q.li) && LETTERS[q.li] ? q.li : -1,
    kind: q.kind === 'pic' || q.kind === 'where' ? q.kind : 'form',
    text: String(q.text || '').slice(0, 200),
    w: q.w && typeof q.w.word === 'string' ? { word: q.w.word.slice(0, 40), index: Number(q.w.index) || 0 } : null,
    pic: typeof q.pic === 'string' ? q.pic : '',
    right: String(q.right || '').slice(0, 8),
    opts: (Array.isArray(q.opts) ? q.opts : []).slice(0, 6).map((o) => ({ label: String((o && o.label) || '').slice(0, 40), img: o && typeof o.img === 'string' ? o.img : '', ok: !!(o && o.ok) })),
  });

  function duelPage() {
    const me = prof();
    const S = { alive: true, peer: null, conn: null, host: false, code: '', letters: [], foe: null, round: 0, qs: [], q: 0, score: 0, t0: 0, time: 0, done: false, foeQ: 0, foeScore: 0, foeDone: null, gone: false };
    const box = el('div', { class: 'du-wrap fade-in' });
    view.append(box);
    cleanup = () => { S.alive = false; try { if (S.peer) S.peer.destroy(); } catch { /* already closed */ } };
    const restart = (note) => { duelNote = note || ''; go('#/duel'); };
    const send = (m) => { try { if (S.conn && S.conn.open) S.conn.send(m); } catch { /* the friend left */ } };

    function screen(...kids) {
      document.body.classList.remove('game-mode');
      setTop('تحدَّ صديقك', '#/');
      box.replaceChildren(...kids.filter(Boolean));
      window.scrollTo(0, 0);
    }
    function waiting(title, text, extra) {
      screen(el('section', { class: 'panel du-panel du-wait' },
        S.foe ? el('div', { class: 'du-pair' }, avatar(avOf(me), 'md'), el('b', { class: 'du-vs' }, 'ضد'), avatar(S.foe.av, 'md')) : el('span', { class: 'du-spin', 'aria-hidden': 'true' }),
        el('h2', {}, title), text ? el('p', {}, text) : null, extra || null,
        el('button', { class: 'btn ghost', onclick: () => restart() }, 'إلغاء')));
    }

    /* first screen: make a room, or go into the friend's room */
    function lobby(note) {
      const inp = el('input', { class: 'name-input du-code-in', inputmode: 'numeric', maxlength: '4', placeholder: 'رقم الغرفة', autocomplete: 'off', 'aria-label': 'رقم الغرفة' });
      const join = () => { const c = westernDigits(inp.value.trim()); if (!/^\d{4}$/.test(c)) { inp.focus(); return shakeIt(inp); } joinRoom(c); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
      screen(
        el('section', { class: 'panel du-panel du-intro' },
          el('div', { class: 'du-pair' }, avatar(avOf(me), 'md'), el('b', { class: 'du-vs' }, 'ضد'), el('span', { class: 'avatar md du-ask' }, '؟')),
          el('h2', {}, 'تحدَّ صديقك'),
          el('p', {}, `العب مع صديقك وهو في بيته: تجيبان عن الأسئلة العشرة نفسها، ومن يجمع نقاطًا أكثر يفوز. وإذا تساويتما فالأسرع هو الفائز.`)),
        note ? el('p', { class: 'du-note' }, note) : null,
        el('div', { class: 'du-choices' },
          el('section', { class: 'card du-card' }, iconEl('trophy', 'du-ic'), el('h3', {}, 'أنشئ غرفة'),
            el('p', {}, 'تختار الحروف، وتحصل على رقم ترسله إلى صديقك.'),
            el('button', { class: 'btn orange', onclick: pickLetters }, 'أنشئ غرفة')),
          el('section', { class: 'card du-card' }, iconEl('kids', 'du-ic'), el('h3', {}, 'ادخل غرفة صديقك'),
            el('p', {}, 'اكتب الرقم الذي أرسله إليك صديقك.'), inp,
            el('button', { class: 'btn green', onclick: join }, 'ادخل'))));
    }

    /* the host chooses the letters of the questions */
    function pickLetters() {
      const avail = LETTERS.map((_, i) => i).filter((i) => LETTERS[i].words.length || letterGlyphs(LETTERS[i]).length);
      const sel = new Set(avail);
      const all = el('button', { class: 'lv-btn', onclick: () => { const fill = sel.size !== avail.length; sel.clear(); if (fill) avail.forEach((i) => sel.add(i)); paint(); } }, 'كل الحروف');
      const btns = avail.map((i) => el('button', { class: 'du-letter', 'aria-label': 'حرف ' + LETTERS[i].name, onclick: () => { if (sel.has(i)) sel.delete(i); else sel.add(i); paint(); } }, LETTERS[i].letter));
      const grid = el('div', { class: 'du-letters' }, btns);
      function paint() {
        btns.forEach((b, k) => b.classList.toggle('on', sel.has(avail[k])));
        all.classList.toggle('on', sel.size === avail.length);
      }
      paint();
      screen(el('section', { class: 'panel du-panel' },
        el('h2', {}, 'اختر حروف التحدي'),
        el('p', {}, 'اضغط على الحروف التي تريد أن تكون الأسئلة عنها.'),
        all, grid,
        el('div', { class: 'modal-actions' },
          el('button', { class: 'btn orange', onclick: () => { if (!sel.size) return shakeIt(grid); createRoom([...sel]); } }, 'أنشئ الغرفة'),
          el('button', { class: 'btn ghost', onclick: () => lobby() }, 'رجوع'))));
    }

    async function createRoom(letters) {
      S.host = true; S.letters = letters;
      waiting('جارٍ إنشاء الغرفة…');
      let Peer;
      try { Peer = await loadPeer(); } catch { return S.alive && lobby(NO_NET); }
      const open = (triesLeft) => {
        if (!S.alive) return;
        const code = String(1000 + Math.floor(Math.random() * 9000));
        const peer = new Peer(DUEL_ID + code, { debug: 0 });
        S.peer = peer;
        peer.on('open', () => { if (!S.alive) return; S.code = code; roomReady(); });
        peer.on('connection', (c) => {
          if (S.conn) { c.on('open', () => { try { c.send({ t: 'full' }); } catch { /* gone */ } setTimeout(() => c.close(), 800); }); return; }
          bind(c);
        });
        peer.on('disconnected', () => { if (S.alive && !S.conn) try { peer.reconnect(); } catch { /* destroyed */ } });
        peer.on('error', (e) => {
          if (!S.alive || S.conn) return;
          if (e.type === 'unavailable-id' && triesLeft > 0) { peer.destroy(); open(triesLeft - 1); }
          else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'unavailable-id' || e.type === 'browser-incompatible') { peer.destroy(); lobby(NO_NET); }
        });
      };
      open(5);
    }
    function roomReady() {
      waiting('في انتظار صديقك…', 'أرسل هذا الرقم إلى صديقك، ثم انتظره هنا. سيبدأ التحدي عندما يدخل.',
        el('div', { class: 'du-code', 'aria-label': 'رقم الغرفة ' + S.code }, [...S.code].map((d) => el('span', {}, d))));
    }

    async function joinRoom(code) {
      S.host = false;
      waiting('جارٍ الدخول إلى الغرفة…');
      let Peer;
      try { Peer = await loadPeer(); } catch { return S.alive && lobby(NO_NET); }
      if (!S.alive) return;
      const peer = new Peer({ debug: 0 });
      S.peer = peer;
      let timer = 0;
      const fail = (note) => { clearTimeout(timer); if (!S.alive || S.conn) return; try { peer.destroy(); } catch { /* closed */ } lobby(note); };
      peer.on('open', () => {
        if (!S.alive) return;
        timer = setTimeout(() => fail('تعذّر الوصول إلى جهاز صديقك. تأكد من الرقم، ثم جرّبا مرة أخرى.'), 20000);
        bind(peer.connect(DUEL_ID + code, { reliable: true }), () => clearTimeout(timer));
      });
      peer.on('error', (e) => fail(e.type === 'peer-unavailable' ? 'لا توجد غرفة بهذا الرقم. تأكد من الرقم الذي أرسله صديقك.' : NO_NET));
    }

    function bind(c, opened) {
      c.on('open', () => {
        if (!S.alive) return c.close();
        S.conn = c;
        if (opened) opened();
        send({ t: 'hello', name: me.name, av: avOf(me) });
      });
      c.on('data', onData);
      c.on('close', lost);
      c.on('error', lost);
    }
    function lost() {
      if (!S.alive || S.gone || !S.conn) return;
      S.gone = true;
      const who = S.foe ? S.foe.name : 'صديقك';
      closeModal();
      document.body.classList.remove('game-mode');
      openModal(el('div', { class: 'card modal-box' },
        iconEl('kids', 'modal-ic'), el('h2', {}, 'انتهى الاتصال'), el('p', {}, `خرج ${who} من التحدي، أو انقطع الإنترنت.`),
        el('div', { class: 'modal-actions' },
          el('button', { class: 'btn green', onclick: () => restart() }, 'تحدٍّ جديد'),
          el('button', { class: 'btn ghost', onclick: () => go('#/') }, 'الرئيسية'))));
    }

    function onData(m) {
      if (!S.alive || !m || typeof m !== 'object') return;
      if (m.t === 'full') return restart('في هذه الغرفة لاعبان بالفعل. اطلب من صديقك رقمًا جديدًا.');
      if (m.t === 'hello') {
        S.foe = { name: String(m.name || 'صديقك').slice(0, 20), av: String(m.av || '').slice(0, 30) };
        if (S.host) return startRound();
        return waiting(`أنت في غرفة ${S.foe.name}`, 'سيبدأ التحدي بعد لحظات…');
      }
      if (m.t === 'start' && !S.host && Array.isArray(m.qs) && m.qs.length) return begin(m.qs.slice(0, 20).map(cleanQuestion), Number(m.round) || 0);
      if (m.t === 'again' && S.host && S.done && S.foeDone) return startRound();
      if (m.round !== S.round) return;
      if (m.t === 'ans') { S.foeQ = Math.min(S.qs.length, (Number(m.q) || 0) + 1); S.foeScore = Number(m.score) || 0; hud(); }
      if (m.t === 'done') { S.foeQ = S.qs.length; S.foeDone = { score: Number(m.score) || 0, time: Number(m.time) || 0 }; S.foeScore = S.foeDone.score; hud(); if (S.done) result(); }
    }

    function startRound() {
      const qs = duelSet(S.letters);
      S.round++;
      send({ t: 'start', round: S.round, qs });
      begin(qs, S.round);
    }

    /* the game itself */
    let dots = null, prompt = null, stage = null, chips = null;
    function chip(p, who) {
      const score = el('b', { class: 'du-score' }, '0'), bar = el('i');
      const node = el('div', { class: 'du-chip ' + who }, avatar(p.av, 'sm'), el('span', { class: 'du-name' }, p.name), el('span', { class: 'du-bar' }, bar), score);
      return { node, score, bar };
    }
    function hud() {
      if (!chips) return;
      const n = S.qs.length || 1;
      chips.me.score.textContent = S.score; chips.me.bar.style.width = (100 * S.q / n) + '%';
      chips.foe.score.textContent = S.foeScore; chips.foe.bar.style.width = (100 * S.foeQ / n) + '%';
      chips.foe.node.classList.toggle('fin', !!S.foeDone);
      chips.me.node.classList.toggle('fin', S.done);
    }
    async function begin(qs, round) {
      Object.assign(S, { qs, round, q: 0, score: 0, time: 0, done: false, foeQ: 0, foeScore: 0, foeDone: null });
      closeModal();
      document.body.classList.add('game-mode');
      box.classList.remove('fade-in');   // its transform would hold the players bar inside the box
      setTop('تحدَّ صديقك', '#/');
      dots = dotsBar(qs.length);
      prompt = el('p', { class: 'prompt' }, 'استعد…');
      stage = el('section', { class: 'card stage' });
      chips = { me: chip({ name: me.name, av: avOf(me) }, 'me'), foe: chip(S.foe || { name: 'صديقك', av: '' }, 'foe') };
      box.replaceChildren(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt,
        el('div', { class: 'du-hud' }, chips.me.node, el('b', { class: 'du-vs' }, 'ضد'), chips.foe.node), stage);
      hud();
      for (const n of ['3', '2', '1']) {
        stage.replaceChildren(el('div', { class: 'du-count' }, n));
        tone([n === '1' ? 660 : 440], 0.15, 'sine', 0, 0.15);
        await wait(800);
        if (!S.alive || S.round !== round) return;
      }
      S.t0 = performance.now();
      show();
    }
    function show() {
      const Q = S.qs[S.q], round = S.round;
      dots.set(S.q, 'now');
      prompt.textContent = Q.text; say(Q.text.replace(/[«»؟]/g, ''));
      const fb = el('div', { class: 'feedback' });
      const pics = Q.kind === 'pic', glyph = Q.kind === 'form';
      let locked = false;
      const btns = Q.opts.map((o) => el('button', {
        class: pics ? 'opt pic-opt' : 'opt' + (glyph ? ' glyph' : ''), onclick: async (e) => {
          if (locked) return;
          locked = true;
          const ok = o.ok;
          e.currentTarget.classList.add(ok ? 'right' : 'wrong');
          play(ok ? 'correct' : 'wrong');
          if (!ok) { const r = Q.opts.findIndex((x) => x.ok); if (r >= 0) btns[r].classList.add('right'); }
          btns.forEach((x) => (x.disabled = true));
          if (ok) S.score++;
          track(Q.li, ok, ok ? null : Q.right || (LETTERS[Q.li] || {}).letter, glyph ? o.label : null);
          dots.set(S.q, ok ? 'ok' : 'bad');
          fb.className = 'feedback ' + (ok ? 'good' : 'bad');
          fb.textContent = ok ? 'صحيح! +1' : 'ليست هذه الإجابة، الصحيحة باللون الأخضر';
          send({ t: 'ans', round, q: S.q, score: S.score });
          S.q++;
          hud();
          await wait(ok ? 900 : 1700);
          if (!S.alive || S.round !== round) return;
          if (S.q < S.qs.length) show(); else finishMine();
        },
      }, pics ? [el('img', { src: o.img, alt: o.label }), el('span', {}, o.label)] : o.label));
      stage.replaceChildren(...[
        !pics && Q.pic ? el('img', { class: 'main-pic', src: Q.pic, alt: '' }) : null,
        Q.w ? wordNode(Q.w) : null,
        el('div', { class: 'options' + (pics ? ' pic-options' : '') }, btns), fb].filter(Boolean));
    }
    function finishMine() {
      S.done = true;
      S.time = performance.now() - S.t0;
      send({ t: 'done', round: S.round, score: S.score, time: S.time });
      hud();
      if (S.foeDone) return result();
      prompt.textContent = 'انتهيت! انتظر صديقك';
      stage.replaceChildren(el('div', { class: 'du-wait-box' },
        el('span', { class: 'du-spin', 'aria-hidden': 'true' }),
        el('h2', {}, `انتهيت! إجاباتك الصحيحة: ${S.score} من ${S.qs.length}`),
        el('p', {}, `ننتظر ${S.foe ? S.foe.name : 'صديقك'} حتى يُنهي أسئلته…`)));
    }
    function result() {
      const f = S.foeDone, n = S.qs.length;
      const outcome = S.score !== f.score ? (S.score > f.score ? 1 : -1) : Math.abs(S.time - f.time) < 500 ? 0 : S.time < f.time ? 1 : -1;
      const foeName = S.foe ? S.foe.name : 'صديقك';
      if (outcome > 0) { win(); confetti(); }
      const row = (name, av, score, time, best) => el('div', { class: 'du-row' + (best ? ' best' : '') },
        avatar(av, 'sm'), el('b', { class: 'du-name' }, name), el('span', { class: 'du-pts' }, `${score} / ${n}`), el('span', { class: 'du-time' }, clock(time)));
      const again = el('button', { class: 'btn green', onclick: () => {
        if (S.host) return startRound();
        send({ t: 'again', round: S.round });
        again.disabled = true; again.textContent = `ننتظر ${foeName}…`;
      } }, 'العب مرة أخرى');
      openModal(el('div', { class: 'card modal-box du-result' },
        heroMascot(outcome > 0 ? 3 : outcome === 0 ? 2 : 1),
        el('h2', {}, outcome > 0 ? 'فزت! أنت البطل' : outcome === 0 ? 'تعادل! كلاكما بطل' : `فاز ${foeName}!`),
        el('p', {}, S.score === f.score && outcome !== 0 ? 'جمعتما النقاط نفسها، فكان الفائز هو الأسرع.' : outcome < 0 ? 'محاولة جيدة! تستطيع أن تفوز في المرة القادمة.' : outcome > 0 ? 'أحسنت! جمعت نقاطًا أكثر من صديقك.' : 'أحسنتما!'),
        el('div', { class: 'du-table' },
          row(me.name, avOf(me), S.score, S.time, outcome >= 0),
          row(foeName, S.foe ? S.foe.av : '', f.score, f.time, outcome <= 0)),
        el('div', { class: 'modal-actions' }, again,
          el('button', { class: 'btn ghost', onclick: () => go('#/') }, 'الخروج'))));
    }

    const note = duelNote; duelNote = '';
    lobby(note);
  }

  /* ---------------- group play: one game for a whole class ----------------
     The teacher opens a room from any game and sends its link. Every student opens the link on their own
     device, writes a name and waits. When the teacher presses start, all of them play the same game on the
     same level; every answer and the end of each game go to the teacher's device, which sends the ranking
     (points, then time) back to everyone as soon as it changes. The teacher only watches.
     Same PeerJS connection as the duel: the teacher's device is the room and the students connect to it. */
  const GROUP_ID = 'ashkal-alhuruf-group-';
  const GROUP_MAX = 60;
  const groupPoints = (correct, wrong) => Math.max(0, correct * 10 - wrong * 3);
  // the address of the web copy: the page itself when it is on a site, else the one the teacher wrote once
  const WEB_URL = 'https://ahmedx93.github.io/ashkal/';
  const onSite = () => /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const webBase = () => (onSite() ? location.origin + location.pathname : (store.webUrl || WEB_URL)).replace(/#.*$/, '');
  const groupLink = (code) => (webBase() ? webBase() + '#/join/' + code : '');
  const cleanName = (s, def) => String(s || '').replace(/[<>]/g, '').trim().slice(0, 20) || def;
  // finished first, best points first, the quicker one first; then the ones still playing
  const rankRows = (rows) => rows.slice().sort((a, b) => (b.status === 'done') - (a.status === 'done') || b.points - a.points
    || (a.status === 'done' ? a.time - b.time : 0) || a.name.localeCompare(b.name, 'ar'));
  const STATUS = { wait: 'في الانتظار', late: 'ينتظر الجولة القادمة', play: 'يلعب الآن', left: 'خرج' };
  function boardTable(rows, mine) {
    if (!rows.length) return el('p', { class: 'gp-empty' }, 'لم يدخل أي طالب بعد.');
    let rank = 0;
    return el('div', { class: 'gp-board' },
      el('div', { class: 'gp-row gp-head' }, el('span', { class: 'gp-rank' }, 'الترتيب'), el('span', { class: 'gp-who' }, 'الطالب'),
        el('span', { class: 'gp-st' }, 'الحالة'), el('span', { class: 'gp-pts' }, 'النقاط'), el('span', { class: 'gp-time' }, 'الوقت')),
      rankRows(rows).map((r) => {
        const done = r.status === 'done';
        if (done) rank++;
        return el('div', { class: 'gp-row' + (done ? ' done r' + Math.min(rank, 4) : '') + (r.id === mine ? ' me' : '') },
          el('span', { class: 'gp-rank' }, done ? el('b', {}, rank) : '–'),
          el('span', { class: 'gp-who' }, avatar(r.av, 'sm'), el('b', {}, r.name), r.id === mine ? el('small', {}, '(أنت)') : null),
          el('span', { class: 'gp-st' }, done ? starRow(r.stars) : r.status === 'play' ? el('span', { class: 'gp-live' }, `${STATUS.play} ✔ ${r.correct}  ✘ ${r.wrong}`) : STATUS[r.status] || ''),
          el('span', { class: 'gp-pts' }, done || r.status === 'play' ? r.points : ''),
          el('span', { class: 'gp-time' }, done ? clock(r.time) : ''));
      }));
  }
  const boardRows = (players) => [...players.values()].map((p) => ({ id: p.id, name: p.name, av: p.av, status: p.status,
    correct: p.correct, wrong: p.wrong, points: groupPoints(p.correct, p.wrong), stars: p.stars, time: p.time }));
  const cleanRows = (rows) => (Array.isArray(rows) ? rows : []).slice(0, GROUP_MAX).map((r) => ({
    id: String(r.id || ''), name: cleanName(r.name, 'طالب'), av: /^[a-z0-9_]+$/.test(r.av || '') ? r.av : '',
    status: ['wait', 'late', 'play', 'done', 'left'].includes(r.status) ? r.status : 'wait',
    correct: Number(r.correct) || 0, wrong: Number(r.wrong) || 0, points: Number(r.points) || 0,
    stars: Math.max(0, Math.min(3, Number(r.stars) || 0)), time: Number(r.time) || 0 }));

  /* the teacher's screen: the room, its link, the game, and the students */
  function groupHost(li0, gid0) {
    const S = { alive: true, peer: null, code: '', li: li0, gid: gid0, level: prof().level, round: 0, playing: false, players: new Map(), bt: 0, cheered: false };
    cleanup = () => { S.alive = false; clearTimeout(S.bt); try { if (S.peer) S.peer.destroy(); } catch { /* closed */ } };
    setTop('اللعب الجماعي', '#/letter/' + li0);
    const send = (p, m) => { try { if (p.conn && p.conn.open) p.conn.send(m); } catch { /* the student left */ } };
    const all = (m) => S.players.forEach((p) => send(p, m));
    const shareBoard = () => { clearTimeout(S.bt); S.bt = setTimeout(() => all({ t: 'board', round: S.round, rows: boardRows(S.players) }), 250); };
    const gameOf = () => GAMES.find((g) => g.id === S.gid);

    const roomBox = el('section', { class: 'panel du-panel gp-room' });
    const gameBox = el('section', { class: 'panel gp-game' });
    const kidsBox = el('section', { class: 'panel gp-kids' });
    view.append(el('div', { class: 'du-wrap gp-wrap fade-in' }, roomBox, gameBox, kidsBox));

    function paintRoom(note) {
      if (!S.code) {
        roomBox.replaceChildren(note ? el('p', { class: 'du-note' }, note) : el('span', { class: 'du-spin', 'aria-hidden': 'true' }),
          el('h2', {}, note ? 'لم تُنشأ الغرفة' : 'جارٍ إنشاء الغرفة…'),
          note ? el('button', { class: 'btn orange', onclick: () => { paintRoom(); open(5); } }, 'حاول مرة أخرى') : null);
        return;
      }
      const link = groupLink(S.code);
      const linkIn = el('input', { class: 'name-input gp-link', readonly: '', value: link, 'aria-label': 'رابط الغرفة', onclick: (e) => e.target.select() });
      const copy = el('button', { class: 'btn green', onclick: async () => {
        try { await navigator.clipboard.writeText(link); } catch { linkIn.select(); document.execCommand('copy'); }
        copy.textContent = 'تم النسخ ✔'; setTimeout(() => { copy.textContent = 'انسخ الرابط'; }, 1800);
      } }, 'انسخ الرابط');
      // the program on the computer cannot make a link by itself: the address of the web copy is needed once
      const siteIn = el('input', { class: 'name-input gp-link', dir: 'ltr', placeholder: 'https://…', value: store.webUrl || WEB_URL, 'aria-label': 'رابط نسخة النت' });
      const saveSite = () => {
        const v = siteIn.value.trim();
        if (!/^https?:\/\/\S+\.\S+/.test(v)) { siteIn.focus(); return shakeIt(siteIn); }
        store.webUrl = v.replace(/#.*$/, ''); save(); paintRoom();
      };
      roomBox.replaceChildren(
        el('h2', {}, 'رقم الغرفة'),
        el('div', { class: 'du-code', 'aria-label': 'رقم الغرفة ' + S.code }, [...S.code].map((d) => el('span', {}, d))),
        link ? el('div', { class: 'gp-share' }, linkIn, copy) : null,
        link ? el('p', {}, 'أرسل الرابط إلى الطلاب، أو اطلب منهم أن يفتحوا «اللعب الجماعي» ويكتبوا رقم الغرفة. ابقَ في هذه الصفحة حتى تنتهي اللعبة.')
          : el('div', { class: 'gp-site' },
            el('p', {}, 'ليصنع البرنامج رابطًا للطلاب، اكتب هنا مرة واحدة رابط نسخة النت المرفوعة على الإنترنت. ويستطيع الطلاب الآن الدخول من «اللعب الجماعي» بكتابة رقم الغرفة.'),
            el('div', { class: 'gp-share' }, siteIn, el('button', { class: 'btn orange', onclick: saveSite }, 'احفظ الرابط'))));
    }

    function paintGame() {
      const L = LETTERS[S.li];
      const letterSel = el('select', { class: 'gp-select', 'aria-label': 'الحرف', disabled: S.playing ? '' : null, onchange: (e) => {
        S.li = Number(e.target.value);
        if (!gamesFor(S.li).some((g) => g.id === S.gid)) S.gid = gamesFor(S.li)[0].id;
        paintGame(); tellLobby();
      } }, LETTERS.map((x, i) => el('option', { value: i, selected: i === S.li ? '' : null }, 'حرف ' + x.name)));
      const gameSel = el('select', { class: 'gp-select', 'aria-label': 'اللعبة', disabled: S.playing ? '' : null, onchange: (e) => { S.gid = e.target.value; paintGame(); tellLobby(); } },
        gamesFor(S.li).map((g) => el('option', { value: g.id, selected: g.id === S.gid ? '' : null }, g.title)));
      const lv = Object.keys(LEVELS).map((k) => el('button', { class: 'lv-btn' + (k === S.level ? ' on' : ''), disabled: S.playing ? '' : null, onclick: () => { S.level = k; paintGame(); tellLobby(); } }, LEVELS[k].name));
      const n = [...S.players.values()].filter((p) => p.status !== 'left').length;
      const done = [...S.players.values()].filter((p) => p.status === 'done').length;
      const inRound = [...S.players.values()].filter((p) => p.status === 'play' || p.status === 'done').length;
      gameBox.replaceChildren(
        el('div', { class: 'gp-pick' },
          el('label', {}, el('span', {}, 'الحرف'), letterSel),
          el('label', {}, el('span', {}, 'اللعبة'), gameSel),
          el('div', { class: 'gp-lv' }, el('span', {}, 'المستوى'), lv)),
        el('div', { class: 'gp-go' },
          S.playing
            ? el('p', { class: 'gp-state' }, done >= inRound && inRound ? `انتهى كل الطلاب من «${gameOf().title}»!` : `الجولة ${S.round}: «${gameOf().title}» — حرف ${L.name}. أنهى ${done} من ${inRound}.`)
            : el('p', { class: 'gp-state' }, n ? `في الغرفة ${n} ${n > 2 && n < 11 ? 'طلاب' : 'طالب'}. اضغط «ابدأ» عندما يدخل الجميع.` : 'ننتظر دخول الطلاب…'),
          S.playing ? el('button', { class: 'btn orange', onclick: newRound }, 'جولة جديدة')
            : el('button', { class: 'btn green gp-start', disabled: n ? null : '', onclick: start }, 'ابدأ اللعبة ▶')));
    }
    function paintKids() {
      const rows = boardRows(S.players);
      kidsBox.replaceChildren(secTitle('trophy', 'ترتيب الطلاب', el('small', { class: 'sec-note' }, 'النقاط: ١٠ لكل إجابة صحيحة، وتنقص ٣ لكل خطأ')), boardTable(rows));
    }
    const paint = () => { if (!S.alive) return; paintGame(); paintKids(); };
    const tellLobby = () => all({ t: 'lobby', game: info() });
    const info = () => ({ title: gameOf().title, letter: LETTERS[S.li].name, level: LEVELS[S.level].name });

    function start() {
      if (S.playing || !S.alive) return;
      S.round++; S.playing = true; S.cheered = false;
      const msg = { t: 'start', round: S.round, li: S.li, gid: S.gid, level: S.level, game: info() };
      S.players.forEach((p) => {
        if (p.status === 'left') return;
        Object.assign(p, { status: 'play', correct: 0, wrong: 0, stars: 0, time: 0 });
        send(p, msg);
      });
      paint(); shareBoard();
    }
    function newRound() {
      S.playing = false;
      S.players.forEach((p, id) => { if (p.status === 'left' || !p.conn || !p.conn.open) S.players.delete(id); else Object.assign(p, { status: 'wait', correct: 0, wrong: 0, stars: 0, time: 0 }); });
      tellLobby(); paint(); shareBoard();
    }

    function open(triesLeft) {
      loadPeer().then((Peer) => {
        if (!S.alive) return;
        const code = String(1000 + Math.floor(Math.random() * 9000));
        const peer = new Peer(GROUP_ID + code, { debug: 0 });
        S.peer = peer;
        peer.on('open', () => { if (!S.alive) return; S.code = code; paintRoom(); paint(); });
        peer.on('connection', (c) => {
          c.on('open', () => {
            if (!S.alive) return c.close();
            if (S.players.size >= GROUP_MAX) { try { c.send({ t: 'full' }); } catch { /* gone */ } return setTimeout(() => c.close(), 800); }
          });
          c.on('data', (m) => onData(c, m));
          const gone = () => {
            const p = S.players.get(c.peer);
            if (!p || !S.alive) return;
            if (S.playing && p.status === 'done') return;   // a finished student keeps the place in the ranking
            if (S.playing && p.status === 'play') p.status = 'left';
            else S.players.delete(c.peer);
            paint(); shareBoard();
          };
          c.on('close', gone); c.on('error', gone);
        });
        peer.on('disconnected', () => { if (S.alive) try { peer.reconnect(); } catch { /* destroyed */ } });
        peer.on('error', (e) => {
          if (!S.alive || S.code) return;
          try { peer.destroy(); } catch { /* closed */ }
          if (e.type === 'unavailable-id' && triesLeft > 0) open(triesLeft - 1); else paintRoom(NO_NET);
        });
      }).catch(() => S.alive && paintRoom(NO_NET));
    }
    function onData(c, m) {
      if (!S.alive || !m || typeof m !== 'object') return;
      let p = S.players.get(c.peer);
      if (m.t === 'hello') {
        if (!p) { p = { id: c.peer, conn: c, correct: 0, wrong: 0, stars: 0, time: 0 }; S.players.set(c.peer, p); }
        Object.assign(p, { conn: c, name: cleanName(m.name, 'طالب'), av: /^[a-z0-9_]+$/.test(m.av || '') ? m.av : '', status: S.playing ? 'late' : 'wait' });
        send(p, { t: 'welcome', playing: S.playing, game: info() });
        paint(); shareBoard();
        return;
      }
      if (!p || Number(m.round) !== S.round || !S.playing || (p.status !== 'play' && p.status !== 'done')) return;
      const num = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
      if (m.t === 'ans' && p.status === 'play') { p.correct = num(m.correct, 999); p.wrong = num(m.wrong, 999); }
      if (m.t === 'done' && p.status === 'play') {
        Object.assign(p, { status: 'done', correct: num(m.correct, 999), wrong: num(m.wrong, 999), stars: num(m.stars, 3), time: num(m.time, 36e5) });
        pop();
      }
      const inRound = [...S.players.values()].filter((x) => x.status === 'play' || x.status === 'done');
      if (!S.cheered && inRound.length && inRound.every((x) => x.status === 'done')) { S.cheered = true; win(); confetti(); }
      paint(); shareBoard();
    }

    paintRoom(); paint();
    open(5);
  }

  /* the student's side: join with the room number, wait, play, then see the ranking */
  function leaveGroup() {
    if (!GP) return;
    const g = GP; GP = null;
    g.alive = false;
    try { if (g.peer) g.peer.destroy(); } catch { /* closed */ }
  }
  function groupSend(m) { try { if (GP && GP.conn && GP.conn.open) GP.conn.send(m); } catch { /* the teacher left */ } }
  function groupAnswer(ok) {
    const p = GP.playing;
    if (ok) p.correct++; else p.wrong++;
    groupSend({ t: 'ans', round: p.round, correct: p.correct, wrong: p.wrong });
  }
  function groupDone(stars) {
    const p = GP.playing;
    GP.playing = null;
    GP.done = { round: p.round, stars, correct: p.correct, wrong: p.wrong, points: groupPoints(p.correct, p.wrong), time: performance.now() - p.t0 };
    groupSend({ t: 'done', round: p.round, stars, correct: p.correct, wrong: p.wrong, time: GP.done.time });
    if (stars >= 2) { win(); confetti(); }
    go('#/join/' + GP.code);
  }

  function joinPage(code) {
    code = westernDigits(code || '');
    if (GP && GP.code === code) return groupScreen();
    leaveGroup();
    setTop('اللعب الجماعي', '#/');
    const me = prof();
    const codeIn = el('input', { class: 'name-input du-code-in', inputmode: 'numeric', maxlength: '4', placeholder: 'رقم الغرفة', autocomplete: 'off', 'aria-label': 'رقم الغرفة', value: /^\d{4}$/.test(code) ? code : '' });
    const nameIn = el('input', { class: 'name-input gp-name-in', maxlength: '20', placeholder: 'اكتب اسمك', 'aria-label': 'اسمك', value: store.groupName || (me.name !== 'بطل' ? me.name : '') });
    const note = el('p', { class: 'du-note', hidden: '' });
    const btn = el('button', { class: 'btn green', onclick: () => {
      const c = westernDigits(codeIn.value.trim()), name = nameIn.value.trim();
      if (!/^\d{4}$/.test(c)) { codeIn.focus(); return shakeIt(codeIn); }
      if (!name) { nameIn.focus(); return shakeIt(nameIn); }
      store.groupName = cleanName(name, ''); save();
      connect(c, cleanName(name, 'طالب'));
    } }, 'ادخل الغرفة');
    [codeIn, nameIn].forEach((n) => n.addEventListener('keydown', (e) => { if (e.key === 'Enter') btn.click(); }));
    const form = el('section', { class: 'panel du-panel gp-join' },
      el('div', { class: 'du-pair' }, avatar(avOf(me), 'md')),
      el('h2', {}, 'اللعب الجماعي'),
      el('p', {}, 'اكتب رقم الغرفة الذي أرسله المعلم، واكتب اسمك، ثم انتظر حتى يبدأ المعلم اللعبة.'),
      note,
      el('div', { class: 'gp-fields' }, codeIn, nameIn), btn,
      onSite() ? '' : el('p', { class: 'gp-tip' }, 'للمعلم: افتح أي حرف، واضغط «مع مجموعة» على اللعبة التي تريدها، لتحصل على رابط ترسله إلى الطلاب.'));
    view.append(el('div', { class: 'du-wrap fade-in' }, form));
    (/^\d{4}$/.test(code) && !store.groupName && !nameIn.value ? nameIn : codeIn.value ? nameIn : codeIn).focus();

    function connect(c, name) {
      btn.disabled = true; btn.textContent = 'جارٍ الدخول…'; note.hidden = true;
      const fail = (t) => { leaveGroup(); if (!form.isConnected) return go('#/join/' + c); btn.disabled = false; btn.textContent = 'ادخل الغرفة'; note.textContent = t; note.hidden = false; };
      loadPeer().then((Peer) => {
        if (!form.isConnected) return;
        const g = GP = { alive: true, code: c, name, av: avOf(me), peer: new Peer({ debug: 0 }), conn: null, info: null, board: [], playing: null, done: null, started: false, render: null };
        let timer = 0;
        g.peer.on('open', () => {
          if (!g.alive) return;
          timer = setTimeout(() => fail('تعذّر الوصول إلى غرفة المعلم. تأكد من الرقم، ثم حاول مرة أخرى.'), 20000);
          const conn = g.peer.connect(GROUP_ID + c, { reliable: true });
          conn.on('open', () => { clearTimeout(timer); if (!g.alive) return conn.close(); g.conn = conn; conn.send({ t: 'hello', name, av: g.av }); });
          conn.on('data', (m) => groupData(g, m));
          const lost = () => groupLost(g);
          conn.on('close', lost); conn.on('error', lost);
        });
        g.peer.on('error', (e) => { clearTimeout(timer); if (!g.alive || g.conn) return; fail(e.type === 'peer-unavailable' ? 'لا توجد غرفة بهذا الرقم. تأكد من الرقم الذي أرسله المعلم.' : NO_NET); });
      }).catch(() => fail(NO_NET));
    }
  }
  function groupLost(g) {
    if (!g.alive || GP !== g) return;
    leaveGroup();
    closeModal();
    document.body.classList.remove('game-mode');
    openModal(el('div', { class: 'card modal-box' },
      iconEl('kids', 'modal-ic'), el('h2', {}, 'انتهت الغرفة'), el('p', {}, 'أغلق المعلم الغرفة، أو انقطع الإنترنت.'),
      el('div', { class: 'modal-actions' }, el('button', { class: 'btn green', onclick: () => go('#/') }, 'الرئيسية'))));
  }
  function groupData(g, m) {
    if (!g.alive || GP !== g || !m || typeof m !== 'object') return;
    if (m.t === 'full') { leaveGroup(); return toast('الغرفة ممتلئة.', true); }
    if (m.game && typeof m.game === 'object') g.info = { title: cleanName(m.game.title, ''), letter: cleanName(m.game.letter, ''), level: cleanName(m.game.level, '') };
    if (m.t === 'welcome') { g.late = !!m.playing; if (location.hash !== '#/join/' + g.code) go('#/join/' + g.code); else groupScreen(); return; }
    if (m.t === 'lobby') {
      g.playing = null; g.done = null; g.late = false; g.board = g.board.map((r) => Object.assign(r, { status: 'wait' }));
      if (location.hash !== '#/join/' + g.code) go('#/join/' + g.code); else groupScreen();
      return;
    }
    if (m.t === 'board') { g.board = cleanRows(m.rows); if (g.render) g.render(); return; }
    if (m.t === 'start' && LETTERS[m.li] && GAMES.some((x) => x.id === m.gid)) {
      g.done = null; g.late = false;
      g.next = { round: Number(m.round) || 0, li: Number(m.li), gid: String(m.gid), level: LEVELS[m.level] ? m.level : 'normal' };
      if (location.hash !== '#/join/' + g.code) go('#/join/' + g.code); else groupScreen();
    }
  }
  // the student's room screen: waiting, the count before the game, or the ranking after it
  function groupScreen() {
    const g = GP;
    setTop('اللعب الجماعي', '#/');
    document.body.classList.remove('game-mode');
    const box = el('div', { class: 'du-wrap gp-wrap fade-in' });
    view.replaceChildren(box);
    cleanup = () => { if (g.render === render) g.render = null; };
    const mine = g.peer && g.peer.id;
    const gameLine = () => (g.info ? `اللعبة: «${g.info.title}» — حرف ${g.info.letter} — مستوى ${g.info.level}` : '');
    function render() {
      if (!box.isConnected) return;
      if (g.next) return;
      const d = g.done;
      if (d) {
        const others = g.board.filter((r) => r.status === 'play').length;
        box.replaceChildren(
          el('section', { class: 'panel du-panel gp-mine' },
            starRow(d.stars, 'big-stars'),
            el('h2', {}, d.stars === 3 ? 'ممتاز!' : d.stars === 2 ? 'أحسنت!' : 'محاولة جيدة!'),
            el('div', { class: 'gp-stats' },
              el('div', {}, el('b', {}, d.points), el('small', {}, 'نقطة')),
              el('div', {}, el('b', {}, clock(d.time)), el('small', {}, 'الوقت')),
              el('div', {}, el('b', {}, d.correct), el('small', {}, 'صحيحة')),
              el('div', {}, el('b', {}, d.wrong), el('small', {}, 'خطأ'))),
            el('p', {}, others ? `ما زال ${others} ${others > 2 && others < 11 ? 'طلاب يلعبون' : 'طالب يلعب'}، والترتيب يتغير أمامك.` : 'انتهى الجميع! انتظر المعلم ليبدأ جولة جديدة.')),
          el('section', { class: 'panel gp-kids' }, secTitle('trophy', 'الترتيب'), boardTable(g.board, mine)));
        return;
      }
      const kids = g.board.filter((r) => r.status !== 'left');
      box.replaceChildren(el('section', { class: 'panel du-panel du-wait' },
        el('span', { class: 'du-spin', 'aria-hidden': 'true' }),
        el('h2', {}, g.late ? 'بدأت الجولة قبل دخولك' : `أهلًا يا ${g.name}!`),
        el('p', {}, g.late ? 'ستلعب مع زملائك في الجولة القادمة. انتظر قليلًا…' : 'أنت في الغرفة. انتظر حتى يبدأ المعلم اللعبة…'),
        g.info ? el('p', { class: 'gp-game-line' }, gameLine()) : null,
        kids.length ? el('div', { class: 'gp-in' }, kids.map((r) => el('span', { class: 'gp-kid' + (r.id === mine ? ' me' : '') }, avatar(r.av, 'sm'), r.name))) : null,
        el('button', { class: 'btn ghost', onclick: () => go('#/') }, 'اخرج من الغرفة')));
    }
    g.render = render;
    if (g.next) return countdown();
    render();

    async function countdown() {
      const n = g.next;
      closeModal();
      const num = el('div', { class: 'du-count' }, '3');
      box.replaceChildren(el('section', { class: 'panel du-panel' }, el('h2', {}, 'استعد!'), g.info ? el('p', {}, gameLine()) : null, num));
      for (const k of ['3', '2', '1']) {
        num.textContent = k; num.classList.remove('du-count'); void num.offsetWidth; num.classList.add('du-count');
        tone([k === '1' ? 660 : 440], 0.15, 'sine', 0, 0.15);
        await wait(800);
        if (GP !== g || g.next !== n || !box.isConnected) return;
      }
      g.next = null;
      g.playing = Object.assign({ correct: 0, wrong: 0, t0: performance.now() }, n);
      go(`#/game/${n.li}/${n.gid}`);
    }
  }

  /* ---------------- stickers & certificates ---------------- */
  function stickersPage(hl) {
    setTop('ألبوم الملصقات', '#/');
    const p = prof();
    const hi = hl != null ? Number(hl) : -1;
    view.append(
      el('section', { class: 'panel album-head' }, iconEl('gift', 'album-ic'),
        el('div', {}, el('h2', {}, `ألبوم ${p.name}`), el('p', {}, `معك ${p.stickers.length} من ${FREE} ${FREE > 2 && FREE < 11 ? 'ملصقات' : 'ملصقًا'}. أنهِ ألعاب أي حرف لتحصل على ملصقه!`)),
        el('div', { class: 'album-count' }, el('b', {}, p.stickers.length), el('small', {}, '/ ' + FREE))),
      el('div', { class: 'stickers fade-in' }, LETTERS.map((L, i) => {
        const got = p.stickers.includes(i);
        return el('div', { class: 'sticker' + (got ? ' got' : '') + (i === hi ? ' new' : '') },
          got ? el('img', { src: stickerImg(i), alt: '' }) : iconEl('lock', 'lock'),
          el('b', {}, L.letter),
          got ? el('button', { class: 'btn sm', onclick: () => go('#/cert/' + i) }, 'الشهادة')
            : el('small', {}, `${GAMES.filter((g) => gameStars(i, g.id) >= 2).length} / 8 ألعاب`));
      })),
      p.stickers.length === FREE ? el('div', { style: 'text-align:center;margin-top:20px' },
        el('button', { class: 'btn orange', onclick: () => go('#/cert/all') }, 'شهادة إتمام كل الحروف')) : null);
    if (hi >= 0) { confetti(); win(); }
  }
  function certPage(arg) {
    const p = prof();
    const all = arg === 'all';
    const li = all ? -1 : Number(arg);
    if (!all && !LETTERS[li]) return go('#/stickers');
    setTop('الشهادة', '#/stickers');
    const date = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    view.append(
      el('div', { class: 'cert' },
        el('div', { class: 'cert-in' },
          iconEl(all ? 'trophy' : 'medal', 'cert-top'),
          el('h2', {}, 'شهادة تقدير'),
          el('p', {}, 'تُمنح هذه الشهادة للبطل/ة'),
          el('div', { class: 'cert-name' }, p.name),
          all ? el('p', {}, 'لإتمامه جميع حروف اللغة العربية بأشكالها المختلفة')
            : el('p', {}, 'لإتقانه أشكال ', el('b', { class: 'cert-letter' }, 'حرف ' + LETTERS[li].name + ' (' + LETTERS[li].letter + ')')),
          starRow(all ? 3 : Math.max(2, letterStars(li)), 'big-stars'),
          all ? null : el('img', { class: 'cert-pic', src: stickerImg(li), alt: '' }),
          el('div', { class: 'cert-foot' },
            el('div', {}, el('small', {}, 'التاريخ'), el('div', {}, date)),
            el('div', {}, el('small', {}, 'توقيع المعلم/ة'), el('div', { class: 'sign' }))))),
      el('div', { class: 'no-print', style: 'text-align:center;margin-top:18px' },
        el('button', { class: 'btn orange', onclick: () => window.print() }, 'طباعة الشهادة')));
  }

  /* ---------------- parent report ---------------- */
  function reportPage() {
    setTop('تقرير ولي الأمر', '#/');
    const p = prof();
    const st = p.stats;
    const sum = Object.values(st.letters).reduce((a, r) => ({ ok: a.ok + r.ok, bad: a.bad + r.bad }), { ok: 0, bad: 0 });
    const acc = sum.ok + sum.bad ? Math.round(100 * sum.ok / (sum.ok + sum.bad)) : null;
    const mins = Math.round((st.time || 0) / 60);
    const pct = (r) => (r && r.ok + r.bad ? Math.round(100 * r.ok / (r.ok + r.bad)) : null);
    const conf = Object.entries(st.conf).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const weak = LETTERS.map((L, i) => ({ L, i, a: pct(st.letters[i]), n: st.letters[i] ? st.letters[i].ok + st.letters[i].bad : 0 }))
      .filter((x) => x.a != null && x.n >= 4 && x.a < 70).sort((a, b) => a.a - b.a);
    const kidSel = store.profiles.length > 1 ? el('div', { class: 'levels no-print' }, store.profiles.map((k) => el('button', {
      class: 'lv-btn' + (k.id === p.id ? ' on' : ''), onclick: () => { store.current = k.id; save(); updateTotal(); route(); } }, avatar(avOf(k), 'sm'), k.name))) : null;
    view.append(
      kidSel,
      el('section', { class: 'card report fade-in' },
        el('div', { class: 'rep-head' }, avatar(avOf(p), 'md'), el('div', {}, el('h2', {}, p.name), el('small', {}, 'المستوى: ' + level().name))),
        el('div', { class: 'kpis' },
          el('div', {}, el('b', {}, LETTERS.filter((_, i) => letterDone(i)).length + ' / ' + FREE), el('small', {}, 'حروف منتهية')),
          el('div', {}, el('b', {}, totalStars()), el('small', {}, 'نجمة')),
          el('div', {}, el('b', {}, acc == null ? '—' : acc + '%'), el('small', {}, 'دقة الإجابات')),
          el('div', {}, el('b', {}, mins + ' د'), el('small', {}, 'وقت اللعب'))),
        el('h3', {}, iconEl('bulb'), 'توصيات'),
        el('ul', {}, weak.length ? weak.slice(0, 5).map((x) => el('li', {}, `حرف ${x.L.name}: الدقة ${x.a}% — يُنصح بمراجعة صفحة «تعلّم الحرف» ثم لعبة «أكمل الكلمة».`))
          : el('li', {}, sum.ok + sum.bad ? 'لا توجد حروف ضعيفة حتى الآن، أحسنت!' : 'لم يلعب الطفل بعد. ابدأ بالحرف الأول من رحلة الحروف.')),
        conf.length ? [el('h3', {}, iconEl('puzzle'), 'أكثر الحروف التي يخلط بينها'),
          el('ul', { class: 'conf' }, conf.map(([k, n]) => { const [r, c] = k.split('|'); return el('li', {}, el('b', { class: 'g' }, r), ' ← اختار ', el('b', { class: 'g bad' }, c), ` (${n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n < 11 ? n + ' مرات' : n + ' مرة'})`); }))] : null,
        el('h3', {}, iconEl('blocks'), 'الحروف'),
        el('table', { class: 'rep-table' },
          el('thead', {}, el('tr', {}, el('th', {}, 'الحرف'), el('th', {}, 'النجوم'), el('th', {}, 'ألعاب منتهية'), el('th', {}, 'صح / خطأ'), el('th', {}, 'الدقة'))),
          el('tbody', {}, LETTERS.map((L, i) => {
            const r = st.letters[i], a = pct(r);
            return el('tr', {},
              el('td', { class: 'g' }, L.letter),
              el('td', { class: 'st' }, starRow(letterStars(i))),
              el('td', {}, `${GAMES.filter((g) => gameStars(i, g.id) >= 2).length} / ${GAMES.length}`),
              el('td', {}, r ? `${r.ok} / ${r.bad}` : '—'),
              el('td', {}, a == null ? '—' : el('div', { class: 'accbar' }, el('i', { style: `width:${a}%;background:${a >= 80 ? 'var(--green)' : a >= 60 ? 'var(--gold)' : 'var(--red)'}` }), el('span', {}, a + '%'))));
          })))),
      el('div', { class: 'no-print', style: 'text-align:center;margin-top:18px' },
        el('button', { class: 'btn orange', onclick: () => window.print() }, 'طباعة التقرير')));
  }

  /* ---------------- game 7: the word maze ---------------- */
  // A garden maze seen from above. The child walks a boy or a girl (from the profile) to the
  // picture of the word shown at the top. A wrong picture sends the hero back to the start.
  const HERO_FRAMES = { down: 4, up: 4, left: 4, right: 4, happy: 8, sad: 8 };
  const heroSrc = (who, anim) => `sprites/${who}_${anim}.webp`;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function chooseHero(then, title = 'من سيمشي في المتاهة؟') {
    const opt = (who, label) => el('button', { class: 'hero-opt', onclick: () => { prof().gender = who; save(); updateTotal(); closeModal(); then(who); } },
      el('img', { class: 'hero-face', src: `portraits/${who}.webp`, alt: '' }), el('b', {}, label));
    openModal(el('div', { class: 'card modal-box' },
      el('h2', {}, title),
      el('p', {}, 'اختر شخصيتك:'),
      el('div', { class: 'hero-choice' }, opt('boy', 'ولد'), opt('girl', 'بنت'))));
  }

  // a perfect maze (recursive backtracker) with a few extra openings so it is friendlier
  function makeMaze(cols, rows) {
    // walls[r][c] = { n, e, s, w } true when closed
    const walls = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ n: true, e: true, s: true, w: true })));
    const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
    const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
    const STEP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    const stack = [[Math.floor(Math.random() * cols), Math.floor(Math.random() * rows)]];
    seen[stack[0][1]][stack[0][0]] = true;
    while (stack.length) {
      const [c, r] = stack[stack.length - 1];
      const nb = shuffle(Object.keys(STEP)).filter((d) => {
        const x = c + STEP[d][0], y = r + STEP[d][1];
        return x >= 0 && y >= 0 && x < cols && y < rows && !seen[y][x];
      });
      if (!nb.length) { stack.pop(); continue; }
      const d = nb[0], x = c + STEP[d][0], y = r + STEP[d][1];
      walls[r][c][d] = false; walls[y][x][OPP[d]] = false;
      seen[y][x] = true; stack.push([x, y]);
    }
    // open a few inner walls to make small loops
    for (let k = 0, extra = Math.round(cols * rows / 10); k < 40 && extra > 0; k++) {
      const c = Math.floor(Math.random() * (cols - 1)), r = Math.floor(Math.random() * rows);
      if (walls[r][c].e) { walls[r][c].e = false; walls[r][c + 1].w = false; extra--; }
    }
    const open = (c, r, dir) => {
      const map = { up: 'n', down: 's', left: 'w', right: 'e' };
      return !walls[r][c][map[dir]];
    };
    return { cols, rows, walls, open };
  }
  function mazeDist(m, c0, r0) {
    const dist = Array.from({ length: m.rows }, () => Array(m.cols).fill(-1));
    dist[r0][c0] = 0;
    const q = [[c0, r0]];
    while (q.length) {
      const [c, r] = q.shift();
      for (const d of Object.keys(DIRS)) {
        if (!m.open(c, r, d)) continue;
        const x = c + DIRS[d][0], y = r + DIRS[d][1];
        if (dist[y][x] < 0) { dist[y][x] = dist[r][c] + 1; q.push([x, y]); }
      }
    }
    return dist;
  }

  // can the hero walk from start to cell p without stepping on any other picture cell?
  function reachableAvoiding(m, start, p, pics) {
    const block = new Set(pics.filter((q) => q !== p).map((q) => q.c + ',' + q.r));
    const seen = new Set([start[0] + ',' + start[1]]);
    const q = [start];
    while (q.length) {
      const [c, r] = q.shift();
      if (c === p.c && r === p.r) return true;
      for (const d of Object.keys(DIRS)) {
        if (!m.open(c, r, d)) continue;
        const x = c + DIRS[d][0], y = r + DIRS[d][1], k = x + ',' + y;
        if (seen.has(k) || block.has(k)) continue;
        seen.add(k); q.push([x, y]);
      }
    }
    return false;
  }

  // textures are loaded once
  const MZ_IMG = {};
  function mzImg(name) {
    if (!MZ_IMG[name]) { const i = new Image(); i.src = 'maze/' + name + '.webp'; MZ_IMG[name] = i; }
    return MZ_IMG[name];
  }
  const imgReady = (i) => (i.complete && i.naturalWidth ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; }));

  // every picture covers the same share of its square box, wide or tall: side = the side of a square picture, max = the longest side (%)
  function evenPic(img, side, max) {
    const fit = () => {
      const r = img.naturalWidth / img.naturalHeight;
      if (!r) return;
      const s = Math.min(max, side * Math.sqrt(r), max * r);
      img.style.width = s + '%'; img.style.height = s / r + '%';
    };
    img.onload = fit; fit();
  }

  function gameMaze(li) {
    const L = LETTERS[li];
    setTop('متاهة الكلمات — ' + L.name, '#/letter/' + li);
    const words = shuffle(wordsOf(L).filter((w) => w.image));
    const nRounds = Math.min(4, words.length);
    const dots = dotsBar(Math.max(1, nRounds));
    const wordEl = el('span', { class: 'mz-word' });
    const sayBtn = el('button', { class: 'mz-say', 'aria-label': 'اسمع الكلمة', html: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>' });
    const prompt = el('div', { class: 'prompt mz-prompt' }, el('span', {}, 'امشِ إلى صورة:'), wordEl, sayBtn);
    const canvas = el('canvas', { class: 'mz-canvas' });
    const layer = el('div', { class: 'mz-layer' });
    const board = el('div', { class: 'mz-board' }, canvas, layer);
    const wrap = el('section', { class: 'mz-wrap' }, board);
    view.append(el('div', { class: 'mz-head' }, prompt, el('div', { class: 'q-progress' }, dots.node)), wrap);
    if (nRounds < 2) return emptyGame(wrap);

    const lv = level();
    const COLS = lvlId() === 'easy' ? 6 : lvlId() === 'hard' ? 8 : 7;
    const ROWS = lvlId() === 'easy' ? 4 : 5;
    // a calm walking pace: one cell in ~0.42 s, legs at ~8 frames a second
    const STEP_MS = 420 / lv.speed;
    const FRAME_MS = 125 / lv.speed;
    let queued = null;   // a direction pressed while still walking: taken at the next cell
    let who = prof().gender;
    let round = 0, mistakes = 0, roundMistakes = 0;
    let m, start, pics, target, cell = 80, inset = 24;
    // hero state
    const hero = el('div', { class: 'mz-hero' }, el('i', { class: 'mz-shadow' }), el('div', { class: 'mz-spr' }));
    const spr = hero.lastChild;
    const H = { c: 0, r: 0, x: 0, y: 0, dir: 'down', anim: 'down', moving: null, busy: false, frame: 0, animStart: 0, walkT: 0 };
    let held = null, raf = 0, alive = true;

    function setAnim(anim) {
      H.anim = anim; H.animStart = performance.now();
      spr.style.backgroundImage = `url(${heroSrc(who, anim)})`;
      spr.style.backgroundSize = `${HERO_FRAMES[anim] * 100}% 100%`;
      setFrame(0);
    }
    function setFrame(f) {
      H.frame = f;
      const n = HERO_FRAMES[H.anim];
      spr.style.backgroundPosition = `${n > 1 ? (f / (n - 1)) * 100 : 0}% 0`;
    }
    const cx = (c) => inset + (c + 0.5) * cell;
    const cy = (r) => inset + (r + 0.5) * cell;
    function placeHero() {
      const w = cell * 1.08, h = w * 1.2;
      hero.style.width = w + 'px'; hero.style.height = h + 'px';
      hero.style.transform = `translate(${H.x - w / 2}px, ${H.y - h * 0.8}px)`;
      hero.style.zIndex = 10 + Math.round(H.y);
    }

    function drawBoard() {
      const W = COLS * cell + inset * 2, Hh = ROWS * cell + inset * 2;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      board.style.width = W + 'px'; board.style.height = Hh + 'px';
      canvas.width = W * dpr; canvas.height = Hh * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = Hh + 'px';
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = g.createPattern(mzImg('lawn'), 'repeat');
      g.fillRect(0, 0, W, Hh);
      // a soft worn spot where the hero starts
      const sx = cx(start[0]), sy = cy(start[1]);
      const rg = g.createRadialGradient(sx, sy, 2, sx, sy, cell * 0.45);
      rg.addColorStop(0, 'rgba(236,214,160,.95)'); rg.addColorStop(0.7, 'rgba(222,196,140,.6)'); rg.addColorStop(1, 'rgba(222,196,140,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(sx, sy, cell * 0.45, 0, 7); g.fill();
      // little flowers along the hedges
      const fl = ['fl_white', 'fl_pink', 'fl_violet', 'fl_yellow'].map(mzImg);
      const rnd = (a, b) => a + Math.random() * (b - a);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (Math.random() < 0.35 && !(c === start[0] && r === start[1]) && !pics.some((p) => p.c === c && p.r === r)) {
          const s = cell * rnd(0.16, 0.22);
          const corner = [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]][Math.floor(Math.random() * 4)];
          g.drawImage(pick(fl), inset + (c + corner[0]) * cell - s / 2, inset + (r + corner[1]) * cell - s / 2, s, s);
        }
      }
      // hedge segments along closed cell edges (and the outer border)
      const segs = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const w = m.walls[r][c], x0 = inset + c * cell, y0 = inset + r * cell;
        if (w.n) segs.push([x0, y0, x0 + cell, y0]);
        if (w.w) segs.push([x0, y0, x0, y0 + cell]);
        if (r === ROWS - 1 && w.s) segs.push([x0, y0 + cell, x0 + cell, y0 + cell]);
        if (c === COLS - 1 && w.e) segs.push([x0 + cell, y0, x0 + cell, y0 + cell]);
      }
      const t = Math.max(14, cell * 0.28);
      const stroke = (style, width, dx = 0, dy = 0) => {
        g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        segs.forEach(([a, b, c2, d]) => { g.moveTo(a + dx, b + dy); g.lineTo(c2 + dx, d + dy); });
        g.stroke();
      };
      g.save(); g.filter = 'blur(4px)'; stroke('rgba(24,70,24,.45)', t * 1.05, 0, t * 0.32); g.restore();
      stroke('#1d5a2a', t + 4);
      stroke(g.createPattern(mzImg('hedge'), 'repeat'), t);
      // light from the top: a highlight on the upper half of the hedges
      g.save(); g.globalCompositeOperation = 'soft-light'; stroke('rgba(255,255,220,.55)', t * 0.45, 0, -t * 0.18); g.restore();
    }

    function layout() {
      // the maze takes all the room left under the word
      const availW = Math.max(260, wrap.clientWidth - 8);
      const top = wrap.getBoundingClientRect().top + window.scrollY;
      const availH = Math.max(240, innerHeight - top - 22);
      cell = Math.floor(Math.min(availW / (COLS + 0.6), availH / (ROWS + 0.6), 320));
      inset = Math.round(cell * 0.3);
      drawBoard();
      pics.forEach((p) => {
        const s = cell;
        Object.assign(p.node.style, { width: s + 'px', height: s + 'px', left: cx(p.c) - s / 2 + 'px', top: cy(p.r) - s / 2 + 'px', zIndex: 10 + Math.round(cy(p.r)) });
      });
      H.x = cx(H.c); H.y = cy(H.r);
      placeHero();
    }

    function newRound() {
      roundMistakes = 0;
      dots.set(round, 'now');
      // 4 pictures of the letter: this round's word and three others
      target = words[round];
      const others = shuffle(words.filter((w) => w !== target)).slice(0, 3);
      const set = shuffle([target, ...others]);
      // every picture must be reachable without stepping on another picture,
      // so the child can always walk straight to the right one
      let chosen = [];
      for (let attempt = 0; attempt < 60; attempt++) {
        m = makeMaze(COLS, ROWS);
        start = [Math.floor(COLS / 2), ROWS - 1];
        if (Math.random() < 0.5) start = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)];
        const dist = mazeDist(m, start[0], start[1]);
        const deg = (c, r) => Object.keys(DIRS).filter((d) => m.open(c, r, d)).length;
        // pictures sit in dead ends first: nobody has to walk through a dead end
        let cand = [];
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          if (dist[r][c] >= 3) cand.push({ c, r, d: dist[r][c], end: deg(c, r) === 1 });
        }
        chosen = [];
        while (chosen.length < set.length && cand.length) {
          let best = null, bestScore = -1;
          for (const k of cand) {
            const sep = chosen.length ? Math.min(...chosen.map((q) => Math.abs(q.c - k.c) + Math.abs(q.r - k.r))) : 3;
            const score = (k.end ? 60 : 0) + Math.min(sep, 4) * 10 + Math.min(k.d, 8) + Math.random() * 4;
            if (score > bestScore) { bestScore = score; best = k; }
          }
          chosen.push(best);
          cand = cand.filter((k) => k !== best);
        }
        if (chosen.length === set.length && chosen.every((p) => reachableAvoiding(m, start, p, chosen))) break;
      }
      pics = set.map((w, k) => {
        const img = el('img', { src: w.image, alt: w.word });
        evenPic(img, 64, 76);   // stays between the hedges
        const node = el('div', { class: 'mz-pic', style: `animation-delay:${-k * 0.4}s` }, img);
        return { w, c: chosen[k].c, r: chosen[k].r, node };
      });
      layer.replaceChildren(...pics.map((p) => p.node), hero);
      H.c = start[0]; H.r = start[1]; H.dir = 'down'; H.moving = null; H.busy = false;
      setAnim('down');
      wordEl.textContent = target.word;
      prompt.classList.remove('pop'); void prompt.offsetWidth; prompt.classList.add('pop');
      layout();
      say(target.word);
    }

    const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
    function tryMove(dir, chained) {
      if (H.busy) return;
      if (H.moving) {
        // turning back is instant; any other turn is taken at the next cell
        if (dir === OPPOSITE[H.dir]) {
          const mv = H.moving, done = Math.min(1, (performance.now() - mv.t0) / STEP_MS);
          H.moving = { fc: mv.tc, fr: mv.tr, tc: mv.fc, tr: mv.fr, t0: performance.now() - (1 - done) * STEP_MS };
          H.dir = dir; H.anim = dir; spr.style.backgroundImage = `url(${heroSrc(who, dir)})`;
        } else if (dir !== H.dir) queued = dir;
        return;
      }
      if (H.dir !== dir || H.anim !== dir) { H.dir = dir; setAnim(dir); }
      // starting from a stop: the first frame is already a step
      if (!chained) H.animStart = performance.now() - FRAME_MS;
      const nc = H.c + DIRS[dir][0], nr = H.r + DIRS[dir][1];
      if (!m.open(H.c, H.r, dir) || nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) {
        // bump into the hedge
        hero.classList.remove('bump'); void hero.offsetWidth; hero.classList.add('bump');
        return;
      }
      H.moving = { fc: H.c, fr: H.r, tc: nc, tr: nr, t0: performance.now() };
    }

    async function arrive() {
      const p = pics.find((q) => q.c === H.c && q.r === H.r);
      if (!p) return;
      H.busy = true; held = null; queued = null;
      if (p.w === target) {
        track(li, true);
        p.node.classList.add('right');
        setAnim('happy');
        play('correct');
        await wait(500); say(target.word);
        dots.set(round, roundMistakes ? 'bad' : 'ok');
        await wait(1300);
        if (!alive) return;
        round++;
        if (round < nRounds) newRound();
        else {
          setAnim('down');
          finish(li, 'maze', mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1,
            mistakes ? `وصلت إلى ${nRounds} صور! الأخطاء: ${mistakes}` : `وصلت إلى ${nRounds} صور بدون أي خطأ!`);
        }
      } else {
        track(li, false);
        mistakes++; roundMistakes++;
        p.node.classList.remove('wrong'); void p.node.offsetWidth; p.node.classList.add('wrong');
        setAnim('sad');
        play('wrong');
        await wait(1150);
        if (!alive) return;
        // back to the start
        hero.classList.add('poof');
        await wait(260);
        H.c = start[0]; H.r = start[1]; H.x = cx(H.c); H.y = cy(H.r); H.dir = 'down';
        setAnim('down'); placeHero();
        hero.classList.remove('poof');
        await wait(260);
        H.busy = false;
        say(target.word);
      }
    }

    function tick(now) {
      if (!alive) return;
      if (H.moving) {
        const k = Math.min(1, (now - H.moving.t0) / STEP_MS);
        H.x = cx(H.moving.fc) + (cx(H.moving.tc) - cx(H.moving.fc)) * k;
        H.y = cy(H.moving.fr) + (cy(H.moving.tr) - cy(H.moving.fr)) * k;
        setFrame(Math.floor((now - H.animStart) / FRAME_MS) % 4);
        placeHero();
        if (k >= 1) {
          H.c = H.moving.tc; H.r = H.moving.tr; H.moving = null;
          const onPic = pics.some((q) => q.c === H.c && q.r === H.r);
          const next = queued || held;
          queued = null;
          if (onPic) { setFrame(0); arrive(); }
          else if (next) tryMove(next, true);
          else setFrame(0);
        }
      } else if (!H.busy && (held || queued)) {
        const d = queued || held; queued = null;
        tryMove(d);
      } else if (H.anim === 'happy' || H.anim === 'sad') {
        const fps = H.anim === 'happy' ? 11 : 8;
        setFrame(Math.min(7, Math.floor((now - H.animStart) / (1000 / fps))));
      }
      hero.classList.toggle('idle', !H.moving && !H.busy);
      raf = requestAnimationFrame(tick);
    }

    // keyboard arrows (hold to keep walking)
    const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
    const onKey = (e) => {
      const d = KEYMAP[e.code];
      if (!d || $('#modal:not([hidden])')) return;
      e.preventDefault();
      if (e.type === 'keydown') { if (e.repeat && held === d) return; held = d; tryMove(d); }
      else if (held === d) held = null;
    };
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    // touch or mouse: press on the maze and the hero walks toward your finger
    let steerId = null;
    const steer = (e) => {
      const b = board.getBoundingClientRect();
      const dx = e.clientX - b.left - H.x, dy = e.clientY - b.top - (H.y - cell * 0.2);
      if (Math.abs(dx) < cell * 0.35 && Math.abs(dy) < cell * 0.35) { held = null; return; }
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d !== held) { held = d; tryMove(d); }
    };
    board.addEventListener('pointerdown', (e) => { e.preventDefault(); steerId = e.pointerId; try { board.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } steer(e); });
    board.addEventListener('pointermove', (e) => { if (e.pointerId === steerId) steer(e); });
    const unsteer = (e) => { if (e.pointerId === steerId) { steerId = null; held = null; } };
    board.addEventListener('pointerup', unsteer); board.addEventListener('pointercancel', unsteer); board.addEventListener('lostpointercapture', unsteer);
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    sayBtn.addEventListener('click', () => { pop(); say(target.word); });
    const ro = new ResizeObserver(() => { if (pics) layout(); });

    const begin = (w) => {
      who = w;
      ['down', 'up', 'left', 'right', 'happy', 'sad'].forEach((a) => { new Image().src = heroSrc(who, a); });
      Promise.all(['lawn', 'hedge', 'fl_white', 'fl_pink', 'fl_violet', 'fl_yellow'].map((n) => imgReady(mzImg(n)))).then(() => {
        if (!alive) return;
        newRound();
        ro.observe(wrap);
        raf = requestAnimationFrame(tick);
      });
    };
    cleanup = () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); };
    if (who === 'boy' || who === 'girl') begin(who); else chooseHero(begin);
  }

  /* ---------------- tidy the room: walk to a messy thing, write a word of the letter, and it is tidy ---------------- */
  // the bedroom is a grid like the maze, seen from above; row 0 is the back wall
  const RM_COLS = 10, RM_ROWS = 7;
  const RM_ITEMS = [
    { id: 'wardrobe', name: 'الدولاب', c: 0, r: 1, w: 2, h: 1, up: 1.1, done: 'أُغلِقت الخزانة!' },
    { id: 'desk', name: 'المكتب', c: 4, r: 1, w: 2, h: 1, up: 0.5, done: 'أصبح المكتب مرتبًا!' },
    { id: 'chair', name: 'الكرسي', c: 4, r: 2, w: 1, h: 1, up: 0.35, done: 'عاد الكرسي إلى مكانه!' },
    { id: 'bed', name: 'السرير', c: 8, r: 1, w: 2, h: 3, up: 0.4, done: 'أصبح السرير مرتبًا!' },
    { id: 'trash', name: 'القمامة', c: 2, r: 5, w: 1, h: 1, up: 0.3, done: 'أصبحت القمامة في السلة!' },
  ];
  const RM_DECOR = [{ id: 'nightstand', c: 7, r: 1, w: 1, h: 1, up: 0.4 }, { id: 'plant', c: 0, r: 6, w: 1, h: 1, up: 0.5 }];
  const RM_MARKS = /[\u064B-\u0652\u0670]/g;

  function gameRoom(li) {
    const L = LETTERS[li];
    setTop('رتّب غرفتك — ' + L.name, '#/letter/' + li);
    const ART = window.ROOM_ART;
    // a different word of the letter (with its picture) for every messy thing
    const seenW = new Set();
    const pool = shuffle(wordsOf(L).concat(L.words).filter((w) => w.image && w.word && !seenW.has(normWord(w.word)) && seenW.add(normWord(w.word))));
    const dots = dotsBar(RM_ITEMS.length);
    const actBtn = el('button', { class: 'btn green rm-act', hidden: true });
    const prompt = el('div', { class: 'prompt rm-prompt' }, el('span', {}, 'امشِ إلى أي شيء غير مرتب، ثم اضغط'), el('kbd', {}, 'المسطرة'), actBtn);
    const canvas = el('canvas', { class: 'mz-canvas' });
    const layer = el('div', { class: 'mz-layer' });
    const hint = el('div', { class: 'rm-hint', hidden: true }, el('span', {}, 'اضغط'), el('kbd', {}, 'المسطرة'));
    const board = el('div', { class: 'mz-board rm-board' }, canvas, layer);
    const wrap = el('section', { class: 'mz-wrap' }, board);
    view.append(el('div', { class: 'mz-head' }, prompt, el('div', { class: 'q-progress' }, dots.node)), wrap);
    if (!pool.length || !ART) return emptyGame(wrap);

    const lv = level();
    const STEP_MS = 360 / lv.speed, FRAME_MS = 110 / lv.speed;
    let who = prof().gender, cell = 80, queued = null, held = null, raf = 0, alive = true, writing = false, fails = 0, near = null, tidied = 0;
    const items = RM_ITEMS.map((d, k) => Object.assign({}, d, { k, word: pool[k % pool.length], tidy: false, tries: 0,
      node: el('img', { class: 'rm-item', src: ART[d.id].messy, alt: d.name, draggable: 'false' }) }));
    const decor = RM_DECOR.map((d) => Object.assign({}, d, { node: el('img', { class: 'rm-item rm-decor', src: ART[d.id].tidy, alt: '', draggable: 'false' }) }));
    const blocked = new Set();
    items.concat(decor).forEach((it) => { for (let x = 0; x < it.w; x++) for (let y = 0; y < it.h; y++) blocked.add((it.c + x) + ',' + (it.r + y)); });
    const free = (c, r) => c >= 0 && c < RM_COLS && r >= 1 && r < RM_ROWS && !blocked.has(c + ',' + r);

    // the hero: same sprites and walking as the maze
    const hero = el('div', { class: 'mz-hero' }, el('i', { class: 'mz-shadow' }), el('div', { class: 'mz-spr' }));
    const spr = hero.lastChild;
    const H = { c: 5, r: 5, x: 0, y: 0, dir: 'up', anim: 'up', moving: null, busy: false, frame: 0, animStart: 0 };
    function setAnim(anim) {
      H.anim = anim; H.animStart = performance.now();
      spr.style.backgroundImage = `url(${heroSrc(who, anim)})`;
      spr.style.backgroundSize = `${HERO_FRAMES[anim] * 100}% 100%`;
      setFrame(0);
    }
    function setFrame(f) { H.frame = f; const n = HERO_FRAMES[H.anim]; spr.style.backgroundPosition = `${n > 1 ? (f / (n - 1)) * 100 : 0}% 0`; }
    const cx = (c) => (c + 0.5) * cell, cy = (r) => (r + 0.5) * cell;
    function placeHero() {
      const w = cell * 1.08, h = w * 1.2;
      hero.style.width = w + 'px'; hero.style.height = h + 'px';
      hero.style.transform = `translate(${H.x - w / 2}px, ${H.y - h * 0.8}px)`;
      hero.style.zIndex = 10 + Math.round(H.y + cell * 0.3);
    }

    // the room itself: wall, window, a frame with the letter, wooden floor and a rug
    function drawRoom() {
      const W = RM_COLS * cell, Hh = RM_ROWS * cell;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      board.style.width = W + 'px'; board.style.height = Hh + 'px';
      canvas.width = W * dpr; canvas.height = Hh * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = Hh + 'px';
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const u = cell / 100;
      // floor planks
      const ph = cell / 3;
      for (let y = cell, row = 0; y < Hh; y += ph, row++) {
        g.fillStyle = row % 2 ? '#e7c08f' : '#dfb481'; g.fillRect(0, y, W, ph);
        g.fillStyle = 'rgba(150,100,50,.35)'; g.fillRect(0, y, W, Math.max(1, u * 1.5));
        for (let x = (row % 3) * cell * 0.7; x < W; x += cell * 2.1) g.fillRect(x, y, Math.max(1, u * 1.5), ph);
      }
      // rug
      const rx = 5.4 * cell, ry = 4.6 * cell;
      g.save(); g.translate(rx, ry); g.scale(1, 0.6);
      g.fillStyle = '#9c86ff'; g.beginPath(); g.arc(0, 0, 2.3 * cell, 0, 7); g.fill();
      g.fillStyle = '#c9bcff'; g.beginPath(); g.arc(0, 0, 1.95 * cell, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 4 * u; g.setLineDash([8 * u, 10 * u]); g.beginPath(); g.arc(0, 0, 1.65 * cell, 0, 7); g.stroke();
      g.setLineDash([]); g.fillStyle = '#ffb3c8'; g.beginPath(); g.arc(0, 0, 0.9 * cell, 0, 7); g.fill();
      g.restore();
      // back wall
      const wg = g.createLinearGradient(0, 0, 0, cell);
      wg.addColorStop(0, '#ffe4ec'); wg.addColorStop(1, '#ffd2df');
      g.fillStyle = wg; g.fillRect(0, 0, W, cell);
      g.fillStyle = 'rgba(255,255,255,.45)';
      for (let x = cell * 0.25; x < W; x += cell * 0.5) g.fillRect(x, 0, 6 * u, cell);
      g.fillStyle = '#fff'; g.fillRect(0, cell - 12 * u, W, 12 * u);
      g.fillStyle = 'rgba(120,70,40,.25)'; g.fillRect(0, cell - 2 * u, W, 4 * u);
      // window with curtains
      const wx = 2.15 * cell, ww = 1.7 * cell, wy = 0.1 * cell, wh = 0.7 * cell;
      g.fillStyle = '#fff'; g.fillRect(wx - 6 * u, wy - 6 * u, ww + 12 * u, wh + 12 * u);
      const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#7cc8ff'); sky.addColorStop(1, '#c9ecff');
      g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(wx + ww * 0.3, wy + wh * 0.45, 9 * u, 0, 7); g.arc(wx + ww * 0.3 + 12 * u, wy + wh * 0.4, 12 * u, 0, 7); g.arc(wx + ww * 0.3 + 26 * u, wy + wh * 0.47, 8 * u, 0, 7); g.fill();
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(wx + ww * 0.78, wy + wh * 0.3, 10 * u, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(wx + ww / 2 - 3 * u, wy, 6 * u, wh); g.fillRect(wx, wy + wh / 2 - 3 * u, ww, 6 * u);
      g.fillStyle = '#b48cff';
      g.beginPath(); g.moveTo(wx - 14 * u, wy - 10 * u); g.lineTo(wx + 22 * u, wy - 10 * u); g.quadraticCurveTo(wx + 2 * u, wy + wh * 0.6, wx + 10 * u, wy + wh + 8 * u); g.lineTo(wx - 14 * u, wy + wh + 8 * u); g.fill();
      g.beginPath(); g.moveTo(wx + ww + 14 * u, wy - 10 * u); g.lineTo(wx + ww - 22 * u, wy - 10 * u); g.quadraticCurveTo(wx + ww - 2 * u, wy + wh * 0.6, wx + ww - 10 * u, wy + wh + 8 * u); g.lineTo(wx + ww + 14 * u, wy + wh + 8 * u); g.fill();
      // a frame with the letter above the desk
      const fx = 4.45 * cell, fw = 1.1 * cell, fy = 0.06 * cell, fh = 0.42 * cell;
      g.fillStyle = '#ffb31a'; g.fillRect(fx - 5 * u, fy - 5 * u, fw + 10 * u, fh + 10 * u);
      g.fillStyle = '#fffdf5'; g.fillRect(fx, fy, fw, fh);
      g.fillStyle = '#7a5cf0'; g.font = `bold ${Math.round(fh * 0.8)}px ${getComputedStyle(document.body).fontFamily}`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(L.letter, fx + fw / 2, fy + fh * 0.55);
      // a clock
      const kx = 6.55 * cell, ky = 0.35 * cell, kr = 0.2 * cell;
      g.fillStyle = '#5fc0ff'; g.beginPath(); g.arc(kx, ky, kr + 4 * u, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(kx, ky, kr, 0, 7); g.fill();
      g.strokeStyle = '#2b2350'; g.lineWidth = 3 * u; g.lineCap = 'round';
      g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx, ky - kr * 0.7); g.moveTo(kx, ky); g.lineTo(kx + kr * 0.5, ky + kr * 0.1); g.stroke();
      // the side walls
      g.fillStyle = '#c9a2f0'; g.fillRect(0, 0, 7 * u, Hh); g.fillRect(W - 7 * u, 0, 7 * u, Hh); g.fillRect(0, Hh - 7 * u, W, 7 * u);
    }
    function placeThing(it) {
      Object.assign(it.node.style, { left: it.c * cell + 'px', top: (it.r - it.up) * cell + 'px', width: it.w * cell + 'px', height: (it.h + it.up) * cell + 'px',
        zIndex: 10 + Math.round((it.r + it.h - 0.5) * cell) });
    }
    function layout() {
      const availW = Math.max(300, wrap.clientWidth - 8);
      const top = wrap.getBoundingClientRect().top + window.scrollY;
      const availH = Math.max(260, innerHeight - top - 22);
      cell = Math.floor(Math.min(availW / RM_COLS, availH / RM_ROWS, 260));
      drawRoom();
      items.concat(decor).forEach(placeThing);
      H.x = cx(H.c); H.y = cy(H.r);
      placeHero(); updateNear();
    }

    // which messy thing is the hero standing next to?
    const touches = (it) => {
      for (let x = 0; x < it.w; x++) for (let y = 0; y < it.h; y++) if (Math.abs(it.c + x - H.c) + Math.abs(it.r + y - H.r) === 1) return true;
      return false;
    };
    function updateNear() {
      let n = null;
      if (!H.moving && !H.busy && !writing) {
        const close = items.filter((it) => !it.tidy && touches(it));
        // the one the hero faces wins
        const fc = H.c + DIRS[H.dir][0], fr = H.r + DIRS[H.dir][1];
        n = close.find((it) => fc >= it.c && fc < it.c + it.w && fr >= it.r && fr < it.r + it.h) || close[0] || null;
      }
      if (n === near) return;
      if (near) near.node.classList.remove('near');
      near = n;
      if (near) {
        near.node.classList.add('near');
        hint.hidden = false;
        Object.assign(hint.style, { left: (near.c + near.w / 2) * cell + 'px', top: Math.max(4, (near.r - near.up) * cell - 6) + 'px' });
        actBtn.hidden = false; actBtn.textContent = 'رتّب ' + near.name;
      } else { hint.hidden = true; actBtn.hidden = true; }
    }

    const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
    function tryMove(dir, chained) {
      if (H.busy || writing) return;
      if (H.moving) {
        if (dir === OPPOSITE[H.dir]) {
          const mv = H.moving, done = Math.min(1, (performance.now() - mv.t0) / STEP_MS);
          H.moving = { fc: mv.tc, fr: mv.tr, tc: mv.fc, tr: mv.fr, t0: performance.now() - (1 - done) * STEP_MS };
          H.dir = dir; H.anim = dir; spr.style.backgroundImage = `url(${heroSrc(who, dir)})`;
        } else queued = dir;   // a quick tap while walking is one more step
        return;
      }
      if (H.dir !== dir || H.anim !== dir) { H.dir = dir; setAnim(dir); }
      if (!chained) H.animStart = performance.now() - FRAME_MS;
      const nc = H.c + DIRS[dir][0], nr = H.r + DIRS[dir][1];
      if (!free(nc, nr)) { updateNear(); return; }
      H.moving = { fc: H.c, fr: H.r, tc: nc, tr: nr, t0: performance.now() };
      updateNear();
    }

    function tick(now) {
      if (!alive) return;
      if (writing && $('#modal').hidden) { writing = false; }   // the writing card was closed
      if (H.moving) {
        const k = Math.min(1, (now - H.moving.t0) / STEP_MS);
        H.x = cx(H.moving.fc) + (cx(H.moving.tc) - cx(H.moving.fc)) * k;
        H.y = cy(H.moving.fr) + (cy(H.moving.tr) - cy(H.moving.fr)) * k;
        setFrame(Math.floor((now - H.animStart) / FRAME_MS) % 4);
        placeHero();
        if (k >= 1) {
          H.c = H.moving.tc; H.r = H.moving.tr; H.moving = null;
          const next = queued || held; queued = null;
          if (next) tryMove(next, true); else setFrame(0);
        }
      } else if (!H.busy && !writing && (held || queued)) {
        const d = queued || held; queued = null;
        tryMove(d);
      } else if (H.anim === 'happy' || H.anim === 'sad') {
        setFrame(Math.min(7, Math.floor((now - H.animStart) / (1000 / 11))));
      }
      updateNear();
      raf = requestAnimationFrame(tick);
    }

    /* ----- the writing card: the picture, and its word to trace with the pen ----- */
    const COLORS = ['#ff6f3c', '#e63946', '#8e44ad', '#2f80ed', '#27ae60', '#f2b705', '#ff5fa2', '#2b2350'];
    const savedPen = (() => { try { return JSON.parse(localStorage.getItem('trace-pen')) || {}; } catch { return {}; } })();
    let COLOR = COLORS.includes(savedPen.c) ? savedPen.c : COLORS[0];
    function openWriting(it) {
      if (writing || H.busy || it.tidy) return;
      writing = true; held = null; queued = null;
      updateNear();
      const w = it.word;
      const W = 760, Hc = 300;
      const FAM = getComputedStyle(document.body).fontFamily;
      const cv = el('canvas', { class: 'rm-canvas', width: W, height: Hc });
      const g2 = cv.getContext('2d');
      const plain = w.word.replace(RM_MARKS, '');
      // the biggest size that fits the word in the box
      g2.font = `bold 200px ${FAM}`;
      const fs = Math.max(70, Math.min(190, Math.floor(200 * (W * 0.88) / Math.max(1, g2.measureText(w.word).width))));
      const FONT = `bold ${fs}px ${FAM}`;
      const BRUSH = Math.max(10, Math.min(18, Math.round(fs * 0.085)));
      const text = (x, s) => { x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(s, W / 2, Hc / 2 + 12); };
      const off = (draw) => { const c = document.createElement('canvas'); c.width = W; c.height = Hc; const x = c.getContext('2d'); draw(x); return x.getImageData(0, 0, W, Hc).data; };
      // the letters must be coloured; the harakat may be coloured too without counting as outside
      const mask = off((x) => { x.fillStyle = '#000'; text(x, plain); });
      const zone = off((x) => { x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = Math.max(26, BRUSH) * 2.2; x.lineJoin = 'round'; text(x, w.word); x.font = FONT; x.strokeText(w.word, W / 2, Hc / 2 + 12); });
      const inkCv = document.createElement('canvas'); inkCv.width = W; inkCv.height = Hc;
      const ix = inkCv.getContext('2d');
      const paint = () => { g2.clearRect(0, 0, W, Hc); g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, Hc); g2.fillStyle = 'rgba(122,92,240,.2)'; text(g2, w.word); g2.drawImage(inkCv, 0, 0); };
      const pctNum = el('b', { class: 'tr-pct' }, '0%'), pctBar = el('i');
      const pctBox = el('div', { class: 'tr-meter' }, el('span', {}, 'نسبة الكتابة'), el('div', { class: 'tr-bar' }, pctBar), pctNum);
      const fb = el('div', { class: 'feedback' });
      function score() {
        const d = ix.getImageData(0, 0, W, Hc).data;
        let m = 0, mc = 0, inkN = 0, out = 0;
        for (let p = 3; p < d.length; p += 16) {
          const on = d[p] > 60;
          if (mask[p] > 100) { m++; if (on) mc++; }
          if (on) { inkN++; if (zone[p] < 60) out++; }
        }
        return { cover: m ? mc / m : 0, outside: inkN ? out / inkN : 1, inkN };
      }
      let pending = false;
      const meter = () => { pending = false; const n = Math.round(score().cover * 100); pctNum.textContent = n + '%'; pctBar.style.width = n + '%'; pctBox.dataset.lv = n >= 70 ? 'top' : n >= 50 ? 'ok' : 'low'; };
      const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * Hc / r.height]; };
      let drawing = false, lastPt = null;
      const line = (a, b) => {
        ix.strokeStyle = COLOR; ix.lineWidth = BRUSH; ix.lineCap = ix.lineJoin = 'round';
        ix.beginPath(); ix.moveTo(a[0], a[1]); ix.lineTo(b[0], b[1]); ix.stroke();
        paint(); if (!pending) { pending = true; requestAnimationFrame(meter); }
      };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; cv.setPointerCapture(e.pointerId); lastPt = pt(e); line(lastPt, [lastPt[0] + 0.1, lastPt[1]]); });
      cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pt(e); line(lastPt, p); lastPt = p; });
      const stop = () => { drawing = false; };
      cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
      const clear = () => { ix.clearRect(0, 0, W, Hc); paint(); meter(); };
      const colorBtns = COLORS.map((c) => el('button', { class: 'tr-color' + (c === COLOR ? ' on' : ''), style: `background:${c}`, 'aria-label': 'لون القلم', onclick: (e) => {
        COLOR = c; try { localStorage.setItem('trace-pen', JSON.stringify({ w: 16, c })); } catch { /* storage off */ }
        colorBtns.forEach((b) => b.classList.toggle('on', b === e.currentTarget)); pop();
      } }));
      let checking = false;
      async function check() {
        if (checking) return;
        const { cover, outside, inkN } = score();
        if (!inkN) { fb.className = 'feedback bad'; fb.textContent = 'مرّر القلم فوق الكلمة أولًا'; return; }
        const pc = Math.round(cover * 100);
        if (cover >= 0.7 && outside <= 0.35) {
          checking = true;
          play('correct'); track(li, true);
          fb.className = 'feedback good'; fb.textContent = (pc >= 85 ? 'رائع! كتابة ممتازة' : 'أحسنت!') + ` — نسبتك ${pc}%`;
          await wait(1000);
          closeModal(); writing = false;
          tidyUp(it);
        } else {
          play('wrong'); track(li, false); fails++; it.tries++;
          fb.className = 'feedback bad';
          fb.textContent = outside > 0.35 ? 'حاول أن تتبع الكلمة نفسها دون أن تخرج عنها' : `نسبتك ${pc}% — تحتاج إلى 70% على الأقل، أكمل الكلمة`;
        }
      }
      const sayBtn = el('button', { class: 'mz-say', 'aria-label': 'اسمع الكلمة', html: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>', onclick: () => { pop(); say(w.word); } });
      openModal(el('div', { class: 'card modal-box rm-write' },
        el('h2', {}, `اكتب الكلمة لترتيب ${it.name}`),
        el('div', { class: 'rm-pic' }, el('img', { src: w.image, alt: w.word }), sayBtn),
        pctBox, cv,
        el('div', { class: 'tr-row rm-colors' }, colorBtns),
        el('div', { class: 'options' },
          el('button', { class: 'btn ghost', onclick: clear }, 'امسح'),
          el('button', { class: 'btn green', onclick: check }, 'انتهيت'),
          el('button', { class: 'btn ghost', onclick: () => { closeModal(); writing = false; } }, 'رجوع')), fb));
      const ready = document.fonts ? document.fonts.load(FONT).catch(() => {}) : Promise.resolve();
      ready.then(() => { paint(); meter(); });
      say(w.word);
    }

    async function tidyUp(it) {
      it.tidy = true; tidied++;
      dots.set(it.k, it.tries ? 'bad' : 'ok');
      H.busy = true; updateNear();
      it.node.classList.remove('near');
      it.node.classList.add('rm-poof');
      await wait(220);
      it.node.src = ART[it.id].tidy;
      it.node.classList.remove('rm-poof'); it.node.classList.add('rm-tidy');
      const sp = el('div', { class: 'rm-spark', style: `left:${(it.c + it.w / 2) * cell}px;top:${(it.r + it.h / 2 - it.up / 2) * cell}px` }, ...Array.from({ length: 8 }, (_, k) => el('i', { style: `--a:${k * 45}deg` }, '✦')));
      layer.append(sp);
      toast(it.done);
      setAnim('happy');
      await wait(1300);
      sp.remove();
      if (!alive) return;
      if (tidied < items.length) { setAnim(H.dir); H.busy = false; updateNear(); return; }
      setAnim('happy');
      await wait(600);
      finish(li, 'room', fails === 0 ? 3 : fails <= 3 ? 2 : 1,
        fails ? `رتّبت الغرفة كلها! المحاولات الزائدة: ${fails}` : 'رتّبت الغرفة كلها من أول محاولة!');
    }

    // keyboard: arrows walk (hold to keep walking), space or Enter tidies the thing next to the hero
    const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
    const onKey = (e) => {
      if ($('#modal:not([hidden])')) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        if (e.type === 'keydown' && !e.repeat && near) openWriting(near);
        return;
      }
      const d = KEYMAP[e.code];
      if (!d) return;
      e.preventDefault();
      if (e.type === 'keydown') { if (e.repeat && held === d) return; held = d; tryMove(d); }
      else if (held === d) held = null;
    };
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    // touch or mouse: press on the room and the hero walks toward your finger; tap the glowing thing to tidy it
    let steerId = null;
    const steer = (e) => {
      const b = board.getBoundingClientRect();
      const dx = e.clientX - b.left - H.x, dy = e.clientY - b.top - (H.y - cell * 0.2);
      if (Math.abs(dx) < cell * 0.35 && Math.abs(dy) < cell * 0.35) { held = null; return; }
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d !== held) { held = d; tryMove(d); }
    };
    board.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (near && (e.target === near.node || e.target.closest('.rm-hint'))) { openWriting(near); return; }
      steerId = e.pointerId; try { board.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } steer(e);
    });
    board.addEventListener('pointermove', (e) => { if (e.pointerId === steerId) steer(e); });
    const unsteer = (e) => { if (e.pointerId === steerId) { steerId = null; held = null; } };
    board.addEventListener('pointerup', unsteer); board.addEventListener('pointercancel', unsteer); board.addEventListener('lostpointercapture', unsteer);
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    actBtn.addEventListener('click', () => { if (near) openWriting(near); });
    const ro = new ResizeObserver(() => layout());

    const begin = (wh) => {
      who = wh;
      ['down', 'up', 'left', 'right', 'happy', 'sad'].forEach((a) => { new Image().src = heroSrc(who, a); });
      layer.replaceChildren(...items.map((it) => it.node), ...decor.map((d) => d.node), hero, hint);
      setAnim('up');
      layout();
      ro.observe(wrap);
      raf = requestAnimationFrame(tick);
      say('رتّب غرفتك');
    };
    cleanup = () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); };
    if (who === 'boy' || who === 'girl') begin(who); else chooseHero(begin, 'من سيرتّب الغرفة؟');
  }

  /* ---------------- my farm: answer questions about the letter, earn gold, build the farm ---------------- */
  // the land is a grid of cells, much bigger than the screen; the child drags it around and zooms
  const FM_CW = 72, FM_CH = 60, FM_COLS = 32, FM_ROWS = 20, FM_X0 = 48, FM_Y0 = 290;
  const FM_W = FM_X0 * 2 + FM_COLS * FM_CW, FM_H = FM_Y0 + FM_ROWS * FM_CH + 40;
  // what the shop sells; crops, trees and animals give something again and again
  const FM_CAT = {
    crops: [
      { id: 'wheat', name: 'قمح', price: 500, grow: 60, gain: 250, tint: '#9ccf4a' },
      { id: 'carrot', name: 'جزر', price: 750, grow: 120, gain: 400, tint: '#5fbf3f' },
      { id: 'tomato', name: 'طماطم', price: 1000, grow: 120, gain: 500, tint: '#4fae32' },
      { id: 'potato', name: 'بطاطس', price: 1100, grow: 180, gain: 650, tint: '#5aa83a' },
      { id: 'corn', name: 'ذرة', price: 1250, grow: 180, gain: 700, tint: '#5cb338' },
      { id: 'eggplant', name: 'باذنجان', price: 1400, grow: 180, gain: 750, tint: '#4fa83a' },
      { id: 'pepper', name: 'فلفل', price: 1500, grow: 240, gain: 900, tint: '#4fae32' },
      { id: 'strawberry', name: 'فراولة', price: 1600, grow: 240, gain: 950, tint: '#4fae32' },
      { id: 'cabbage', name: 'كرنب', price: 1800, grow: 240, gain: 1000, tint: '#7cc850' },
      { id: 'sunflower', name: 'عباد الشمس', price: 2000, grow: 300, gain: 1200, tint: '#4fae32' },
      { id: 'pumpkin', name: 'قرع', price: 2500, grow: 300, gain: 1400, tint: '#4fae32' },
      { id: 'watermelon', name: 'بطيخ', price: 3000, grow: 360, gain: 1700, tint: '#3e9b34' },
    ],
    trees: [
      { id: 'apple', name: 'شجرة تفاح', price: 2500, every: 120, gain: 700, prod: 'apple', what: 'تفاح' },
      { id: 'lemon', name: 'شجرة ليمون', price: 2500, every: 120, gain: 700, prod: 'lemon', what: 'ليمون' },
      { id: 'orange', name: 'شجرة برتقال', price: 3000, every: 180, gain: 950, prod: 'orange', what: 'برتقال' },
      { id: 'peach', name: 'شجرة خوخ', price: 3000, every: 180, gain: 950, prod: 'peach', what: 'خوخ' },
      { id: 'fig', name: 'شجرة تين', price: 3000, every: 180, gain: 950, prod: 'fig', what: 'تين' },
      { id: 'guava', name: 'شجرة جوافة', price: 3500, every: 180, gain: 1100, prod: 'guava', what: 'جوافة' },
      { id: 'mango', name: 'شجرة مانجا', price: 3500, every: 180, gain: 1100, prod: 'mango', what: 'مانجا' },
      { id: 'cherry', name: 'شجرة كريز', price: 3500, every: 240, gain: 1250, prod: 'cherry', what: 'كريز' },
      { id: 'pomegranate', name: 'شجرة رمان', price: 4000, every: 240, gain: 1400, prod: 'pomegranate', what: 'رمان' },
      { id: 'olive', name: 'شجرة زيتون', price: 4000, every: 240, gain: 1400, prod: 'olive', what: 'زيتون' },
      { id: 'palm', name: 'نخلة', price: 4500, every: 300, gain: 1700, prod: 'dates', what: 'بلح' },
    ],
    animals: [
      { id: 'chicken', name: 'فرخة', price: 1500, every: 60, gain: 400, prod: 'egg', what: 'بيض', home: 'coop', w: 58, h: 58 },
      { id: 'duck', name: 'بطة', price: 2000, every: 120, gain: 600, prod: 'feather', what: 'ريش', home: 'coop', w: 58, h: 58 },
      { id: 'sheep', name: 'خروف', price: 3000, every: 120, gain: 800, prod: 'wool', what: 'صوف', home: 'barn', w: 84, h: 69 },
      { id: 'goat', name: 'معزة', price: 3500, every: 180, gain: 1000, prod: 'cheese', what: 'جبنة', home: 'barn', w: 84, h: 72 },
      { id: 'cow', name: 'بقرة', price: 4500, every: 180, gain: 1200, prod: 'milk', what: 'لبن', home: 'barn', w: 100, h: 80 },
      { id: 'horse', name: 'حصان', price: 6000, every: 240, gain: 1600, prod: 'horseshoe', what: 'حدوة ذهبية', home: 'stable', w: 104, h: 90 },
    ],
    homes: [
      { id: 'coop', name: 'بيت الفراخ', price: 2000, cap: 6, holds: 'الفراخ والبط', fw: 3, fh: 2, aw: 220, ah: 170, dy: -4 },
      { id: 'barn', name: 'الحظيرة', price: 5000, cap: 6, holds: 'الخرفان والمعيز والبقر', fw: 4, fh: 3, aw: 290, ah: 250, dy: -6 },
      { id: 'stable', name: 'الإسطبل', price: 6000, cap: 3, holds: 'الأحصنة', fw: 3, fh: 3, aw: 220, ah: 220, dy: -6 },
    ],
    decor: [
      { id: 'fence', name: 'سياج خشب', price: 50, fw: 1, fh: 1, aw: 72, ah: 110, many: true, info: 'أحِط به مكانًا لتتمشى الحيوانات داخله' },
      { id: 'path', name: 'ممر حجارة', price: 30, fw: 1, fh: 1, aw: 72, ah: 60, floor: true, block: false, many: true, info: 'طريق تمشي عليه' },
      { id: 'flowers', name: 'ورد', price: 100, fw: 1, fh: 1, aw: 72, ah: 60, floor: true, block: false, many: true, info: 'ورد ملوّن' },
      { id: 'bush', name: 'شجيرة', price: 150, fw: 1, fh: 1, aw: 70, ah: 62, dy: -4, info: 'شجيرة بالورد' },
      { id: 'haystack', name: 'كومة قش', price: 200, fw: 1, fh: 1, aw: 70, ah: 66, dy: -4, info: 'طعام للحيوانات' },
      { id: 'mailbox', name: 'صندوق بريد', price: 200, fw: 1, fh: 1, aw: 46, ah: 80, dy: -10, info: 'رسائل المزرعة' },
      { id: 'lamp', name: 'فانوس', price: 250, fw: 1, fh: 1, aw: 40, ah: 120, dy: -10, info: 'يضيء المزرعة' },
      { id: 'scarecrow', name: 'فزّاعة', price: 300, fw: 1, fh: 1, aw: 70, ah: 112, dy: -8, info: 'تخيف العصافير' },
      { id: 'bench', name: 'دكّة', price: 400, fw: 2, fh: 1, aw: 130, ah: 70, dy: -6, info: 'تجلس عليها لترتاح' },
      { id: 'well', name: 'بير مية', price: 800, fw: 2, fh: 2, aw: 130, ah: 140, dy: -10, info: 'ماء للمزرعة' },
      { id: 'pond', name: 'بركة', price: 1200, fw: 3, fh: 2, aw: 216, ah: 120, floor: true, info: 'بركة ماء جميلة' },
    ],
  };
  const FM_KIND = { crops: 'crop', trees: 'tree', animals: 'animal', homes: 'home', decor: 'decor' };
  const FM_GROUP = { crop: 'crops', tree: 'trees', animal: 'animals', home: 'homes', decor: 'decor' };
  const fmDef = (kind, id) => (FM_CAT[FM_GROUP[kind]] || []).find((d) => d.id === id);
  // how big a thing is: the cells it takes (fw x fh) and its picture (aw x ah)
  function fmGeo(kind, d) {
    if (kind === 'crop') return { fw: 1, fh: 1, aw: 78, ah: 78, dy: -8, block: true };
    if (kind === 'tree') return { fw: 2, fh: 2, aw: 140, ah: 175, dy: -14, block: true };
    if (kind === 'animal') return { fw: 0, fh: 0, aw: d.w, ah: d.h, dy: 0, block: false };
    return { fw: d.fw, fh: d.fh, aw: d.aw, ah: d.ah, dy: d.dy || 0, block: d.block !== false, floor: !!d.floor };
  }
  const FM_LEVELS = [
    { id: 'easy', name: 'سهل', prize: 500, cls: 'green' },
    { id: 'mid', name: 'متوسط', prize: 750, cls: 'orange' },
    { id: 'hard', name: 'صعب', prize: 1000, cls: 'violet' },
  ];
  const fmNum = (n) => Math.round(n).toLocaleString('ar-EG');
  const fmMins = (sec) => { const m = Math.round(sec / 60); return m <= 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : `${fmNum(m)} دقائق`; };
  const fmLeft = (sec) => (sec < 60 ? `${fmNum(sec)} ثانية` : fmMins(Math.ceil(sec / 60) * 60));

  // a pen pad: the text drawn faintly, the child goes over it; it says how much is covered
  function makeTracer(text, { guide = 0.2, W = 760, H = 300 } = {}) {
    const FAM = getComputedStyle(document.body).fontFamily;
    const cv = el('canvas', { class: 'rm-canvas', width: W, height: H });
    const g2 = cv.getContext('2d');
    const plain = text.replace(RM_MARKS, '');
    g2.font = `bold 200px ${FAM}`;
    const fs = Math.max(70, Math.min(220, Math.floor(200 * (W * 0.8) / Math.max(1, g2.measureText(text).width))));
    const FONT = `bold ${fs}px ${FAM}`;
    const BRUSH = Math.max(10, Math.min(20, Math.round(fs * 0.085)));
    const put = (x, s) => { x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(s, W / 2, H / 2 + 12); };
    const off = (draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); draw(x); return x.getImageData(0, 0, W, H).data; };
    let mask, zone;
    const build = () => {
      mask = off((x) => { x.fillStyle = '#000'; put(x, plain); });
      zone = off((x) => { x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = Math.max(26, BRUSH) * 2.2; x.lineJoin = 'round'; put(x, text); x.font = FONT; x.strokeText(text, W / 2, H / 2 + 12); });
    };
    const inkCv = document.createElement('canvas'); inkCv.width = W; inkCv.height = H;
    const ix = inkCv.getContext('2d');
    const paint = () => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#fff'; g2.fillRect(0, 0, W, H); g2.fillStyle = `rgba(122,92,240,${guide})`; put(g2, text); g2.drawImage(inkCv, 0, 0); };
    const pctNum = el('b', { class: 'tr-pct' }, '0%'), pctBar = el('i');
    const meterBox = el('div', { class: 'tr-meter' }, el('span', {}, 'نسبة الكتابة'), el('div', { class: 'tr-bar' }, pctBar), pctNum);
    function score() {
      if (!mask) return { cover: 0, outside: 1, inkN: 0 };
      const d = ix.getImageData(0, 0, W, H).data;
      let m = 0, mc = 0, inkN = 0, out = 0;
      for (let p = 3; p < d.length; p += 16) {
        const on = d[p] > 60;
        if (mask[p] > 100) { m++; if (on) mc++; }
        if (on) { inkN++; if (zone[p] < 60) out++; }
      }
      return { cover: m ? mc / m : 0, outside: inkN ? out / inkN : 1, inkN };
    }
    let pending = false;
    const meter = () => { pending = false; const n = Math.round(score().cover * 100); pctNum.textContent = n + '%'; pctBar.style.width = n + '%'; meterBox.dataset.lv = n >= 70 ? 'top' : n >= 50 ? 'ok' : 'low'; };
    const COLORS = ['#ff6f3c', '#e63946', '#8e44ad', '#2f80ed', '#27ae60', '#f2b705', '#ff5fa2', '#2b2350'];
    const savedPen = (() => { try { return JSON.parse(localStorage.getItem('trace-pen')) || {}; } catch { return {}; } })();
    let COLOR = COLORS.includes(savedPen.c) ? savedPen.c : COLORS[0];
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    let drawing = false, lastPt = null;
    const line = (a, b) => {
      ix.strokeStyle = COLOR; ix.lineWidth = BRUSH; ix.lineCap = ix.lineJoin = 'round';
      ix.beginPath(); ix.moveTo(a[0], a[1]); ix.lineTo(b[0], b[1]); ix.stroke();
      paint(); if (!pending) { pending = true; requestAnimationFrame(meter); }
    };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; cv.setPointerCapture(e.pointerId); lastPt = pt(e); line(lastPt, [lastPt[0] + 0.1, lastPt[1]]); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pt(e); line(lastPt, p); lastPt = p; });
    const stop = () => { drawing = false; };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    const clear = () => { ix.clearRect(0, 0, W, H); paint(); meter(); };
    const colorBtns = COLORS.map((c) => el('button', { class: 'tr-color' + (c === COLOR ? ' on' : ''), style: `background:${c}`, 'aria-label': 'لون القلم', onclick: (e) => {
      COLOR = c; try { localStorage.setItem('trace-pen', JSON.stringify({ w: 16, c })); } catch { /* storage off */ }
      colorBtns.forEach((b) => b.classList.toggle('on', b === e.currentTarget)); pop();
    } }));
    const ready = document.fonts ? document.fonts.load(FONT).catch(() => {}) : Promise.resolve();
    ready.then(() => { build(); paint(); meter(); });
    return { canvas: cv, meter: meterBox, colors: el('div', { class: 'tr-row rm-colors' }, colorBtns), score, clear };
  }

  function gameFarm(li) {
    const L = LETTERS[li];
    setTop('مزرعتي — ' + L.name, '#/letter/' + li);
    const ART = window.FARM_ART;
    const p = prof();
    const farm = (p.farm = p.farm || { coins: 0, items: [], seq: 1 });
    const who = heroOf(p) || 'boy';
    if (!ART) { const w = el('section', {}); view.append(w); return emptyGame(w); }
    const now = () => Date.now();

    /* ----- the grid: which thing stands on each cell ----- */
    const grid = new Array(FM_COLS * FM_ROWS).fill(null);
    const inField = (c, r) => c >= 0 && r >= 0 && c < FM_COLS && r < FM_ROWS;
    const at = (c, r) => (inField(c, r) ? grid[r * FM_COLS + c] : undefined);
    const geoOf = (it) => fmGeo(it.k, fmDef(it.k, it.id));
    function cellsOf(it, c = it.c, r = it.r) {
      const g = geoOf(it), out = [];
      for (let y = 0; y < g.fh; y++) for (let x = 0; x < g.fw; x++) out.push([c + x, r + y]);
      return out;
    }
    const mark = (it, v) => cellsOf(it).forEach(([c, r]) => { if (inField(c, r)) grid[r * FM_COLS + c] = v; });
    function fits(kind, d, c, r, self) {
      const g = fmGeo(kind, d);
      for (let y = 0; y < g.fh; y++) for (let x = 0; x < g.fw; x++) {
        const o = at(c + x, r + y);
        if (o === undefined || (o && o !== self)) return false;
      }
      return true;
    }
    // the nearest free place around a cell
    function findFree(kind, d, c0, r0) {
      for (let k = 0; k < 40; k++) {
        for (let dr = -k; dr <= k; dr++) for (let dc = -k; dc <= k; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== k) continue;
          if (fits(kind, d, c0 + dc, r0 + dr)) return [c0 + dc, r0 + dr];
        }
      }
      return null;
    }
    // a farm from the first version of the game had a small field: spread it on the new land
    if (farm.v !== 2) {
      const old = farm.items;
      farm.items = []; farm.v = 2;
      old.forEach((it) => {
        const d = fmDef(it.k, it.id);
        if (!d) return;
        const nit = { ...it };
        if (it.k === 'animal') { nit.home = 0; nit.c = 10 + it.c * 2; nit.r = 6 + it.r * 2; farm.items.push(nit); return; }
        const spot = findFree(it.k, d, 8 + it.c * 2, 4 + it.r * 3);
        if (spot) { [nit.c, nit.r] = spot; farm.items.push(nit); mark(nit, nit); }
      });
      save();
    }
    farm.items = farm.items.filter((it) => fmDef(it.k, it.id));
    grid.fill(null);
    farm.items.forEach((it) => { if (it.k !== 'animal') mark(it, it); });

    /* ----- the screen: the land you drag, and the buttons above it ----- */
    const bgImg = el('img', { class: 'fm-bg', src: ART.background(FM_W, FM_H, { x0: FM_X0, y0: FM_Y0, cols: FM_COLS, rows: FM_ROWS, cw: FM_CW, ch: FM_CH }), alt: '', draggable: 'false' });
    const gridLayer = el('div', { class: 'fm-gridlines' });
    Object.assign(gridLayer.style, { left: FM_X0 + 'px', top: FM_Y0 + 'px', width: FM_COLS * FM_CW + 'px', height: FM_ROWS * FM_CH + 'px', backgroundSize: `${FM_CW}px ${FM_CH}px` });
    const floorLayer = el('div', { class: 'fm-layer' });
    const itemsLayer = el('div', { class: 'fm-layer' });
    const fxLayer = el('div', { class: 'fm-layer fm-fx' });
    const world = el('div', { class: 'fm-world' }, bgImg, floorLayer, gridLayer, itemsLayer, fxLayer);
    world.style.width = FM_W + 'px'; world.style.height = FM_H + 'px';
    const vp = el('div', { class: 'fm-vp' }, world);
    const hud = el('div', { class: 'fm-hud' });
    const shell = el('section', { class: 'fm-shell' }, vp, hud);
    view.append(shell);
    document.body.classList.add('fm-on');

    const coinsB = el('b', {}, fmNum(farm.coins));
    const coinPill = el('div', { class: 'fm-coins' }, el('img', { src: 'scenes/coin.webp', alt: '' }), coinsB);
    const backBtn = el('button', { class: 'fm-round fm-back', 'aria-label': 'رجوع', onclick: () => go('#/letter/' + li) });
    backBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
    const fullBtn = el('button', { class: 'fm-round fm-fullbtn', 'aria-label': 'ملء الشاشة', onclick: () => $('#btnFull').click() });
    fullBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    const zoomIn = el('button', { class: 'fm-round', 'aria-label': 'تكبير', onclick: () => zoomAt(vpW() / 2, vpH() / 2, 1.25) }, '+');
    const zoomOut = el('button', { class: 'fm-round', 'aria-label': 'تصغير', onclick: () => zoomAt(vpW() / 2, vpH() / 2, 0.8) }, '−');
    const bigBtn = (cls, icon, label, fn) => el('button', { class: 'fm-btn ' + cls, onclick: () => { pop(); fn(); } }, el('img', { src: icon, alt: '' }), el('span', {}, label));
    const quizBtn = bigBtn('fm-quizbtn', ART.quizIcon, 'اكسب الذهب', () => chooseLevel());
    const shopBtn = bigBtn('fm-shop', ART.shopIcon, 'المتجر', () => openShop());
    const harvestBtn = bigBtn('fm-harvest', ART.basketIcon, 'الحصاد', () => openHarvest());
    const harvestCount = el('i', { class: 'fm-count', hidden: true });
    harvestBtn.append(harvestCount);
    const designBtn = bigBtn('fm-design', ART.designIcon, 'صمّم مزرعتك', () => setDesign(mode !== 'design'));
    const toastEl = el('div', { class: 'fm-toast', hidden: true });
    const modeBar = el('div', { class: 'fm-modebar', hidden: true });
    hud.append(
      el('div', { class: 'fm-hud-tl' }, backBtn, coinPill),
      el('p', { class: 'prompt fm-prompt' }, 'أجب عن الأسئلة لتكسب الذهب، ثم ازرع أرضك واجمع الحصاد'),
      el('div', { class: 'fm-hud-tr' }, fullBtn, zoomIn, zoomOut),
      el('div', { class: 'fm-hud-br' }, harvestBtn, designBtn, shopBtn, quizBtn),
      toastEl, modeBar);

    const setCoins = (n) => { farm.coins = Math.max(0, Math.round(n)); coinsB.textContent = fmNum(farm.coins); save(); };
    function toast(t) {
      toastEl.textContent = t; toastEl.hidden = false;
      toastEl.classList.remove('fm-flash'); void toastEl.offsetWidth; toastEl.classList.add('fm-flash');
      clearTimeout(toastEl._t); toastEl._t = setTimeout(() => { toastEl.hidden = true; }, 2400);
    }

    /* ----- the camera ----- */
    const CAM = { x: 0, y: 0, s: 1 };
    const vpW = () => vp.clientWidth || innerWidth, vpH = () => vp.clientHeight || innerHeight;
    const sMin = () => Math.max(vpW() / FM_W, vpH() / FM_H);
    function clampCam() {
      CAM.s = Math.max(sMin(), Math.min(1.8, CAM.s));
      CAM.x = Math.max(0, Math.min(FM_W - vpW() / CAM.s, CAM.x));
      CAM.y = Math.max(0, Math.min(FM_H - vpH() / CAM.s, CAM.y));
      world.style.transform = `translate(${-CAM.x * CAM.s}px, ${-CAM.y * CAM.s}px) scale(${CAM.s})`;
    }
    function zoomAt(sx, sy, f) {
      const wx = CAM.x + sx / CAM.s, wy = CAM.y + sy / CAM.s;
      CAM.s = Math.max(sMin(), Math.min(1.8, CAM.s * f));
      CAM.x = wx - sx / CAM.s; CAM.y = wy - sy / CAM.s;
      clampCam();
    }
    function lookAt(wx, wy) { CAM.x = wx - vpW() / 2 / CAM.s; CAM.y = wy - vpH() / 2 / CAM.s; clampCam(); }
    const toWorld = (cx, cy) => { const b = vp.getBoundingClientRect(); return [CAM.x + (cx - b.left) / CAM.s, CAM.y + (cy - b.top) / CAM.s]; };
    const toScreen = (wx, wy) => [(wx - CAM.x) * CAM.s, (wy - CAM.y) * CAM.s];
    let camReady = false;
    const ro = new ResizeObserver(() => {
      if (!camReady && vp.clientWidth) {
        camReady = true;
        CAM.s = Math.min(vpW() / 1150, vpH() / 760);
        clampCam();
        lookAt(HR.x, HR.y - 120);
      } else clampCam();
    });
    ro.observe(vp);

    /* ----- the hero walks on the grass ----- */
    const heroEl = el('div', { class: 'fm-hero' }, el('i', { class: 'mz-shadow' }), el('div', { class: 'fm-spr' }));
    const spr = heroEl.lastChild;
    const HR = { x: FM_X0 + FM_COLS * FM_CW / 2, y: FM_Y0 + 150, anim: '', t0: 0, walk: null };
    function setAnim(a) {
      if (HR.anim === a) return;
      HR.anim = a; HR.t0 = performance.now();
      spr.style.backgroundImage = `url(${heroSrc(who, a)})`;
      spr.style.backgroundSize = `${HERO_FRAMES[a] * 100}% 100%`;
    }
    setAnim('down');
    function drawHero(t) {
      heroEl.style.left = HR.x - 34 + 'px';
      heroEl.style.top = HR.y - 80 + 'px';
      heroEl.style.zIndex = Math.round(HR.y) + 1;
      const n = HERO_FRAMES[HR.anim];
      const moving = !!HR.walk || HR.anim === 'happy';
      const f = moving ? Math.floor((t - HR.t0) / (HR.anim === 'happy' ? 110 : 130)) % n : 0;
      spr.style.backgroundPosition = `${n > 1 ? (f / (n - 1)) * 100 : 0}% 0`;
    }
    // walk to a point; resolves on arrival (a new walk cancels the old one)
    function walkTo(x, y) {
      return Promise.resolve(false); // the farm has no walking hero any more
      x = Math.max(36, Math.min(FM_W - 36, x)); y = Math.max(FM_Y0 + 6, Math.min(FM_H - 14, y));
      if (HR.walk) HR.walk.res(false);
      return new Promise((res) => {
        const dx = x - HR.x, dy = y - HR.y, d = Math.hypot(dx, dy);
        if (d < 4) { HR.walk = null; res(true); return; }
        setAnim(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
        HR.walk = { x0: HR.x, y0: HR.y, x, y, t0: performance.now(), dur: (d / 280) * 1000, res };
      });
    }
    async function cheer() {
      return;
      setAnim('happy');
      await wait(900);
      if (!HR.walk && alive) setAnim('down');
    }
    const besideRec = (rec) => walkTo(rec.cx + rec.g.aw * 0.35 + 22, rec.by + 8);

    /* ----- the things on the farm ----- */
    const IMGS = {};
    const img = (k, f) => IMGS[k] || (IMGS[k] = f());
    const isFence = (o) => !!o && o.k === 'decor' && o.id === 'fence';
    const fenceMask = (it) => (isFence(at(it.c, it.r - 1)) ? 1 : 0) | (isFence(at(it.c + 1, it.r)) ? 2 : 0) | (isFence(at(it.c, it.r + 1)) ? 4 : 0) | (isFence(at(it.c - 1, it.r)) ? 8 : 0);
    function artOf(it, stage) {
      const d = fmDef(it.k, it.id);
      if (it.k === 'animal') return img('a' + it.id, () => ART.animals[it.id]());
      if (it.k === 'tree') return img('t' + it.id + (stage === 'ready'), () => ART.treeArt(it.id, stage === 'ready'));
      if (it.k === 'crop') return img('c' + it.id + stage, () => (stage === 'seed' ? ART.seedsArt() : stage === 'sprout' ? ART.sproutArt() : stage === 'grow' ? ART.growArt(d.tint) : ART.ripeArt(it.id)));
      if (it.k === 'home') return img('h' + it.id, () => ART.homes[it.id]());
      if (it.id === 'fence') { const m = fenceMask(it); return img('f' + m, () => ART.fence(m)); }
      return img('d' + it.id, () => ART.decor[it.id]());
    }
    // the picture shown in the shop and while choosing a place
    function previewOf(kind, d) {
      if (kind === 'crop') return img('pc' + d.id, () => ART.ripeArt(d.id));
      if (kind === 'tree') return img('t' + d.id + 'true', () => ART.treeArt(d.id, true));
      if (kind === 'animal') return img('a' + d.id, () => ART.animals[d.id]());
      if (kind === 'home') return img('h' + d.id, () => ART.homes[d.id]());
      if (d.id === 'fence') return img('f10', () => ART.fence(10));
      return img('d' + d.id, () => ART.decor[d.id]());
    }
    const nodes = new Map();
    const producer = (it) => it.k === 'crop' || it.k === 'tree' || it.k === 'animal';
    function stageOf(it) {
      if (!producer(it)) return 'idle';
      const d = fmDef(it.k, it.id);
      if (it.k === 'crop') {
        const f = (now() - it.t) / (d.grow * 1000);
        return f >= 1 ? 'ripe' : f >= 0.5 ? 'grow' : f >= 0.15 ? 'sprout' : 'seed';
      }
      return now() - it.t >= d.every * 1000 ? 'ready' : 'idle';
    }
    const isReady = (it) => { const s = stageOf(it); return s === 'ripe' || s === 'ready'; };
    function leftSecs(it) {
      const d = fmDef(it.k, it.id);
      return Math.max(1, Math.ceil(((it.k === 'crop' ? d.grow : d.every) * 1000 - (now() - it.t)) / 1000));
    }
    function makeNode(it) {
      const g = geoOf(it);
      const im = el('img', { alt: '', draggable: 'false' });
      const badge = el('div', { class: 'fm-badge', hidden: true });
      const n = el('div', { class: `fm-item fm-${it.k} fm-id-${it.id}` }, im, badge);
      n.dataset.n = it.n;
      n.style.width = g.aw + 'px'; n.style.height = g.ah + 'px';
      const rec = { it, n, img: im, badge, stage: null, g };
      nodes.set(it.n, rec);
      (g.floor ? floorLayer : itemsLayer).append(n);
      if (it.k === 'animal') initAnimal(rec); else posNode(rec);
      refresh(it, true);
      return rec;
    }
    function posNode(rec) {
      const { it, g, n } = rec;
      const bx = FM_X0 + (it.c + g.fw / 2) * FM_CW, by = FM_Y0 + (it.r + g.fh) * FM_CH;
      rec.cx = bx; rec.by = by; rec.top = by - g.ah + g.dy;
      n.style.left = bx - g.aw / 2 + 'px'; n.style.top = rec.top + 'px';
      n.style.zIndex = g.floor ? 1 : Math.round(by);
    }
    function refresh(it, force) {
      const rec = nodes.get(it.n);
      if (!rec) return;
      const st = stageOf(it);
      if (st === rec.stage && !force) return;
      rec.stage = st;
      rec.img.src = artOf(it, st);
      const ready = producer(it) && (st === 'ripe' || st === 'ready');
      rec.n.classList.toggle('ready', ready);
      rec.badge.hidden = !ready;
      if (ready) {
        const d = fmDef(it.k, it.id);
        rec.badge.replaceChildren(el('img', { src: it.k === 'crop' ? img('pc' + it.id, () => ART.ripeArt(it.id)) : ART.products[d.prod], alt: '' }));
      }
    }
    // after something is built, moved or sold: fences join again, animals find their pens again
    let layoutV = 0;
    function layoutChanged(cells) {
      layoutV++;
      const seen = new Set();
      cells.forEach(([c, r]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
        const o = at(c + dc, r + dr);
        if (isFence(o) && !seen.has(o)) { seen.add(o); refresh(o, true); }
      }));
    }

    /* ----- animals live in their house and walk inside the fence around it ----- */
    const anims = [];
    const homeOf = (it) => (it.home ? farm.items.find((h) => h.n === it.home && h.k === 'home') : null);
    const kidsOf = (h) => farm.items.filter((a) => a.k === 'animal' && a.home === h.n);
    const walkable = (c, r) => { const o = at(c, r); return o === null || (!!o && !geoOf(o).block); };
    const cellFoot = (c, r) => [FM_X0 + (c + 0.5) * FM_CW, FM_Y0 + (r + 0.8) * FM_CH];
    function doorOf(h) {
      const g = geoOf(h);
      const c = h.c + Math.floor(g.fw / 2), r = h.r + g.fh;
      if (walkable(c, r)) return [c, r];
      // the door is blocked: any free cell around the house
      for (let x = -1; x <= g.fw; x++) for (const y of [g.fh, -1]) if (walkable(h.c + x, h.r + y)) return [h.c + x, h.r + y];
      for (let y = 0; y < g.fh; y++) for (const x of [-1, g.fw]) if (walkable(h.c + x, h.r + y)) return [h.c + x, h.r + y];
      return [c, Math.min(r, FM_ROWS - 1)];
    }
    function flood(c0, r0, maxD, maxN) {
      if (!walkable(c0, r0)) return [[c0, r0]];
      const seen = new Set([c0 + ',' + r0]), out = [[c0, r0, 0]];
      for (let i = 0; i < out.length; i++) {
        const [c, r, dd] = out[i];
        if (dd >= maxD) continue;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr, k = nc + ',' + nr;
          if (seen.has(k) || !walkable(nc, nr)) continue;
          seen.add(k); out.push([nc, nr, dd + 1]);
          if (out.length >= maxN) return out;
        }
      }
      return out;
    }
    // inside a closed fence the whole pen; with no fence around, close to home
    const regions = new Map();
    function regionFrom(c0, r0) {
      const key = c0 + ',' + r0, hit = regions.get(key);
      if (hit && hit.v === layoutV) return hit.set;
      let cells = flood(c0, r0, Infinity, 220);
      if (cells.length >= 220) cells = flood(c0, r0, 3, Infinity);
      const set = new Set(cells.map(([c, r]) => c + ',' + r));
      regions.set(key, { v: layoutV, set });
      return set;
    }
    const originOf = (it) => { const h = homeOf(it); return h ? doorOf(h) : [it.c, it.r]; };
    const jitter = ([x, y]) => [x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 12];
    function initAnimal(rec) {
      [rec.ax, rec.ay] = jitter(cellFoot(rec.it.c, rec.it.r));
      rec.path = []; rec.next = performance.now() + 400 + Math.random() * 2500; rec.face = 1;
      rec.speed = rec.it.id === 'chicken' || rec.it.id === 'duck' ? 40 : 30;
      anims.push(rec);
      drawAnimal(rec);
    }
    function drawAnimal(rec) {
      const g = rec.g;
      rec.cx = rec.ax; rec.by = rec.ay; rec.top = rec.ay - g.ah;
      rec.n.style.left = rec.ax - g.aw / 2 + 'px'; rec.n.style.top = rec.top + 'px';
      rec.n.style.zIndex = Math.round(rec.ay);
    }
    function stepAnimal(rec, t, dt) {
      if (rec.path.length) {
        const [tx, ty] = rec.path[0];
        const dx = tx - rec.ax, dy = ty - rec.ay, d = Math.hypot(dx, dy), mv = rec.speed * dt;
        if (Math.abs(dx) > 2) { const f = dx > 0 ? -1 : 1; if (f !== rec.face) { rec.face = f; rec.n.style.setProperty('--face', f); } }
        if (d <= mv) {
          rec.ax = tx; rec.ay = ty; rec.path.shift();
          if (!rec.path.length) { rec.n.classList.remove('walking'); rec.next = t + 1200 + Math.random() * 3500; }
        } else { rec.ax += (dx / d) * mv; rec.ay += (dy / d) * mv; }
        drawAnimal(rec);
        return;
      }
      if (t < rec.next) return;
      const it = rec.it;
      const set = regionFrom(...originOf(it));
      let c = it.c, r = it.r;
      if (!set.has(c + ',' + r)) {
        // the land changed: go back into the pen
        const all = [...set];
        [c, r] = all[Math.floor(Math.random() * all.length)].split(',').map(Number);
        rec.path.push(jitter(cellFoot(c, r)));
      } else {
        const steps = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < steps; i++) {
          const nb = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([a, b]) => [c + a, r + b]).find(([x, y]) => set.has(x + ',' + y));
          if (!nb) break;
          [c, r] = nb;
          rec.path.push(jitter(cellFoot(c, r)));
        }
      }
      it.c = c; it.r = r;
      if (rec.path.length) rec.n.classList.add('walking'); else rec.next = t + 3000;
    }

    farm.items.forEach(makeNode);
    const ticker = setInterval(() => { farm.items.forEach((it) => refresh(it)); updateCount(); }, 1000);
    function updateCount() {
      const n = farm.items.filter((it) => producer(it) && isReady(it)).length;
      harvestCount.hidden = !n;
      harvestCount.textContent = fmNum(n);
      harvestBtn.classList.toggle('has', n > 0);
    }
    updateCount();

    let alive = true, raf = 0, lastT = performance.now();
    const tick = (t) => {
      if (!alive) return;
      const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
      const w = HR.walk;
      if (w) {
        const k = Math.min(1, (t - w.t0) / w.dur);
        HR.x = w.x0 + (w.x - w.x0) * k; HR.y = w.y0 + (w.y - w.y0) * k;
        if (k >= 1) { HR.walk = null; setAnim('down'); w.res(true); }
      }
      anims.forEach((r) => stepAnimal(r, t, dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    function tip(rec, text) {
      const t = el('div', { class: 'fm-tip' }, text);
      t.style.left = rec.cx + 'px';
      t.style.top = rec.top - 6 + 'px';
      fxLayer.append(t);
      setTimeout(() => t.remove(), 2000);
    }
    // coins fly from a point of the screen to the coins counter
    function flyCoins(sx, sy, amount) {
      const pill = coinPill.getBoundingClientRect(), sb = shell.getBoundingClientRect();
      const tx = pill.left - sb.left + 26, ty = pill.top - sb.top + 22;
      const b = el('div', { class: 'fm-gain' }, (amount > 0 ? '+' : '') + fmNum(amount), el('img', { src: 'scenes/coin.webp', alt: '' }));
      b.style.left = sx + 'px'; b.style.top = sy + 'px';
      hud.append(b);
      for (let i = 0; i < 6; i++) {
        const c = el('img', { class: 'fm-flycoin', src: 'scenes/coin.webp', alt: '' });
        const x = sx + (Math.random() - 0.5) * 50, y = sy + (Math.random() - 0.5) * 30;
        c.style.left = x + 'px'; c.style.top = y + 'px';
        c.style.setProperty('--tx', (tx - x) + 'px'); c.style.setProperty('--ty', (ty - y) + 'px');
        c.style.animationDelay = i * 70 + 'ms';
        hud.append(c);
        setTimeout(() => c.remove(), 1400);
      }
      setTimeout(() => b.remove(), 1500);
      setTimeout(() => { coinPill.classList.remove('bump'); void coinPill.offsetWidth; coinPill.classList.add('bump'); }, 800);
    }
    const flyFrom = (rec, amount) => flyCoins(...toScreen(rec.cx, rec.top + rec.g.ah / 2), amount);

    // tapping a thing: collect it when it is ready; it stays and gives again later
    function useItem(rec) {
      const it = rec.it, d = fmDef(it.k, it.id);
      if (it.k === 'home') {
        tip(rec, `${d.name}: فيه ${fmNum(kidsOf(it).length)} من ${fmNum(d.cap)}`);
        besideRec(rec);
        return;
      }
      if (!producer(it)) { besideRec(rec); return; }
      if (!isReady(it)) {
        const what = it.k === 'crop' ? `${d.name} ما زال ينمو` : `${d.name} ${it.k === 'tree' ? 'هتطلّع' : 'هيجيب'} ${d.what}`;
        tip(rec, `${what}… باقي ${fmLeft(leftSecs(it))}`);
        besideRec(rec);
        return;
      }
      collect(rec);
      play('correct');
      flyFrom(rec, d.gain);
      toast(it.k === 'crop' ? `حصدت ${d.name}! وسينمو من جديد بعد ${fmMins(d.grow)}` : `جمعت ${d.what}!`);
    }
    // take what is ready from one thing: it stays and starts again
    function collect(rec) {
      const it = rec.it, d = fmDef(it.k, it.id);
      it.t = now();
      refresh(it);
      rec.n.classList.remove('fm-bounce'); void rec.n.offsetWidth; rec.n.classList.add('fm-bounce');
      setCoins(farm.coins + d.gain);
      updateCount();
      return d.gain;
    }

    /* ----- the harvest list: everything that is ready, collected one kind at a time or all at once ----- */
    function readyGroups() {
      const map = new Map();
      farm.items.forEach((it) => {
        if (!producer(it) || !isReady(it)) return;
        const key = it.k + ':' + it.id;
        if (!map.has(key)) map.set(key, { it, d: fmDef(it.k, it.id), recs: [] });
        map.get(key).recs.push(nodes.get(it.n));
      });
      return [...map.values()].filter((g) => g.recs.every(Boolean));
    }
    const prodPic = (it, d) => (it.k === 'crop' ? img('pc' + it.id, () => ART.ripeArt(it.id)) : ART.products[d.prod]);
    const prodName = (it, d) => (it.k === 'crop' ? d.name : d.what);
    function collectMany(recs) {
      let sum = 0;
      recs.forEach((r) => { sum += collect(r); });
      if (!sum) return 0;
      play('correct');
      flyCoins(vpW() / 2, vpH() / 2, sum);
      return sum;
    }
    function openHarvest() {
      if (placing) stopPlacing();
      if (mode === 'design') setDesign(false);
      const list = el('div', { class: 'fm-hv-list' });
      const allBtn = el('button', { class: 'btn green fm-hv-all' });
      function draw() {
        const groups = readyGroups();
        list.replaceChildren();
        if (!groups.length) {
          list.append(el('p', { class: 'fm-hv-empty' }, 'لا يوجد شيء جاهز الآن. انتظر قليلًا ثم عُد!'));
          allBtn.hidden = true;
          return;
        }
        let total = 0;
        groups.forEach((g) => {
          const sum = g.d.gain * g.recs.length;
          total += sum;
          list.append(el('div', { class: 'fm-hv-row' },
            el('img', { src: prodPic(g.it, g.d), alt: '' }),
            el('div', { class: 'fm-hv-txt' }, el('b', {}, prodName(g.it, g.d)), el('small', {}, `${g.it.k === 'animal' ? 'العدد' : g.it.k === 'tree' ? 'عدد الأشجار' : 'عدد الزرع'}: ${fmNum(g.recs.length)}`)),
            el('button', { class: 'btn orange', onclick: () => { pop(); collectMany(g.recs); draw(); } },
              'اجمع ', el('img', { class: 'fm-hv-coin', src: 'scenes/coin.webp', alt: '' }), fmNum(sum))));
        });
        allBtn.hidden = false;
        allBtn.replaceChildren('اجمع كل شيء ', el('img', { class: 'fm-hv-coin', src: 'scenes/coin.webp', alt: '' }), fmNum(total));
      }
      allBtn.onclick = () => {
        pop();
        const sum = collectMany(readyGroups().flatMap((g) => g.recs));
        if (sum) { toast(`جمعت كل الحصاد وكسبت ${fmNum(sum)} من الذهب!`); say('جمعت كل شيء'); }
        closeModal();
      };
      draw();
      openModal(el('div', { class: 'card modal-box fm-hv' },
        el('h2', {}, 'الحصاد الجاهز'),
        list,
        el('div', { class: 'fm-hv-foot' }, allBtn, el('button', { class: 'btn ghost', onclick: () => closeModal() }, 'العودة إلى المزرعة'))));
    }

    /* ----- what the child is doing: playing, placing something, or designing ----- */
    let mode = 'play';
    let placing = null;
    let selected = null;
    const ghostFoot = el('div', { class: 'fm-foot', hidden: true });
    const ghostImg = el('img', { class: 'fm-ghost', alt: '', hidden: true, draggable: 'false' });
    floorLayer.append(ghostFoot);
    itemsLayer.append(ghostImg);
    const menu = el('div', { class: 'fm-menu', hidden: true });
    fxLayer.append(menu);

    function showModeBar(text, buttons) {
      modeBar.hidden = false;
      modeBar.replaceChildren(el('span', {}, text), ...buttons.map(([t, fn, cls]) => el('button', { class: 'btn ' + (cls || 'ghost'), onclick: (e) => { e.stopPropagation(); pop(); fn(); } }, t)));
    }
    function hideModeBar() { modeBar.hidden = true; }

    function setDesign(on) {
      if (placing) stopPlacing(true);
      clearSel();
      mode = on ? 'design' : 'play';
      shell.classList.toggle('designing', on);
      designBtn.classList.toggle('on', on);
      if (on) {
        showModeBar('اضغط على أي شيء في المزرعة لتنقله أو تبيعه', [['انتهيت', () => setDesign(false), 'green']]);
        say('اضغط على أي شيء لتنقله أو تبيعه');
      } else hideModeBar();
    }

    const footAt = (g, wx, wy) => [Math.round((wx - FM_X0) / FM_CW - g.fw / 2), Math.round((wy - FM_Y0) / FM_CH - g.fh / 2)];
    function startPlacing(kind, d, moving) {
      clearSel();
      placing = { kind, d, moving, g: fmGeo(kind, d) };
      shell.classList.add('placing');
      ghostImg.src = moving ? moving.img.src : (kind === 'crop' ? img('cs', () => ART.seedsArt()) : previewOf(kind, d));
      ghostImg.style.width = placing.g.aw + 'px'; ghostImg.style.height = placing.g.ah + 'px';
      if (moving) moving.n.classList.add('moving');
      const text = moving ? `اختر مكانًا جديدًا لـ ${d.name}` : `اضغط على الأرض لتضع ${d.name} (${fmNum(d.price)} ذهبًا)، ويمكنك وضع أكثر من واحد`;
      showModeBar(text, [[moving ? 'إلغاء' : 'انتهيت', () => stopPlacing(), moving ? '' : 'green']]);
      say(moving ? 'اختر المكان الجديد' : `اختر مكان ${d.name}`);
      // start the picture in the middle of the screen
      const [c, r] = footAt(placing.g, CAM.x + vpW() / 2 / CAM.s, CAM.y + vpH() / 2 / CAM.s);
      showGhost(c, r);
    }
    function stopPlacing(quiet) {
      if (!placing) return;
      if (placing.moving) placing.moving.n.classList.remove('moving');
      placing = null;
      shell.classList.remove('placing');
      ghostFoot.hidden = true; ghostImg.hidden = true;
      if (mode === 'design' && !quiet) setDesign(true); else if (!quiet) hideModeBar();
    }
    function showGhost(c, r) {
      if (!placing) return;
      const { kind, d, g, moving } = placing;
      placing.c = c; placing.r = r;
      const ok = fits(kind, d, c, r, moving ? moving.it : null);
      ghostFoot.hidden = false; ghostImg.hidden = false;
      ghostFoot.classList.toggle('bad', !ok);
      Object.assign(ghostFoot.style, { left: FM_X0 + c * FM_CW + 'px', top: FM_Y0 + r * FM_CH + 'px', width: g.fw * FM_CW + 'px', height: g.fh * FM_CH + 'px' });
      const bx = FM_X0 + (c + g.fw / 2) * FM_CW, by = FM_Y0 + (r + g.fh) * FM_CH;
      ghostImg.style.left = bx - g.aw / 2 + 'px'; ghostImg.style.top = by - g.ah + g.dy + 'px';
      ghostImg.style.zIndex = Math.round(by) + 2;
    }
    function placeAt(c, r) {
      const { kind, d, moving } = placing;
      showGhost(c, r);
      if (!fits(kind, d, c, r, moving ? moving.it : null)) { play('wrong'); toast('هذا المكان ليس فارغًا'); return; }
      if (moving) {
        const it = moving.it, old = cellsOf(it);
        mark(it, null);
        it.c = c; it.r = r;
        mark(it, it);
        posNode(moving);
        layoutChanged(old.concat(cellsOf(it)));
        if (it.k === 'home') anims.forEach((a) => { if (a.it.home === it.n) a.next = 0; });
        save(); pop();
        moving.n.classList.remove('fm-pop'); void moving.n.offsetWidth; moving.n.classList.add('fm-pop');
        stopPlacing();
        return;
      }
      if (farm.coins < d.price) { toast('الذهب لا يكفي! أجب عن الأسئلة لتكسب الذهب'); stopPlacing(); return; }
      setCoins(farm.coins - d.price);
      const it = { n: farm.seq++, k: kind, id: d.id, c, r, t: now() };
      farm.items.push(it);
      mark(it, it);
      save();
      const rec = makeNode(it);
      layoutChanged(cellsOf(it));
      rec.n.classList.add('fm-pop');
      pop();
      besideRec(rec);
      if (!d.many) toast(kind === 'home' ? `بنيت ${d.name}! اشترِ حيوانات لتعيش فيه` : kind === 'decor' ? `وضعت ${d.name}!` : `زرعت ${d.name}!`);
      if (farm.coins < d.price) { stopPlacing(); toast('انتهى الذهب! أجب عن الأسئلة لتكسب المزيد'); }
    }

    // design mode: tap a thing, then move it or sell it
    function clearSel() {
      if (selected) selected.n.classList.remove('sel');
      selected = null;
      menu.hidden = true;
    }
    function select(rec) {
      clearSel();
      selected = rec;
      rec.n.classList.add('sel');
      const it = rec.it, d = fmDef(it.k, it.id);
      const back = Math.round(d.price / 2);
      menu.replaceChildren(
        el('b', {}, d.name),
        it.k !== 'animal' ? el('button', { class: 'btn', onclick: (e) => { e.stopPropagation(); pop(); const r = selected; clearSel(); startPlacing(it.k, d, r); } }, 'انقل') : null,
        el('button', { class: 'btn orange', onclick: (e) => { e.stopPropagation(); sell(rec); } }, 'بيع ', el('img', { class: 'fm-coin-ic', src: 'scenes/coin.webp', alt: '' }), fmNum(back)),
        el('button', { class: 'btn ghost fm-x', 'aria-label': 'إغلاق', onclick: (e) => { e.stopPropagation(); clearSel(); } }, '✕'));
      menu.hidden = false;
      menu.style.left = rec.cx + 'px';
      menu.style.top = Math.max(FM_Y0 - 40, rec.top - 8) + 'px';
    }
    function sell(rec) {
      const it = rec.it, d = fmDef(it.k, it.id);
      if (it.k === 'home' && kidsOf(it).length) { play('wrong'); toast(`بِع الحيوانات التي في ${d.name} أولًا`); return; }
      clearSel();
      const back = Math.round(d.price / 2);
      flyFrom(rec, back);
      removeItem(rec);
      setCoins(farm.coins + back);
      pop();
    }
    function removeItem(rec) {
      const it = rec.it;
      if (it.k !== 'animal') mark(it, null);
      else anims.splice(anims.indexOf(rec), 1);
      farm.items = farm.items.filter((x) => x !== it);
      nodes.delete(it.n);
      rec.n.classList.add('fm-poof');
      setTimeout(() => rec.n.remove(), 400);
      if (it.k !== 'animal') layoutChanged(cellsOf(it));
      save();
    }

    // animals are bought straight into a house that has room
    const homesFor = (d) => farm.items.filter((h) => h.k === 'home' && h.id === d.home && kidsOf(h).length < fmDef('home', h.id).cap);
    function buyAnimal(d) {
      const homes = homesFor(d);
      if (!homes.length || farm.coins < d.price) return;
      const mx = CAM.x + vpW() / 2 / CAM.s, my = CAM.y + vpH() / 2 / CAM.s;
      const dist = (h) => { const n = nodes.get(h.n); return Math.hypot(n.cx - mx, n.by - my); };
      const h = homes.sort((a, b) => dist(a) - dist(b))[0];
      setCoins(farm.coins - d.price);
      const [c, r] = doorOf(h);
      const it = { n: farm.seq++, k: 'animal', id: d.id, c, r, t: now(), home: h.n };
      farm.items.push(it);
      save();
      const rec = makeNode(it);
      rec.n.classList.add('fm-pop');
      lookAt(rec.cx, rec.by - 60);
      pop();
      besideRec(rec).then((ok) => { if (ok && alive) cheer(); });
      toast(`اشتريت ${d.name}! تعيش في ${fmDef('home', h.id).name}`.replace('عايشة', d.id === 'sheep' || d.id === 'horse' ? 'عايش' : 'عايشة'));
      animalBar(d);
    }
    // after buying an animal, a bar lets the child buy another one straight away
    function animalBar(d) {
      if (placing || mode === 'design') return;
      const can = homesFor(d).length > 0, rich = farm.coins >= d.price;
      if (!can || !rich) {
        hideModeBar();
        if (!rich) toast('انتهى الذهب! أجب عن الأسئلة لتكسب المزيد');
        else toast(`${fmDef('home', d.home).name} ممتلئ! ابنِ واحدًا آخر من المتجر`);
        return;
      }
      showModeBar(`هل تشتري ${d.name} مرة أخرى؟ (${fmNum(d.price)} ذهبًا)`, [[`شراء ${d.name}`, () => buyAnimal(d), 'orange'], ['انتهيت', () => hideModeBar(), 'green']]);
    }

    /* ----- touching the land: drag to move around, tap to walk, build or collect ----- */
    const ptrs = new Map();
    let drag = null, pinch = null;
    const recOf = (t) => { const n = t && t.closest && t.closest('.fm-item'); return n ? nodes.get(Number(n.dataset.n)) : null; };
    vp.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: CAM.s };
        drag = null;
        return;
      }
      drag = { x: e.clientX, y: e.clientY, cx: CAM.x, cy: CAM.y, moved: false, target: e.target };
    });
    const onMove = (e) => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], bb = vp.getBoundingClientRect();
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((a[0] + b[0]) / 2 - bb.left, (a[1] + b[1]) / 2 - bb.top, (pinch.s * d / pinch.d) / CAM.s);
        return;
      }
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 9) { drag.moved = true; vp.classList.add('panning'); }
        if (drag.moved) { CAM.x = drag.cx - dx / CAM.s; CAM.y = drag.cy - dy / CAM.s; clampCam(); }
      } else if (placing && e.pointerType === 'mouse' && vp.contains(e.target)) {
        const [wx, wy] = toWorld(e.clientX, e.clientY);
        const [c, r] = footAt(placing.g, wx, wy);
        if (c !== placing.c || r !== placing.r) showGhost(c, r);
      }
    };
    const onUp = (e) => {
      ptrs.delete(e.pointerId);
      if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
      if (!drag) return;
      const d = drag;
      drag = null;
      vp.classList.remove('panning');
      if (!d.moved && e.type === 'pointerup') tap(e.clientX, e.clientY, d.target);
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    const onWheel = (e) => {
      e.preventDefault();
      const bb = vp.getBoundingClientRect();
      zoomAt(e.clientX - bb.left, e.clientY - bb.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    const onKey = (e) => {
      if (!$('#modal').hidden) return;
      const step = 90 / CAM.s;
      const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) { e.preventDefault(); CAM.x += mv[0]; CAM.y += mv[1]; clampCam(); }
      else if (e.key === '+' || e.key === '=') zoomAt(vpW() / 2, vpH() / 2, 1.2);
      else if (e.key === '-') zoomAt(vpW() / 2, vpH() / 2, 1 / 1.2);
      else if (e.key === 'Escape') { if (placing) stopPlacing(); else if (mode === 'design') setDesign(false); }
    };
    addEventListener('keydown', onKey);

    function tap(cx, cy, target) {
      if (!alive || (target && target.closest && target.closest('button, .fm-menu'))) return;
      const [wx, wy] = toWorld(cx, cy);
      if (placing) { placeAt(...footAt(placing.g, wx, wy)); return; }
      const rec = recOf(target);
      if (mode === 'design') { if (rec) { pop(); select(rec); } else clearSel(); return; }
      if (rec && !(rec.g.floor && rec.it.k === 'decor')) useItem(rec);
      else walkTo(wx, wy + 20);
    }

    /* ----- the shop ----- */
    let shopTab = 'crops';
    function openShop() {
      if (placing) stopPlacing();
      if (mode === 'design') setDesign(false);
      const TABS = [['crops', 'الزرع'], ['trees', 'الأشجار'], ['animals', 'الحيوانات'], ['homes', 'البيوت'], ['decor', 'السياج والزينة']];
      const body = el('div', { class: 'fm-shop-grid' });
      const tabs = el('div', { class: 'fm-tabs' });
      const coinsLine = el('div', { class: 'fm-coins in-modal' }, el('img', { src: 'scenes/coin.webp', alt: '' }), el('b', {}, fmNum(farm.coins)));
      function draw() {
        tabs.replaceChildren(...TABS.map(([k, t]) => el('button', { class: 'fm-tab' + (k === shopTab ? ' on' : ''), onclick: () => { shopTab = k; pop(); draw(); } }, t)));
        body.replaceChildren(...FM_CAT[shopTab].map((d) => {
          const kind = FM_KIND[shopTab];
          let can = farm.coins >= d.price, need = null;
          let info;
          if (kind === 'crop') info = `ينمو كل ${fmMins(d.grow)}، وتبيعه بـ ${fmNum(d.gain)}`;
          else if (kind === 'tree') info = `تثمر ${d.what} كل ${fmMins(d.every)}، بـ ${fmNum(d.gain)}`;
          else if (kind === 'animal') {
            const h = fmDef('home', d.home);
            info = `يعطي ${d.what} كل ${fmMins(d.every)}، بـ ${fmNum(d.gain)} — يعيش في ${h.name}`;
            if (!homesFor(d).length) { can = false; need = h; }
          } else if (kind === 'home') info = `يتسع لـ ${fmNum(d.cap)} من ${d.holds}`;
          else info = d.info;
          const btn = need
            ? el('button', { class: 'btn ghost fm-need', onclick: () => { shopTab = 'homes'; pop(); draw(); } }, farm.items.some((h) => h.id === need.id) ? `${need.name} ممتلئ، ابنِ واحدًا آخر` : `ابنِ ${need.name} أولًا`)
            : el('button', { class: 'btn ' + (can ? 'green' : 'ghost'), disabled: !can, onclick: () => { closeModal(); if (kind === 'animal') buyAnimal(d); else startPlacing(kind, d); } },
              el('img', { class: 'fm-coin-ic', src: 'scenes/coin.webp', alt: '' }), fmNum(d.price));
          return el('div', { class: 'fm-card' + (can ? '' : ' poor') },
            el('img', { class: 'fm-card-pic', src: previewOf(kind, d), alt: '' }),
            el('h3', {}, d.name),
            el('small', {}, info),
            btn);
        }));
      }
      draw();
      const hint = farm.coins < 500 ? el('p', { class: 'fm-hint' }, 'هل تحتاج إلى الذهب؟ أجب عن أسئلة الحرف من زر «اكسب الذهب»') : null;
      openModal(el('div', { class: 'card modal-box fm-shop-box' },
        el('div', { class: 'fm-shop-head' }, el('h2', {}, 'المتجر'), coinsLine),
        tabs, body, hint,
        el('div', { class: 'options' }, el('button', { class: 'btn ghost', onclick: closeModal }, 'العودة إلى المزرعة'))));
    }

    /* ----- the questions ----- */
    function chooseLevel() {
      if (placing) stopPlacing();
      if (mode === 'design') setDesign(false);
      say('اختر مستوى الأسئلة');
      openModal(el('div', { class: 'card modal-box fm-levels' },
        el('h2', {}, 'اختر مستوى الأسئلة'),
        el('div', { class: 'fm-level-row' }, FM_LEVELS.map((lv) => el('button', { class: 'fm-level fm-lv-' + lv.id, onclick: () => { pop(); startQuiz(lv); } },
          el('b', {}, lv.name),
          el('span', {}, el('img', { src: 'scenes/coin.webp', alt: '' }), fmNum(lv.prize)),
          el('small', {}, 'لكل سؤال')))),
        el('div', { class: 'options' }, el('button', { class: 'btn ghost', onclick: closeModal }, 'العودة إلى المزرعة'))));
    }

    // the words this letter can ask about
    const seen = new Set();
    const picWords = wordsOf(L).concat(L.words).filter((w) => w.image && w.word && !seen.has(normWord(w.word)) && seen.add(normWord(w.word)));
    const mine = new Set([L.letter, ...(EXTRA_FORMS[L.letter] || []).flatMap(baseLetters)]);
    const otherPics = WORDS.filter((w) => w.letter !== L.letter && w.image && !baseLetters(w.word).some((c) => mine.has(c)));

    function questionsFor(lv) {
      const types = shuffle(['form', 'where', 'missing', 'arrange', 'pic', 'trace']).filter((t) => {
        if (t === 'where' || t === 'missing') return playable(L).length > 0;
        if (t === 'arrange') return buildWords(L).length > 0;
        if (t === 'pic') return picWords.length > 0 && otherPics.length >= 3;
        return true;
      });
      // the pen comes after a couple of quick ones
      const ti = types.indexOf('trace');
      if (ti === 0 && types.length > 2) { types.splice(0, 1); types.splice(2, 0, 'trace'); }
      while (types.length < 6) types.push(pick(['form', 'trace']));
      return types.slice(0, 6);
    }

    function startQuiz(lv) {
      const qs = questionsFor(lv);
      const dots = dotsBar(qs.length);
      let qi = 0, earned = 0, firsts = 0;
      const earnedB = el('b', {}, '0');
      const head = el('div', { class: 'fm-quiz-head' },
        el('div', { class: 'q-progress' }, dots.node),
        el('div', { class: 'fm-coins in-modal' }, el('img', { src: 'scenes/coin.webp', alt: '' }), earnedB));
      const title = el('h2', { class: 'fm-q-title' });
      const body = el('div', { class: 'fm-q-body' });
      const fb = el('div', { class: 'feedback' });
      const skipBtn = el('button', { class: 'btn ghost', onclick: () => { pop(); next(false, true); } }, 'سؤال آخر');
      const box = el('div', { class: 'card modal-box fm-quiz' + (lv.id === 'easy' ? '' : ' fm-quiz-' + lv.id) }, head, title, body, fb,
        el('div', { class: 'options' }, skipBtn, el('button', { class: 'btn ghost', onclick: () => endQuiz(true) }, 'العودة إلى المزرعة')));
      openModal(box);
      let done = false;
      function next(ok, skipped) {
        if (done) return;
        done = true;
        dots.set(qi, ok === 'first' ? 'ok' : 'bad');
        if (ok === 'first') firsts++;
        qi++;
        setTimeout(() => (qi < qs.length ? show() : endQuiz(false)), skipped ? 0 : 1300);
      }
      // a right answer pays the prize; after a mistake it pays half
      function win(first) {
        const g = first ? lv.prize : Math.round(lv.prize / 2);
        earned += g; earnedB.textContent = fmNum(earned);
        setCoins(farm.coins + g);
        play('correct');
        fb.className = 'feedback good';
        fb.replaceChildren(el('span', {}, (first ? 'ممتاز! ' : 'أحسنت! ') + '+' + fmNum(g)), el('img', { class: 'fm-coin-ic', src: 'scenes/coin.webp', alt: '' }));
        next(first ? 'first' : 'late');
      }
      function wrong(msg) {
        play('wrong');
        fb.className = 'feedback bad'; fb.textContent = msg || 'ليست هذه، حاول مرة أخرى';
      }
      function choices(list, right, render, onRight) {
        let tried = false;
        const btns = list.map((o) => el('button', { class: 'opt glyph', onclick: (e) => {
          if (done) return;
          const b = e.currentTarget;
          if (o === right) {
            b.classList.add('right'); btns.forEach((x) => (x.disabled = true));
            if (!tried) track(li, true);
            if (onRight) onRight();
            win(!tried);
          } else {
            if (!tried) track(li, false, typeof right === 'string' ? right : null, typeof o === 'string' ? o : null);
            tried = true; b.classList.add('wrong'); b.disabled = true; wrong();
          }
        } }, render ? render(o) : o));
        return el('div', { class: 'options' }, btns);
      }
      const nOf = (base) => Math.max(2, Math.min(4, base + (lv.id === 'easy' ? -1 : lv.id === 'hard' ? 1 : 0)));
      const sayBtn = (text) => el('button', { class: 'mz-say', 'aria-label': 'اسمع', html: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>', onclick: () => { pop(); say(text); } });
      const picRow = (w, extra) => el('div', { class: 'rm-pic' }, el('img', { src: w.image, alt: w.word }), sayBtn(w.word), extra || null);

      const Q = {
        // which shape does the letter take at the start, middle or end of a word?
        form() {
          const f = forms(L.letter);
          const locs = connects(L.letter) ? ['start', 'middle', 'end'] : ['start', 'end'];
          const loc = pick(locs);
          const right = f[LOC_FORM[loc]];
          const set = new Set([right]);
          for (const g of shuffle([f.initial, f.medial, f.final, f.isolated])) if (set.size < nOf(3)) set.add(g);
          if (lv.id === 'hard') for (const s of shuffle(L.similar)) if (set.size < 4) set.add(forms(s)[LOC_FORM[loc]]);
          title.textContent = `اختر شكل حرف ${L.name} عندما يأتي ${LOC_LABEL[loc]}`;
          say(title.textContent);
          body.replaceChildren(choices(shuffle([...set]), right));
        },
        // where is the letter in this word?
        where() {
          const once = playable(L).filter((x) => baseLetters(x.word).filter((c) => c === targetChar(x, L)).length === 1);
          const w = pick(lv.id === 'hard' && once.length ? once : playable(L));
          const hide = lv.id === 'hard' && once.includes(w);
          title.textContent = `أين جاء حرف ${L.name} في الكلمة؟`;
          say(`أين جاء حرف ${L.name} في كلمة ${w.word}`);
          const opts = ['start', 'middle', 'end'];
          const node = el('div', { class: 'fm-word' }, wordNode(w, hide ? { fillClass: 'same' } : {}));
          body.replaceChildren(picRow(w), node, choices(opts, w.loc, (o) => el('span', { class: 'fm-loc' }, LOC_SHORT[o])));
        },
        // which shape completes the word?
        missing() {
          const w = pick(playable(L));
          const ch = targetChar(w, L);
          const pos = w.form || LOC_FORM[w.loc];
          const right = forms(ch)[pos];
          const set = new Set([right]);
          for (const s of shuffle(similarFor(L))) if (set.size < nOf(3)) set.add(forms(s)[pos]);
          for (const g of shuffle(Object.values(forms(ch)))) if (set.size < nOf(3)) set.add(g);
          title.textContent = 'اختر الشكل الذي يكمل الكلمة';
          say('اختر الشكل الذي يكمل كلمة ' + w.word);
          const holder = el('div', { class: 'fm-word' }, wordNode(w, { blank: true }));
          body.replaceChildren(picRow(w), holder, choices(shuffle([...set]), right, null, () => holder.replaceChildren(wordNode(w, { fillClass: 'red filled' }))));
        },
        // the letters of the word are scattered: tap them in order
        arrange() {
          const all = buildWords(L);
          const maxN = lv.id === 'easy' ? 3 : lv.id === 'mid' ? 4 : 9;
          const fit = all.filter((w) => w.pieces.length <= maxN && w.pieces.length >= (lv.id === 'hard' ? 4 : 2));
          const w = pick(fit.length ? fit : all);
          const pieces = w.pieces;
          let tiles = pieces.map((t, i) => ({ t, i }));
          if (lv.id === 'hard') {
            const extra = shuffle(WORDS.filter((x) => x.pieces && x.letter !== L.letter).flatMap((x) => x.pieces)).filter((t) => !pieces.includes(t)).slice(0, 2);
            tiles = tiles.concat(extra.map((t) => ({ t, i: -1 })));
          }
          tiles = shuffle(tiles);
          let s = 0, tried = false;
          title.textContent = 'رتّب الحروف لتكوّن الكلمة';
          say('رتب الحروف لتكوّن كلمة ' + w.word);
          const built = el('div', { class: 'build-word' });
          const drawBuilt = () => {
            const kids = [];
            const done2 = pieces.slice(0, s).join('');
            if (done2) kids.push(el('span', { class: 'word built' }, done2 + (s < pieces.length && joins(pieces[s - 1]) ? ZWJ : '')));
            for (let k = s; k < pieces.length; k++) kids.push(el('span', { class: 'slot' + (k === s ? ' now' : '') }, '؟'));
            built.replaceChildren(...kids);
          };
          drawBuilt();
          const btns = tiles.map((tile) => el('button', { class: 'opt glyph fm-tile', onclick: (e) => {
            if (done) return;
            const b = e.currentTarget;
            if (tile.t === pieces[s]) {
              b.classList.add('right'); b.disabled = true; b.classList.add('used');
              s++; drawBuilt(); pop();
              if (s >= pieces.length) { track(li, !tried); say(w.word); win(!tried); }
            } else {
              tried = true; wrong('ليس هذا هو الحرف التالي'); b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
              setTimeout(() => b.classList.remove('wrong'), 450);
            }
          } }, tile.t));
          const hint = lv.id === 'easy' ? el('div', { class: 'fm-ghost-word' }, w.word) : null;
          body.replaceChildren(picRow(w), hint || '', built, el('div', { class: 'options fm-tiles' }, btns));
        },
        // which picture has the letter in its name?
        pic() {
          const right = pick(picWords);
          const n = nOf(3);
          const others = shuffle(otherPics).slice(0, n - 1);
          const list = shuffle([right, ...others]);
          title.textContent = `اختر الصورة التي في اسمها حرف ${L.name}`;
          say(title.textContent);
          let tried = false;
          const btns = list.map((w) => el('button', { class: 'fm-picopt', onclick: (e) => {
            if (done) return;
            const b = e.currentTarget;
            say(w.word);
            if (w === right) {
              b.classList.add('right'); btns.forEach((x) => (x.disabled = true));
              b.append(el('span', { class: 'fm-picword' }, w.word));
              track(li, !tried); win(!tried);
            } else {
              tried = true; b.classList.add('wrong'); b.disabled = true;
              b.append(el('span', { class: 'fm-picword' }, w.word));
              wrong(`${w.word} ليس فيها حرف ${L.name}`);
            }
          } }, el('img', { src: w.image, alt: '' })));
          body.replaceChildren(el('div', { class: 'fm-pics' }, btns));
        },
        // draw the letter (easy) or a whole word (middle, hard) over its faint shape
        trace() {
          const easy = lv.id === 'easy';
          const w = easy ? null : pick(picWords.length ? picWords : [{ word: L.letter }]);
          const text = easy ? L.letter : w.word;
          const need = lv.id === 'hard' ? 0.75 : 0.7;
          const pad = makeTracer(text, { guide: lv.id === 'hard' ? 0.1 : easy ? 0.25 : 0.2 });
          title.textContent = easy ? `ارسم حرف ${L.name}` : 'اكتب الكلمة بالقلم';
          say(easy ? `ارسم حرف ${L.name}` : 'اكتب كلمة ' + w.word);
          let tried = false;
          const check = () => {
            if (done) return;
            const { cover, outside, inkN } = pad.score();
            if (!inkN) { fb.className = 'feedback bad'; fb.textContent = 'مرّر القلم فوق الشكل أولًا'; return; }
            const pc = Math.round(cover * 100);
            if (cover >= need && outside <= 0.35) { track(li, !tried); win(!tried); }
            else { tried = true; wrong(outside > 0.35 ? 'تتبع الشكل نفسه دون أن تخرج عنه' : `نسبتك ${pc}% — تحتاج إلى ${Math.round(need * 100)}% على الأقل`); }
          };
          body.replaceChildren(w && w.image ? picRow(w) : '', pad.meter, pad.canvas, pad.colors,
            el('div', { class: 'options' }, el('button', { class: 'btn ghost', onclick: pad.clear }, 'امسح'), el('button', { class: 'btn green', onclick: check }, 'انتهيت')));
        },
      };
      function show() {
        done = false;
        dots.set(qi, 'now');
        fb.className = 'feedback'; fb.textContent = '';
        box.classList.toggle('fm-has-pad', qs[qi] === 'trace');
        Q[qs[qi]]();
      }
      function endQuiz(early) {
        done = true;
        closeModal();
        const stars = qi ? (firsts / qs.length >= 0.9 ? 3 : firsts / qs.length >= 0.6 ? 2 : 1) : 0;
        if (!early && stars) recordStars(li, 'farm', stars);
        if (earned) {
          flyCoins(vpW() / 2, vpH() / 2, earned);
          if (!early && stars >= 2) { confetti(); }
          cheer();
          toast(`كسبت ${fmNum(earned)} قطعة ذهب! اذهب إلى المتجر`);
          quizBtn.classList.remove('pulse');
          if (farm.coins >= 500) shopBtn.classList.add('pulse');
        }
      }
      show();
    }

    // a new farm: point at the button that earns gold
    if (!farm.items.length && farm.coins < 500) {
      quizBtn.classList.add('pulse');
      setTimeout(() => { if (alive) toast('مزرعتك فارغة! اكسب الذهب من الأسئلة واشترِ حيوانات ومزروعات'); }, 500);
      say('مزرعتك فارغة! اكسب الذهب من الأسئلة واشترِ حيوانات ومزروعات');
    } else say('أهلًا بك في مزرعتك');
    shopBtn.addEventListener('click', () => shopBtn.classList.remove('pulse'));

    cleanup = () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(ticker);
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', onKey);
      document.body.classList.remove('fm-on');
      save();
    };
  }

  /* ---------------- space: shoot the asteroid that carries the word's picture ---------------- */
  const spImgs = {};
  const spImg = (src) => { if (!spImgs[src]) { const i = new Image(); i.src = src; spImgs[src] = i; } return spImgs[src]; };
  function gameSpace(li) {
    const L = LETTERS[li];
    setTop('صائد الكويكبات — ' + L.name, '#/letter/' + li);
    // stage by stage: words that start with the letter, then words with it in the middle, then at the end
    const STAGE_TXT = { start: `التي تبدأ بحرف ${L.name}`, middle: `التي فيها حرف ${L.name} في الوسط`, end: `التي تنتهي بحرف ${L.name}` };
    // where the letter really sits in a word (a word like بَاب has it both first and last)
    const SAME = L.letter === 'أ' ? 'اأإآ' : L.letter === 'ت' ? 'تة' : L.letter;
    const spots = (word) => {
      const ch = [...word.replace(/[ً-ْٰـ]/g, '')];
      const out = new Set();
      ch.forEach((c, i) => { if (SAME.includes(c)) out.add(i === 0 ? 'start' : i === ch.length - 1 ? 'end' : 'middle'); });
      return out;
    };
    const hasLetter = (word) => spots(word).size > 0;
    const letterWords = (L.words || []).filter((w) => w.image && hasLetter(w.word));
    const stages = ['start', 'middle', 'end'].filter((loc) => letterWords.some((w) => spots(w.word).has(loc)));
    // words of other letters that do not have this letter at all (used when a stage has few wrong words)
    const strangers = shuffle(LETTERS.filter((x) => x !== L).flatMap((x) => (x.words || []).filter((w) => w.image && !hasLetter(w.word)))).slice(0, 12);
    const dots = dotsBar(Math.max(1, stages.length + 1));
    const wordEl = el('span', { class: 'mz-word sp-goal' });
    const countEl = el('b', { class: 'sp-count' });
    const sayBtn = el('button', { class: 'mz-say', 'aria-label': 'اسمع المطلوب', html: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>' });
    const label = el('span', {}, 'اضرب الكلمات');
    const prompt = el('div', { class: 'prompt mz-prompt' }, label, wordEl, countEl, sayBtn);
    const canvas = el('canvas', { class: 'sp-canvas' });
    const wrap = el('section', { class: 'sp-wrap' }, canvas);
    view.append(el('div', { class: 'mz-head' }, prompt, el('div', { class: 'q-progress' }, dots.node)), wrap);
    if (!stages.length || letterWords.length < 2) return emptyGame(wrap);

    const lv = level();
    const g = canvas.getContext('2d');
    const ship = spImg('space/ship.webp');
    const rocks = [1, 2, 3].map((k) => spImg(`space/rock${k}.webp`));
    letterWords.concat(strangers).forEach((w) => spImg(w.image));
    // more right asteroids than wrong ones, so there is plenty to shoot; the wrong ones still need care
    const DIFF = { easy: { max: 4, ok: 0.76, goal: 6, hp: 14 }, normal: { max: 5, ok: 0.7, goal: 8, hp: 20 }, hard: { max: 6, ok: 0.64, goal: 10, hp: 26 } }[lvlId()]
      || { max: 5, ok: 0.7, goal: 8, hp: 20 };
    const MAX_ON = DIFF.max;
    const FONT = 'Calibri, Cairo, Tahoma, sans-serif';
    let W = 800, Hh = 500, size = 150, shipH = 90;
    let round = 0, mistakes = 0, roundMistakes = 0, stage = null, good = [], bad = [], hits = 0, wrongRun = 0, target = null;
    let asts = [], shots = [], parts = [], texts = [], stars = [], powers = [];
    let spawnT = 0.4, cool = 0, busy = true, alive = true, raf = 0, last = 0, hintT = 7;
    let score = 0, combo = 1, comboPulse = 0, boss = null, powerT = 9 + Math.random() * 5;
    const power = { triple: 0, shield: 0 };
    const POWER_TIME = 8;
    const S = { x: 0, y: 0, tx: null, ty: null, shake: 0, safe: 0 };
    const keys = {};
    let firing = false;

    function layout() {
      W = Math.max(300, wrap.clientWidth);   // the whole window
      Hh = Math.max(300, wrap.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = Hh * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = Hh + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = Math.max(110, Math.min(215, Hh * 0.34, W / 4.2));
      shipH = Math.max(70, Math.min(130, Hh * 0.2));
      if (!S.x) { S.x = W / 2; S.y = Hh - shipH * 0.65; }
      S.x = Math.min(Math.max(S.x, shipH * 0.5), W - shipH * 0.5);
      S.y = Math.min(Math.max(S.y, Hh * 0.6), Hh - shipH * 0.55);
      if (boss) boss.s = bossSize();
      stars = Array.from({ length: Math.round(W * Hh / 5000) }, () => ({ x: Math.random() * W, y: Math.random() * Hh, z: Math.random() }));
    }
    const bossSize = () => Math.min(size * 1.9, Hh * 0.48, W * 0.42);

    function instruction() { return boss ? 'اضرب الكويكب العملاق، واحذر الكويكبات الصغيرة' : 'اضرب الكلمات ' + STAGE_TXT[stage]; }
    function showGoal() {
      label.textContent = boss ? 'اضرب' : 'اضرب الكلمات';
      wordEl.textContent = boss ? 'الكويكب العملاق' : STAGE_TXT[stage];
      countEl.textContent = boss ? '' : `${hits} / ${DIFF.goal}`;
      countEl.hidden = !!boss;
      prompt.classList.remove('pop'); void prompt.offsetWidth; prompt.classList.add('pop');
    }
    function newRound() {
      roundMistakes = 0; hits = 0; wrongRun = 0; spawnT = 0.6;
      dots.set(round, 'now');
      if (round === stages.length) return bossRound();
      stage = stages[round];
      good = letterWords.filter((w) => spots(w.word).has(stage));
      bad = letterWords.filter((w) => !spots(w.word).has(stage));
      if (bad.length < 4) bad = bad.concat(strangers.slice(0, 4 - bad.length));
      showGoal();
      floatText(['المرحلة الأولى', 'المرحلة الثانية', 'المرحلة الثالثة'][round] || 'مرحلة جديدة', W / 2, Hh * 0.42, '#ffcf4a', 1.3);
      busy = false;
      say(instruction());
    }

    /* ---- the giant asteroid: it needs many hits, while small wrong ones keep falling ---- */
    async function bossRound() {
      target = pick(letterWords);
      stage = null;
      // the small ones now are all wrong: words without the letter
      good = []; bad = strangers.length ? strangers : letterWords.filter((w) => w !== target);
      boss = { pending: true };
      showGoal();
      floatText('الكويكب العملاق!', W / 2, Hh * 0.45, '#ffcf4a', 1.6);
      tone([330, 247, 330, 247], 0.22, 'square', 0.2, 0.06);
      say(instruction());
      await wait(1100);
      if (!alive) return;
      const s = bossSize();
      boss = { boss: true, ok: true, w: target, x: W / 2, y: -s * 0.6, s, rock: rocks[0], rot: 0, vr: 0.25, hp: DIFF.hp, max: DIFF.hp, t: 0, flash: 0, dead: false };
      asts.push(boss);
      spawnT = 2.4;
      busy = false;
    }

    function spawn() {
      const onScreen = asts.filter((a) => !a.dead && !a.boss);
      if (onScreen.length >= (boss ? MAX_ON - 2 : MAX_ON)) return;
      // mostly right ones, never more than two wrong ones in a row
      let ok = !boss && (wrongRun >= 2 || Math.random() < DIFF.ok);
      const pool = ok ? good : bad;
      if (!pool.length) return;
      const fresh = pool.filter((o) => !onScreen.some((a) => a.w === o));
      const w = pick(fresh.length ? fresh : pool);
      // a free lane, so two asteroids never overlap
      const lanes = Math.max(2, Math.floor(W / (size * 1.12)));
      const lw = W / lanes;
      const free = [];
      for (let k = 0; k < lanes; k++) {
        const x = lw * (k + 0.5);
        if (!onScreen.some((a) => Math.abs(a.x - x) < size * 1.05 && a.y < size * 1.4)) free.push(x);
      }
      if (!free.length) return;
      wrongRun = ok ? 0 : wrongRun + 1;
      const s = size * (boss ? 0.78 : 0.92 + Math.random() * 0.16);
      asts.push({ w, ok, x: pick(free) + (Math.random() - 0.5) * Math.max(0, lw - s) * 0.6, y: -s * 0.6, s, rock: pick(rocks),
        rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.6, v: Hh / (8.5 - Math.random() * 1.5) * lv.speed, dead: false });
    }

    function spawnPower() {
      const type = power.shield > 0 ? 'triple' : power.triple > 0 ? 'shield' : pick(['triple', 'shield']);
      const r = Math.max(26, size * 0.2);
      powers.push({ type, r, x: r + Math.random() * (W - r * 2), y: -r, v: Hh / 7 * lv.speed, t: 0 });
    }
    function takePower(p) {
      p.dead = true;
      power[p.type] = POWER_TIME;
      boom(p.x, p.y, p.type === 'triple' ? ['#ffb23c', '#ffe36a', '#fff'] : ['#5fd8ff', '#b6f1ff', '#fff'], 22, 0.7, true);
      floatText(p.type === 'triple' ? 'ضربة ثلاثية!' : 'درع حماية!', p.x, p.y, p.type === 'triple' ? '#ffcf4a' : '#8fe8ff');
      tone([660, 880, 1175], 0.14, 'sine', 0.07, 0.12);
    }

    function boom(x, y, cols, n = 26, pw = 1, quiet = false) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.3, sp = (60 + Math.random() * 260) * pw;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, r: 2 + Math.random() * 5 * pw, c: pick(cols) });
      }
      if (!quiet) tone([150, 95, 60], 0.22, 'sawtooth', 0.045, 0.07);
    }
    function floatText(t, x, y, c, big = 1) { texts.push({ t, x, y, c, big, life: 1 }); }

    function fire() {
      if (busy || cool > 0) return;
      cool = 0.13;
      const y = S.y - shipH * 0.5;
      shots.push({ x: S.x, y, vx: 0 });
      if (power.triple > 0) { const v = Hh * 0.32; shots.push({ x: S.x - shipH * 0.25, y: y + 12, vx: -v }, { x: S.x + shipH * 0.25, y: y + 12, vx: v }); }
      sound('laser', 0.22);
    }

    function addScore(pts, x, y) {
      score += pts;
      floatText('+' + pts, x, y + size * 0.3, '#ffe36a', 0.8);
    }
    function breakCombo() {
      if (combo > 1) floatText('ضاع المضاعف', S.x, S.y - shipH, '#ff9a8c', 0.7);
      combo = 1;
    }
    function oops(a, txt) {   // a wrong word: by a shot or by crashing into it
      track(li, false);
      mistakes++; roundMistakes++;
      breakCombo();
      boom(a.x, a.y, ['#ff5a4a', '#ff9a3c', '#8d7863'], 26, 0.9);
      floatText(txt, a.x, a.y, '#ffb4a8');
      S.shake = 0.45;
      play('wrong');
      say(a.w.word);
    }

    async function hit(a) {
      if (a.boss) return hitBoss(a);
      a.dead = true;
      if (!a.ok) return oops(a, a.w.word);
      track(li, true);
      hits++;
      boom(a.x, a.y, ['#2ee87a', '#ffd84a', '#ffffff', '#7af7ff'], 34, 1.1);
      addScore(100 * combo, a.x, a.y);
      if (combo < 5) { combo++; comboPulse = 1; }
      tone([523 + combo * 60, 784 + combo * 60], 0.12, 'triangle', 0.06, 0.09);
      say(a.w.word);
      countEl.textContent = `${hits} / ${DIFF.goal}`;
      if (hits < DIFF.goal) return;
      // stage cleared
      busy = true;
      asts.forEach((b) => { if (!b.dead) { b.dead = true; boom(b.x, b.y, ['#b9a38c', '#8d7863'], 10, 0.6, true); } });
      floatText('أحسنت!', W / 2, Hh * 0.45, '#2ee87a', 1.5);
      play('correct');
      dots.set(round, roundMistakes ? 'bad' : 'ok');
      await wait(2000);
      if (!alive) return;
      round++;
      newRound();
    }

    async function hitBoss(b) {
      if (b.dead) return;
      // it can only be hurt once it has come all the way in
      if (!b.in) { b.flash = 0.08; return; }
      b.hp--; b.flash = 0.18;
      boom(b.x + (Math.random() - 0.5) * b.s * 0.3, b.y + b.s * 0.3, ['#c9b29a', '#8d7863', '#ffd84a'], 8, 0.6, b.hp % 3 !== 0);
      score += 10 * combo;
      if (b.hp > 0) return;
      b.dead = true; busy = true;
      track(li, true);
      asts.forEach((o) => { if (!o.dead) { o.dead = true; boom(o.x, o.y, ['#b9a38c', '#8d7863'], 10, 0.6, true); } });
      for (let k = 0; k < 5; k++) {
        setTimeout(() => boom(b.x + (Math.random() - 0.5) * b.s * 0.6, b.y + (Math.random() - 0.5) * b.s * 0.6, ['#2ee87a', '#ffd84a', '#ffffff', '#ff9a3c', '#7af7ff'], 40, 1.4), k * 160);
      }
      floatText('انتصرت!', b.x, b.y, '#2ee87a', 1.5);
      addScore(300 * combo, b.x, b.y);
      play('correct');
      dots.set(round, roundMistakes ? 'bad' : 'ok');
      await wait(600); say(target.word);
      await wait(1900);
      if (!alive) return;
      boss = null;
      finish(li, 'space', mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1,
        `هزمت الكويكب العملاق! النقاط: ${score}` + (mistakes ? ` — الأخطاء: ${mistakes}` : ' بدون أي خطأ!'));
    }

    function crash(a) {   // an asteroid flew into the ship
      if (power.shield > 0) {
        a.dead = true;
        boom(a.x, a.y, ['#5fd8ff', '#b6f1ff', '#b9a38c'], 18, 0.7);
        return;
      }
      if (S.safe > 0) return;
      a.dead = true;
      S.safe = 1.3;
      if (a.ok) {
        breakCombo();
        boom(a.x, a.y, ['#b9a38c', '#8d7863'], 18, 0.8);
        floatText('اضربه، لا تصطدم به!', a.x, a.y, '#ffcf4a', 0.8);
        S.shake = 0.45;
      } else oops(a, 'اصطدام!');
    }

    function update(dt) {
      if (hintT > 0) hintT -= dt;
      cool = Math.max(0, cool - dt);
      S.shake = Math.max(0, S.shake - dt);
      S.safe = Math.max(0, S.safe - dt);
      comboPulse = Math.max(0, comboPulse - dt * 1.5);
      power.triple = Math.max(0, power.triple - dt);
      power.shield = Math.max(0, power.shield - dt);
      // ship: keyboard, or glide toward the finger / mouse
      const sp = W * 0.75;
      let kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (kx || ky) { S.tx = null; S.x += kx * sp * dt; S.y += ky * sp * 0.7 * dt; }
      else if (S.tx != null) {
        const k = Math.min(1, dt * 12);
        S.x += (S.tx - S.x) * k; S.y += (S.ty - S.y) * k;
      }
      S.x = Math.min(Math.max(S.x, shipH * 0.5), W - shipH * 0.5);
      S.y = Math.min(Math.max(S.y, Hh * 0.6), Hh - shipH * 0.55);
      if (firing || keys.fire) fire();
      // asteroids and power-ups
      if (!busy) {
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = (boss ? 1.6 : 1.1 + Math.random() * 0.7) / lv.speed; }
        powerT -= dt; if (powerT <= 0) { spawnPower(); powerT = 11 + Math.random() * 6; }
      }
      for (const a of asts) {
        if (a.boss) {
          // drops in, then swings from side to side above the ship
          a.t += dt;
          const y0 = a.s * 0.62;
          if (!a.in) { a.y = Math.min(y0, a.y + Hh * 0.35 * dt); a.in = a.y >= y0; a.t = 0; }
          else a.y = y0 + Math.sin(a.t * 1.3) * Hh * 0.03;
          a.x = W / 2 + Math.sin(a.t * 0.55 * lv.speed) * Math.max(0, W / 2 - a.s * 0.55);
          a.rot += a.vr * dt; a.flash = Math.max(0, a.flash - dt);
          continue;
        }
        a.y += a.v * dt; a.rot += a.vr * dt;
        if (!a.dead && !busy && Math.hypot(a.x - S.x, a.y - S.y) < a.s * 0.36 + shipH * 0.3) crash(a);
      }
      asts = asts.filter((a) => !a.dead && a.y < Hh + a.s);
      for (const p of powers) {
        p.y += p.v * dt; p.t += dt;
        if (!p.dead && Math.hypot(p.x - S.x, p.y - S.y) < p.r + shipH * 0.35) takePower(p);
      }
      powers = powers.filter((p) => !p.dead && p.y < Hh + p.r);
      // shots
      for (const s of shots) {
        s.y -= Hh * 1.5 * dt; s.x += s.vx * dt;
        for (const p of powers) if (!p.dead && !s.done && Math.hypot(s.x - p.x, s.y - p.y) < p.r * 1.1) { s.done = true; takePower(p); }
        for (const a of asts) {
          if (!a.dead && !s.done && Math.hypot(s.x - a.x, s.y - a.y) < a.s * 0.44) { s.done = true; hit(a); }
        }
      }
      shots = shots.filter((s) => !s.done && s.y > -30 && s.x > -20 && s.x < W + 20);
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt * 1.4; }
      parts = parts.filter((p) => p.life > 0);
      for (const t of texts) { t.y -= 40 * dt; t.life -= dt * 0.8; }
      texts = texts.filter((t) => t.life > 0);
      for (const s of stars) { s.y += (14 + s.z * 60) * dt; if (s.y > Hh) { s.y = 0; s.x = Math.random() * W; } }
    }

    function drawRock(a) {
      g.save(); g.translate(a.x, a.y);
      g.save(); g.rotate(a.rot); g.drawImage(a.rock, -a.s / 2, -a.s / 2, a.s, a.s); g.restore();
      if (a.flash) { g.globalAlpha = a.flash / 0.18 * 0.6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, a.s * 0.42, 0, 7); g.fill(); g.globalAlpha = 1; }
      const r = a.s * (a.boss ? 0.22 : 0.25);
      g.beginPath(); g.arc(0, 0, r + 5, 0, 7); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0;
      g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
      const im = spImg(a.w.image);
      if (im.complete && im.naturalWidth) {
        const kk = Math.max((r * 2) / im.naturalWidth, (r * 2) / im.naturalHeight);
        g.drawImage(im, -im.naturalWidth * kk / 2, -im.naturalHeight * kk / 2, im.naturalWidth * kk, im.naturalHeight * kk);
      }
      g.restore();
      // the written word under the picture, so the child can look for the letter in it
      const fs = Math.round(Math.max(14, a.s * (a.boss ? 0.1 : 0.13)));
      g.font = `700 ${fs}px ${FONT}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(a.w.word).width + fs * 0.9, ty = r + fs * 0.85;
      g.fillStyle = 'rgba(255,255,255,.94)'; roundRect(-tw / 2, ty - fs * 0.7, tw, fs * 1.4, fs * 0.7);
      g.fillStyle = '#2b2350'; g.fillText(a.w.word, 0, ty + 1);
      if (a.boss) {   // health bar under the giant
        const bw = a.s * 0.6, bh = Math.max(10, a.s * 0.05), by = a.s * 0.47;
        g.fillStyle = 'rgba(0,0,0,.55)'; roundRect(-bw / 2 - 3, by - 3, bw + 6, bh + 6, bh);
        g.fillStyle = a.hp / a.max > 0.34 ? '#2ee87a' : '#ff6a4a'; roundRect(-bw / 2, by, bw * a.hp / a.max, bh, bh / 2);
      }
      g.restore();
    }
    function roundRect(x, y, w, h, r) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, Math.max(0, w), h, r); else g.rect(x, y, Math.max(0, w), h);
      g.fill();
    }
    function drawPower(p, now) {
      const pulse = 1 + Math.sin(p.t * 6) * 0.07, r = p.r * pulse;
      const col = p.type === 'triple' ? ['#fff3b0', '#ffb23c', '#e0660f'] : ['#e6fbff', '#5fd8ff', '#1f7fd6'];
      g.save(); g.translate(p.x, p.y);
      g.shadowColor = col[1]; g.shadowBlur = 22;
      const rg = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      rg.addColorStop(0, col[0]); rg.addColorStop(0.55, col[1]); rg.addColorStop(1, col[2]);
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
      if (p.type === 'triple') {   // three little shots fanning out
        g.lineWidth = Math.max(3, r * 0.14);
        [[-0.42, -0.5], [0, -0.62], [0.42, -0.5]].forEach(([dx, dy]) => { g.beginPath(); g.moveTo(dx * r * 0.45, r * 0.45); g.lineTo(dx * r, dy * r * 0.9); g.stroke(); });
      } else {   // a shield
        g.lineWidth = Math.max(3, r * 0.12);
        g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.45, -r * 0.35); g.lineTo(r * 0.38, r * 0.15);
        g.quadraticCurveTo(r * 0.2, r * 0.45, 0, r * 0.58); g.quadraticCurveTo(-r * 0.2, r * 0.45, -r * 0.38, r * 0.15);
        g.lineTo(-r * 0.45, -r * 0.35); g.closePath(); g.stroke();
      }
      g.restore();
    }

    function draw(now) {
      const bg = g.createLinearGradient(0, 0, 0, Hh);
      bg.addColorStop(0, '#0b0b2a'); bg.addColorStop(0.6, '#1a1350'); bg.addColorStop(1, '#2b1a5e');
      g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
      for (const s of stars) {
        g.globalAlpha = 0.35 + s.z * 0.65; g.fillStyle = '#fff';
        g.beginPath(); g.arc(s.x, s.y, 0.6 + s.z * 1.6, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      // the giant first, the small asteroids in front of it
      for (const a of asts) if (a.boss) drawRock(a);
      for (const a of asts) if (!a.boss) drawRock(a);
      for (const p of powers) drawPower(p, now);
      // laser shots
      for (const s of shots) {
        g.save(); g.shadowColor = power.triple > 0 ? '#ffb23c' : '#5ff'; g.shadowBlur = 12;
        g.translate(s.x, s.y); g.rotate(Math.atan2(s.vx, Hh * 1.5));
        g.fillStyle = power.triple > 0 ? '#ffd27a' : '#7ff'; g.fillRect(-4, -14, 8, 28);
        g.fillStyle = '#fff'; g.fillRect(-1.5, -12, 3, 24);
        g.restore();
      }
      // ship
      if (ship.complete && ship.naturalWidth) {
        const h = shipH, w = h * ship.naturalWidth / ship.naturalHeight;
        const jx = S.shake ? Math.sin(now / 25) * 7 * (S.shake / 0.45) : 0;
        g.save();
        if (S.shake || S.safe) g.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(now / 60));
        g.drawImage(ship, S.x - w / 2 + jx, S.y - h / 2, w, h);
        g.restore();
        if (power.shield > 0) {
          const blink = power.shield < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(now / 90)) : 1;
          g.save(); g.globalAlpha = blink;
          const R = h * 0.68;
          const rg = g.createRadialGradient(S.x, S.y, R * 0.6, S.x, S.y, R);
          rg.addColorStop(0, 'rgba(95,216,255,0)'); rg.addColorStop(0.85, 'rgba(95,216,255,.35)'); rg.addColorStop(1, 'rgba(180,240,255,.8)');
          g.fillStyle = rg; g.beginPath(); g.arc(S.x, S.y, R, 0, 7); g.fill();
          g.restore();
        }
      }
      for (const p of parts) {
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const t of texts) {
        g.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5));
        g.font = `900 ${Math.round(size * 0.26 * t.big)}px ${FONT}`;
        const hw = g.measureText(t.t).width / 2 + 8;
        t.x = Math.min(Math.max(t.x, hw), W - hw);
        g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(t.t, t.x, t.y);
        g.fillStyle = t.c; g.fillText(t.t, t.x, t.y);
      }
      g.globalAlpha = 1;
      drawHud(now);
      if (hintT > 0) {
        g.globalAlpha = Math.min(1, hintT);
        g.textAlign = 'center';
        // on a touch screen (phone, tablet, smart board) the hint speaks of the finger; it always fits the width
        const hint = matchMedia('(pointer: coarse)').matches ? 'المس الشاشة وحرّك إصبعك لتحرّك السفينة وتطلق' : 'حرّك السفينة بالأسهم أو بالماوس، وأطلق بزر المسافة أو بالضغط';
        let hfs = Math.round(Math.max(15, Hh * 0.035));
        g.font = `700 ${hfs}px ${FONT}`;
        const hwid = g.measureText(hint).width;
        if (hwid > W - 24) { hfs = Math.max(10, Math.floor(hfs * (W - 24) / hwid)); g.font = `700 ${hfs}px ${FONT}`; }
        g.fillStyle = 'rgba(255,255,255,.85)';
        g.fillText(hint, W / 2, Math.round(Hh * 0.6));   // under the stage title, clear of the instructions box
        g.globalAlpha = 1;
      }
    }

    function drawHud(now) {
      const fs = Math.round(Math.max(18, Math.min(30, Hh * 0.05)));
      const TOP = 74;   // under the instructions and the buttons
      // score and multiplier (top right)
      g.font = `900 ${fs}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle';
      const txt = 'النقاط: ' + score;
      const tw = g.measureText(txt).width;
      g.fillStyle = 'rgba(0,0,0,.4)'; roundRect(W - tw - 32, TOP, tw + 20, fs + 16, 12);
      g.fillStyle = '#fff'; g.fillText(txt, W - 22, TOP + (fs + 16) / 2);
      if (combo > 1) {
        const sc = 1 + comboPulse * 0.5;
        g.save(); g.translate(W - 50, TOP + fs + 16 + fs * 0.95); g.scale(sc, sc);
        g.shadowColor = '#ff9a3c'; g.shadowBlur = 14 + 6 * Math.sin(now / 150);
        g.fillStyle = '#ffcf4a'; g.textAlign = 'center';
        g.font = `900 ${Math.round(fs * 1.25)}px ${FONT}`;
        g.fillText('×' + combo, 0, 0);
        g.restore();
      }
      // active power-ups (top left) with the time left
      let x = 16;
      for (const type of ['triple', 'shield']) {
        if (power[type] <= 0) continue;
        const r = fs * 0.8;
        drawPower({ type, r, x: x + r, y: TOP + 2 + r, t: 0 }, now);
        g.fillStyle = 'rgba(0,0,0,.45)'; roundRect(x, TOP + 2 + r * 2 + 6, r * 2, 6, 3);
        g.fillStyle = type === 'triple' ? '#ffb23c' : '#5fd8ff'; roundRect(x, TOP + 2 + r * 2 + 6, r * 2 * power[type] / POWER_TIME, 6, 3);
        x += r * 2 + 12;
      }
    }

    function tick(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!$('#modal:not([hidden])')) update(dt);
      draw(now);
      raf = requestAnimationFrame(tick);
    }

    const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'fire', Enter: 'fire' };
    const onKey = (e) => {
      const k = KEYMAP[e.code];
      if (!k || $('#modal:not([hidden])')) return;
      if (k === 'fire' && e.target && e.target.closest && e.target.closest('button') && e.code === 'Enter') return;
      e.preventDefault();
      keys[k] = e.type === 'keydown';
    };
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    const aim = (e) => {
      const b = canvas.getBoundingClientRect();
      S.tx = e.clientX - b.left; S.ty = Math.max(Hh * 0.6, e.clientY - b.top + shipH * 0.25);
    };
    let pid = null;
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } aim(e); S.x = Math.min(Math.max(S.tx, shipH * 0.5), W - shipH * 0.5); firing = true; fire(); });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerId === pid || e.pointerType === 'mouse') aim(e); });
    const up = (e) => { if (e.pointerId === pid) { pid = null; firing = false; } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    sayBtn.addEventListener('click', (e) => { pop(); say(instruction()); e.currentTarget.blur(); });
    const ro = new ResizeObserver(() => layout());

    Promise.all([ship, ...rocks].map(imgReady)).then(() => {
      if (!alive) return;
      layout(); ro.observe(wrap);
      newRound();
      raf = requestAnimationFrame(tick);
    });
    cleanup = () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); };
  }

  /* ---------------- adventure: the race car ----------------
     The road picture is seen from behind the car; its near part is redrawn row by row from a flat,
     repeating strip (race/road_tex.webp) so the road keeps running under the car. */
  const RC = { H0: 274.2, CX: 635, P: 0.003494, ZS: 1 / (718 - 274.2), XM: 4.6, TW: 2048, TH: 384 };
  function gameRace(li) {
    const L = LETTERS[li];
    setTop('سباق الحروف — ' + L.name, '#/letter/' + li);
    const SAME = L.letter === 'أ' ? 'اأإآ' : L.letter === 'ت' ? 'تة' : L.letter;
    // where the letter sits in a word (a word like بَاب has it both first and last)
    const spots = (word) => {
      const ch = [...word.replace(/[\u064B-\u0652\u0670\u0640]/g, '')];
      const out = new Set();
      ch.forEach((c, i) => { if (SAME.includes(c)) out.add(i === 0 ? 'start' : i === ch.length - 1 ? 'end' : 'middle'); });
      return out;
    };
    const seen = new Set();
    const pool = (L.words || []).concat(wordsOf(L)).filter((w) => w.image && spots(w.word).size && !seen.has(w.word) && seen.add(w.word));
    const STAGE_TXT = { start: `التي تبدأ بحرف ${L.name}`, middle: `التي فيها حرف ${L.name} في الوسط`, end: `التي تنتهي بحرف ${L.name}` };
    const STAGE_NAME = { start: 'الحرف في أول الكلمة', middle: 'الحرف في وسط الكلمة', end: 'الحرف في آخر الكلمة' };
    const STAGE_NO = ['الأولى', 'الثانية', 'الثالثة'];
    // a stage needs one right picture and two wrong ones, all from this letter's own pictures
    const stages = ['start', 'middle', 'end'].filter((loc) => pool.some((w) => spots(w.word).has(loc)) && pool.filter((w) => !spots(w.word).has(loc)).length >= 2);
    let si = 0, stage = stages[0], sgot = 0;
    const wordEl = el('span', { class: 'mz-word sp-goal' });
    const countEl = el('b', { class: 'sp-count' });
    const sayBtn = el('button', { class: 'mz-say', 'aria-label': 'اسمع المطلوب', html: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>' });
    const prompt = el('div', { class: 'prompt mz-prompt' }, el('span', {}, 'مُرّ من تحت صورة الكلمة'), wordEl, countEl, sayBtn);
    const canvas = el('canvas', { class: 'sp-canvas rc-canvas' });
    const startBtn = el('button', { class: 'btn orange rc-start' }, 'ابدأ السباق ▶');
    const wrap = el('section', { class: 'sp-wrap rc-wrap' }, canvas, startBtn);
    view.append(el('div', { class: 'mz-head' }, prompt), wrap);
    if (!stages.length) return emptyGame(wrap);

    const lv = level();
    const D = { easy: { goal: 4, v0: 2.0, vmax: 3.4 }, normal: { goal: 5, v0: 2.3, vmax: 4 }, hard: { goal: 6, v0: 2.7, vmax: 4.8 } }[lvlId()]
      || { goal: 5, v0: 2.3, vmax: 4 };
    const instruction = () => `مُرّ من تحت صورة الكلمة ${STAGE_TXT[stage]}`;
    function updatePrompt() {
      wordEl.textContent = STAGE_TXT[stage];
      countEl.textContent = `المرحلة ${si + 1} من ${stages.length} — ${sgot} / ${D.goal}`;
    }
    const g = canvas.getContext('2d');
    const IM = { road: spImg('race/road.webp'), tex: spImg('race/road_tex.webp'), car: spImg('race/car.webp'), carL: spImg('race/car_l.webp'), carR: spImg('race/car_r.webp') };
    pool.forEach((w) => spImg(w.image));
    const FONT = 'Calibri, Cairo, Tahoma, sans-serif';
    const LANES = [-1.8, 0, 1.8];
    const ZC = 1 / (528 - RC.H0);          // where the car's wheels touch the road
    const ZSP = 1 / (306 - RC.H0);         // where new things appear
    let W = 960, Hc = 540, dpr = 1, k = 0.75;
    let state = 'ready', alive = true, raf = 0, last = 0, t = 0;
    let off = 0, speed = 0, dist = 0, gap = 0, hearts = 3, score = 0, combo = 1, comboPulse = 0, got = 0, shake = 0, flash = 0;
    let objs = [], parts = [], texts = [], lane = 1, carX = 0, carV = 0, hurt = 0, lastRow = [];
    updatePrompt();

    function layout() {
      // the whole window; a screen that is nearly 16:9 is filled edge to edge
      const aw = wrap.clientWidth, ah = wrap.clientHeight, near = Math.abs(aw / ah / (16 / 9) - 1) <= 0.12;
      W = Math.max(300, near ? aw : Math.min(aw, ah * 16 / 9));
      Hc = W * 9 / 16;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hc * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = (near ? ah : Hc) + 'px';
      k = W / 1280;
    }
    const sx = (X, Z) => RC.CX + X / Z;     // screen spot of a point on the road (1280x720 space)
    const sy = (Z) => RC.H0 + 1 / Z;

    /* ---- what comes down the road ---- */
    function spawnRow() {
      // three signs on one row: only one has the letter where this stage asks for it
      const right = pool.filter((w) => spots(w.word).has(stage));
      const wrong = pool.filter((w) => !spots(w.word).has(stage));
      const ok = pick(right.filter((w) => !lastRow.includes(w))) || pick(right);
      const no = shuffle(wrong.filter((w) => !lastRow.includes(w))).concat(shuffle(wrong)).filter((w, i, a) => a.indexOf(w) === i).slice(0, 2);
      const row = shuffle([{ kind: 'good', w: ok }, { kind: 'bad', w: no[0] }, { kind: 'bad', w: no[1] }]);
      row.forEach((o, i) => objs.push({ kind: o.kind, w: o.w, X: LANES[i], Z: ZSP, spin: 0, dead: false }));
      lastRow = row.map((o) => o.w);
      // now and then a star between the rows
      if (Math.random() < 0.6) objs.push({ kind: 'star', X: pick(LANES), Z: ZSP + RC.P * 3.6, spin: Math.random() * 6, dead: false });
    }
    async function nextStage() {
      si++;
      if (si >= stages.length) return win();
      stage = stages[si]; sgot = 0;
      objs = objs.filter((o) => o.kind === 'star');
      gap = RC.P * 3.5;
      updatePrompt();
      floatText(`المرحلة ${STAGE_NO[si]}: ${STAGE_NAME[stage]}`, 640, 240, '#7af7ff', 1.3);
      tone([523, 659, 784, 1046], 0.12, 'triangle', 0.1, 0.1);
      say(instruction());
    }

    function boom(x, y, cols, n = 24, pw = 1) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.3, sp = (80 + Math.random() * 300) * pw;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1, r: 3 + Math.random() * 6 * pw, c: pick(cols), g: 380 });
      }
    }
    const floatText = (tx, x, y, c, big = 1) => texts.push({ t: tx, x, y, c, big, life: 1 });

    function collect(o) {
      const x = sx(o.X, ZC), y = sy(ZC) - 120;
      if (o.kind === 'star') {
        score += 10; tone([1320, 1760], 0.07, 'triangle', 0.05, 0.07);
        boom(x, y + 40, ['#ffe36a', '#ffcf4a', '#fff'], 10, 0.5);
        return;
      }
      if (o.kind === 'good') {
        got++; sgot++; track(li, true);
        score += 100 * combo;
        floatText('+' + 100 * combo, x, y - 30, '#ffe36a');
        if (combo < 5) { combo++; comboPulse = 1; }
        tone([523 + combo * 70, 784 + combo * 70, 1046 + combo * 70], 0.09, 'triangle', 0.06, 0.1);
        boom(x, y, ['#2ee87a', '#ffd84a', '#ffffff', '#7af7ff'], 30, 0.9);
        updatePrompt();
        if (sgot >= D.goal) nextStage();
        return;
      }
      // a picture without the letter
      hearts--; track(li, false);
      if (combo > 1) floatText('ضاع المضاعف', x, y - 70, '#ff9a8c', 0.7);
      combo = 1; shake = 0.5; flash = 0.35; hurt = 1;
      boom(x, y, ['#ff5a4a', '#ff9a3c', '#8d7863', '#333'], 30, 1);
      floatText('المطلوب: ' + STAGE_NAME[stage], x, y - 30, '#ffb4a8', 0.8);
      tone([140, 90], 0.18, 'sawtooth', 0.06, 0.12);
      play('wrong');
      if (hearts <= 0) explode();
    }

    async function explode() {
      state = 'over';
      const x = sx(carX, ZC), y = sy(ZC) - 90;
      for (let i = 0; i < 6; i++) setTimeout(() => { if (alive) { boom(x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 80, ['#ff5a1f', '#ffb21f', '#ffe36a', '#444', '#222'], 46, 1.5); shake = 0.6; } }, i * 140);
      tone([120, 80, 60, 45], 0.25, 'sawtooth', 0.12, 0.16);
      floatText('انفجرت السيارة!', 640, 300, '#ffcf4a', 1.8);
      await wait(2600);
      if (!alive) return;
      finish(li, 'race', 1, `انفجرت السيارة! وصلت إلى المرحلة ${si + 1} من ${stages.length} — النقاط: ${score}`);
    }
    async function win() {
      state = 'won';
      floatText('وصلت! أحسنت!', 640, 300, '#2ee87a', 1.8);
      play('correct');
      await wait(2400);
      if (!alive) return;
      finish(li, 'race', hearts, `أنهيت المراحل كلها! النقاط: ${score} — المسافة: ${Math.round(dist)} متر` + (hearts === 3 ? ' بدون أي اصطدام!' : ''));
    }

    /* ---- each frame ---- */
    function update(dt) {
      t += dt;
      comboPulse = Math.max(0, comboPulse - dt * 2.5);
      shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt); hurt = Math.max(0, hurt - dt * 1.5);
      const running = state === 'run';
      const want = running ? RC.P * Math.min(D.vmax, D.v0 + t * 0.025) * lv.speed : state === 'won' ? speed * 0.98 : state === 'over' ? 0 : 0;
      speed += (want - speed) * Math.min(1, dt * (state === 'over' ? 4 : 1.5));
      off = (off + speed * dt) % RC.P;
      dist += speed / RC.P * 4 * dt;
      // the car slides to its lane
      const tx = LANES[lane];
      const before = carX;
      carX += (tx - carX) * Math.min(1, dt * 11);
      carV = (carX - before) / Math.max(dt, 1e-3);
      if (running) {
        gap -= speed * dt;
        if (gap <= 0) { spawnRow(); gap = RC.P * (7 + Math.random() * 1); }
      }
      for (const o of objs) {
        const z0 = o.Z;
        o.Z -= speed * dt; o.spin += dt * 4;
        if (!o.dead && running && z0 > ZC && o.Z <= ZC && Math.abs(o.X - carX) < 0.9) { o.dead = true; collect(o); }
      }
      objs = objs.filter((o) => !o.dead && o.Z > 1 / (760 - RC.H0));
      // smoke from a hurt car
      if (state !== 'ready' && hearts < 3 && hearts > 0 && Math.random() < dt * (hearts === 1 ? 26 : 12)) {
        const x = sx(carX, ZC) + (Math.random() < 0.5 ? -1 : 1) * 70, y = sy(ZC) - 50;
        parts.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 40, life: 1, r: 10 + Math.random() * 10, c: hearts === 1 ? '#3a3a3a' : '#9a9a9a', g: -20, smoke: true });
      }
      if (state === 'over' && Math.random() < dt * 30) {
        const x = sx(carX, ZC) + (Math.random() - 0.5) * 200, y = sy(ZC) - 60 - Math.random() * 60;
        parts.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: -80 - Math.random() * 60, life: 1, r: 16 + Math.random() * 16, c: pick(['#ff7a1f', '#ffb21f', '#333']), g: -30, smoke: true });
      }
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt * (p.smoke ? 0.9 : 1.6); if (p.smoke) p.r += dt * 24; }
      parts = parts.filter((p) => p.life > 0);
      for (const tt of texts) { tt.y -= 40 * dt; tt.life -= dt * 0.7; }
      texts = texts.filter((tt) => tt.life > 0);
    }

    function drawRoad() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const sc = canvas.width / 1280;
      g.drawImage(IM.road, 0, 0, canvas.width, canvas.height);
      const y0 = Math.floor(306 * sc), y1 = canvas.height;
      const tex = IM.tex;
      for (let yd = y0; yd < y1; yd++) {
        const y = (yd + 0.5) / sc;
        const Z = 1 / (y - RC.H0);
        let ph = ((Z - RC.ZS + off) % RC.P + RC.P) % RC.P;
        const r = Math.min(RC.TH - 1, Math.floor(ph / RC.P * RC.TH));
        const half = RC.XM / Z;
        g.globalAlpha = Math.min(1, (y - 306) / 34);
        g.drawImage(tex, 0, r, RC.TW, 1, (RC.CX - half) * sc, yd, half * 2 * sc, 1.6);
      }
      g.globalAlpha = 1;
    }
    function rr(x, y, w, h, r) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
    }
    function drawObj(o) {
      if (o.Z > ZSP) return;
      const s = 1 / o.Z, x = sx(o.X, o.Z), y = sy(o.Z);
      const a = Math.min(1, (ZSP - o.Z) / (ZSP * 0.25));
      g.globalAlpha = a;
      // shadow on the road
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.beginPath(); g.ellipse(x, y, s * 0.5, s * 0.1, 0, 0, 7); g.fill();
      if (o.kind === 'star') {
        const r = s * 0.22, cy = y - s * 0.45 + Math.sin(o.spin) * s * 0.04;
        g.save(); g.translate(x, cy); g.scale(Math.cos(o.spin * 0.8), 1);
        g.fillStyle = '#ffcf2a'; g.strokeStyle = '#d98a00'; g.lineWidth = Math.max(1, s * 0.025);
        g.beginPath();
        for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); }
        g.closePath(); g.fill(); g.stroke();
        g.restore();
        g.globalAlpha = 1;
        return;
      }
      // a big sign on two poles over its lane, held up above the car's roof so the car never hides it
      const cw = s * 1.45, ch = cw * 0.86, lab = s * 0.34, bx = x - cw / 2;
      const yb = RC.H0 - 0.04 * s, by = yb - lab - ch;
      g.fillStyle = '#5d6577';
      for (const px of [bx + cw * 0.12, bx + cw * 0.88 - s * 0.05]) g.fillRect(px, yb - s * 0.02, s * 0.05, y - yb);
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = s * 0.08;
      g.fillStyle = '#fff'; rr(bx, by, cw, ch + lab, s * 0.1); g.fill();
      g.shadowBlur = 0;
      g.lineWidth = Math.max(1.5, s * 0.025); g.strokeStyle = '#2b2350'; g.stroke();
      const im = spImg(o.w.image), pad = s * 0.06;
      if (im.complete && im.naturalWidth) {
        g.save(); rr(bx + pad, by + pad, cw - pad * 2, ch - pad, s * 0.06); g.clip();
        const kk = Math.min((cw - pad * 2) / im.naturalWidth, (ch - pad) / im.naturalHeight);
        const iw = im.naturalWidth * kk, ih = im.naturalHeight * kk;
        g.drawImage(im, x - iw / 2, by + pad + (ch - pad) / 2 - ih / 2, iw, ih);
        g.restore();
      }
      const fs = Math.max(11, s * 0.26);
      g.font = `900 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
      g.fillStyle = '#2b2350'; g.fillText(o.w.word, x, by + ch + lab / 2);
      g.globalAlpha = 1;
    }
    function drawCar() {
      const img = carV < -1.2 ? IM.carL : carV > 1.2 ? IM.carR : IM.car;
      const w0 = 1.3 / ZC;                               // width of the straight car
      const h = w0 * IM.car.naturalHeight / IM.car.naturalWidth;
      const w = h * img.naturalWidth / img.naturalHeight;
      const x = sx(carX, ZC), y = sy(ZC);
      const bob = state === 'run' ? Math.sin(t * 22) * 1.2 : 0;
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.beginPath(); g.ellipse(x, y - 4, w * 0.5, h * 0.07, 0, 0, 7); g.fill();
      if (state === 'over' && t % 0.2 < 0.1) g.globalAlpha = 0.4;
      g.drawImage(img, x - w / 2, y - h + bob, w, h);
      if (hurt > 0) { g.globalAlpha = hurt * 0.5; g.fillStyle = '#ff2a1a'; g.fillRect(x - w / 2, y - h, w, h); }
      g.globalAlpha = 1;
    }
    function drawHud() {
      const fs = 30;
      // hearts
      for (let i = 0; i < 3; i++) {
        const x = 34 + i * 46, y = 36, on = i < hearts;
        g.save(); g.translate(x, y); g.scale(on ? 1 : 0.85, on ? 1 : 0.85);
        g.fillStyle = on ? '#ff3b5c' : 'rgba(255,255,255,.35)'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-26, -6, -12, -26, 0, -12); g.bezierCurveTo(12, -26, 26, -6, 0, 12); g.fill(); g.stroke();
        g.restore();
      }
      g.textBaseline = 'alphabetic'; g.direction = 'rtl';
      g.font = `900 ${fs}px ${FONT}`; g.textAlign = 'right';
      const txt = 'النقاط: ' + score, tw = g.measureText(txt).width;
      g.fillStyle = 'rgba(20,20,40,.55)'; rr(1280 - tw - 44, 12, tw + 30, fs + 18, 16); g.fill();
      g.fillStyle = '#fff'; g.fillText(txt, 1280 - 29, 12 + fs + 4);
      if (combo > 1) {
        const sc = 1 + comboPulse * 0.5;
        g.save(); g.translate(1280 - 58, 12 + fs * 2.6); g.scale(sc, sc);
        g.shadowColor = '#ff9a3c'; g.shadowBlur = 14;
        g.fillStyle = '#ffcf4a'; g.textAlign = 'center'; g.font = `900 ${fs * 1.2}px ${FONT}`;
        g.fillText('×' + combo, 0, 0);
        g.restore();
      }
      // distance and speed
      g.font = `800 ${fs * 0.75}px ${FONT}`; g.textAlign = 'center';
      const dt = `${Math.round(dist)} متر — ${Math.round(speed / RC.P * 14)} كم/س`;
      const dw = g.measureText(dt).width;
      g.fillStyle = 'rgba(20,20,40,.55)'; rr(640 - dw / 2 - 14, 12, dw + 28, fs + 8, 14); g.fill();
      g.fillStyle = '#fff'; g.fillText(dt, 640, 12 + fs * 0.95);
    }
    function draw() {
      drawRoad();
      const sc = canvas.width / 1280;
      const shx = shake > 0 ? (Math.random() - 0.5) * 18 * shake : 0, shy = shake > 0 ? (Math.random() - 0.5) * 12 * shake : 0;
      g.setTransform(sc, 0, 0, sc, shx * sc, shy * sc);
      const far = objs.filter((o) => o.Z >= ZC).sort((a, b) => b.Z - a.Z);
      const near = objs.filter((o) => o.Z < ZC).sort((a, b) => b.Z - a.Z);
      far.forEach(drawObj);
      if (state !== 'over' || t % 0.25 < 0.18) drawCar();
      near.forEach(drawObj);
      for (const p of parts) {
        g.globalAlpha = Math.max(0, p.life) * (p.smoke ? 0.55 : 1);
        g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      if (flash > 0) { g.fillStyle = `rgba(255,40,30,${flash * 0.6})`; g.fillRect(0, 0, 1280, 720); }
      g.setTransform(sc, 0, 0, sc, 0, 0);
      for (const tt of texts) {
        g.globalAlpha = Math.min(1, tt.life * 1.5);
        g.font = `900 ${Math.round(38 * tt.big)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
        g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.6)';
        const x = Math.min(1240, Math.max(40 + 0, tt.x));
        g.strokeText(tt.t, x, tt.y); g.fillStyle = tt.c; g.fillText(tt.t, x, tt.y);
      }
      g.globalAlpha = 1;
      // the numbers sit under the instructions and the buttons
      const gap = (canvas.parentElement.clientHeight - canvas.clientHeight) / 2;
      g.save(); g.translate(0, Math.max(0, 70 - gap) / k); drawHud(); g.restore();
    }
    function tick(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!$('#modal:not([hidden])')) update(dt);
      draw();
      raf = requestAnimationFrame(tick);
    }

    /* ---- driving ---- */
    const move = (d) => { if (state !== 'run') return; const n = Math.max(0, Math.min(2, lane + d)); if (n !== lane) { lane = n; tone([420], 0.05, 'sine', 0, 0.04); } };
    const onKey = (e) => {
      if ($('#modal:not([hidden])')) return;
      const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
      if (!d) return;
      e.preventDefault(); move(d);
    };
    addEventListener('keydown', onKey);
    let downX = null;
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); downX = e.clientX; });
    canvas.addEventListener('pointerup', (e) => {
      if (downX == null) return;
      const b = canvas.getBoundingClientRect(), dx = e.clientX - downX;
      if (Math.abs(dx) > 30) move(dx < 0 ? -1 : 1);
      else { const cx = b.left + sx(carX, ZC) * (b.width / 1280); move(e.clientX < cx ? -1 : 1); }
      downX = null;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    sayBtn.addEventListener('click', (e) => { pop(); say(instruction()); e.currentTarget.blur(); });
    startBtn.addEventListener('click', async () => {
      pop(); startBtn.remove();
      for (const n of ['3', '2', '1']) {
        floatText(n, 640, 330, '#fff', 3); tone([440], 0.15, 'square', 0, 0.06);
        await wait(800); if (!alive) return;
      }
      floatText('انطلق!', 640, 330, '#ffcf4a', 2.4); tone([880], 0.3, 'square', 0, 0.07);
      state = 'run'; gap = RC.P * 2;
      floatText(`المرحلة ${STAGE_NO[si]}: ${STAGE_NAME[stage]}`, 640, 240, '#7af7ff', 1.3);
    });
    const ro = new ResizeObserver(() => layout());
    Promise.all(Object.values(IM).map(imgReady)).then(() => {
      if (!alive) return;
      layout(); ro.observe(wrap);
      raf = requestAnimationFrame(tick);
      say(instruction());
    });
    cleanup = () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); };
  }

  /* ---------------- adventure: the jigsaw puzzle ----------------
     Three pictures of the letter's words, each cut into 3x3 real jigsaw pieces. */
  function gameJigsaw(li) {
    const L = LETTERS[li];
    setTop('تركيب الصور — ' + L.name, '#/letter/' + li);
    const seen = new Set();
    const pics = shuffle((L.words || []).concat(wordsOf(L)).filter((w) => w.image && !seen.has(w.word) && seen.add(w.word))).slice(0, 3);
    const N = { easy: 4, normal: 5, hard: 6 }[lvlId()] || 5, SIDE = 450, CELL = SIDE / N, PAD = Math.round(CELL * 0.24);
    const hitCtx = document.createElement('canvas').getContext('2d');
    const BX = 480, BY = 45;                      // the board on the stage (960x540)
    const dots = dotsBar(Math.max(1, pics.length));
    const prompt = el('div', { class: 'prompt mz-prompt' }, el('span', {}, 'اسحب كل قطعة إلى مكانها لتكتمل الصورة'));
    const stage = el('div', { class: 'pz-stage' });
    const wrap = el('section', { class: 'pz-wrap' }, stage);
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt, wrap);
    if (!pics.length) return emptyGame(wrap);
    let alive = true, scale = 1, idx = 0, pieces = [], placed = 0, drag = null, z = 10, busy = false;
    const HUES = [[255, 214, 102, 255, 159, 67], [126, 214, 223, 72, 149, 239], [186, 230, 126, 92, 184, 92], [255, 179, 199, 214, 120, 220]];

    function fit() {
      // the whole window, with the stage in the middle of it
      const aw = wrap.clientWidth, ah = wrap.clientHeight;
      scale = Math.min(aw / 960, (ah - 62) / 540);
      stage.style.transform = `translate(${(aw - 960 * scale) / 2}px, ${62 + (ah - 62 - 540 * scale) / 2}px) scale(${scale})`;
    }
    const ro = new ResizeObserver(fit);

    // the full picture: a coloured card with the word's picture and the word under it
    function compose(w, im) {
      const c = document.createElement('canvas'); c.width = c.height = SIDE * 2;
      const g = c.getContext('2d'), S = SIDE * 2, h = HUES[idx % HUES.length];
      const gr = g.createLinearGradient(0, 0, S, S);
      gr.addColorStop(0, `rgb(${h[0]},${h[1]},${h[2]})`); gr.addColorStop(1, `rgb(${h[3]},${h[4]},${h[5]})`);
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      g.globalAlpha = 0.18; g.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 20 + Math.random() * 90, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(S / 2, S * 0.42, S * 0.36, 0, 7); g.fill();
      if (im.naturalWidth) {
        const k = Math.min(S * 0.6 / im.naturalWidth, S * 0.6 / im.naturalHeight);
        g.drawImage(im, S / 2 - im.naturalWidth * k / 2, S * 0.42 - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
      }
      g.font = `900 ${S * 0.11}px Calibri, Cairo, Tahoma, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
      g.lineWidth = S * 0.02; g.strokeStyle = '#fff'; g.strokeText(w.word, S / 2, S * 0.88);
      g.fillStyle = '#2b2350'; g.fillText(w.word, S / 2, S * 0.88);
      return c;
    }
    // one jigsaw edge from a to b; s = 1 a knob out, -1 a hole in, 0 flat
    function edge(g, ax, ay, bx, by, s) {
      const ux = bx - ax, uy = by - ay, nx = uy, ny = -ux;
      const P = (t, hgt) => [ax + ux * t + nx * hgt * s, ay + uy * t + ny * hgt * s];
      if (!s) { g.lineTo(bx, by); return; }
      g.lineTo(...P(0.36, 0));
      g.bezierCurveTo(...P(0.42, 0.02), ...P(0.3, 0.22), ...P(0.5, 0.22));
      g.bezierCurveTo(...P(0.7, 0.22), ...P(0.58, 0.02), ...P(0.64, 0));
      g.lineTo(bx, by);
    }
    function piecePath(e) {
      const g = new Path2D(); g.moveTo(0, 0);
      edge(g, 0, 0, CELL, 0, e.t); edge(g, CELL, 0, CELL, CELL, e.r);
      edge(g, CELL, CELL, 0, CELL, e.b); edge(g, 0, CELL, 0, 0, e.l);
      g.closePath();
      return g;
    }

    async function load() {
      if (!alive) return;
      busy = true;
      stage.replaceChildren();
      pieces = []; placed = 0;
      dots.set(idx, 'now');
      const w = pics[idx], im = spImg(w.image);
      await imgReady(im);
      if (!alive) return;
      const full = compose(w, im);
      // the board with a faint picture to help
      const board = el('div', { class: 'pz-board', style: `left:${BX}px;top:${BY}px;width:${SIDE}px;height:${SIDE}px` });
      const ghost = document.createElement('canvas'); ghost.width = ghost.height = SIDE; ghost.className = 'pz-ghost';
      ghost.getContext('2d').drawImage(full, 0, 0, SIDE, SIDE);
      board.append(ghost);
      stage.append(board);
      // cut the pieces: neighbours share each knob, one has it out, the other in
      const H = Array.from({ length: N - 1 }, () => Array.from({ length: N }, () => (Math.random() < 0.5 ? 1 : -1)));
      const V = Array.from({ length: N }, () => Array.from({ length: N - 1 }, () => (Math.random() < 0.5 ? 1 : -1)));
      const spots = shuffle(Array.from({ length: N * N }, (_, i) => i));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const e = { t: r ? -H[r - 1][c] : 0, b: r < N - 1 ? H[r][c] : 0, l: c ? -V[r][c - 1] : 0, r: c < N - 1 ? V[r][c] : 0 };
        const cv = document.createElement('canvas'), D = 2, size = CELL + PAD * 2;
        cv.width = cv.height = size * D; cv.className = 'pz-piece';
        const g = cv.getContext('2d');
        g.scale(D, D); g.translate(PAD, PAD);
        const path = piecePath(e);
        g.save(); g.clip(path);
        g.drawImage(full, -c * CELL, -r * CELL, SIDE, SIDE);
        g.restore();
        g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(path);
        g.lineWidth = 1; g.strokeStyle = 'rgba(43,35,80,.55)'; g.stroke(path);
        // a loose spot in the tray on the left
        const k = spots[r * N + c], stepX = (455 - CELL - 12) / (N - 1), stepY = (530 - CELL - 12) / (N - 1);
        const tx = 12 + (k % N) * stepX + (Math.random() - 0.5) * stepX * 0.4 - PAD, ty = 12 + Math.floor(k / N) * stepY + (Math.random() - 0.5) * stepY * 0.4 - PAD;
        const p = { cv, path, r, c, x: tx, y: ty, hx: BX + c * CELL - PAD, hy: BY + r * CELL - PAD, done: false, size };
        cv.style.width = cv.style.height = size + 'px';
        place(p); cv.style.zIndex = ++z;
        stage.append(cv); pieces.push(p);
      }
      busy = false;
    }
    function place(p) { p.cv.style.left = p.x + 'px'; p.cv.style.top = p.y + 'px'; }
    const local = (e) => { const b = stage.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; };
    // the piece under the finger: its own picture there, not its empty corner
    function hit(x, y) {
      const order = pieces.filter((p) => !p.done).sort((a, b) => +b.cv.style.zIndex - +a.cv.style.zIndex);
      for (const p of order) {
        const lx = x - p.x, ly = y - p.y;
        if (lx < 0 || ly < 0 || lx >= p.size || ly >= p.size) continue;
        if (hitCtx.isPointInPath(p.path, lx - PAD, ly - PAD)) return p;
      }
      return null;
    }
    stage.addEventListener('pointerdown', (e) => {
      if (busy) return;
      const [x, y] = local(e), p = hit(x, y);
      if (!p) return;
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
      drag = { p, dx: x - p.x, dy: y - p.y, id: e.pointerId };
      p.cv.style.zIndex = ++z; p.cv.classList.add('lift');
      pop();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const [x, y] = local(e), p = drag.p;
      p.x = Math.max(-PAD, Math.min(960 - p.size + PAD, x - drag.dx));
      p.y = Math.max(-PAD, Math.min(540 - p.size + PAD, y - drag.dy));
      place(p);
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = drag.p; drag = null;
      p.cv.classList.remove('lift');
      if (Math.hypot(p.x - p.hx, p.y - p.hy) < Math.max(20, CELL * 0.28)) {
        p.x = p.hx; p.y = p.hy; p.done = true; place(p);
        p.cv.style.zIndex = 2; p.cv.classList.add('snap');
        tone([660, 990], 0.07, 'triangle', 0.05, 0.08);
        if (++placed === N * N) complete();
      }
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);

    async function complete() {
      busy = true;
      const w = pics[idx];
      track(li, true);
      dots.set(idx, 'ok');
      stage.querySelector('.pz-board').classList.add('whole');
      pieces.forEach((p) => p.cv.classList.add('whole'));
      play('correct');
      await wait(500); if (!alive) return;
      say(w.word);
      stage.append(el('div', { class: 'pz-done', style: `left:${BX}px;top:${BY + SIDE + 6}px;width:${SIDE}px` }, 'أحسنت! ' + w.word));
      await wait(2200); if (!alive) return;
      idx++;
      if (idx < pics.length) return load();
      finish(li, 'puzzle', 3, `أكملت ${pics.length === 1 ? 'الصورة' : pics.length + ' صور'} كلها!`);
    }

    cleanup = () => { alive = false; ro.disconnect(); };
    ro.observe(wrap); fit();
    say('اسحب كل قطعة إلى مكانها لتكتمل الصورة');
    load();
  }

  /* ---------------- adventure: the memory game ----------------
     Every picture is there twice. Two cards are turned at a time: the same picture stays open, two different
     pictures turn back on their faces. */
  // one picture for a word: the same word with other harakat, or the same picture, would look like a wrong pair
  function memoryWords(L) {
    const words = new Set(), pics = new Set();
    return wordsOf(L).concat(L.words || []).filter((w) => {
      const k = baseLetters(w.word || '').join('');
      if (!w.image || !k || words.has(k) || pics.has(w.image)) return false;
      words.add(k); pics.add(w.image);
      return true;
    });
  }
  function gameMemory(li) {
    const L = LETTERS[li];
    setTop('لعبة الذاكرة — ' + L.name, '#/letter/' + li);
    const words = shuffle(memoryWords(L)).slice(0, { easy: 4, normal: 6, hard: 8 }[lvlId()] || 6);
    const PAIRS = words.length, N = PAIRS * 2;
    const dots = dotsBar(Math.max(1, PAIRS));
    const ask = 'ابحث عن الصورتين المتشابهتين';
    const prompt = el('div', { class: 'prompt mz-prompt' }, el('span', {}, ask));
    const grid = el('div', { class: 'mm-grid' });
    const wrap = el('section', { class: 'mm-wrap' }, grid);
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), prompt, wrap);
    if (PAIRS < 3) return emptyGame(wrap);
    let alive = true, open = [], found = 0, misses = 0, busy = true;

    const cards = shuffle(words.concat(words)).map((w, i) => {
      const img = el('img', { src: w.image, alt: '', draggable: 'false' });
      evenPic(img, 80, 94);
      const node = el('button', { class: 'mm-card', style: `--i:${i}` },
        el('span', { class: 'mm-in' },
          el('span', { class: 'mm-face mm-back' }, el('i', {}, L.letter)),
          el('span', { class: 'mm-face mm-front' }, el('span', { class: 'mm-pic' }, img), el('b', {}, w.word))));
      const card = { w, node, up: false, done: false };
      node.onclick = () => turn(card);
      label(card, i);
      card.i = i;
      return card;
    });
    grid.append(...cards.map((c) => c.node));
    function label(c, i) { c.node.setAttribute('aria-label', c.up ? c.w.word : `بطاقة ${i + 1} مقلوبة`); }
    function flip(c, up) { c.up = up; c.node.classList.toggle('up', up); label(c, c.i); }

    // the cards are as big as the window allows, in full rows
    const GAP = 14, RATIO = 1.16;   // height / width
    function layout() {
      const W = wrap.clientWidth, H = wrap.clientHeight;
      let best = 0, cols = 4;
      for (let k = 2; k <= N; k++) {
        if (N % k) continue;
        const rows = N / k, w = Math.min((W - GAP * (k - 1)) / k, (H - GAP * (rows - 1)) / rows / RATIO);
        if (w > best) { best = w; cols = k; }
      }
      const w = Math.floor(Math.max(60, Math.min(best, 300)));
      grid.style.gridTemplateColumns = `repeat(${cols}, ${w}px)`;
      grid.style.setProperty('--w', w + 'px'); grid.style.setProperty('--h', Math.floor(w * RATIO) + 'px');
    }
    const ro = new ResizeObserver(layout);
    ro.observe(wrap); layout();

    async function turn(c) {
      if (busy || c.up || c.done || !alive) return;
      pop();
      flip(c, true); open.push(c);
      if (open.length < 2) { say(c.w.word); return; }
      busy = true;
      const [a, b] = open;
      await wait(480); if (!alive) return;   // let the card finish turning
      if (a.w === b.w) {
        [a, b].forEach((x) => { x.done = true; x.node.classList.add('done'); });
        play('correct'); say(a.w.word);
        dots.set(found++, 'ok');
        open = []; busy = false;
        if (found === PAIRS) {
          track(li, true);
          await wait(1300); if (!alive) return;
          // some misses are part of the game: nobody knows where the pictures are at first
          finish(li, 'memory', misses <= PAIRS ? 3 : misses <= PAIRS * 2 ? 2 : 1,
            misses ? `وجدت كل الصور المتشابهة! المحاولات الخاطئة: ${misses}` : 'وجدت كل الصور المتشابهة بدون أي خطأ!');
        }
        return;
      }
      misses++;
      play('wrong');
      [a, b].forEach((x) => x.node.classList.add('miss'));
      await wait(1100); if (!alive) return;   // time to look at both and remember them
      [a, b].forEach((x) => { x.node.classList.remove('miss'); flip(x, false); });
      open = [];
      await wait(300);
      busy = false;
    }

    cleanup = () => { alive = false; ro.disconnect(); };
    say(ask);
    // no card is turned before its picture is there (a broken picture does not hold the game)
    Promise.race([Promise.all(words.map((w) => imgReady(spImg(w.image)))), wait(3000)]).then(() => { busy = false; });
  }

  /* ---------------- adventure: remember the pictures ----------------
     Five pictures are shown one after another, then the child finds them among all the pictures of the letter. */
  const RECALL_N = 5, RECALL_MIN = 8;   // pictures to remember, and the fewest pictures a letter needs for the game
  function gameRecall(li) {
    const L = LETTERS[li];
    setTop('تذكّر الصور — ' + L.name, '#/letter/' + li);
    const all = shuffle(memoryWords(L));
    const shown = all.slice(0, RECALL_N);
    const SHOW = { easy: 3000, normal: 2200, hard: 1500 }[lvlId()] || 2200;   // how long each picture stays
    const dots = dotsBar(RECALL_N);
    const ask = el('span', {}, 'انظر جيدًا إلى الصور الخمس وتذكّرها');
    const wrap = el('section', { class: 'mm-wrap' });
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), el('div', { class: 'prompt mz-prompt' }, ask), wrap);
    if (all.length < RECALL_MIN) return emptyGame(wrap);
    let alive = true, layout = () => {};
    const ro = new ResizeObserver(() => layout());
    ro.observe(wrap);
    cleanup = () => { alive = false; ro.disconnect(); };
    const GAP = 12, RATIO = 1.16;   // height / width of a card
    const size = (node, w) => { node.style.setProperty('--w', Math.floor(w) + 'px'); node.style.setProperty('--h', Math.floor(w * RATIO) + 'px'); };
    const makeCard = (w, i) => {
      const img = el('img', { src: w.image, alt: '', draggable: 'false' });
      evenPic(img, 80, 94);
      return el('button', { class: 'mm-card up', style: `--i:${i}`, 'aria-label': w.word },
        el('span', { class: 'mm-in' }, el('span', { class: 'mm-face mm-front' }, el('span', { class: 'mm-pic' }, img), el('b', {}, w.word))));
    };

    // the child starts the show, so that the first picture is not missed
    const start = el('button', { class: 'btn orange scene-start' }, 'ابدأ ▶');
    wrap.append(start);
    say(ask.textContent);
    start.onclick = async () => {
      start.disabled = true; pop();
      // a broken picture does not hold the game
      await Promise.race([Promise.all(all.map((w) => imgReady(spImg(w.image)))), wait(3000)]);
      for (let i = 0; i < RECALL_N; i++) {
        if (!alive) return;
        const card = makeCard(shown[i], 0);
        card.classList.add('mr-show'); card.disabled = true;
        layout = () => size(card, Math.min(420, wrap.clientWidth * .8, wrap.clientHeight * .94 / RATIO));
        layout();
        wrap.replaceChildren(card);
        dots.set(i, 'now'); pop(); say(shown[i].word);
        await wait(SHOW); if (!alive) return;
        card.classList.add('out');
        await wait(300);
      }
      if (alive) choose();
    };

    function choose() {
      let found = 0, misses = 0;
      for (let i = 0; i < RECALL_N; i++) dots.set(i, '');
      ask.textContent = 'اختر الصور الخمس التي رأيتها';
      say(ask.textContent);
      const cards = shuffle(all).map((w, i) => {
        const node = makeCard(w, i);
        node.onclick = async () => {
          if (found === RECALL_N || node.classList.contains('done') || node.classList.contains('miss')) return;
          if (!shown.includes(w)) { misses++; node.classList.add('miss'); play('wrong'); return; }
          node.classList.add('done'); play('correct'); say(w.word);
          dots.set(found++, 'ok');
          if (found < RECALL_N) return;
          track(li, misses <= 2);
          await wait(1300); if (!alive) return;
          finish(li, 'recall', misses === 0 ? 3 : misses <= 2 ? 2 : 1,
            misses ? `تذكّرت الصور الخمس! المحاولات الخاطئة: ${misses}` : 'تذكّرت الصور الخمس بدون أي خطأ!');
        };
        return node;
      });
      const grid = el('div', { class: 'mr-grid' }, cards);
      // the cards are as big as the window allows
      layout = () => {
        const W = wrap.clientWidth, H = wrap.clientHeight, N = cards.length;
        let best = 0, cols = 1;
        for (let k = 2; k <= N; k++) {
          const rows = Math.ceil(N / k), w = Math.min((W - GAP * (k - 1)) / k, (H - GAP * (rows - 1)) / rows / RATIO);
          if (w > best) { best = w; cols = k; }
        }
        const w = Math.floor(Math.max(60, Math.min(best, 260)));
        size(grid, w);
        grid.style.width = cols * w + (cols - 1) * GAP + 'px';
      };
      wrap.replaceChildren(grid);
      layout();
    }
  }

  /* ---------------- adventure: read the word aloud ----------------
     The child reads the word with its harakat into the microphone; speech.js gives the percentage.
     Easy: the picture and the word. Hard: the word alone. */
  const READ_PASS = 70;   // the percentage that counts as read correctly
  const readWords = (L) => memoryWords(L).filter((w) => /[ً-ْ]/.test(w.word) && /^[ء-ْ ]+$/.test(w.word));
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7"/></svg>';
  function gameRead(li) {
    const L = LETTERS[li];
    setTop('اقرأ الكلمة — ' + L.name, '#/letter/' + li);
    const words = shuffle(readWords(L)), N = words.length;
    const dots = dotsBar(Math.max(1, N));
    const ask = el('span', {}, 'اختر المستوى');
    const wrap = el('section', { class: 'rd-wrap' });
    view.append(el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }, dots.node)), el('div', { class: 'prompt mz-prompt' }, ask), wrap);
    if (!N) return emptyGame(wrap);
    let alive = true, mic = null;
    cleanup = () => { alive = false; if (mic) mic.close(); SPEECH.rest(); };

    /* the first screen: the level, while the listener gets ready */
    const bar = el('i'), note = el('p', { class: 'rd-note' }, 'جارٍ تجهيز المستمع…');
    const lev = (hard, title, text) => el('button', { class: 'rd-level ' + (hard ? 'hard' : 'easy'), disabled: true, onclick: () => begin(hard) },
      el('b', {}, title), el('span', {}, text));
    const levels = [lev(false, 'سهل', 'الصورة والكلمة'), lev(true, 'صعب', 'الكلمة فقط')];
    const loadBox = el('div', { class: 'rd-load' }, bar);
    wrap.append(el('div', { class: 'rd-start' }, el('div', { class: 'rd-levels' }, levels), loadBox, note));
    const prepare = () => SPEECH.load((v) => { bar.style.width = v * 100 + '%'; }).then(() => {
      if (!alive) return;
      loadBox.hidden = true;
      note.textContent = 'ستقرأ الكلمات بصوتك. اضغط «سماح» إذا طُلب منك استخدام الميكروفون.';
      levels.forEach((b) => (b.disabled = false));
    }, () => {
      if (!alive) return;
      note.replaceChildren('تعذّر تجهيز المستمع. ', el('button', { class: 'btn ghost', onclick: () => { note.textContent = 'جارٍ تجهيز المستمع…'; prepare(); } }, 'حاول مرة أخرى'));
    });
    prepare();

    async function begin(hard) {
      pop();
      levels.forEach((b) => (b.disabled = true));
      try { mic = await openMic(); } catch (e) {
        if (!alive) return;
        note.textContent = e && e.name === 'NotFoundError' ? 'لا يوجد ميكروفون متصل بالجهاز.' : 'لا يمكن استخدام الميكروفون. اسمح به ثم اختر المستوى مرة أخرى.';
        levels.forEach((b) => (b.disabled = false));
        return;
      }
      if (!alive) return mic.close();
      play1(hard);
    }

    function play1(hard) {
      let i = 0, tries = 0, best = 0, busy = false, rec = null;
      const marks = [];   // the best percentage of every word
      ask.textContent = 'اقرأ الكلمة بالتشكيل';
      const pic = el('div', { class: 'rd-pic' }), word = el('div', { class: 'rd-word' });
      const num = el('b', {}, ''), ring = el('div', { class: 'rd-ring' }, num);
      const fb = el('div', { class: 'rd-fb', 'aria-live': 'polite' });
      const btn = el('button', { class: 'rd-mic', 'aria-label': 'اضغط واقرأ', html: MIC });
      const skip = el('button', { class: 'btn ghost rd-skip' }, 'تخطَّ الكلمة');
      wrap.replaceChildren(el('div', { class: 'rd-card' + (hard ? ' hard' : '') }, hard ? null : pic, word),
        el('div', { class: 'rd-side' }, ring, fb, btn, skip));
      const setRing = (p) => {
        ring.style.setProperty('--p', p == null ? 0 : p);
        ring.className = 'rd-ring' + (p == null ? '' : p >= READ_PASS ? ' good' : p >= 45 ? ' mid' : ' low');
        num.textContent = p == null ? '' : p + '%';
      };
      const tip = (t, cls = '') => { fb.className = 'rd-fb ' + cls; fb.textContent = t; };
      function show() {
        const w = words[i];
        tries = 0; best = 0; busy = false;
        dots.set(i, 'now');
        if (!hard) { const img = el('img', { src: w.image, alt: '', draggable: 'false' }); evenPic(img, 84, 98); pic.replaceChildren(img); }
        word.textContent = w.word;
        setRing(null);
        tip('اضغط على الميكروفون ثم اقرأ');
        btn.disabled = false;
      }
      const next = (passed) => {
        marks.push(best);
        track(li, passed && tries === 1);
        dots.set(i, passed ? 'ok' : 'bad');
        if (++i < N) return show();
        const avg = Math.round(marks.reduce((a, b) => a + b, 0) / N);
        mic.close(); mic = null;
        finish(li, 'read', avg >= 85 ? 3 : avg >= 60 ? 2 : 1, `قرأت ${marks.filter((m) => m >= READ_PASS).length} من ${N} قراءة صحيحة. نسبة صحة النطق: ${avg}%`);
      };
      skip.onclick = () => { if (busy) return; pop(); next(false); };
      btn.onclick = async () => {
        if (rec) { rec.stop(); return; }   // a second press ends the recording
        if (busy) return;
        busy = true;
        word.textContent = words[i].word;
        setRing(null);
        tip('أسمعك… اقرأ الآن', 'on');
        btn.classList.add('on');
        rec = mic.record((v) => btn.style.setProperty('--v', v));
        const pcm = await rec.done;
        rec = null;
        btn.classList.remove('on');
        if (!alive) return;
        btn.disabled = true;
        tip('لحظة من فضلك…');
        let r;
        try { r = await SPEECH.score(pcm, words[i].word); } catch { r = { quiet: true }; }
        if (!alive) return;
        btn.disabled = false;
        if (r.quiet) { busy = false; return tip('لم أسمعك جيدًا، اقترب من الميكروفون واقرأ مرة أخرى', 'bad'); }
        tries++;
        best = Math.max(best, r.pct);
        setRing(r.pct);
        if (r.pct >= READ_PASS) {
          btn.disabled = true;
          play('correct');
          tip(r.pct >= 90 ? 'ممتاز! قراءة صحيحة' : 'أحسنت! قراءة صحيحة', 'good');
          await wait(1900);
          if (alive) next(true);
          return;
        }
        play('wrong');
        busy = false;
        if (!r.weak) return tip('حاول مرة أخرى', 'bad');
        // the weakest letter turns red
        const cs = [...words[i].word].filter((c) => c !== T);
        const at = baseLetters(cs.slice(0, r.weak.at + 1).join('')).length - 1;
        word.replaceChildren(wordNode({ word: words[i].word, index: at }));
        tip(r.weak.kind === 'mark' ? 'انتبه إلى حركة الحرف الأحمر' : 'انتبه إلى نطق الحرف الأحمر', 'bad');
      };
      show();
    }
  }
  // the microphone stays open during the game, so that the permission is asked for once
  async function openMic() {
    if (!navigator.mediaDevices) throw new Error('no microphone');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    const ac = new AudioContext({ sampleRate: 16000 });
    await ac.resume();
    const src = ac.createMediaStreamSource(stream), tap = ac.createScriptProcessor(1024, 1, 1);
    src.connect(tap); tap.connect(ac.destination);
    let on = null;
    tap.onaudioprocess = (e) => { if (on) on(new Float32Array(e.inputBuffer.getChannelData(0))); };
    return {
      // ends by itself after the child stops speaking
      record(level) {
        const buf = [], MS = 64;   // one block is 64 ms
        let ms = 0, voice = 0, silence = 0, floor = 1, end;
        const done = new Promise((ok) => { end = ok; });
        const stop = () => {
          if (!on) return;
          on = null; level(0);
          const out = new Float32Array(buf.length * 1024);
          buf.forEach((b, k) => out.set(b, k * 1024));
          end(out);
        };
        on = (b) => {
          buf.push(b); ms += MS;
          const v = Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length);
          if (ms > MS) floor = Math.min(floor, v + 0.0005);
          level(Math.min(1, v * 9));
          if (v > Math.max(0.008, floor * 3)) { voice += MS; silence = 0; } else silence += MS;
          if ((voice >= 190 && silence >= 1100) || (voice < 190 && ms > 7000) || ms > 12000) stop();
        };
        return { done, stop };
      },
      close() { if (on) on = null; stream.getTracks().forEach((t) => t.stop()); ac.close(); },
    };
  }

  function emptyGame(stage) {
    stage.replaceChildren(el('p', { class: 'feedback' }, 'لا توجد كلمات كافية لهذا الحرف.'));
  }
  /* ---------------- colouring the letter's pictures ---------------- */
  // one drawing per letter for the colouring game: letter → [page id, word]
  const COLOR_PICS = { 'أ': ['cp00', 'أرنب'], 'ب': ['cp01', 'بطة'], 'ت': ['cp02', 'تفاحة'], 'ث': ['cp03', 'ثعلب'], 'ج': ['cp04', 'جمل'], 'ح': ['cp05', 'حوت'], 'خ': ['cp06', 'خروف'], 'ز': ['cp07', 'زرافة'], 'ر': ['cp08', 'رمان'], 'ذ': ['cp09', 'ذرة'], 'د': ['cp10', 'دب'], 'ض': ['cp11', 'ضفدع'], 'ص': ['cp12', 'صقر'], 'ش': ['cp13', 'شمس'], 'ط': ['cp14', 'طائر'], 'ظ': ['cp15', 'ظرف'], 'ع': ['cp16', 'عنب'], 'س': ['cp17', 'سمكة'], 'غ': ['cp18', 'غزال'], 'ف': ['cp19', 'فراشة'], 'ق': ['cp20', 'قلعة'], 'ك': ['cp21', 'كلب'], 'ل': ['cp22', 'ليمون'], 'م': ['cp23', 'قمر'], 'ن': ['cp24', 'نحلة'], 'و': ['cp25', 'وردة'], 'ه': ['cp26', 'هدية'], 'ي': ['cp27', 'يخت'] };
  const colorPicsOf = (L) => { const c = COLOR_PICS[L.letter]; return c ? [{ word: c[1], image: 'cp/' + c[0] + '.png', ref: 'cp/' + c[0] + '.webp' }] : []; };
  const colorPages = {}, colorWait = {};
  window.__colorPage = (src, d) => { colorPages[src] = d; (colorWait[src] || []).forEach((f) => f(d)); delete colorWait[src]; };
  // the pages load as scripts, which also works when the app runs from file://
  const colorPage = (src) => new Promise((res, rej) => {
    if (colorPages[src]) return res(colorPages[src]);
    (colorWait[src] = colorWait[src] || []).push(res);
    if (colorWait[src].length > 1) return;
    const s = document.createElement('script');
    s.src = 'color/' + src.replace(/\//g, '_').replace(/\.\w+$/, '') + '.js';
    s.onerror = () => { delete colorWait[src]; rej(new Error('no page')); };
    document.head.append(s);
  });
  const hexRgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const colorGap = (a, b) => {
    const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
    return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db);
  };
  const hueOf = ([r, g, b]) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 18) return 1000 + (255 - mx); // greys last, light to dark
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return h * 60 + (255 - mx) / 600;
  };
  const EXTRA_COLORS = ['#e53935', '#ff7043', '#ff9800', '#ffd600', '#fff59d', '#8bc34a', '#2e7d32', '#26c6da', '#1e88e5', '#0d47a1',
    '#8e24aa', '#f48fb1', '#ec407a', '#8d6e63', '#5d4037', '#ffe0b2', '#ffffff', '#bdbdbd', '#616161', '#212121'];

  function gameColor(li) {
    const L = LETTERS[li];
    setTop('لوّن الصورة — ' + L.name, '#/letter/' + li);
    const pics = colorPicsOf(L);
    const p = prof();
    const best = (p.colorBest = p.colorBest || {});
    if (!pics.length) return emptyGame(view);
    const plain = (w) => w.word.replace(/[ً-ْ]/g, '');
    if (pics.length === 1) open(0); else picker();

    // choose a picture
    function picker() {
      view.innerHTML = '';
      view.append(el('p', { class: 'prompt' }, 'اختر الصورة التي تحب أن تلوّنها'),
        el('section', { class: 'card stage co-pick' }, pics.map((w, k) => el('button', { class: 'co-card', onclick: () => { pop(); open(k); } },
          el('img', { src: w.ref, alt: '' }), el('b', {}, plain(w)),
          best[w.image] != null ? el('span', { class: 'co-badge' }, best[w.image] + '%') : null))));
    }

    async function open(k) {
      const w = pics[k];
      let d;
      try { d = await colorPage(w.image); } catch { return picker(); }
      view.innerHTML = '';
      const { w: W, h: H, r: R } = d, N = W * H;
      const S = 2; // drawn at twice the map size, so the outlines are crisp
      const cv = el('canvas', { class: 'co-canvas', width: W * S, height: H * S });
      const cx = cv.getContext('2d');
      const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = src; });
      const map = await loadImg(d.m);
      const ink = d.ink ? await loadImg(d.ink) : null;
      const mc = document.createElement('canvas'); mc.width = W; mc.height = H;
      const mx = mc.getContext('2d'); mx.drawImage(map, 0, 0);
      const md = mx.getImageData(0, 0, W, H).data;
      const lab = new Uint16Array(N);
      for (let q = 0; q < N; q++) lab[q] = md[q * 4] + md[q * 4 + 1] * 256;
      const kind = R.map((x) => x[0]);
      const target = R.map((x) => hexRgb(x[1]));
      // the parts to colour carry a border; outlines, details and background come ready
      const edge = new Uint8Array(N);
      for (let q = 0; q < N; q++) {
        const a = lab[q], x = q % W;
        if (kind[a] !== 'f' || d.ink) continue;
        if ((x && lab[q - 1] !== a) || (x < W - 1 && lab[q + 1] !== a) || (q >= W && lab[q - W] !== a) || (q + W < N && lab[q + W] !== a)) edge[q] = 1;
      }
      const size = new Array(R.length).fill(0);
      for (let q = 0; q < N; q++) if (kind[lab[q]] === 'f' && !edge[q]) size[lab[q]]++;
      const total = size.reduce((a, b) => a + b, 0) || 1;

      // the palette: the picture's own colours (numbered), then others, 12 in all
      const own = d.p.slice(0, 12);
      const extra = EXTRA_COLORS.filter((h) => own.every((c) => colorGap(hexRgb(c), hexRgb(h)) > 60)).slice(0, Math.max(0, 12 - own.length));
      const colors = [...own, ...extra].sort((a, b) => hueOf(hexRgb(a)) - hueOf(hexRgb(b)));
      const rgbs = colors.map(hexRgb);
      const numOf = (hex) => own.indexOf(hex) + 1; // 0 for the extra colours
      const regNum = R.map((x) => (x[0] === 'f' ? numOf(x[1]) : 0));
      let cur = 0, mode = 'fill', showNums = false;

      // what each pixel is coloured with (palette index + 1) and how close that is to the original
      const pc = new Uint8Array(N), sim = new Float32Array(N), done = new Array(R.length).fill(0);
      let sum = 0;
      const simOf = R.map((_, r) => rgbs.map((c) => Math.max(0, 1 - colorGap(c, target[r]) / 220)));
      const img = cx.createImageData(W * S, H * S), id = img.data;
      const OUT = [58, 48, 80];
      function put(q) {
        const r = lab[q], k2 = kind[r];
        const c = k2 === 'b' ? null : k2 !== 'f' ? target[r] : edge[q] ? OUT : pc[q] ? rgbs[pc[q] - 1] : [255, 255, 255];
        const x = (q % W) * S, y = ((q / W) | 0) * S;
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
          const o = ((y + dy) * W * S + x + dx) * 4;
          if (c) { id[o] = c[0]; id[o + 1] = c[1]; id[o + 2] = c[2]; id[o + 3] = 255; } else id[o + 3] = 0;
        }
      }
      for (let q = 0; q < N; q++) put(q);
      let queued = false;
      function draw() {
        queued = false;
        cx.putImageData(img, 0, 0);
        if (ink) cx.drawImage(ink, 0, 0, W * S, H * S);
        if (!showNums) return;
        cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
        R.forEach((x, r) => {
          if (!regNum[r] || done[r] > size[r] * 0.5) return;
          const f = Math.max(14, Math.min(34, x[4] * S * 0.9));
          cx.font = `900 ${f}px Cairo, Tahoma, sans-serif`;
          cx.lineWidth = 5; cx.strokeStyle = '#fff'; cx.strokeText(regNum[r], x[2] * S, x[3] * S);
          cx.fillStyle = '#5b4a8a'; cx.fillText(regNum[r], x[2] * S, x[3] * S);
        });
      }
      const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
      draw();

      // colouring one pixel, remembered so it can be undone
      let stroke = null;
      function set(q, v) {
        const old = pc[q];
        if (old === v) return;
        const r = lab[q];
        if (stroke) stroke.push(q, old);
        if (!old) done[r]++; if (!v) done[r]--;
        sum -= sim[q]; sim[q] = v ? simOf[r][v - 1] : 0; sum += sim[q];
        pc[q] = v; put(q);
      }

      const pctNum = el('b', { class: 'co-pct' }, '0%');
      const pctBar = el('i');
      const score = () => Math.round((sum / total) * 100);
      function meter() { const n = score(); pctNum.textContent = n + '%'; pctBar.style.width = n + '%'; return n; }

      const at = (e) => {
        const b = cv.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
        return [x, y];
      };
      const regionAt = ([x, y]) => (x >= 0 && y >= 0 && x < W && y < H ? lab[(y | 0) * W + (x | 0)] : -1);
      const BR = 9; // brush size, in map pixels
      function dab(x, y, r) {
        for (let yy = Math.max(0, Math.floor(y - BR)); yy <= Math.min(H - 1, y + BR); yy++)
          for (let xx = Math.max(0, Math.floor(x - BR)); xx <= Math.min(W - 1, x + BR); xx++) {
            if ((xx - x) ** 2 + (yy - y) ** 2 > BR * BR) continue;
            const q = yy * W + xx;
            if (lab[q] === r && !edge[q]) set(q, cur + 1);
          }
      }
      let brushReg = -1, last = null;
      cv.addEventListener('pointerdown', (e) => {
        const p = at(e), r = regionAt(p);
        if (r < 0 || kind[r] !== 'f') return;
        stroke = [];
        if (mode === 'fill') {
          for (let q = 0; q < N; q++) if (lab[q] === r && !edge[q]) set(q, cur + 1);
          if (stroke.length) { history.push(stroke); tone([520 + Math.random() * 200], 0.07, 'sine', 0, 0.05); }
          stroke = null; redraw(); meter(); return;
        }
        cv.setPointerCapture(e.pointerId);
        brushReg = r; last = p; dab(p[0], p[1], r); redraw(); meter();
      });
      cv.addEventListener('pointermove', (e) => {
        if (brushReg < 0) return;
        const p = at(e), dist = Math.hypot(p[0] - last[0], p[1] - last[1]), steps = Math.max(1, Math.ceil(dist / (BR / 2)));
        for (let s = 1; s <= steps; s++) dab(last[0] + (p[0] - last[0]) * s / steps, last[1] + (p[1] - last[1]) * s / steps, brushReg);
        last = p; redraw(); meter();
      });
      const endStroke = () => { if (brushReg < 0) return; brushReg = -1; if (stroke && stroke.length) history.push(stroke); stroke = null; meter(); };
      cv.addEventListener('pointerup', endStroke); cv.addEventListener('pointercancel', endStroke);

      const history = [];
      const undo = () => { const h = history.pop(); if (!h) return; for (let j = h.length - 2; j >= 0; j -= 2) set(h[j], h[j + 1]); redraw(); meter(); };
      const clear = () => { for (let q = 0; q < N; q++) if (pc[q]) set(q, 0); history.length = 0; redraw(); meter(); };

      // the colours, the tools and the numbers
      const sw = colors.map((c, j) => el('button', { class: 'co-sw', style: `background:${c}`, 'aria-label': 'لون', onclick: () => { cur = j; mark(); pop(); } },
        el('span', { class: 'co-n' }, numOf(c) ? String(numOf(c)) : '')));
      const toolBtns = [['fill', 'ضغطة', 'bucket'], ['brush', 'فرشاة', 'brush']].map(([m, t]) =>
        el('button', { class: 'co-tool', onclick: () => { mode = m; mark(); pop(); } }, t));
      const numBtn = el('button', { class: 'co-tool co-numbtn', onclick: () => { showNums = !showNums; mark(); redraw(); pop(); } }, 'الأرقام');
      function mark() {
        sw.forEach((b, j) => b.classList.toggle('on', j === cur));
        toolBtns[0].classList.toggle('on', mode === 'fill'); toolBtns[1].classList.toggle('on', mode === 'brush');
        numBtn.classList.toggle('on', showNums);
        cv.parentElement && cv.parentElement.classList.toggle('nums', showNums);
        palBox.classList.toggle('nums', showNums);
        cv.style.cursor = mode === 'brush' ? 'crosshair' : 'pointer';
      }
      const palBox = el('div', { class: 'co-pal' }, sw);

      const fb = el('p', { class: 'feedback' });
      async function finishPic() {
        const n = meter();
        if (best[w.image] == null || n > best[w.image]) best[w.image] = n;
        save(); recordStars(li, 'color', 3);
        win(); if (n >= 70) confetti();
        fb.className = 'feedback good co-toast';
        fb.textContent = (n >= 85 ? 'رائع! ألوانك قريبة جدًا من الأصل' : n >= 60 ? 'جميل! ألوانك قريبة من الأصل' : 'لوحة جميلة!') + ` — ⁦${n}%⁩`;
        say(plain(w));
        await wait(1800);
        if (k + 1 < pics.length) open(k + 1); else if (pics.length > 1) picker(); else location.hash = '#/letter/' + li;
      }

      view.append(
        el('p', { class: 'prompt' }, 'اختر اللون، ثم لوّن الصورة حتى تشبه الصورة الأصلية'),
        el('div', { class: 'game-top co-top' },
          pics.length > 1 ? el('button', { class: 'btn ghost', onclick: () => { pop(); picker(); } }, 'كل الصور') : null,
          el('b', { class: 'co-word' }, plain(w)),
          el('div', { class: 'co-meter' }, el('span', {}, 'قريبة من الأصل'), el('div', { class: 'tr-bar' }, pctBar), pctNum)),
        el('section', { class: 'card stage co-stage' },
          el('div', { class: 'co-side' },
            el('span', { class: 'co-h' }, 'طريقة التلوين'), el('div', { class: 'co-tools' }, toolBtns), numBtn,
            el('span', { class: 'co-h' }, 'الألوان'), palBox),
          el('div', { class: 'co-paper' }, cv),
          el('div', { class: 'co-side co-ref' }, el('span', { class: 'co-h' }, 'الصورة الأصلية'), el('img', { src: w.ref, alt: '' }),
            el('button', { class: 'btn ghost', onclick: undo }, 'تراجع'),
            el('button', { class: 'btn ghost', onclick: clear }, 'امسح'),
            el('button', { class: 'btn green', onclick: finishPic }, 'انتهيت'))),
        fb);
      mark(); meter();
    }
  }

  const GAME_FN = { where: gameWhere, shape: gameShape, color: gameColor, sort: gameSort, build: gameBuild, trace: gameTrace, maze: gameMaze, room: gameRoom, farm: gameFarm, space: gameSpace, race: gameRace, puzzle: gameJigsaw, memory: gameMemory, recall: gameRecall, read: gameRead };
  const sceneApi = {
    el, play, say, pop, shuffle, pick, wait, forms, connects, letterGlyphs, otherGlyphs, extraSimilar, similarFor, track,
    speed: () => level().speed, lvl: () => lvlId(), nOpts, inGroup: () => !!(GP && GP.playing),
    finish, setTop, dotsBar, starsFor, ambient, sound, tone, view, letters: LETTERS,
    setCleanup: (fn) => { cleanup = fn; },
  };

  /* ---------------- word manager: change, delete and add words and pictures ---------------- */
  // The original words stay in data.js / words.js. Changes are kept apart (IndexedDB, pictures
  // included) and laid over them at start, so every game picks them up by itself.
  const BASE = { letters: LETTERS.map((L) => L.words.map((w) => Object.assign({}, w))), words: WORDS.map((w) => Object.assign({}, w)) };
  const emptyContent = () => ({ v: 1, edits: {}, deleted: [], added: [] });
  let CONTENT = emptyContent();
  const normWord = (w) => (w || '').replace(/\s+/g, ' ').trim();
  const HARAKA = /[ًٌٍَُِّْ]/;
  // the letters that count as "this letter" when looking for it in a word
  const MATCH = { 'أ': 'أإآا', 'ت': 'تة', 'ه': 'ه', 'ي': 'يى' };
  const matches = (L, ch) => (MATCH[L.letter] || L.letter).includes(ch);

  function idb(mode, fn) {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no indexedDB'));
      const rq = indexedDB.open('ashkal-alhuruf-content', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onerror = () => rej(rq.error);
      rq.onsuccess = () => {
        const tx = rq.result.transaction('kv', mode);
        const r = fn(tx.objectStore('kv'));
        tx.oncomplete = () => res(r && r.result);
        tx.onerror = () => rej(tx.error);
      };
    });
  }
  // IndexedDB holds the pictures; localStorage is the fallback, and a slow database never blocks the start
  const LS_CONTENT = 'ashkal-alhuruf-content';
  const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  const loadContent = () => timeout(idb('readonly', (st) => st.get('content')), 2500)
    .catch(() => null)
    .then((c) => { if (!c) { try { c = JSON.parse(localStorage.getItem(LS_CONTENT)); } catch { c = null; } } if (c && c.v === 1) CONTENT = c; });
  const saveContent = () => timeout(idb('readwrite', (st) => st.put(CONTENT, 'content')), 4000)
    .then(() => { try { localStorage.removeItem(LS_CONTENT); } catch { /* ignore */ } })
    .catch(() => { localStorage.setItem(LS_CONTENT, JSON.stringify(CONTENT)); });

  /* ---------------- program background (settings) ---------------- */
  // ready backgrounds from the games, plus any picture the parent adds; one of them is pinned
  // as the default and shown every time the program opens
  const BUILTIN_BG = [['bg_flowers', 'الزهور'], ['bg_garden', 'الحديقة'], ['bg_rabbits', 'الأرانب'], ['bg_apples', 'التفاح'], ['bg_sea', 'البحر'],
    ['bg_ships', 'السفن'], ['bg_snow', 'الثلج'], ['bg_goal', 'الملعب'], ['bg_night', 'الليل'], ['bg_space', 'الفضاء']];
  const DEFAULT_BG = 'b:bg_flowers';
  let USER_BG = [];          // [{ id, data }] kept in IndexedDB
  let bgNow = null;          // the background on screen now
  const bgSrc = (key) => (key && key.startsWith('u:') ? (USER_BG.find((b) => 'u:' + b.id === key) || {}).data
    : key && key.startsWith('b:') && BUILTIN_BG.some(([k]) => 'b:' + k === key) ? `scenes/${key.slice(2)}.webp` : null);
  function applyBg(key) {
    if (!bgSrc(key)) key = DEFAULT_BG;
    bgNow = key;
    document.body.style.setProperty('--app-bg', `url("${bgSrc(key)}")`);
  }
  const loadBgs = () => timeout(idb('readonly', (st) => st.get('backgrounds')), 2500).catch(() => null)
    .then((l) => { USER_BG = Array.isArray(l) ? l : []; applyBg(store.bgDefault || DEFAULT_BG); });
  const saveBgs = () => timeout(idb('readwrite', (st) => st.put(USER_BG, 'backgrounds')), 8000);
  // a background is kept at screen size, small enough for the database
  function readBackground(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  }
  function bgSettings() {
    const grid = el('div', { class: 'bg-grid' });
    const fileIn = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    const pinned = () => (bgSrc(store.bgDefault) ? store.bgDefault : DEFAULT_BG);
    const tile = (key, label, removable) => {
      const isPin = pinned() === key;
      const t = el('div', { class: 'bg-tile' + (bgNow === key ? ' on' : ''), role: 'button', title: label || '', style: `background-image:url("${bgSrc(key)}")`, onclick: () => { applyBg(key); pop(); draw(); } },
        isPin ? el('span', { class: 'bg-tag' }, 'مثبّتة') : null,
        el('div', { class: 'bg-acts' },
          isPin ? null : el('button', { onclick: (e) => { e.stopPropagation(); store.bgDefault = key; save(); applyBg(key); pop(); draw(); toast('تم تثبيت الخلفية'); } }, 'تثبيت'),
          removable ? el('button', { class: 'del', onclick: async (e) => {
            e.stopPropagation();
            const b = e.currentTarget;
            if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'متأكد؟'; return; }
            USER_BG = USER_BG.filter((x) => 'u:' + x.id !== key);
            if (store.bgDefault === key) { store.bgDefault = DEFAULT_BG; save(); }
            if (bgNow === key) applyBg(pinned());
            draw();
            try { await saveBgs(); } catch { toast('تعذّر الحفظ', true); }
          } }, 'حذف') : null));
      return t;
    };
    const draw = () => grid.replaceChildren(
      el('button', { class: 'bg-tile bg-add', onclick: () => fileIn.click() }, el('b', {}, '+'), 'أضف صورة'),
      ...USER_BG.slice().reverse().map((b) => tile('u:' + b.id, '', true)),
      ...BUILTIN_BG.map(([k, n]) => tile('b:' + k, n, false)));
    fileIn.onchange = async () => {
      const files = [...fileIn.files];
      fileIn.value = '';
      let last = null;
      for (const f of files) {
        try { const data = await readBackground(f); const id = Date.now().toString(36) + Math.floor(Math.random() * 1e4); USER_BG.push({ id, data }); last = 'u:' + id; }
        catch { toast('الملف ده مش صورة', true); }
      }
      if (!last) return;
      applyBg(last); draw();
      try { await saveBgs(); toast('تمت إضافة الصورة — اضغط «تثبيت» لتكون الخلفية الدائمة'); }
      catch { USER_BG = USER_BG.filter((x) => 'u:' + x.id !== last); applyBg(pinned()); draw(); toast('الصورة كبيرة جدًا، جرّب صورة أصغر', true); }
    };
    draw();
    openModal(el('div', { class: 'card modal-box bg-box' },
      el('h2', {}, 'خلفية البرنامج'),
      el('p', { class: 'bg-note' }, 'اضغط على أي صورة لتجربتها، واضغط «تثبيت» لتكون الخلفية كل مرة يفتح فيها البرنامج.'),
      grid, fileIn,
      el('div', { class: 'modal-actions', style: 'margin-top:14px' }, el('button', { class: 'btn', onclick: closeModal }, 'تم'))));
  }

  // all words of a letter as the manager shows them: the letter list and the build list merged by word
  function baseEntries(li) {
    const L = LETTERS[li];
    const list = [], byWord = {};
    const add = (key, w, kind, k) => {
      const n = normWord(w.word);
      let e = byWord[n];
      if (!e) { e = byWord[n] = { key, li, word: w.word, image: w.image, l: null, w: null }; list.push(e); }
      if (!e[kind]) e[kind] = k;
      if (!e.image) e.image = w.image;
    };
    BASE.letters[li].forEach((w, k) => add(`L${li}_${k}`, w, 'l', k));
    BASE.words.forEach((w, k) => { if (w.letter === L.letter) add(`W${k}`, w, 'w', k); });
    return list;
  }
  function entries(li) {
    const del = new Set(CONTENT.deleted);
    const out = baseEntries(li).filter((e) => !del.has(e.key)).map((e) => {
      const ed = CONTENT.edits[e.key];
      return ed ? Object.assign({}, e, ed, { edited: true }) : e;
    });
    return out.concat(CONTENT.added.filter((a) => a.li === li).map((a) => Object.assign({ added: true }, a)));
  }
  // where the letter is in the word: index among the letters, its place and its shape
  function letterSpot(word, L, index) {
    const b = baseLetters(word);
    let i = index != null && matches(L, b[index] || '') ? index : b.findIndex((c) => matches(L, c));
    if (i < 0) return null;
    const ch = b[i], prev = b[i - 1], next = b[i + 1];
    const jp = prev != null && connects(prev), jn = next != null && connects(ch);
    return { index: i, loc: i === 0 ? 'start' : i === b.length - 1 ? 'end' : 'middle', form: jp && jn ? 'medial' : jp ? 'final' : jn ? 'initial' : 'isolated' };
  }
  // pieces and choices of the build game, made from the harakat of the word
  function buildSteps(word) {
    const pieces = [];
    for (const c of word) { if (isMark(c) && pieces.length) pieces[pieces.length - 1] += c; else if (c.trim()) pieces.push(c); }
    const sortMarks = (p) => p[0] + [...p.slice(1)].sort().join('');
    const steps = [];
    for (const p of pieces) {
      const b = p[0], marks = p.slice(1), sh = marks.includes('ّ') ? 'ّ' : '';
      let opts = null;
      if (/[ًٌٍ]/.test(marks)) opts = [b + sh + 'ٌ', b + sh + 'ٍ', b + sh + 'ً'];
      else if (marks.includes('ْ')) opts = [b + 'ْ', b + 'ِ', b + 'ُ', b + 'َ'];
      else if (/[َُِ]/.test(marks)) opts = [b + sh + 'ِ', b + sh + 'ُ', b + sh + 'َ'];
      else if ('اوي'.includes(b) && !marks) opts = ['ا', 'و', 'ي'];
      if (!opts) continue;
      opts = opts.filter((o) => sortMarks(o) !== sortMarks(p)).concat([p]);
      steps.push({ right: p, options: opts });
    }
    return { pieces, steps };
  }
  // lay the changes over the original words; every game reads L.words and WORDS
  function applyContent() {
    const build = [];
    LETTERS.forEach((L, li) => {
      const lw = [];
      for (const e of entries(li)) {
        const fresh = e.added || (e.edited && normWord(e.word) !== normWord((BASE.letters[li][e.l] || BASE.words[e.w] || {}).word));
        // letter games
        if (e.l != null && !fresh) {
          const spot = e.index != null ? letterSpot(e.word, L, e.index) : null;
          lw.push(Object.assign({}, BASE.letters[li][e.l], { image: e.image }, spot || {}));
        } else if (fresh || e.edited) {
          const spot = letterSpot(e.word, L, e.index);
          if (spot) lw.push(Object.assign({ word: e.word, image: e.image }, spot));
        }
        // build game and maze
        if (e.w != null && !fresh) build.push(Object.assign({}, BASE.words[e.w], { image: e.image }));
        else if (fresh || e.edited) build.push(Object.assign({ word: e.word, image: e.image, letter: L.letter }, buildSteps(e.word)));
      }
      L.words.length = 0; L.words.push(...lw);
    });
    WORDS.length = 0; WORDS.push(...build);
  }

  const packPicture = (c) => { const d = c.toDataURL('image/webp', 0.9); return d.startsWith('data:image/webp') ? d : c.toDataURL('image/png'); };
  // pictures added before the white background was taken off by itself: each one is cleaned once
  async function cleanContent() {
    const todo = CONTENT.added.concat(Object.values(CONTENT.edits)).filter((e) => !e.clean && /^data:image/.test(e.image || ''));
    if (!todo.length) return;
    for (const e of todo) {
      const was = e.image, im = new Image();
      im.src = was;
      try { await im.decode(); } catch { continue; }
      const c = cutPicture(im);
      if (e.image !== was) continue;   // changed by the user meanwhile
      if (c.cut) e.image = packPicture(c);
      e.clean = true;
      await wait(0);
    }
    await saveContent(); applyContent();
  }

  // pictures are made small before they are kept, without their white background
  function readPicture(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 420 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(packPicture(cutPicture(c)));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      img.src = url;
    });
  }

  function wordsPage(li) {
    li = LETTERS[li] ? Number(li) : 0;
    const L = LETTERS[li];
    setTop('إدارة الكلمات والصور', '#/');
    const fileIn = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    fileIn.onchange = async () => {
      const f = fileIn.files[0]; fileIn.value = '';
      if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        const c = j && j.content;
        if (!c || c.v !== 1 || !Array.isArray(c.added) || !Array.isArray(c.deleted) || typeof c.edits !== 'object') throw new Error('bad file');
        CONTENT = c; await cleanContent(); await saveContent(); applyContent(); route();
        toast('تم فتح ملف الكلمات');
      } catch { toast('الملف ده مش ملف كلمات البرنامج', true); }
    };
    const exportFile = () => {
      const blob = new Blob([JSON.stringify({ app: 'ashkal-alhuruf', content: CONTENT })], { type: 'application/json' });
      const a = el('a', { href: URL.createObjectURL(blob), download: 'كلمات حديقة العربية.json' });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    const resetBtn = el('button', { class: 'btn ghost', onclick: async () => {
      if (!resetBtn.dataset.sure) { resetBtn.dataset.sure = '1'; resetBtn.textContent = 'متأكد؟ اضغط تاني'; return; }
      CONTENT = emptyContent(); await saveContent(); applyContent(); route(); toast('رجعت الكلمات الأصلية');
    } }, 'رجّع الكلمات الأصلية');
    const list = entries(li);
    view.append(
      el('section', { class: 'card wm-head fade-in' },
        el('div', {}, el('h2', {}, 'الكلمات والصور'),
          el('p', {}, 'غيّر أي كلمة أو صورتها، أو احذفها، أو ضيف كلمات جديدة. كل الألعاب بتاخد الكلمات من هنا لوحدها.')),
        el('div', { class: 'wm-actions' },
          el('button', { class: 'btn', onclick: exportFile }, 'حفظ الكلمات في ملف'),
          el('button', { class: 'btn', onclick: () => fileIn.click() }, 'فتح ملف كلمات'),
          resetBtn, fileIn)),
      el('div', { class: 'wm-letters' }, LETTERS.map((x, k) => el('button', { class: 'wm-letter' + (k === li ? ' on' : ''), onclick: () => go('#/words/' + k) }, x.letter))),
      secTitle('book', `كلمات حرف ${L.name}`, el('small', { class: 'sec-note' }, `${list.length} كلمة`)),
      el('div', { class: 'wm-grid fade-in' },
        el('button', { class: 'wm-card wm-add', onclick: () => wordForm(li, null) }, el('span', { class: 'add-plus' }, '+'), el('b', {}, 'كلمة جديدة')),
        list.map((e) => el('div', { class: 'wm-card' + (e.added ? ' new' : '') },
          el('div', { class: 'wm-pic' }, e.image ? el('img', { src: e.image, alt: '' }) : null),
          el('b', { class: 'wm-word' }, e.word),
          el('div', { class: 'wm-btns' },
            el('button', { class: 'btn ghost', onclick: () => wordForm(li, e) }, 'تعديل'),
            el('button', { class: 'btn ghost', onclick: (ev) => removeWord(e, ev.currentTarget) }, 'حذف'))))));
  }
  async function removeWord(e, b) {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'متأكد؟'; return; }
    if (e.added) CONTENT.added = CONTENT.added.filter((a) => a.key !== e.key);
    else { CONTENT.deleted.push(e.key); delete CONTENT.edits[e.key]; }
    await saveContent(); applyContent(); route();
  }
  function wordForm(li, e) {
    const L = LETTERS[li];
    let image = e ? e.image : null, index = e ? (e.index != null ? e.index : null) : null;
    const pic = el('div', { class: 'wm-pic big' });
    const showPic = () => pic.replaceChildren(image ? el('img', { src: image, alt: '' }) : el('span', { class: 'wm-nopic' }, 'مفيش صورة'));
    const picIn = el('input', { type: 'file', accept: 'image/*', hidden: true });
    picIn.onchange = async () => {
      const f = picIn.files[0]; picIn.value = '';
      if (!f) return;
      try { image = await readPicture(f); showPic(); } catch { toast('مقدرتش أفتح الصورة دي', true); }
    };
    const input = el('input', { class: 'name-input wm-input', value: e ? e.word : '', placeholder: 'اكتب الكلمة بالتشكيل', maxlength: '30' });
    const spots = el('div', { class: 'wm-spots' });
    const note = el('p', { class: 'wm-note' });
    const drawSpots = () => {
      const w = normWord(input.value);
      const b = baseLetters(w);
      const spot = w ? letterSpot(w, L, index) : null;
      spots.replaceChildren(...b.map((c, k) => el('button', { class: 'wm-spot' + (spot && spot.index === k ? ' on' : ''), disabled: !matches(L, c), onclick: () => { index = k; drawSpots(); } }, c)));
      note.className = 'wm-note';
      if (!w) note.textContent = '';
      else if (!spot) { note.textContent = `الكلمة دي مفيهاش حرف ${L.name}`; note.className = 'wm-note bad'; }
      else note.textContent = (b.filter((c) => matches(L, c)).length > 1 ? 'الحرف موجود أكثر من مرة: اضغط على المكان الذي تريده. ' : '') +
        `مكان الحرف: ${LOC_LABEL[spot.loc]}` + (HARAKA.test(w) ? '' : ' — من غير تشكيل الكلمة مش هتظهر في لعبة كوّن الكلمة');
    };
    input.addEventListener('input', () => { index = null; drawSpots(); });
    showPic(); drawSpots();
    openModal(el('div', { class: 'card modal-box wm-form' },
      el('h2', {}, e ? 'تعديل كلمة' : `كلمة جديدة لحرف ${L.name}`),
      el('div', { class: 'wm-form-row' }, pic, el('button', { class: 'btn orange', onclick: () => picIn.click() }, image ? 'غيّر الصورة' : 'اختار صورة'), picIn),
      input, spots, note,
      el('div', { class: 'modal-actions', style: 'margin-top:14px' },
        el('button', { class: 'btn green', onclick: async () => {
          const w = normWord(input.value);
          if (!w || !letterSpot(w, L, index)) { input.classList.remove('shake-it'); void input.offsetWidth; input.classList.add('shake-it'); input.focus(); return; }
          if (!image) { pic.classList.remove('shake-it'); void pic.offsetWidth; pic.classList.add('shake-it'); return; }
          const spot = letterSpot(w, L, index);
          if (!e) CONTENT.added.push({ key: 'N' + Date.now().toString(36), li, word: w, image, index: spot.index });
          else if (e.added) Object.assign(CONTENT.added.find((a) => a.key === e.key), { word: w, image, index: spot.index });
          else CONTENT.edits[e.key] = { word: w, image, index: spot.index };
          try { await saveContent(); } catch { toast('مقدرتش أحفظ التغيير', true); return; }
          applyContent(); closeModal(); route();
        } }, 'حفظ'),
        el('button', { class: 'btn ghost', onclick: closeModal }, 'إلغاء'))));
    setTimeout(() => input.focus(), 50);
  }
  function toast(text, bad) {
    const t = el('div', { class: 'toast' + (bad ? ' bad' : '') }, text);
    document.body.append(t);
    setTimeout(() => t.classList.add('out'), 2200);
    setTimeout(() => t.remove(), 2700);
  }

  /* ---------------- modal, settings, confetti ---------------- */
  function openModal(box) { const m = $('#modal'); m.replaceChildren(box); m.hidden = false; }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.replaceChildren(); }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

  function soundButton() {
    $('#btnSound').classList.toggle('muted', !store.sound);
    $('#btnSound').setAttribute('aria-label', store.sound ? 'إيقاف الصوت' : 'تشغيل الصوت');
  }
  $('#btnSound').onclick = () => { store.sound = !store.sound; save(); soundButton(); if (store.sound) pop(); };
  $('#btnSettings').onclick = () => {
    const sw = (on, fn) => { const b = el('button', { class: 'switch' + (on ? ' on' : ''), onclick: () => { fn(); b.classList.toggle('on'); } }); return b; };
    openModal(el('div', { class: 'card modal-box' },
      el('h2', {}, 'الإعدادات'),
      el('div', { class: 'settings-row' }, 'المؤثرات الصوتية', sw(store.sound, () => { store.sound = !store.sound; save(); soundButton(); })),
      el('div', { class: 'settings-row' }, 'مسح نجوم وتقدم ' + prof().name,
        el('button', { class: 'btn ghost', style: 'font-size:18px;padding:8px 16px', onclick: (e) => {
          const b = e.currentTarget;
          if (b.dataset.sure) { const p = prof(); p.progress = {}; p.stickers = []; p.stats = { letters: {}, conf: {}, time: 0 }; save(); updateTotal(); closeModal(); route(); }
          else { b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة أخرى'; }
        } }, 'مسح')),
      el('div', { class: 'settings-row' }, 'الكلمات والصور', el('button', { class: 'btn orange', style: 'font-size:18px;padding:8px 16px', onclick: () => { closeModal(); go('#/words'); } }, 'إدارة الكلمات')),
      el('div', { class: 'settings-row' }, 'خلفية البرنامج', el('button', { class: 'btn orange', style: 'font-size:18px;padding:8px 16px', onclick: () => { closeModal(); bgSettings(); } }, 'تغيير الخلفية')),
      el('div', { class: 'modal-actions', style: 'margin-top:20px' }, el('button', { class: 'btn', onclick: closeModal }, 'تم'))));
  };

  const cv = $('#confetti'), cx = cv.getContext('2d');
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cv.width = innerWidth; cv.height = innerHeight;
    const colors = ['#ff9f1c', '#2bb673', '#1a8be0', '#ff4f8b', '#ffc531', '#8b5cf6'];
    const ps = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: 6 + Math.random() * 6,
      c: pick(colors), a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3,
    }));
    let t = 0;
    (function step() {
      cx.clearRect(0, 0, cv.width, cv.height);
      for (const p of ps) {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += p.va;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore();
      }
      if (++t < 150) requestAnimationFrame(step); else cx.clearRect(0, 0, cv.width, cv.height);
    })();
  }

  $('#btnChild').onclick = () => go('#/profiles');
  $('#btnFull').onclick = () => {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch { /* not allowed */ }
  };
  document.addEventListener('fullscreenchange', () => $('#btnFull').classList.toggle('on', !!document.fullscreenElement));
  // play time for the report: counted only while a game is open and the window is visible
  setInterval(() => {
    if (document.hidden || !/^#\/(game|review)/.test(location.hash)) return;
    const p = prof(); p.stats.time = (p.stats.time || 0) + 15; save();
  }, 15000);

  $('#starIc').replaceWith(iconEl('star'));
  soundButton();
  updateTotal();
  // the parent's word changes are read first, then the page is drawn
  // the pinned background: a ready one is shown at once, a parent's picture once the database answers
  if (!store.bgDefault || store.bgDefault.startsWith('b:')) applyBg(store.bgDefault || DEFAULT_BG);
  loadBgs();
  loadContent().then(() => { applyContent(); route(); return cleanContent(); }).catch(() => {});
})();
