/* The picture games of the original PowerPoint file, rebuilt so every one works for every letter.
   Each game draws on a 960x540 stage (the slide size) that is scaled to the screen. */
(() => {
  'use strict';
  const T = 'ـ';
  const IMG = (k) => `scenes/${k}.webp`;

  const LIST = [
    { id: 's-ships', ico: '⛵', title: 'السفن', desc: 'هل تحمل السفينة الحرف؟', thumb: 'intro_ships' },
    { id: 's-archery', ico: '🏹', title: 'الرماية بالسهم', desc: 'صوّب القوس وأصب الهدف المتحرك الذي فيه الحرف', thumb: 'intro_archery' },
    { id: 's-planes', ico: '✈️', title: 'الطائرة الحربية', desc: 'أسقط الطائرات التي تحمل كلمة فيها الحرف', thumb: 'intro_jets' },
    { id: 's-sea', ico: '🐠', title: 'السمكة الذهبية', desc: 'كُل السمك الذي يحمل الحرف واهرب من الباقي', thumb: 'intro_fish' },
    { id: 's-goal', ico: '⚽', title: 'ضربة جزاء', desc: 'سدّد نحو السهم الذي فيه الحرف', thumb: 'intro_goal' },
    { id: 's-range', ico: '🎯', title: 'ميدان التصويب', desc: 'أصب شكل الحرف المطلوب', thumb: 'intro_range' },
  ];

  /* ---------------- glyph helpers ---------------- */
  const posOf = (g) => {
    const a = g.startsWith(T), b = g.endsWith(T) && g.length > 1;
    return a && b ? 'medial' : a ? 'final' : b ? 'initial' : 'isolated';
  };
  const cycle = (arr, n, shuffle) => { let out = []; while (out.length < n) out = out.concat(shuffle(arr)); return out.slice(0, n); };

  /* ---------------- stage ---------------- */
  function makeStage(api, bgKey) {
    const { el } = api;
    const wrap = el('div', { class: 'scene-wrap' });
    const scene = el('div', { class: 'scene' });
    wrap.append(scene);
    // the stage fills the window: edge to edge on a screen that is nearly 16:9, else in the middle over a soft copy of its background
    const fit = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      let sx = w / 960, sy = h / 540;
      if (Math.abs(sx / sy - 1) > 0.12) sx = sy = Math.min(sx, sy);
      scene.style.transform = `translate(${(w - 960 * sx) / 2}px, ${(h - 540 * sy) / 2}px) scale(${sx}, ${sy})`;
    };
    wrap.style.setProperty('--scene-bg', `url("${IMG(bgKey || 'bg_ships')}")`);
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    if (bgKey) scene.append(img(bgKey, 0, 0, 960, 540, 'bg'));
    function box(x, y, w, h, cls = '') {
      const d = el('div', { class: 'spr ' + cls });
      place(d, x, y, w, h);
      return d;
    }
    function img(key, x, y, w, h, cls = '') {
      const i = el('img', { src: IMG(key), alt: '', class: 'spr ' + cls, draggable: 'false' });
      place(i, x, y, w, h);
      return i;
    }
    return { wrap, scene, box, img, stop: () => ro.disconnect(), fit };
  }
  function place(n, x, y, w, h) {
    if (x != null) n.style.left = x + 'px';
    if (y != null) n.style.top = y + 'px';
    if (w != null) n.style.width = w + 'px';
    if (h != null) n.style.height = h + 'px';
  }
  // a letter label inside a sprite
  function chip(api, glyph, x, y, w, h, size, cls = '', style = '') {
    const c = api.el('div', { class: 'lt ' + cls, style: `font-size:${size}px;${style}` }, glyph);
    place(c, x, y, w, h);
    return c;
  }
  const anim = (node, cls, ms) => new Promise((r) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(r, ms); });

  // a letter on a canvas, fitted inside a circle of radius r around x,y
  function drawGlyph(c, g, x, y, r, color, font) {
    let fs = r * 1.75;
    c.font = `800 ${fs}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'rtl';
    let m = c.measureText(g);
    const hgt = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min(1, r * 1.62 / m.width, r * 1.35 / hgt);
    if (k < 1) { fs *= k; c.font = `800 ${fs}px ${font}`; m = c.measureText(g); }
    c.fillStyle = color;
    c.fillText(g, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  /* ---------------- engines ---------------- */
  // tap every item that carries the letter
  function findAll(ctx, o) {
    const { api, L } = ctx;
    const nC = o.nCorrect || Math.ceil(o.count / 2);
    const good = cycle(ctx.targets, nC, api.shuffle).map((g) => ({ g, ok: true }));
    const bad = cycle(ctx.others, o.count - nC, api.shuffle).map((g) => ({ g, ok: false }));
    const list = api.shuffle(good.concat(bad));
    let found = 0, mistakes = 0, raf = 0, last = 0, clock = 0;
    ctx.hud(`0 / ${nC}`);
    const items = list.map((it, i) => {
      const s = o.make(it.g, i);
      const item = Object.assign(s, it, { done: false, phase: Math.random() * 6, fx: s.node });
      if (o.move) {
        // moving items: an outer box carries the motion, effects play on the inner one
        const outer = ctx.stage.box(0, 0, item.w, item.h, 'tap mover');
        place(item.node, 0, 0);
        item.node.classList.remove('tap');
        outer.append(item.node);
        item.node = outer;
        item.x = Math.random() * (960 - item.w);
        // spread them out so some are already on screen when the game starts
        item.y = o.move === 'rise' ? 110 + (i * 760) / list.length + Math.random() * 40 : 400 - (i * 760) / list.length - Math.random() * 40;
        item.speed = (o.speed[0] + Math.random() * (o.speed[1] - o.speed[0])) * api.speed();
        outer.style.transform = `translate(${item.x}px, ${item.y}px)`;
      } else {
        const p = o.positions[i];
        place(item.node, p[0], p[1]);
      }
      item.node.addEventListener('pointerdown', async (e) => {
        e.preventDefault();
        if (item.done || !ctx.alive) return;
        item.done = true;
        if (item.ok) {
          found++; api.play('correct'); api.track(ctx.li, true);
          ctx.hud(`${found} / ${nC}`);
          await o.hit(item, true);
          if (!o.keep) item.node.remove();
          if (found === nC) {
            await api.wait(500);
            if (!ctx.alive) return;
            const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
            ctx.end(stars, mistakes ? `وجدت كل أشكال الحرف! الأخطاء: ${mistakes}` : 'وجدت كل أشكال الحرف بدون أي خطأ!');
          }
        } else {
          mistakes++; api.play('wrong'); api.track(ctx.li, false, L.letter, item.g);
          await o.hit(item, false);
          if (!o.keep) item.node.remove();
        }
      });
      ctx.stage.scene.append(item.node);
      return item;
    });
    if (!o.move) return;
    const frame = (ts) => {
      if (!ctx.alive) return;
      const dt = Math.min(0.25, (ts - (last || ts)) / 1000);
      last = ts; clock += dt;
      for (const it of items) {
        if (it.done && !it.flying) continue;
        it.y += (o.move === 'rise' ? -1 : 1) * it.speed * dt;
        if (o.move === 'rise' && it.y < -it.h - 10) { it.y = 560 + Math.random() * 60; it.x = Math.random() * (960 - it.w); }
        if (o.move === 'fall' && it.y > 550) { it.y = -it.h - Math.random() * 60; it.x = Math.random() * (960 - it.w); }
        const sway = Math.sin(clock * (o.swayRate || 1.2) + it.phase) * (o.sway || 18);
        it.node.style.transform = `translate(${it.x + sway}px, ${it.y}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    ctx.onStop(() => cancelAnimationFrame(raf));
  }

  // one question per round, the child answers yes or no
  async function yesNo(ctx, o) {
    const { api } = ctx;
    const R = 6;
    const asks = api.shuffle(cycle(ctx.targets, R / 2, api.shuffle).map((g) => ({ g, ok: true }))
      .concat(cycle(ctx.others, R / 2, api.shuffle).map((g) => ({ g, ok: false }))));
    const dots = ctx.dots(R);
    let score = 0;
    const yes = ctx.stage.img('yes', o.yes[0], o.yes[1], o.yes[2], o.yes[3], 'tap yn');
    const no = ctx.stage.img('no', o.no[0], o.no[1], o.no[2], o.no[3], 'tap yn');
    ctx.stage.scene.append(yes, no);
    for (let r = 0; r < R; r++) {
      if (!ctx.alive) return;
      dots.set(r, 'now');
      const q = asks[r];
      ctx.prompt(o.prompt);
      await o.show(q.g);
      const said = await new Promise((res) => {
        yes.onpointerdown = (e) => { e.preventDefault(); res(true); };
        no.onpointerdown = (e) => { e.preventDefault(); res(false); };
      });
      yes.onpointerdown = no.onpointerdown = null;
      if (!ctx.alive) return;
      const ok = said === q.ok;
      api.play(ok ? 'correct' : 'wrong');
      if (ok) score++;
      api.track(ctx.li, ok, q.ok ? null : ctx.L.letter, q.ok ? null : q.g);
      dots.set(r, ok ? 'ok' : 'bad');
      ctx.flash(ok ? (q.ok ? 'صحيح! هذا من أشكال الحرف' : 'صحيح! هذا ليس الحرف') : (q.ok ? 'هذا من أشكال الحرف!' : 'لا، هذا حرف آخر'), ok);
      await o.result(ok, q);
    }
    if (ctx.alive) ctx.end(api.starsFor(score, R), `أجبت ${score} من ${R} إجابات صحيحة.`);
  }

  // rounds with 2 or 3 choices; the child may try again after a mistake
  async function pickOne(ctx, o) {
    const { api } = ctx;
    const R = o.rounds || 5;
    const dots = ctx.dots(R);
    const correct = cycle(ctx.targets, R, api.shuffle);
    let score = 0;
    for (let r = 0; r < R; r++) {
      if (!ctx.alive) return;
      dots.set(r, 'now');
      const round = o.round ? o.round(r) : { right: correct[r], opts: ctx.optionsFor(correct[r], o.n) };
      ctx.prompt(round.prompt || o.prompt);
      if (round.say) api.say(round.say);
      const nodes = await o.layout(round.opts, r);
      let tried = false;
      await new Promise((res) => {
        let locked = false;
        nodes.forEach((n, i) => {
          n.classList.add('tap');
          n.onpointerdown = async (e) => {
            e.preventDefault();
            if (locked || n.classList.contains('off') || !ctx.alive) return;
            locked = true;
            const ok = round.opts[i] === round.right;
            await o.choose(i, ok, nodes);
            if (!ctx.alive) return;
            if (ok) {
              api.play('correct');
              if (!tried) api.track(ctx.li, true);
              nodes.forEach((m) => (m.onpointerdown = null));
              res();
            } else {
              if (!tried) api.track(ctx.li, false, round.right, round.opts[i]);
              api.play('wrong'); tried = true;
              n.classList.add('off');
              if (o.after) await o.after(i, nodes);
              locked = false;
            }
          };
        });
      });
      if (!tried) score++;
      dots.set(r, tried ? 'bad' : 'ok');
      if (o.won) await o.won(r);
      await api.wait(o.pause ?? 700);
      if (o.clear) o.clear();
    }
    if (!ctx.alive) return;
    if (o.final) await o.final();
    if (ctx.alive) ctx.end(api.starsFor(score, R), `أجبت ${score} من ${R} من أول محاولة.`);
  }

  /* ---------------- the games ---------------- */
  const GAMES = {
    's-rabbits': {
      bg: 'bg_rabbits', intro: 'intro_rabbits', title: (n) => `ابحث عن الأرانب التي تحمل حرف ${n}`,
      run(ctx) {
        const { api, stage } = ctx;
        ctx.prompt(`اضغط على كل أرنب يحمل حرف ${ctx.L.name}`);
        findAll(ctx, {
          count: 6, keep: true,
          positions: [[449, 38], [280, 104], [591, 338], [347, 369], [704, 115], [50, 259]],
          make(g) {
            const node = stage.box(null, null, 107, 158, 'tap');
            const pic = stage.img('rabbit', 0, 0, 107, 158);
            node.append(pic, chip(api, g, 10, 2, 87, 62, 42, 'ink'));
            return { node, pic, w: 107, h: 158 };
          },
          async hit(it, ok) {
            it.node.querySelector('.lt').remove();
            it.pic.src = IMG(ok ? 'rabbit_happy' : 'rabbit_sad');
            it.node.classList.remove('tap');
            await anim(it.node, ok ? 'hop' : 'shake', 450);
          },
        });
      },
    },

    's-ships': {
      bg: null, intro: 'intro_ships', title: (n) => `ابحث عن السفن التي تحمل حرف ${n}`, ambient: 'ocean',
      run(ctx) {
        const { api, stage } = ctx;
        const s = stage.scene;
        s.append(stage.img('bg_ships', 0, 0, 960, 491), stage.img('sea1', 0, 315, 960, 225));
        const ship = stage.box(-200, 187, 190, 237);
        ship.append(stage.img('ship', 0, 46, 190, 190));
        const lbl = chip(api, '', 48, 0, 93, 93, 54, 'oval', 'border:3px solid #000');
        ship.append(lbl);
        s.append(ship, stage.img('sea2', 0, 360, 960, 180, 'front'));
        let raf = 0, x = -200, last = 0, speed = 70, state = 'sail';
        const frame = (ts) => {
          if (!ctx.alive) return;
          const dt = Math.min(0.25, (ts - (last || ts)) / 1000); last = ts;
          if (state !== 'sink') {
            x += speed * dt;
            if (x > 980 && state === 'sail') x = -200;
            ship.style.left = x + 'px';
            ship.style.transform = `translateY(${Math.sin(ts / 400) * 5}px) rotate(${Math.sin(ts / 600) * 2}deg)`;
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        ctx.onStop(() => cancelAnimationFrame(raf));
        yesNo(ctx, {
          prompt: `هل تحمل هذه السفينة حرف ${ctx.L.name}؟ اضغط ✔ أو ✘`,
          yes: [28, 127, 72, 72], no: [878, 127, 56, 72],
          async show(g) {
            lbl.textContent = g; x = -110; speed = 80 * api.speed(); state = 'sail';
            ship.classList.remove('sink'); ship.style.opacity = 1;
          },
          async result(ok) {
            if (ok) { state = 'leave'; speed = 520; await api.wait(1300); }
            else { state = 'sink'; ship.classList.add('sink'); await api.wait(1400); }
          },
        });
      },
    },

    's-archery': {
      bg: 'bg_archery', intro: 'intro_archery', title: (n) => `أصب الأهداف التي تحمل حرف ${n}`,
      // the child turns the bow, draws it and lets go; the arrow flies by itself and only what it really hits counts
      run(ctx) {
        const { api, stage, L } = ctx;
        const s = stage.scene;
        const W = 960, H = 540, R = 6, ARROWS = 10, GROUND = 478;
        const FONT = getComputedStyle(document.body).fontFamily;
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        const rnd = (a, b) => a + Math.random() * (b - a);
        // draw: press, pull back and let go (else one press shoots). line: how far the dotted path shows. g: the arrow drops
        const CFG = {
          easy: { x: [610, 810], r: 64, v: [42, 60], draw: false, line: 900, g: 0 },
          normal: { x: [560, 705, 850], r: 56, v: [66, 98], draw: true, line: 230, g: 300 },
          hard: { x: [500, 625, 750, 875], r: 49, v: [95, 145], draw: true, line: 0, g: 380 },
        };
        const lvl = CFG[api.lvl()] ? api.lvl() : 'normal', cfg = CFG[lvl];

        const cv = api.el('canvas', { class: 'spr', width: W * 2, height: H * 2, style: 'pointer-events:none' });
        place(cv, 0, 0, W, H);
        s.prepend(cv);
        s.prepend(s.querySelector('.bg'));
        s.classList.add('arch-scene');
        const c = cv.getContext('2d');
        c.imageSmoothingQuality = 'high';
        const pics = {};
        ['archer_ready', 'archer_shoot', 'arrow'].forEach((k) => { const i = new Image(); i.src = IMG(k); pics[k] = i; });

        /* ---- the archer: one picture that bends at the waist, so the bow really turns ----
           Measures are pixels of the picture. Below `waist` the legs stay still, between `waist` and `bend` the body
           curves, above it everything turns with the bow. Right of `cut` there is only the bow, down to `bow`. */
        const POSE = {
          ready: { k: 'archer_ready', x: 24, y: 91, s: 0.7516, waist: 302, bend: 226, sx: 88, cut: 131, bow: 396, qx: 46, qy: 262 },
          shoot: { k: 'archer_shoot', x: 0, y: 111, s: 0.7485, waist: 266, bend: 200, sx: 118, cut: 186, bow: 374, qx: 78, qy: 244 },
        };
        const TIP = [293, 180], LEAN = Math.atan2(14, 175);   // the arrow in the picture points a little down
        const STEPS = 16;
        // walks up the bent spine; calls back for every slice and returns where the upper body starts
        function spine(B, a, each) {
          const h = (B.waist - B.bend) / STEPS;
          let x = B.sx, y = B.waist;
          for (let i = 0; i < STEPS; i++) {
            const th = a * (i + 1) / STEPS;
            if (each) each(x, y, th, B.waist - i * h, h);
            x += Math.sin(th) * h; y -= Math.cos(th) * h;
          }
          return [x, y];
        }
        function tipAt(aim) {
          const B = POSE.ready, a = aim - LEAN, [px, py] = spine(B, a), dx = TIP[0] - B.sx, dy = TIP[1] - B.bend;
          return { x: B.x + B.s * (px + dx * Math.cos(a) - dy * Math.sin(a)), y: B.y + B.s * (py + dx * Math.sin(a) + dy * Math.cos(a)) };
        }
        function drawArcher(B, aim) {
          const im = pics[B.k];
          if (!im.naturalWidth) return;
          const a = aim - LEAN, IW = im.naturalWidth, IH = im.naturalHeight;
          const part = (sx, sy, w, h, dx, dy) => c.drawImage(im, sx, sy, w, h, dx, dy, w, h);
          c.save();
          c.translate(B.x, B.y); c.scale(B.s, B.s);
          part(0, B.waist - 1, B.cut, IH - B.waist + 1, 0, B.waist - 1);
          part(B.cut, B.bow, IW - B.cut, IH - B.bow, B.cut, B.bow);
          part(0, B.qy, B.qx, B.waist - B.qy, 0, B.qy);
          const top = spine(B, a, (x, y, th, sy, h) => {
            const x0 = sy > B.qy ? B.qx : 0;
            c.save(); c.translate(x, y); c.rotate(th);
            part(x0, sy - h - 1.5, B.cut - x0, h + 3, x0 - B.sx, -h - 1.5);
            c.restore();
          });
          c.translate(top[0], top[1]); c.rotate(a);
          part(0, 0, IW, B.bend, -B.sx, -B.bend);
          part(B.cut, B.bend, IW - B.cut, B.bow - B.bend, B.cut - B.sx, 0);
          c.restore();
        }
        // the arrow with its tip at 0,0
        function drawArrow(x, y, a, alpha = 1) {
          const im = pics.arrow;
          if (!im.naturalWidth) return;
          const k = 0.62;
          c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(a);
          c.drawImage(im, -271 * k, -38 * k, im.naturalWidth * k, im.naturalHeight * k);
          c.restore();
        }

        /* ---- state ---- */
        const aim = { a: 0, x: 700, y: 250 };
        let targets = [], stuck = [], bits = [], flight = null, pull = null, charge = 0;
        let r = -1, right = null, tried = false, score = 0, hits = 0, left = ARROWS, busy = true, over = false;
        let pose = 'ready', poseT = 0, raf = 0, last = 0, clock = 0, shakeT = 0, big = null;
        const held = new Set();
        const dots = ctx.dots(R);
        const wanted = cycle(ctx.targets, R, api.shuffle);

        const speedOf = (p) => 560 + 640 * p;
        const LOW = -0.62, HIGH = 0.5;
        // the bow line has to pass through the pointer; the bow itself moves while it turns, so come closer step by step
        function lookAt(x, y) {
          let a = aim.a;
          for (let i = 0; i < 8; i++) { const t = tipAt(a); a = clamp(Math.atan2(y - t.y, Math.max(60, x - t.x)), LOW, HIGH); }
          aim.a = a;
        }

        function nextRound() {
          r++;
          if (r >= R) return finish();
          right = wanted[r]; tried = false;
          dots.set(r, 'now');
          const opts = ctx.optionsFor(right, cfg.x.length);
          const faster = 1 + r * 0.06;
          targets = opts.map((g, i) => {
            const top = 74 + cfg.r, bot = 462 - cfg.r;
            return { g, x: cfg.x[i], r: cfg.r, y: 0, mid: (top + bot) / 2, amp: (bot - top) / 2 * rnd(0.82, 1), t: rnd(0, 6.28), v: rnd(...cfg.v) * faster * (Math.random() < 0.5 ? -1 : 1), born: 0, shake: 0, out: -1 };
          });
          targets.forEach((t) => { t.y = t.mid + Math.sin(t.t) * t.amp; });
          stuck = [];
          ctx.prompt(cfg.draw ? `وجّه القوس نحو حرف ${L.name}، واضغط واسحب إلى الخلف ثم اترك السهم` : `وجّه القوس نحو حرف ${L.name}، ثم اضغط لتطلق السهم`);
          busy = false;
        }
        function finish(noArrows) {
          if (over) return;
          over = busy = true;
          ctx.end(api.starsFor(score, R), noArrows ? `انتهت الأسهم! أصبت ${hits} من ${R} أهداف.` : `أصبت ${score} من ${R} بدون أي حرف خطأ${left ? `، والأسهم الباقية: ${left}` : ''}.`);
        }

        function shoot(power) {
          if (busy || over || flight || left < 1 || pose !== 'ready') return;
          left--;
          const t = tipAt(aim.a), v = speedOf(power);
          flight = { x: t.x, y: t.y, vx: Math.cos(aim.a) * v, vy: Math.sin(aim.a) * v };
          pose = 'shoot'; poseT = 0.5;
          api.tone([190, 120], 0.12, 'triangle', 0.03, 0.16);
        }
        async function lost() {   // no letter was hit: an arrow is gone, but it is not a wrong answer
          ctx.flash(left ? 'لم تُصِب! حاول مرة أخرى' : 'انتهت الأسهم!', false);
          if (!left) { busy = true; await api.wait(1200); if (ctx.alive) finish(true); }
        }
        async function struck(t, dy) {
          const im = stuck[stuck.push({ t, dy, a: Math.atan2(flight.vy, flight.vx), age: 0 }) - 1];
          flight = null; shakeT = 0.18;
          api.tone([130, 90], 0.1, 'square', 0.03, 0.08);
          if (t.g === right) {
            busy = true; hits++;
            api.play('correct');
            if (!tried) { score++; api.track(ctx.li, true); }
            dots.set(r, tried ? 'bad' : 'ok');
            t.good = true;
            const centre = Math.abs(dy) <= t.r * 0.24;
            ctx.flash('إصابة صحيحة!', true);
            burst(t.x, t.y + dy, centre ? 46 : 18);
            if (centre) { big = { t: 0 }; api.tone([880, 1175, 1568], 0.16, 'triangle', 0.08, 0.1); }
            await api.wait(centre ? 1300 : 900); if (!ctx.alive) return;
            t.out = 0; im.gone = true;
            await api.wait(420); if (!ctx.alive) return;
            if (r + 1 < R && !left) return finish(true);
            nextRound();
          } else {
            api.play('wrong');
            t.shake = 0.5;
            if (!tried) api.track(ctx.li, false, L.letter, t.g);
            tried = true;
            ctx.flash('هذا حرف آخر', false);
            if (!left) { busy = true; await api.wait(1200); if (ctx.alive) finish(true); }
          }
        }
        function burst(x, y, n) {
          const col = ['#ffd34d', '#ff6b57', '#4fc3ff', '#7ad36a', '#ffffff'];
          for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(60, 300); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: rnd(0.5, 1.1), c: api.pick(col), s: rnd(3, 7) }); }
        }

        /* ---- steering ---- */
        const toStage = (e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
        const PULL = 150;   // stage pixels for a full draw
        function drag(x, y) {
          const dx = x - pull.x, dy = y - pull.y, ca = Math.cos(pull.a), sa = Math.sin(pull.a);
          charge = clamp(-(dx * ca + dy * sa) / PULL, 0, 1);
          // pulling down lifts the bow, like a slingshot
          aim.a = clamp(pull.a - (dy * ca - dx * sa) / 300, LOW, HIGH);
        }
        const down = (e) => {
          if (e.button) return;
          e.preventDefault();
          const [x, y] = toStage(e);
          if (pull) return;
          if (e.pointerType !== 'mouse' || !cfg.draw) lookAt(x, y);
          if (!cfg.draw && e.pointerType === 'mouse') return shoot(1);
          try { s.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
          pull = { id: e.pointerId, x, y, a: aim.a };
          charge = 0;
        };
        const move = (e) => {
          const [x, y] = toStage(e);
          if (pull && e.pointerId !== pull.id) return;
          if (pull && cfg.draw) drag(x, y); else lookAt(x, y);
        };
        const up = (e) => {
          if (!pull || e.pointerId !== pull.id) return;
          pull = null;
          const p = charge; charge = 0;
          if (e.type === 'pointercancel') return;
          if (!cfg.draw) shoot(1);
          else if (p >= 0.15) shoot(p);   // a short pull is a change of mind, not a shot
        };
        s.addEventListener('pointerdown', down); s.addEventListener('pointermove', move);
        s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
        const KEYS = { ArrowUp: 'up', ArrowDown: 'down', KeyW: 'up', KeyS: 'down', Space: 'fire' };
        const onKey = (e) => {
          const k = KEYS[e.code];
          if (!k || e.ctrlKey || e.altKey || e.metaKey || over) return;
          e.preventDefault();
          if (e.type === 'keydown') {
            if (k === 'fire' && !e.repeat && !cfg.draw) shoot(1);
            held.add(k);
          } else {
            if (k === 'fire' && held.has(k) && cfg.draw && !pull) { const p = charge; charge = 0; if (p >= 0.15) shoot(p); }
            held.delete(k);
          }
        };
        const onBlur = () => { held.clear(); if (!pull) charge = 0; };
        document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKey); addEventListener('blur', onBlur);

        /* ---- movement ---- */
        function fly(dt) {
          const f = flight, x0 = f.x, y0 = f.y;
          f.x += f.vx * dt; f.y += f.vy * dt; f.vy += cfg.g * dt;
          // the targets stand across the way: the arrow hits where it passes their line
          for (const t of targets.slice().sort((a, b) => a.x - b.x)) {
            if (t.out >= 0 || x0 >= t.x || f.x < t.x) continue;
            const y = y0 + (f.y - y0) * (t.x - x0) / (f.x - x0), dy = y - t.y;
            if (Math.abs(dy) < t.r) return struck(t, dy);
          }
          if (f.vy > 0 && f.y > GROUND) {
            stuck.push({ x: f.x, y: f.y + 6, a: Math.max(0.35, Math.atan2(f.vy, f.vx)), age: 0 });
            flight = null; lost();
          } else if (f.x > W + 170 || f.y < -260) { flight = null; lost(); }
        }
        function step(dt) {
          clock += dt;
          const turn = held.has('down') - held.has('up');
          if (turn) aim.a = clamp(aim.a + turn * 0.55 * dt, LOW, HIGH);
          if (held.has('fire') && cfg.draw && !pull) charge = pose === 'ready' && !busy ? Math.min(1, charge + dt / 0.9) : 0;
          for (const t of targets) {
            t.born += dt; t.shake = Math.max(0, t.shake - dt);
            if (t.out >= 0) t.out += dt;
            if (!t.good) { t.t += t.v / t.amp * dt; t.y = t.mid + Math.sin(t.t) * t.amp; }
          }
          if (poseT > 0 && (poseT -= dt) <= 0) pose = 'ready';
          if (flight) for (let i = 0; i < 3 && flight; i++) fly(dt / 3);
          for (const q of stuck) { q.age += dt; if (q.age > (q.t ? 2.6 : 2) && !(q.t && q.t.good)) q.gone = true; }
          stuck = stuck.filter((q) => !q.gone);
          for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 420 * dt; }
          bits = bits.filter((b) => b.t < b.life);
          shakeT = Math.max(0, shakeT - dt);
          if (big && (big.t += dt) > 1.3) big = null;
        }

        /* ---- drawing ---- */
        function drawTarget(t) {
          const k = Math.min(1, t.born / 0.3) * (t.out >= 0 ? Math.max(0, 1 - t.out / 0.35) : 1);
          if (!k) return;
          const x = t.x + Math.sin(t.shake * 50) * t.shake * 18;
          c.save(); c.translate(x, t.y); c.scale(k, k);
          if (t.good) { c.beginPath(); c.arc(0, 0, t.r + 7, 0, 7); c.fillStyle = 'rgba(61,227,122,.85)'; c.fill(); }
          // the rings are kept outside the letter, so both can be seen
          c.shadowColor = 'rgba(20,20,40,.35)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
          for (const [q, col] of [[1, '#2b2350'], [0.95, '#fff'], [0.87, '#3b9cf0'], [0.76, '#e8353b'], [0.66, '#ffd34d'], [0.58, '#fff']]) {
            c.beginPath(); c.arc(0, 0, t.r * q, 0, 7); c.fillStyle = col; c.fill(); c.shadowColor = 'transparent';
          }
          const q = t.r * 0.58;
          drawGlyph(c, t.g, 0, 0, q, '#111', FONT);
          c.restore();
        }
        function drawPath() {
          if (!cfg.line || busy || flight || pose !== 'ready') return;
          const t = tipAt(aim.a), v = speedOf(cfg.draw ? Math.max(charge, 0.15) : 1);
          let x = t.x, y = t.y, vy = Math.sin(aim.a) * v, gone = 0;
          const vx = Math.cos(aim.a) * v, dt = 0.004;
          let next = 16;
          while (gone < cfg.line && x < W && y < GROUND + 10) {
            const ox = x, oy = y;
            x += vx * dt; y += vy * dt; vy += cfg.g * dt;
            gone += Math.hypot(x - ox, y - oy);
            if (gone >= next) {
              next += 18;
              c.globalAlpha = 0.95 * (1 - gone / cfg.line * 0.7);
              c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(30,30,80,.6)'; c.stroke();
            }
          }
          c.globalAlpha = 1;
        }
        function round(x, y, w, h, q) { c.beginPath(); c.roundRect(x, y, w, h, q); }
        function draw() {
          c.setTransform(2, 0, 0, 2, 0, 0);
          c.clearRect(0, 0, W, H);
          // the posts the targets slide on
          for (const t of targets) {
            const g = c.createLinearGradient(t.x - 5, 0, t.x + 5, 0); g.addColorStop(0, '#5f4126'); g.addColorStop(0.5, '#a37a4d'); g.addColorStop(1, '#5f4126');
            c.fillStyle = 'rgba(40,30,10,.22)'; c.beginPath(); c.ellipse(t.x + 6, GROUND + 6, 26, 6, 0, 0, 7); c.fill();
            c.fillStyle = g; round(t.x - 5, 64, 10, GROUND - 58, 4); c.fill();
          }
          targets.forEach(drawTarget);
          for (const q of stuck) {
            if (q.t) drawArrow(q.t.x + 9 + Math.sin(q.t.shake * 50) * q.t.shake * 18, q.t.y + q.dy, q.a + Math.sin(q.age * 45) * 0.05 * Math.max(0, 1 - q.age * 3));
            else drawArrow(q.x, q.y, q.a, clamp((2 - q.age) * 2, 0, 1));
          }
          drawPath();
          // the string is pulled: the archer strains a little at the full draw
          const strain = charge > 0.9 ? Math.sin(clock * 60) * 0.004 : 0;
          drawArcher(POSE[left || pose === 'shoot' ? pose : 'shoot'], aim.a + strain);
          if (flight) drawArrow(flight.x, flight.y, Math.atan2(flight.vy, flight.vx));
          if (cfg.draw && charge > 0) {   // the power of the draw
            const x = 262, y = 492, w = 190;
            round(x - 5, y - 5, w + 10, 28, 14); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill();
            const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ffd34d'); g.addColorStop(0.6, '#ff9a2e'); g.addColorStop(1, '#2fb36a');
            c.save(); round(x, y, w, 18, 9); c.clip(); c.fillStyle = '#e6e2f2'; c.fillRect(x, y, w, 18); c.fillStyle = g; c.fillRect(x, y, w * charge, 18); c.restore();
          }
          // the arrows that are left
          round(718, 492, 228, 40, 14); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
          for (let i = 0; i < ARROWS; i++) {
            const x = 738 + i * 21;
            c.globalAlpha = i < left ? 1 : 0.15;
            c.fillStyle = '#8a5a2e'; c.fillRect(x - 1.5, 503, 3, 22);
            c.fillStyle = '#2b2350'; c.beginPath(); c.moveTo(x, 496); c.lineTo(x + 5, 506); c.lineTo(x - 5, 506); c.closePath(); c.fill();
            c.fillStyle = '#e8353b'; c.beginPath(); c.moveTo(x, 515); c.lineTo(x + 5, 520); c.lineTo(x + 5, 528); c.lineTo(x, 523); c.lineTo(x - 5, 528); c.lineTo(x - 5, 520); c.closePath(); c.fill();
          }
          c.globalAlpha = 1;
          for (const b of bits) { c.globalAlpha = 1 - b.t / b.life; c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.s, 0, 7); c.fill(); }
          c.globalAlpha = 1;
          if (big) {
            const k = Math.min(1, big.t * 5) * (1 + Math.max(0, 0.25 - big.t) * 0.8);
            c.save(); c.globalAlpha = Math.min(1, (1.3 - big.t) * 4); c.translate(W / 2 - 60, 200); c.scale(k, k);
            c.font = `900 62px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineJoin = 'round';
            c.lineWidth = 12; c.strokeStyle = '#fff'; c.strokeText('في المنتصف!', 0, 0); c.fillStyle = '#e8641b'; c.fillText('في المنتصف!', 0, 0);
            c.restore();
          }
          cv.style.transform = shakeT ? `translate(${Math.sin(shakeT * 90) * 3}px, 0)` : '';
        }
        const frame = (ts) => {
          if (!ctx.alive) return;
          const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
          step(dt); draw();
          raf = requestAnimationFrame(frame);
        };
        ctx.onStop(() => {
          cancelAnimationFrame(raf);
          document.removeEventListener('keydown', onKey); document.removeEventListener('keyup', onKey); removeEventListener('blur', onBlur);
        });
        lookAt(aim.x, aim.y);
        nextRound();
        raf = requestAnimationFrame(frame);
      },
    },

    's-planes': {
      bg: 'bg_cockpit', intro: 'intro_jets', introFrame: true, title: (n) => `أسقط الطائرات التي تحمل كلمات فيها حرف ${n}`, ambient: 'jet.m4a', ambientVol: 0.35,
      // the child flies a fighter jet: the jets that come out of the clouds carry words, and only
      // the ones whose word has the letter are to be shot down
      run(ctx) {
        const { api, stage, L } = ctx;
        const s = stage.scene;
        const W = 960, H = 540, HX = 480;
        const FONT = getComputedStyle(document.body).fontFamily;
        const rnd = (a, b) => a + Math.random() * (b - a);
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        // goal: jets to shoot down. max: jets in the sky at once. ok: how often a jet carries a right word.
        // life: seconds a jet takes to come close. jw: its width when it is closest
        const CFG = {
          easy: { goal: 6, max: 3, ok: 0.62, life: [10, 12], jw: 290, gap: [1.5, 2.3] },
          normal: { goal: 8, max: 4, ok: 0.56, life: [8, 9.5], jw: 260, gap: [1.1, 1.8] },
          hard: { goal: 10, max: 5, ok: 0.5, life: [6.2, 7.6], jw: 240, gap: [0.8, 1.4] },
        };
        const lvl = CFG[api.lvl()] ? api.lvl() : 'normal', cfg = CFG[lvl];

        /* ---- the words: the letter's own words, and words of other letters that do not have it ---- */
        const SAME = { 'أ': 'اأإآ', 'ت': 'تة', 'ي': 'يى' }[L.letter] || L.letter;
        const bare = (w) => [...w.replace(/[ً-ْٰـ]/g, '')];
        const has = (w) => bare(w).some((c) => SAME.includes(c));
        const seen = new Set();
        const uniq = (w) => w && w.word && !seen.has(w.word) && seen.add(w.word);
        let right = (L.words || []).filter((w) => has(w.word) && uniq(w)).map((w) => w.word);
        let wrong = api.shuffle(api.letters.filter((x) => x !== L).flatMap((x) => x.words || []).filter((w) => !has(w.word) && uniq(w)).map((w) => w.word));
        // above the easy level, words with a look-alike letter come first, so the child has to look closely
        if (lvl !== 'easy') {
          const near = new Set(api.similarFor(L));
          const tricky = (w) => bare(w).some((c) => near.has(c));
          wrong = wrong.filter(tricky).slice(0, 8).concat(wrong.filter((w) => !tricky(w)));
        }
        wrong = wrong.slice(0, 16);
        // a letter with too few words plays with the letter shapes instead
        if (right.length < 2 || wrong.length < 3) { right = ctx.targets.slice(); wrong = ctx.others.slice(); }
        let bagR = [], bagW = [];
        const nextWord = (ok) => {
          if (ok) { if (!bagR.length) bagR = api.shuffle(right); return bagR.pop(); }
          if (!bagW.length) bagW = api.shuffle(wrong);
          return bagW.pop();
        };

        ctx.prompt(`صوّب بالماوس أو بالأسهم، واضغط أو اضغط المسافة لتطلق النار على الطائرات التي تحمل كلمة فيها حرف ${L.name}، ولا تُصب غيرها`);
        const dots = ctx.dots(cfg.goal);
        dots.set(0, 'now');

        /* ---- layers: the sky (jets, explosions), the cockpit in front of it, then the guns and the sight ---- */
        const mk = () => { const cv = api.el('canvas', { class: 'spr jet-cv', width: W * 2, height: H * 2 }); place(cv, 0, 0, W, H); return cv; };
        const skyCv = mk(), fxCv = mk();
        const front = stage.img('cockpit_front', 0, 0, W, H, 'jet-front');
        const bg = s.querySelector('.bg');
        bg.after(skyCv, front, fxCv);
        s.classList.add('jet-scene');
        const c = skyCv.getContext('2d'), f = fxCv.getContext('2d');
        c.imageSmoothingQuality = f.imageSmoothingQuality = 'high';
        const pics = {};
        ['jet', 'gunflash_l', 'gunflash_r', 'bg_sky'].forEach((k) => { const i = new Image(); i.src = IMG(k); pics[k] = i; });
        const ready = (i) => i && i.complete && i.naturalWidth;
        // the guns, in stage pixels: where the barrels end, and where their flash pictures go
        const GUNS = [{ x: 88, y: 438, pic: 'gunflash_l', px: 0 }, { x: 872, y: 438, pic: 'gunflash_r', px: 604 }];
        const FLASH_Y = 298.6, FLASH_W = 356, FLASH_H = 218;

        /* ---- the child's own jet: it turns where the sight goes, so the sky banks and slides behind the
           cockpit, the sea of clouds rushes by underneath, and the cockpit shakes with the engine and the guns ---- */
        const VY = 262;   // the horizon, where the far clouds meet
        // the jet rolls while the sight moves and levels out when it stops, so the sky holds still for aiming
        const BANK = 0.14, SLIDE = 0.04, ZOOM = 1.1;
        const view = { rot: 0, px: 0, py: 0, vx: 0, vy: 0, lx: null, ly: null, m: new DOMMatrix(), inv: new DOMMatrix() };
        const GUN_SOUND = 'shot';
        let kick = 0;
        function steer(dt) {
          if (view.lx != null && dt > 0) {
            const kv = Math.min(1, dt * 6);
            view.vx += ((aim.x - view.lx) / dt - view.vx) * kv;
            view.vy += ((aim.y - view.ly) / dt - view.vy) * kv;
          }
          view.lx = aim.x; view.ly = aim.y;
          const k = Math.min(1, dt * 3);
          const rot = clamp(-view.vx / 1400, -1, 1) * BANK + Math.sin(clock * 0.9) * 0.012 + Math.sin(clock * 2.3) * 0.005;
          view.rot += (rot - view.rot) * k;
          view.px += (-(aim.x - HX) * SLIDE - view.px) * k;
          view.py += (-(aim.y - 200) * SLIDE + clamp(-view.vy / 40, -18, 18) + Math.sin(clock * 1.3) * 4 - view.py) * k;
          view.m = new DOMMatrix().translate(HX + view.px, VY + view.py).rotate(view.rot * 180 / Math.PI).scale(ZOOM).translate(-HX, -VY);
          view.inv = view.m.inverse();
        }
        const toWorld = (x, y) => { const p = view.inv.transformPoint({ x, y }); return [p.x, p.y]; };
        const toScreen = (x, y) => { const p = view.m.transformPoint({ x, y }); return [p.x, p.y]; };
        // the clouds that rush past below: they come from the horizon and grow as they get near
        let wisps = [], wispT = 0;
        function stepWisps(dt) {
          wispT -= dt;
          while (wispT <= 0) {
            wispT += rnd(0.04, 0.09);
            if (Math.random() < 0.35) {   // a thin speed line, anywhere around the edges
              wisps.push({ line: true, a: rnd(0, Math.PI * 2), d: rnd(120, 200), v: rnd(1.6, 2.2), t: 0 });
            } else {   // a puff of cloud, only below the horizon, where the clouds are
              wisps.push({ a: rnd(0.12, Math.PI - 0.12), d: rnd(10, 40), v: rnd(0.9, 1.3), w: rnd(0.6, 1.4), t: 0 });
            }
          }
          for (const o of wisps) { o.t += dt; o.d *= 1 + dt * 1.25 * o.v; }
          wisps = wisps.filter((o) => o.d < 900);
        }
        function drawWisps() {
          for (const o of wisps) {
            const ca = Math.cos(o.a), sa = Math.sin(o.a);
            if (o.line) {
              if (o.d < 260) continue;   // the middle stays clear for the jets
              const al = Math.min(1, (o.d - 260) / 120) * Math.min(1, (900 - o.d) / 200) * 0.45;
              c.save();
              c.globalAlpha = al; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 1.2 + o.d * 0.003;
              c.beginPath(); c.moveTo(HX + ca * o.d, VY + sa * o.d * 0.6); c.lineTo(HX + ca * o.d * 1.3, VY + sa * o.d * 0.78); c.stroke();
              c.restore();
              continue;
            }
            const x = HX + ca * o.d * 1.5, y = VY + sa * o.d * 0.55;
            const r = 4 + o.d * 0.09 * o.w;
            const al = Math.min(1, o.t * 3) * Math.min(1, (900 - o.d) / 300) * 0.7;
            c.save();
            c.globalAlpha = al;
            c.translate(x, y);
            c.rotate(Math.atan2(sa * 0.55, ca * 1.5));
            c.scale(3.2, 1);
            // a bluish shadow under the white, so the puff shows over the white clouds too
            let g = c.createRadialGradient(0, r * 0.35, 0, 0, r * 0.35, r);
            g.addColorStop(0, 'rgba(110,145,200,.45)'); g.addColorStop(1, 'rgba(110,145,200,0)');
            c.fillStyle = g; c.beginPath(); c.arc(0, r * 0.35, r, 0, 7); c.fill();
            g = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.85);
            g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 7); c.fill();
            c.restore();
          }
        }
        function shake() {
          kick = Math.max(0, kick - 0.12);
          const x = (Math.random() - 0.5) * (0.8 + kick * 3), y = (Math.random() - 0.5) * (0.8 + kick * 3) + kick * 2;
          front.style.transform = fxCv.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        }

        /* ---- state ---- */
        const aim = { x: HX, y: 200, tx: HX, ty: 200 };
        const held = new Set();
        let jets = [], parts = [], shots = [], floats = [];
        let found = 0, mistakes = 0, wrongRun = 0, state = 'play', clock = 0, raf = 0, last = 0;
        let spawnT = 0.3, cool = 0, flash = 0, hurt = 0, winT = 0;
        bg.style.visibility = 'hidden';   // the sky is drawn on the canvas from now on

        function spawn() {
          const live = jets.filter((j) => j.state === 'fly');
          if (live.length >= cfg.max) return;
          const needRight = found + live.filter((j) => j.ok).length < cfg.goal;
          // never more than two wrong ones in a row, and always a right one in the sky
          const ok = needRight && (wrongRun >= 2 || !live.some((j) => j.ok) || Math.random() < cfg.ok);
          wrongRun = ok ? 0 : wrongRun + 1;
          // come out of the clouds away from the jets that are already there
          let best = null, bestD = -1;
          for (let k = 0; k < 12; k++) {
            const x0 = rnd(250, 710), y0 = rnd(205, 245);
            const x1 = clamp(HX + (x0 - HX) * 2.3 + rnd(-90, 90), 140, 820), y1 = rnd(92, 165);
            const d = live.reduce((m, j) => Math.min(m, Math.hypot(j.x1 - x1, (j.y1 - y1) * 1.6) + Math.abs(j.t - 0) * 120), 999);
            if (d > bestD) { bestD = d; best = { x0, y0, x1, y1 }; }
          }
          jets.push(Object.assign(best, {
            ok, word: nextWord(ok), t: 0, life: rnd(...cfg.life), state: 'fly', ph: rnd(0, 6), pass: 0,
            x: best.x0, y: best.y0, sc: 0.14, rot: 0, a: 0, ox: 0,
          }));
        }
        // flying jets move apart, so a word is never hidden behind another jet
        function makeRoom(dt) {
          const fly = jets.filter((j) => j.state === 'fly');
          for (const a of fly) for (const b of fly) {
            if (a === b) continue;
            const pa = plate(a), pb = plate(b);
            const wa = Math.max(JW(a) * 0.9, pa.w), wb = Math.max(JW(b) * 0.9, pb.w);
            const ta = a.y - JW(a) * 0.25, tb = b.y - JW(b) * 0.25;
            const ya = pa.y + pa.h, yb = pb.y + pb.h;
            const dx = a.x - b.x;
            if (Math.abs(dx) < (wa + wb) / 2 + 10 && ta < yb && tb < ya) {
              const dir = dx || (a.ph - b.ph);
              a.ox += Math.sign(dir) * 70 * dt;
              if (a.x <= 71 || a.x >= W - 71) a.ox -= Math.sign(dir) * 70 * dt;   // at the edge: the other one moves
            }
          }
        }

        /* ---- moving a jet: small near the clouds, bigger as it comes, then it rushes past ---- */
        function moveJet(j, dt) {
          if (j.state === 'fly') {
            j.t += dt / j.life;
            const e = Math.pow(Math.min(1, j.t), 1.6);
            j.sc = 0.14 + 0.86 * e;
            j.x = clamp(j.x0 + (j.x1 - j.x0) * e + Math.sin(clock * 1.1 + j.ph) * 14 * j.sc + j.ox, 70, W - 70);
            j.y = j.y0 + (j.y1 - j.y0) * e + Math.sin(clock * 1.7 + j.ph) * 6 * j.sc;
            j.rot = Math.sign(j.x1 - j.x0) * 0.12 * e + Math.sin(clock * 1.1 + j.ph + 1.2) * 0.05;
            j.a = Math.min(1, j.a + dt * 2.5);
            if (j.t >= 1) j.state = 'pass';
          } else if (j.state === 'pass') {
            j.pass += dt / 0.75;
            const p = j.pass;
            j.sc = 1 + p * p * 1.8;
            j.x += (j.x1 - HX) * dt * 2.2;
            j.y -= 260 * p * dt;
            j.a = Math.max(0, 1 - p * 1.4);
            if (p >= 1) { j.dead = true; if (j.ok) bagR.unshift(j.word); }
          } else if (j.state === 'down') {   // shot down: it tumbles away, burning
            j.dt += dt;
            j.vy += 300 * dt;
            j.x += j.vx * dt; j.y += j.vy * dt;
            j.rot += j.spin * dt;
            j.sc *= 1 - dt * 0.35;
            j.a = Math.max(0, 1 - j.dt / 1.7);
            j.smokeT -= dt;
            if (j.smokeT <= 0) {
              j.smokeT = 0.035;
              const w = JW(j);
              parts.push({ k: 'smoke', x: j.x + rnd(-w, w) * 0.12, y: j.y + rnd(-w, w) * 0.06, vx: rnd(-15, 15), vy: rnd(-40, -15), r: w * rnd(0.08, 0.14), g: w * 0.5, life: rnd(0.9, 1.5), t: 0 });
              parts.push({ k: 'fire', x: j.x + rnd(-w, w) * 0.08, y: j.y, vx: rnd(-20, 20), vy: rnd(-30, 0), r: w * rnd(0.06, 0.1), g: w * 0.15, life: rnd(0.25, 0.45), t: 0 });
            }
            if (j.dt > 1.7) j.dead = true;
          }
        }
        const JW = (j) => cfg.jw * j.sc;

        // the word it carries, on a plate under its nose
        function plate(j) {
          const w = JW(j);
          const fs = clamp(14 + j.sc * 22, 17, 36);
          c.font = `800 ${fs}px ${FONT}`;
          const tw = c.measureText(j.word).width;
          const pw = tw + fs * 1.1, ph = fs * 1.55;
          return { x: j.x - pw / 2, y: j.y + w * 0.27 + 6, w: pw, h: ph, fs };
        }
        function hitTest(j, x, y) {
          if (j.state !== 'fly' && !(j.state === 'pass' && j.pass < 0.45)) return false;
          const w = JW(j), h = w * 0.5;
          const dx = (x - j.x) / (w * 0.47), dy = (y - j.y) / (h * 0.5);
          if (dx * dx + dy * dy < 1) return true;
          const p = plate(j);
          return x > p.x - 6 && x < p.x + p.w + 6 && y > p.y - 6 && y < p.y + p.h + 6;
        }
        const under = (x, y) => jets.filter((j) => hitTest(j, x, y)).sort((a, b) => b.sc - a.sc)[0];

        /* ---- shooting ---- */
        function fire() {
          if (state !== 'play' || cool > 0) return;
          cool = 0.28;
          flash = 1;
          kick = 1;
          api.sound(GUN_SOUND, 0.3);
          shots.push({ x: aim.x, y: aim.y, t: 0 });
        }
        // the shot lands where the sight was on the screen, in the sky as it is now
        function land(sh) {
          const [x, y] = toWorld(sh.x, sh.y);
          const j = under(x, y);
          if (!j) { parts.push({ k: 'smoke', x, y, vx: 0, vy: -10, r: 5, g: 22, life: 0.5, t: 0 }); return; }
          blowUp(j, x, y);
        }
        function blowUp(j, hx, hy) {
          const w = JW(j);
          j.state = 'down'; j.dt = 0; j.smokeT = 0;
          j.vx = (j.x - HX) * 0.25 + rnd(-40, 40); j.vy = -40; j.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(2.2, 3.4);
          explode((j.x + hx) / 2, (j.y + hy) / 2, Math.max(0.85, w / 190));
          api.sound('explosion', 0.55);
          const p = plate(j);
          const [fx, fy] = toScreen(j.x, p.y + p.h / 2);
          floats.push({ word: j.word, ok: j.ok, x: fx, y: fy, t: 0 });
          if (j.ok) {
            found++;
            api.play('correct'); api.track(ctx.li, true);
            dots.set(found - 1, 'ok');
            if (found < cfg.goal) dots.set(found, 'now');
            if (found === cfg.goal) win();
          } else {
            mistakes++; hurt = 1;
            api.play('wrong'); api.track(ctx.li, false);
            ctx.flash(`انتبه! كلمة «${j.word}» ليس فيها حرف ${L.name}`, false);
          }
        }
        // fire, smoke, sparks and pieces of the jet
        function explode(x, y, k) {
          parts.push({ k: 'flash', x, y, r: 90 * k, life: 0.22, t: 0 });
          parts.push({ k: 'ring', x, y, r: 140 * k, life: 0.45, t: 0 });
          for (let i = 0; i < 14; i++) {
            const a = rnd(0, 6.3), v = rnd(30, 150) * k;
            parts.push({ k: 'fire', x: x + Math.cos(a) * 8 * k, y: y + Math.sin(a) * 8 * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: rnd(14, 30) * k, g: rnd(20, 45) * k, life: rnd(0.45, 0.85), t: 0 });
          }
          for (let i = 0; i < 12; i++) {
            const a = rnd(0, 6.3), v = rnd(20, 70) * k;
            parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, r: rnd(16, 30) * k, g: rnd(40, 80) * k, life: rnd(1.1, 1.9), t: 0, delay: rnd(0.08, 0.3) });
          }
          for (let i = 0; i < 18; i++) {
            const a = rnd(0, 6.3), v = rnd(180, 420) * k;
            parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.6), t: 0 });
          }
          for (let i = 0; i < 9; i++) {
            const a = rnd(0, 6.3), v = rnd(90, 230) * k;
            parts.push({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: rnd(3, 8) * k, rot: rnd(0, 6), spin: rnd(-9, 9), life: rnd(0.9, 1.5), t: 0 });
          }
        }
        function win() {
          state = 'won'; winT = 0;
          jets.forEach((j) => { if (j.state === 'fly') { j.state = 'pass'; j.pass = 0.2; } });
          api.wait(2300).then(() => {
            if (!ctx.alive) return;
            const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
            ctx.end(stars, mistakes ? `أسقطت كل الطائرات المطلوبة! الأخطاء: ${mistakes}` : 'أسقطت كل الطائرات المطلوبة دون أي خطأ!');
          });
        }

        /* ---- drawing ---- */
        function rrect(g, x, y, w, h, r) {
          g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
          g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
        }
        function drawJet(j) {
          if (!ready(pics.jet)) return;
          const w = JW(j), h = w * 0.5;
          c.save();
          c.globalAlpha = j.a;
          c.translate(j.x, j.y); c.rotate(j.rot);
          if (j.state === 'down') c.filter = 'brightness(.5) sepia(.5)';
          c.drawImage(pics.jet, -w / 2, -h / 2, w, h);
          c.restore();
          if (j.state === 'down') return;
          // the plate hangs on two thin lines under the nose
          const p = plate(j);
          c.save();
          c.globalAlpha = j.a;
          c.strokeStyle = 'rgba(30,45,70,.8)'; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(j.x, j.y + h * 0.42); c.lineTo(p.x + p.w * 0.25, p.y); c.moveTo(j.x, j.y + h * 0.42); c.lineTo(p.x + p.w * 0.75, p.y); c.stroke();
          rrect(c, p.x, p.y, p.w, p.h, p.h * 0.32);
          c.fillStyle = '#fffdf4'; c.fill();
          c.lineWidth = 2.5; c.strokeStyle = '#1d3557'; c.stroke();
          c.font = `800 ${p.fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
          c.fillStyle = '#14213d';
          c.fillText(j.word, p.x + p.w / 2, p.y + p.h * 0.55);
          c.restore();
        }
        function drawPart(o) {
          const u = o.t / o.life;
          if (o.delay > 0) return;
          c.save();
          if (o.k === 'flash') {
            const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
            g.addColorStop(0, `rgba(255,255,240,${1 - u})`); g.addColorStop(0.4, `rgba(255,220,120,${0.7 * (1 - u)})`); g.addColorStop(1, 'rgba(255,160,60,0)');
            c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
          } else if (o.k === 'ring') {
            c.globalAlpha = (1 - u) * 0.7; c.lineWidth = 5 * (1 - u) + 1; c.strokeStyle = '#fff3c4';
            c.beginPath(); c.arc(o.x, o.y, o.r * (0.2 + u * 0.8), 0, 7); c.stroke();
          } else if (o.k === 'fire') {
            const r = o.r + o.g * u;
            const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, r);
            const a = 1 - u;
            g.addColorStop(0, `rgba(255,${Math.round(250 - u * 120)},${Math.round(200 - u * 190)},${a})`);
            g.addColorStop(0.45, `rgba(255,${Math.round(150 - u * 90)},20,${a * 0.85})`);
            g.addColorStop(1, 'rgba(200,40,0,0)');
            c.globalCompositeOperation = 'lighter'; c.fillStyle = g;
            c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.fill();
          } else if (o.k === 'smoke') {
            const r = o.r + o.g * u;
            c.globalAlpha = Math.min(1, u * 5) * (1 - u) * 0.55;
            const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, r);
            g.addColorStop(0, 'rgba(70,64,62,1)'); g.addColorStop(1, 'rgba(90,86,84,0)');
            c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.fill();
          } else if (o.k === 'spark') {
            c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - u;
            c.strokeStyle = '#ffd36a'; c.lineWidth = 2.2; c.lineCap = 'round';
            c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x - o.vx * 0.04, o.y - o.vy * 0.04); c.stroke();
          } else if (o.k === 'bit') {
            c.globalAlpha = 1 - u * u;
            c.translate(o.x, o.y); c.rotate(o.rot);
            c.fillStyle = '#3a4a63'; c.strokeStyle = '#ffb347'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(-o.r, -o.r * 0.6); c.lineTo(o.r, -o.r * 0.2); c.lineTo(-o.r * 0.2, o.r); c.closePath(); c.fill(); c.stroke();
          }
          c.restore();
        }
        function stepParts(dt) {
          for (const o of parts) {
            if (o.delay > 0) { o.delay -= dt; continue; }
            o.t += dt;
            if (o.vx != null) {
              const drag = o.k === 'smoke' ? 1.6 : o.k === 'fire' ? 2.4 : 0.4;
              o.vx *= 1 - Math.min(1, dt * drag); o.vy *= 1 - Math.min(1, dt * drag);
              if (o.k === 'bit' || o.k === 'spark') o.vy += 420 * dt;
              if (o.k === 'smoke') o.vy -= 12 * dt;
              o.x += o.vx * dt; o.y += o.vy * dt;
            }
            if (o.spin) o.rot += o.spin * dt;
          }
          parts = parts.filter((o) => o.t < o.life);
        }
        // the tracers: glowing dashes from each gun to where the sight was, getting smaller far away
        function drawShot(sh) {
          const p = sh.t / 0.15;
          for (const gun of GUNS) {
            for (let i = 0; i < 4; i++) {
              const u = p - i * 0.2;
              if (u < 0 || u > 1) continue;
              const x = gun.x + (sh.x - gun.x) * u, y = gun.y + (sh.y - gun.y) * u;
              const len = 34 * (1 - u) + 6, wd = 8 * (1 - u) + 2;
              const dx = sh.x - gun.x, dy = sh.y - gun.y, d = Math.hypot(dx, dy) || 1;
              const ex = dx / d * len, ey = dy / d * len;
              f.lineCap = 'round';
              f.strokeStyle = 'rgba(255,140,30,.55)'; f.lineWidth = wd * 2;
              f.beginPath(); f.moveTo(x - ex, y - ey); f.lineTo(x, y); f.stroke();
              f.strokeStyle = '#fff6c8'; f.lineWidth = wd * 0.7;
              f.beginPath(); f.moveTo(x - ex, y - ey); f.lineTo(x, y); f.stroke();
            }
          }
        }
        function drawSight() {
          const lock = state === 'play' && !!under(...toWorld(aim.x, aim.y));
          const col = lock ? '#ffd84a' : '#7dfcff';
          const r = lock ? 22 : 28;
          f.save();
          f.translate(aim.x, aim.y);
          f.lineCap = 'round';
          for (const [lw, st] of [[6, 'rgba(10,25,40,.55)'], [2.6, col]]) {
            f.lineWidth = lw; f.strokeStyle = st;
            for (let q = 0; q < 4; q++) {
              const a = q * Math.PI / 2 + (lock ? clock * 2 : 0) + 0.35;
              f.beginPath(); f.arc(0, 0, r, a, a + 0.9); f.stroke();
            }
            f.beginPath();
            f.moveTo(-r - 12, 0); f.lineTo(-r + 6, 0); f.moveTo(r - 6, 0); f.lineTo(r + 12, 0);
            f.moveTo(0, -r - 12); f.lineTo(0, -r + 6); f.moveTo(0, r - 6); f.lineTo(0, r + 12);
            f.stroke();
          }
          f.fillStyle = col; f.beginPath(); f.arc(0, 0, 2.6, 0, 7); f.fill();
          f.restore();
        }
        // the jets show as dots on the radar of the dashboard
        function drawRadar() {
          f.save();
          for (const j of jets) {
            if (j.state === 'down' || j.dead) continue;
            const bx = 480 + (j.x - HX) * 0.07, by = 480 - (1 - Math.min(1, j.t)) * 34 + 8;
            f.globalAlpha = (0.65 + 0.35 * Math.sin(clock * 6 + j.ph)) * j.a;
            f.fillStyle = '#9bffef'; f.beginPath(); f.arc(bx, by, 3, 0, 7); f.fill();
          }
          f.restore();
        }
        function drawFloat(o) {
          const u = o.t / 1.4;
          f.save();
          f.globalAlpha = Math.min(1, (1 - u) * 3);
          const fs = 30, y = o.y - u * 60;
          f.font = `800 ${fs}px ${FONT}`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.direction = 'rtl';
          const txt = (o.ok ? '✔ ' : '✘ ') + o.word;
          const tw = f.measureText(txt).width + 34, th = 50;
          const x = clamp(o.x, tw / 2 + 8, W - tw / 2 - 8);
          rrect(f, x - tw / 2, y - th / 2, tw, th, 22);
          f.fillStyle = o.ok ? '#2bb673' : '#e0483c'; f.fill();
          f.lineWidth = 4; f.strokeStyle = '#fff'; f.stroke();
          f.fillStyle = '#fff'; f.fillText(txt, x, y + 2);
          f.restore();
        }

        function frame(ts) {
          if (!ctx.alive) return;
          const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; clock += dt;
          // the sight: keys move it, the mouse sets where it goes
          if (held.size) {
            aim.tx = clamp(aim.tx + (held.has('right') - held.has('left')) * 430 * dt, 20, W - 20);
            aim.ty = clamp(aim.ty + (held.has('down') - held.has('up')) * 330 * dt, 30, 330);
          }
          const k = Math.min(1, dt * 18);
          aim.x += (aim.tx - aim.x) * k; aim.y += (aim.ty - aim.y) * k;
          cool = Math.max(0, cool - dt);
          flash = Math.max(0, flash - dt / 0.13);
          hurt = Math.max(0, hurt - dt / 0.6);
          if (state === 'play') {
            spawnT -= dt;
            if (spawnT <= 0) { spawn(); spawnT = rnd(...cfg.gap); }
          } else winT += dt;
          jets.forEach((j) => moveJet(j, dt));
          jets = jets.filter((j) => !j.dead);
          makeRoom(dt);
          for (const sh of shots) { sh.t += dt; if (sh.t >= 0.15 && !sh.done) { sh.done = true; land(sh); } }
          shots = shots.filter((sh) => sh.t < 0.2);
          stepParts(dt);
          floats.forEach((o) => { o.t += dt; }); floats = floats.filter((o) => o.t < 1.4);
          steer(dt);
          stepWisps(dt);
          shake();

          c.setTransform(2, 0, 0, 2, 0, 0);
          c.clearRect(0, 0, W, H);
          const m = view.m;
          c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
          // the sky is a little bigger than the stage, so its edges never show when the jet banks
          if (ready(pics.bg_sky)) c.drawImage(pics.bg_sky, -70, -60, W + 140, H + 120);
          drawWisps();
          // far jets first, so the near ones cover them
          jets.slice().sort((a, b) => a.sc - b.sc).forEach(drawJet);
          parts.forEach(drawPart);

          f.setTransform(2, 0, 0, 2, 0, 0);
          f.clearRect(0, 0, W, H);
          drawRadar();
          shots.forEach(drawShot);
          if (flash > 0) {
            f.save(); f.globalAlpha = flash;
            for (const g of GUNS) if (ready(pics[g.pic])) f.drawImage(pics[g.pic], g.px, FLASH_Y, FLASH_W, FLASH_H);
            f.restore();
          }
          if (hurt > 0) {   // a red glow at the edges after a wrong jet
            const g = f.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
            g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${0.45 * hurt})`);
            f.fillStyle = g; f.fillRect(0, 0, W, H);
          }
          floats.forEach(drawFloat);
          if (state === 'won') {
            const kk = Math.min(1, winT * 3);
            f.save(); f.globalAlpha = kk; f.translate(W / 2, 180); f.scale(0.6 + kk * 0.4, 0.6 + kk * 0.4);
            f.font = `900 72px ${FONT}`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.direction = 'rtl'; f.lineJoin = 'round';
            f.lineWidth = 14; f.strokeStyle = '#fff'; f.strokeText('أحسنت أيها الطيار!', 0, 0);
            f.fillStyle = '#e8641b'; f.fillText('أحسنت أيها الطيار!', 0, 0);
            f.restore();
          } else drawSight();
          raf = requestAnimationFrame(frame);
        }

        /* ---- controls: mouse, finger or keys ---- */
        const toStage = (e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
        const setAim = (e, snap) => {
          const [x, y] = toStage(e);
          aim.tx = clamp(x, 20, W - 20); aim.ty = clamp(y, 30, 330);
          if (snap) { aim.x = aim.tx; aim.y = aim.ty; }
        };
        const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
        const onKey = (e) => {
          if (e.ctrlKey || e.altKey || e.metaKey) return;
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
            e.preventDefault();
            if (e.type === 'keydown' && !e.repeat) fire();
            return;
          }
          const k = KEYS[e.code];
          if (!k) return;
          e.preventDefault();
          if (e.type === 'keydown') held.add(k); else held.delete(k);
        };
        const onBlur = () => held.clear();
        s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) setAim(e); });
        s.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          setAim(e, e.pointerType !== 'mouse');
          fire();
        });
        document.addEventListener('keydown', onKey);
        document.addEventListener('keyup', onKey);
        addEventListener('blur', onBlur);
        ctx.onStop(() => {
          cancelAnimationFrame(raf);
          document.removeEventListener('keydown', onKey); document.removeEventListener('keyup', onKey); removeEventListener('blur', onBlur);
        });
        raf = requestAnimationFrame(frame);
      },
    },

    's-sea': {
      bg: 'bg_fish', intro: 'intro_fish', introFrame: true, title: (n) => `كُل السمك الذي يحمل حرف ${n}`, ambient: 'underwater',
      // the child steers the goldfish: it eats the fish that carry the letter and grows, and keeps away from the others
      run(ctx) {
        const { api, stage, L } = ctx;
        const s = stage.scene;
        const W = 960, H = 540, RATIO = 0.684, GOAL = 8, SAFE = 2;
        const FONT = getComputedStyle(document.body).fontFamily;
        const rnd = (a, b) => a + Math.random() * (b - a);
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        // easy: small is right and big is wrong. normal: sizes are close. hard: one size only, the wrong fish show
        // themselves (they grow, bare their teeth and follow slowly) when the goldfish comes near
        const CFG = {
          easy: { right: [76, 84], wrong: [138, 156], nRight: 4, nWrong: 4, v: [46, 70], hunt: 0 },
          normal: { right: [76, 94], wrong: [84, 106], nRight: 4, nWrong: 5, v: [46, 72], hunt: 0 },
          hard: { right: [88, 88], wrong: [88, 88], nRight: 4, nWrong: 5, v: [46, 70], hunt: 120 },
        };
        const cfg = CFG[api.lvl()] || CFG.normal;
        const easy = api.lvl() === 'easy';

        ctx.prompt(`حرّك السمكة الذهبية بالماوس أو بالأسهم، وكُل السمك الذي يحمل حرف ${L.name}، واهرب من الباقي`);
        const dots = ctx.dots(GOAL);
        dots.set(0, 'now');

        const cv = api.el('canvas', { class: 'spr fish-cv', width: W * 2, height: H * 2 });
        place(cv, 0, 0, W, H);
        s.prepend(cv);
        s.prepend(s.querySelector('.bg'));
        s.classList.add('fish-scene');
        const c = cv.getContext('2d');
        c.imageSmoothingQuality = 'high';
        const pics = {};
        ['fish_gold', 'fish_gold_open', 'fish_clown', 'fish_angel'].forEach((k) => { const i = new Image(); i.src = IMG(k); pics[k] = i; });
        // places on the pictures, as parts of the width and height: the letter, the eye and the mouth
        const ART = {
          fish_clown: { lx: 0.46, ly: 0.56, eye: [0.142, 0.508, 0.05], mouth: [0.015, 0.61] },
          fish_angel: { lx: 0.46, ly: 0.5, eye: [0.165, 0.432, 0.046], mouth: [0.015, 0.565] },
        };

        /* ---- the letters: every form has its turn, and a fish that got away comes back ---- */
        let bagR = [], bagW = [];
        const draw = (ok) => {
          if (ok) { if (!bagR.length) bagR = api.shuffle(ctx.targets); return bagR.pop(); }
          if (!bagW.length) bagW = api.shuffle(ctx.others);
          return bagW.pop();
        };

        /* ---- state ---- */
        const P = { x: W / 2, y: H / 2, vx: 0, vy: 0, dir: -1, face: -1, size: 0, w: 98, inv: 1.5, open: 0, chomp: 0, t: 0, spin: 0 };
        const aim = { on: false, x: P.x, y: P.y };
        const held = new Set();
        let fish = [], bubbles = [], floats = [];
        let eaten = 0, mistakes = 0, moved = false, state = 'play', clock = 0, raf = 0, last = 0, bubT = 0;

        function spawn(ok, first) {
          const w = rnd(...(ok ? cfg.right : cfg.wrong));
          // come in from the side that is away from the goldfish
          const left = P.x < 260 ? false : P.x > W - 260 ? true : Math.random() < 0.5;
          const h = w * RATIO, lo = h / 2 + 50, hi = H - h / 2 - 12;
          let y = 0, x = 0, best = -1;
          for (let k = 0; k < 14; k++) {
            const ty = rnd(lo, hi);
            const tx = first ? (Math.random() < 0.5 ? rnd(90, 270) : rnd(W - 270, W - 90)) : left ? -w * 0.6 : W + w * 0.6;
            const d = fish.reduce((m, f) => Math.min(m, Math.hypot((f.x - tx) * 0.6, f.y - ty) - (f.w + w) * 0.2), 999);
            if (d > best) { best = d; x = tx; y = ty; }
          }
          const dir = first ? (Math.random() < 0.5 ? -1 : 1) : left ? 1 : -1;
          fish.push({
            ok, g: draw(ok), w, x, y, y0: y, dir, face: dir, v: rnd(...cfg.v) * api.speed(),
            // the kind of fish gives the answer away on the easy level only
            art: easy ? (ok ? 'fish_clown' : 'fish_angel') : api.pick(['fish_clown', 'fish_angel']),
            t: rnd(0, 6), mad: 0, hunt: 0, hunted: false, flee: false, gulp: -1,
          });
        }
        const fill = (first) => {
          for (const ok of [true, false]) {
            const want = ok ? Math.min(cfg.nRight, GOAL - eaten) : cfg.nWrong;
            while (fish.filter((f) => f.ok === ok && f.gulp < 0).length < want) spawn(ok, first);
          }
        };
        fill(true);

        const puff = (x, y, n, pow = 60) => {
          for (let i = 0; i < n; i++) bubbles.push({ x, y, r: rnd(3, 10), vx: rnd(-pow, pow), vy: rnd(-pow, pow * 0.4), life: rnd(0.7, 1.5), t: 0 });
        };

        /* ---- meeting a fish ---- */
        const mouthOf = () => ({ x: P.x + P.dir * P.w * 0.42, y: P.y + P.w * 0.05 });
        const touch = (f, k) => {
          const dx = (f.x - P.x) / ((f.w + P.w) * 0.32 * k), dy = (f.y - P.y) / ((f.w + P.w) * 0.2 * k);
          return dx * dx + dy * dy < 1;
        };
        function eat(f) {
          f.gulp = 0;
          if (Math.abs(f.x - P.x) > 10) P.dir = Math.sign(f.x - P.x);
          P.chomp = 0.5;
          eaten++;
          P.size = Math.min(GOAL, P.size + 1);
          api.play('correct'); api.track(ctx.li, true);
          dots.set(eaten - 1, 'ok');
          if (eaten < GOAL) dots.set(eaten, 'now');
          floats.push({ g: f.g, x: f.x, y: f.y - 30, t: 0 });
          if (eaten === GOAL) win();
        }
        function bite(f) {
          mistakes++;
          P.inv = SAFE;
          P.size = Math.max(0, P.size - 1);
          const a = Math.atan2(P.y - f.y, P.x - f.x);
          P.vx = Math.cos(a) * 620; P.vy = Math.sin(a) * 420;
          f.mad = 1.1; f.hunt = 0; f.hunted = true; f.flee = true;
          f.dir = P.x > f.x ? 1 : -1; f.turn = 0.7;   // snaps at the goldfish, then swims away
          puff(P.x, P.y, 14, 130);
          api.play('wrong'); api.track(ctx.li, false, L.letter, f.g);
          ctx.flash('انتبه! هذا حرف آخر', false);
        }
        function win() {
          state = 'won'; P.spin = 0;
          fish.forEach((f) => { if (f.gulp < 0) { f.flee = true; f.hunt = 0; f.dir = f.x < W / 2 ? -1 : 1; } });
          api.wait(2100).then(() => {
            if (!ctx.alive) return;
            const stars = mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
            ctx.end(stars, mistakes ? `كبرت السمكة الذهبية! عدد العضّات: ${mistakes}` : 'كبرت السمكة الذهبية ولم تمسكها أي سمكة!');
          });
        }

        /* ---- movement ---- */
        function movePlayer(dt) {
          let tx = 0, ty = 0;
          const MAX = 340;
          if (state === 'won') { tx = (W / 2 - P.x) * 3; ty = (H / 2 - P.y) * 3; }
          else if (held.size) {
            tx = (held.has('right') - held.has('left')); ty = (held.has('down') - held.has('up'));
            const d = Math.hypot(tx, ty) || 1; tx = tx / d * MAX; ty = ty / d * MAX;
          } else if (aim.on) {
            const dx = aim.x - P.x, dy = aim.y - P.y, d = Math.hypot(dx, dy);
            if (d > 6) { const v = Math.min(MAX, d * 4.5); tx = dx / d * v; ty = dy / d * v; }
          }
          const k = Math.min(1, dt * (P.inv > SAFE - 0.35 && mistakes ? 2 : 7));
          P.vx += (tx - P.vx) * k; P.vy += (ty - P.vy) * k;
          const mx = P.w * 0.4, my = P.w * 0.3;
          P.x = clamp(P.x + P.vx * dt, mx, W - mx); P.y = clamp(P.y + P.vy * dt, my, H - my);
          if (P.chomp <= 0 && Math.abs(tx) > 30) P.dir = Math.sign(tx);
          P.face += (P.dir - P.face) * Math.min(1, dt * 14);
          P.w += (98 + P.size * 6 + (state === 'won' ? 70 : 0) - P.w) * Math.min(1, dt * 5);
          P.t += dt * (5 + Math.hypot(P.vx, P.vy) / 45);
          if (moved || mistakes) P.inv = Math.max(0, P.inv - dt);   // nothing bites before the child starts to steer
          P.chomp = Math.max(0, P.chomp - dt);
          // the mouth opens for any fish in front of it, right or wrong, so it gives nothing away
          const m = mouthOf();
          const near = fish.some((f) => f.gulp < 0 && Math.hypot(f.x - m.x, f.y - m.y) < f.w * 0.3 + 42);
          P.open = state === 'won' || (P.chomp > 0 ? Math.floor(P.chomp * 9) % 2 === 0 : near);
        }
        function moveFish(f, dt) {
          f.t += dt * (f.flee || f.hunt > 0 ? 11 : 6);
          if (f.gulp >= 0) {   // sucked into the mouth
            f.gulp += dt / 0.2;
            const m = mouthOf(), k = Math.min(1, dt * 16);
            f.x += (m.x - f.x) * k; f.y += (m.y - f.y) * k;
            if (f.gulp >= 1) { f.dead = true; puff(m.x, m.y, 10); }
            return;
          }
          f.mad = Math.max(0, f.mad - dt);
          if (f.turn > 0) {
            f.turn -= dt;
            if (f.turn <= 0) f.dir = P.x > f.x ? -1 : 1;
          } else if (f.hunt > 0) {
            f.hunt -= dt; f.mad = 0.3;
            const dx = P.x - f.x, dy = P.y - f.y, d = Math.hypot(dx, dy) || 1, v = 78 * api.speed();
            f.x += dx / d * v * dt; f.y += dy / d * v * dt; f.y0 = f.y - Math.sin(f.t * 0.2) * 10;
            if (Math.abs(dx) > 20) f.dir = Math.sign(dx);
          } else {
            f.x += f.dir * f.v * (f.flee ? 3.6 : 1) * dt;
            f.y = f.y0 + Math.sin(f.t * 0.2) * 10;
            if (cfg.hunt && !f.ok && !f.hunted && P.inv <= 0 && state === 'play' && Math.hypot(P.x - f.x, P.y - f.y) < cfg.hunt) { f.hunt = 2.6; f.hunted = true; }
          }
          f.face += (f.dir - f.face) * Math.min(1, dt * 10);
          if ((f.dir < 0 && f.x < -f.w * 0.65) || (f.dir > 0 && f.x > W + f.w * 0.65)) {
            f.dead = true;
            if (f.ok) bagR.unshift(f.g);
          }
        }

        /* ---- drawing ---- */
        // the picture is drawn in narrow slices, and a wave runs through them towards the tail
        function swim(img, w, t, amp) {
          if (!img.complete || !img.naturalWidth) return;
          const N = 24, h = w * RATIO, iw = img.naturalWidth / N;
          for (let i = 0; i < N; i++) {
            const u = i / N, dy = Math.sin(t - u * 2.6) * amp * w * u * u, over = i < N - 1 ? 1 : 0;
            c.drawImage(img, i * iw, 0, iw + over, img.naturalHeight, -w / 2 + u * w, -h / 2 + dy, w / N + over * w / img.naturalWidth, h);
          }
        }
        function angry(f, w) {
          const A = ART[f.art], h = w * RATIO, [ex, ey, er] = A.eye, X = (u) => (u - 0.5) * w, Y = (v) => (v - 0.5) * h;
          c.lineJoin = c.lineCap = 'round';
          // a heavy eyebrow
          c.strokeStyle = '#1a1020'; c.lineWidth = w * 0.032;
          c.beginPath(); c.moveTo(X(ex - er * 1.5), Y(ey) - h * 0.015); c.lineTo(X(ex + er * 1.5), Y(ey) - h * 0.14); c.stroke();
          // an open jaw with teeth
          const mx = X(A.mouth[0]), my = Y(A.mouth[1]), jl = w * 0.15, jh = h * 0.13;
          c.fillStyle = '#7c1420'; c.lineWidth = w * 0.012;
          c.beginPath(); c.moveTo(mx, my - jh * 0.55); c.quadraticCurveTo(mx + jl * 0.7, my - jh * 0.5, mx + jl, my + jh * 0.1);
          c.quadraticCurveTo(mx + jl * 0.6, my + jh * 1.1, mx + jl * 0.18, my + jh * 0.95); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = '#fff'; c.lineWidth = w * 0.005;
          const tooth = (x, y, d) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + jl * 0.22, y); c.lineTo(x + jl * 0.11, y + d); c.closePath(); c.fill(); c.stroke(); };
          for (let i = 0; i < 4; i++) tooth(mx + jl * (0.04 + i * 0.21), my - jh * (0.52 - i * 0.07), jh * 0.55);
          for (let i = 0; i < 3; i++) tooth(mx + jl * (0.2 + i * 0.2), my + jh * (0.9 - i * 0.06), -jh * 0.5);
        }
        function drawFish(f) {
          const grow = cfg.hunt ? Math.min(0.5, f.mad * 2) : Math.min(0.12, f.mad * 0.5);
          f.grow = (f.grow || 0) + (grow - (f.grow || 0)) * 0.14;
          const w = f.w * (1 + f.grow) * (f.gulp >= 0 ? Math.max(0.05, 1 - f.gulp) : 1), A = ART[f.art], h = w * RATIO;
          c.save();
          c.translate(f.x, f.y);
          c.save();
          c.scale(-f.face || 0.01, 1);   // the pictures look to the left
          swim(pics[f.art], w, f.t, 0.055);
          if (f.mad > 0 && f.gulp < 0) angry(f, w);
          c.restore();
          // the letter sits on the body and is never mirrored
          const r = Math.max(w * 0.215, f.gulp >= 0 ? 0 : 20.5), cx = -(A.lx - 0.5) * w * f.face, cy = (A.ly - 0.5) * h;
          c.beginPath(); c.arc(cx, cy, r, 0, 7);
          c.fillStyle = '#fffdf4'; c.fill();
          c.lineWidth = r * 0.09; c.strokeStyle = 'rgba(20,50,90,.55)'; c.stroke();
          glyph(f.g, cx, cy, r, '#111');
          c.restore();
        }
        const glyph = (g, x, y, r, color) => drawGlyph(c, g, x, y, r, color, FONT);
        function drawPlayer() {
          const w = P.w;
          c.save();
          c.translate(P.x, P.y);
          const gl = c.createRadialGradient(0, 0, w * 0.2, 0, 0, w * 0.62);
          gl.addColorStop(0, 'rgba(255,240,150,.55)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
          c.fillStyle = gl; c.fillRect(-w, -w, w * 2, w * 2);
          if (state === 'won') c.rotate(Math.sin(P.spin * 7) * 0.22);
          else c.rotate(clamp(P.vy / 900, -0.35, 0.35) * P.dir);
          const sq = P.chomp > 0 ? 1 + Math.sin(P.chomp * 26) * 0.05 : 1;
          c.scale((-P.face || 0.01) * sq, 2 - sq);
          if (P.inv > 0 && mistakes) c.globalAlpha = 0.55 + 0.35 * Math.sin(clock * 22);
          swim(pics[P.open ? 'fish_gold_open' : 'fish_gold'], w, P.t, 0.075);
          c.restore();
          if (P.inv > 0 && state === 'play') {   // a bubble keeps it safe for a moment
            c.beginPath(); c.arc(P.x, P.y, w * 0.6, 0, 7);
            c.fillStyle = 'rgba(200,240,255,.16)'; c.fill();
            c.lineWidth = 3; c.strokeStyle = `rgba(255,255,255,${Math.min(0.85, P.inv)})`; c.stroke();
          }
        }

        function frame(ts) {
          if (!ctx.alive) return;
          const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; clock += dt;
          if (state === 'won') { P.spin += dt; if (Math.random() < 0.3) puff(P.x + rnd(-90, 90), P.y + 40, 1, 40); }
          movePlayer(dt);
          fish.forEach((f) => moveFish(f, dt));
          // swimming fish make room for each other, so the letters stay easy to read
          for (const a of fish) for (const b of fish) {
            if (a === b || a.gulp >= 0 || b.gulp >= 0) continue;
            const dy = a.y0 - b.y0, gx = (a.w + b.w) * 0.5, gy = (a.w + b.w) * 0.33;
            if (Math.abs(a.x - b.x) < gx && Math.abs(dy) < gy) {
              a.y0 = clamp(a.y0 + (dy || a.t - b.t) / Math.abs(dy || a.t - b.t || 1) * 45 * dt, a.w * 0.34 + 46, H - a.w * 0.36);
            }
          }
          if (state === 'play') {
            for (const f of fish) {
              if (f.gulp >= 0 || f.dead || state !== 'play') continue;
              if (f.ok) { if (touch(f, 1)) eat(f); }
              else if (P.inv <= 0 && !f.flee && touch(f, 0.8)) bite(f);
            }
          }
          fish = fish.filter((f) => !f.dead);
          if (state === 'play') fill(false);
          bubT -= dt;
          if (bubT <= 0) { bubT = rnd(0.25, 0.7); bubbles.push({ x: rnd(0, W), y: H + 12, r: rnd(3, 9), vx: 0, vy: -50, life: 9, t: 0 }); }
          for (const b of bubbles) { b.t += dt; b.vy += (-70 - b.vy) * dt * 2; b.vx *= 1 - dt * 2; b.x += (b.vx + Math.sin(clock * 3 + b.r) * 8) * dt; b.y += b.vy * dt; }
          bubbles = bubbles.filter((b) => b.t < b.life && b.y > -15);
          floats.forEach((o) => { o.t += dt; }); floats = floats.filter((o) => o.t < 1.1);

          c.setTransform(2, 0, 0, 2, 0, 0);
          c.clearRect(0, 0, W, H);
          // the big fish behind, the small ones in front, so no letter is hidden for long
          fish.slice().sort((a, b) => b.w - a.w).forEach((f) => { if (f.gulp < 0) drawFish(f); });
          drawPlayer();
          fish.forEach((f) => { if (f.gulp >= 0) drawFish(f); });
          for (const b of bubbles) {
            c.globalAlpha = Math.min(1, (b.life - b.t) * 3) * 0.8;
            c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fillStyle = 'rgba(220,245,255,.25)'; c.fill();
            c.lineWidth = 1.4; c.strokeStyle = '#fff'; c.stroke();
            c.beginPath(); c.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, 0, 7); c.fillStyle = '#fff'; c.fill();
          }
          for (const o of floats) {
            c.globalAlpha = Math.min(1, (1.1 - o.t) * 2.5);
            const r = 22 + Math.min(1, o.t * 6) * 8, y = Math.max(50, o.y - o.t * 70);
            c.beginPath(); c.arc(o.x, y, r, 0, 7); c.fillStyle = '#2bb673'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke();
            glyph(o.g, o.x, y, r, '#fff');
          }
          c.globalAlpha = 1;
          raf = requestAnimationFrame(frame);
        }

        /* ---- steering: mouse, finger or arrow keys ---- */
        const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
        const onKey = (e) => {
          const k = KEYS[e.code];
          if (!k || e.ctrlKey || e.altKey || e.metaKey) return;
          if (state === 'play') e.preventDefault();
          if (e.type === 'keydown') { held.add(k); aim.on = false; moved = true; } else held.delete(k);
        };
        const onBlur = () => held.clear();
        const steer = (e) => {
          const b = s.getBoundingClientRect();
          aim.x = (e.clientX - b.left) * W / b.width; aim.y = (e.clientY - b.top) * H / b.height; aim.on = moved = true;
        };
        s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) steer(e); });
        s.addEventListener('pointerdown', (e) => { e.preventDefault(); steer(e); });
        document.addEventListener('keydown', onKey);
        document.addEventListener('keyup', onKey);
        addEventListener('blur', onBlur);
        ctx.onStop(() => {
          cancelAnimationFrame(raf);
          document.removeEventListener('keydown', onKey); document.removeEventListener('keyup', onKey); removeEventListener('blur', onBlur);
        });
        raf = requestAnimationFrame(frame);
      },
    },

    's-goal': {
      bg: 'bg_goal', intro: 'intro_goal', title: (n) => `ابحث عن أشكال حرف ${n}`,
      run(ctx) {
        const { api, stage } = ctx;
        const s = stage.scene;
        const keeper = stage.img('keeper', 317, 202, 325, 217);
        const dive = stage.img('keeper_dive', 0, 0, 324, 285);
        dive.hidden = true;
        const ball = stage.img('ball', 434, 432, 77, 76, 'ball');
        const svg = (dir) => `<svg viewBox="0 0 187 93" preserveAspectRatio="none"><path d="${dir === 'l'
          ? 'M3 46.5 L55 3 L55 24 L184 24 L184 69 L55 69 L55 90 Z' : 'M184 46.5 L132 3 L132 24 L3 24 L3 69 L132 69 L132 90 Z'}" fill="#fff" stroke="#C07000" stroke-width="5" stroke-linejoin="round"/></svg>`;
        const arrows = ['l', 'r'].map((d) => {
          const a = stage.box(d === 'l' ? 194 : 578, 419, 187, 93, 'arrow-btn');
          a.innerHTML = svg(d);
          a.append(chip(api, '', d === 'l' ? 50 : 10, 4, 127, 85, 46, 'ink'));
          return a;
        });
        const goalTxt = api.el('div', { class: 'big-say', hidden: true }, '');
        s.append(keeper, dive, ball, ...arrows, goalTxt);
        // the keeper stands ready, shuffling and bouncing on his feet
        keeper.classList.add('keeper-idle');
        const motion = true;   // the keeper's movement is part of the game, so it plays even when Windows animations are reduced
        const play = (node, frames, opt) => (motion && node.animate ? node.animate(frames, Object.assign({ fill: 'forwards' }, opt)).finished.catch(() => {}) : Promise.resolve());
        let diveAnim = [];
        const reset = () => {
          diveAnim.forEach((a) => a.cancel()); diveAnim = [];
          const back = dive.hidden === false;
          keeper.hidden = false; dive.hidden = true; goalTxt.hidden = true;
          keeper.classList.add('keeper-idle');
          ball.style.transition = 'none'; place(ball, 434, 432); ball.style.transform = '';
          // getting back up after a dive
          if (back) play(keeper, [{ transform: 'translateY(40px) scaleY(.8)', opacity: 0 }, { transform: 'translateY(-10px) scaleY(1.03)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out', fill: 'none' });
        };
        // a real dive: crouch, push off, fly along an arc towards the corner, then fall to the ground
        async function diveTo(saveLeft) {
          keeper.classList.remove('keeper-idle');
          await play(keeper, [{ transform: 'none' }, { transform: 'translateY(14px) scaleY(.86) scaleX(1.04)' }], { duration: 150, easing: 'ease-in', fill: 'none' });
          const fx = saveLeft ? 190 : 450, fy = 80;
          keeper.hidden = true; dive.hidden = false;
          place(dive, fx, fy);
          dive.style.transform = '';
          // start where the standing keeper is, then glide out to the corner
          const dx = 479 - (fx + 162), dy = 330 - (fy + 142);
          const m = saveLeft ? -1 : 1, flip = saveLeft ? ' scaleX(-1)' : '';
          const T = (x, y, r, s = 1) => `translate(${x}px, ${y}px) rotate(${m * r}deg) scale(${s})${flip}`;
          const fly = dive.animate([
            { transform: T(dx, dy, -50, 0.85), offset: 0 },
            { transform: T(dx * 0.45, dy * 0.2 - 40, -22, 0.95), offset: 0.45 },
            { transform: T(0, -14, -4), offset: 0.8 },
            { transform: T(8 * m, 0, 0) },
          ], { duration: motion ? 520 : 1, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards' });
          diveAnim = [fly];
          await fly.finished.catch(() => {});
          // falling down onto the grass with a small bounce
          const land = dive.animate([
            { transform: T(8 * m, 0, 0) },
            { transform: T(22 * m, 78, 16), offset: 0.7 },
            { transform: T(24 * m, 68, 13), offset: 0.85 },
            { transform: T(26 * m, 74, 14) },
          ], { duration: motion ? 420 : 1, easing: 'ease-in', fill: 'forwards' });
          diveAnim.push(land);
          return land;
        }
        pickOne(ctx, {
          n: 2, prompt: `سدّد الكرة نحو السهم الذي فيه حرف ${ctx.L.name}`,
          async layout(opts) { reset(); arrows.forEach((a, i) => { a.querySelector('.lt').textContent = opts[i]; a.className = 'spr arrow-btn pop-in'; }); return arrows; },
          async choose(i, ok) {
            const left = i === 0;
            const bx = left ? 250 : 640, by = 150;
            const saveLeft = ok ? !left : left;
            // the ball is kicked while the keeper crouches; on a save it ends in his gloves
            ball.style.transition = 'left .62s ease-out, top .62s cubic-bezier(.2,.7,.4,1), transform .62s';
            place(ball, ok ? bx : (left ? 201 : 687), ok ? by : 127);
            ball.style.transform = 'rotate(540deg) scale(.75)';
            const land = await diveTo(saveLeft);
            goalTxt.textContent = ok ? 'هدف!' : 'صدّها الحارس!';
            goalTxt.hidden = false;
            if (!ok) {   // the ball drops out of his hands and bounces on the grass
              ball.style.transition = 'top .55s cubic-bezier(.5,0,.75,0), transform .55s';
              place(ball, null, 432); ball.style.transform = 'rotate(720deg) scale(.9)';
              await api.wait(560);
              if (motion) ball.animate([{ transform: 'rotate(720deg) scale(.9)' }, { transform: 'translateY(-36px) rotate(800deg) scale(.9)', offset: 0.45 }, { transform: 'rotate(860deg) scale(.9)' }], { duration: 420, easing: 'ease-in-out' });
            }
            await land.finished.catch(() => {});
            await api.wait(250);
          },
          async after() { await api.wait(500); reset(); },
          async won() { await api.wait(600); },
        });
      },
    },

    's-range': {
      bg: 'bg_range', intro: 'intro_range', title: () => 'قم بإصابة الهدف المطلوب',
      run(ctx) {
        const { api, stage, L } = ctx;
        const s = stage.scene;
        // the targets slide along a rail; the sight ring follows the mouse and the hands follow it,
        // so the child has to aim and fire at the right moment, on the right letter
        const AX = 480, AY = 205, SZ = 96, GAP = 270, LOOP = GAP * 4, WIN = 44;
        const MX = 479, MY = 288; // the muzzle, in stage pixels
        const rail = stage.box(0, AY + SZ / 2 + 22, 960, 9, 'rg-rail');
        const slots = [0, 1, 2, 3].map(() => {
          const w = stage.box(0, AY - SZ / 2, SZ, SZ, 'rg-tgt');
          const face = chip(api, '', 0, 0, SZ, SZ, 54, 'oval rg-face');
          w.append(api.el('i', { class: 'rg-post' }), face);
          return { w, face, x: 0 };
        });
        const ring = stage.box(AX - 60, AY - 60, 120, 120, 'rg-ring');
        const hand = stage.box(170, 178, 620, 413, 'rg-hand');
        const gun = api.el('div', { class: 'rg-gun' },
          api.el('img', { src: IMG('hand_ready'), alt: '', class: 'rg-ready', draggable: 'false' }),
          api.el('img', { src: IMG('hand_fire'), alt: '', class: 'rg-fire', draggable: 'false' }));
        hand.append(gun);
        const blast = stage.img('muzzle_blast', MX - 170 - 150, MY - 178 - 92, 270, 169, 'rg-blast');
        hand.append(blast);
        const lite = stage.box(0, 0, 960, 540, 'rg-lite');
        s.append(rail, ...slots.map((t) => t.w), ring, hand, lite);
        // aim: where the ring is wanted (mouse), and where it is now (eased)
        const aim = { x: AX, y: AY, tx: AX, ty: AY };
        const clampAim = (x, y) => { aim.tx = Math.max(50, Math.min(910, x)); aim.ty = Math.max(110, Math.min(330, y)); };
        const toStage = (e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) * 960 / b.width, (e.clientY - b.top) * 540 / b.height]; };
        s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) clampAim(...toStage(e)); });

        const ch = L.letter;
        const f = api.forms(ch);
        const conn = api.connects(ch);
        const locs = conn ? ['start', 'middle', 'end'] : ['start', 'end'];
        const R = 6;
        const order = api.shuffle(locs.concat(locs, conn ? [] : ['start', 'end']).slice(0, R));
        const want = { start: f.initial, middle: f.medial, end: f.final };
        const LBL = { start: 'في أول الكلمة', middle: 'في وسط الكلمة', end: 'في آخر الكلمة' };
        const dots = ctx.dots(R);
        let r = -1, round = null, tried = false, busy = true, score = 0, speed = 150;

        function nextRound() {
          r++;
          if (r >= R) {
            busy = true;
            ctx.end(api.starsFor(score, R), `أصبت ${score} من ${R} من أول طلقة.`);
            return;
          }
          const loc = order[r];
          let opts = [...new Set([f.initial, f.medial, f.final])];
          if (opts.length < 3) opts.push(ctx.optionsFor(f.final, 2).find((g) => !opts.includes(g)) || T + api.pick(L.similar));
          opts = api.shuffle(opts);
          round = { right: want[loc], opts };
          // four targets on the rail: the three choices and the right one again, apart
          const lab = opts.slice();
          lab.splice((lab.indexOf(round.right) + 2) % 4, 0, round.right);
          slots.forEach((t, i) => { t.face.textContent = lab[i]; t.face.className = 'lt oval rg-face pop-in'; t.off = false; });
          tried = false;
          speed = 150 + r * 12;
          dots.set(r, 'now');
          ctx.prompt(`حرّك الدائرة نحو حرف ${L.name} ${LBL[loc]}، ثم أطلق`);
          api.say(`حرف ${L.name} ${LBL[loc]}`);
          busy = false;
        }

        const inRing = () => (Math.abs(aim.y - AY) <= 52 ? slots.find((t) => Math.abs(t.x + SZ / 2 - aim.x) <= WIN) : null);

        let raf = 0, last = 0, off = 0;
        const frame = (ts) => {
          if (!ctx.alive) return;
          const dt = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts;
          off = (off + speed * dt) % LOOP;
          slots.forEach((t, i) => {
            t.x = (((i * GAP - off) % LOOP) + LOOP) % LOOP - SZ - 12;
            t.w.style.transform = `translateX(${t.x}px)`;
          });
          const k = Math.min(1, dt * 14);
          aim.x += (aim.tx - aim.x) * k; aim.y += (aim.ty - aim.y) * k;
          ring.style.translate = `${aim.x - AX}px ${aim.y - AY}px`;
          const dx = aim.x - AX, dy = aim.y - AY;
          hand.style.translate = `${dx * 0.62}px ${dy * 0.45 + Math.abs(dx) * 0.06}px`;
          hand.style.rotate = `${dx * 0.018}deg`;
          const t = inRing();
          ring.classList.toggle('in', !!t && !t.off && !busy);
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        async function fire() {
          if (busy || !round || !ctx.alive) return;
          busy = true;
          api.sound('shot', 0.4);
          const t = inRing();
          const mb = blast.getBoundingClientRect(), sb = s.getBoundingClientRect(), sc = 960 / sb.width;
          const lx = (mb.left + mb.width * 0.55 - sb.left) * sc, ly = (mb.top + mb.height * 0.5 - sb.top) * sc;
          lite.style.background = `radial-gradient(circle at ${lx}px ${ly}px, rgba(255,214,120,.55), rgba(255,170,60,.18) 28%, transparent 55%)`;
          gun.classList.add('firing');
          anim(gun, 'kick', 300);
          anim(blast, 'on', 220);
          anim(lite, 'on', 220);
          setTimeout(() => gun.classList.remove('firing'), 260);
          await api.wait(110);
          if (!ctx.alive) return;
          if (!t) {
            ctx.flash('لم تُصِب! أطلق عندما يكون الهدف داخل الدائرة', false);
            tried = true;
            await api.wait(350);
            busy = false;
            return;
          }
          const ok = t.face.textContent === round.right;
          if (ok) {
            api.play('correct');
            if (!tried) { api.track(ctx.li, true); score++; }
            t.face.classList.add('hit-out');
            dots.set(r, tried ? 'bad' : 'ok');
            const saved = speed; speed = 40;
            await api.wait(1100);
            if (!ctx.alive) return;
            speed = saved;
            nextRound();
          } else {
            if (!tried) api.track(ctx.li, false, round.right, t.face.textContent);
            api.play('wrong');
            tried = true;
            t.off = true;
            t.face.classList.add('off');
            await anim(t.face, 'shake', 400);
            busy = false;
          }
        }
        const key = (e) => {
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) fire(); }
        };
        document.addEventListener('keydown', key);
        s.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          if (e.pointerType !== 'mouse') { clampAim(...toStage(e)); aim.x = aim.tx; aim.y = aim.ty; }
          fire();
        });
        s.classList.add('rg-scene');
        ctx.onStop(() => { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); });
        nextRound();
      },
    },

    's-space': {
      bg: 'bg_space', intro: 'intro_space', title: (n) => `ابحث عن أشكال حرف ${n}`,
      run(ctx) {
        const { api, stage } = ctx;
        const s = stage.scene;
        const CX = 479, CY = 269, Q = 0.62;
        const PL = [[153, 410, 45, 45], [116, 270, 45, 45], [241, 410, 72, 48], [225, 166, 90, 60], [463, 115, 33, 33], [568, 231, 68, 45], [496, 315, 45, 30], [521, 268, 36, 24]];
        const planets = PL.map(([x, y, w, h], i) => {
          const n = stage.img('planet' + (i + 1), 0, 0, w, h);
          const dx = x + w / 2 - CX, dy = (y + h / 2 - CY) / Q;
          const a = Math.max(40, Math.hypot(dx, dy));
          s.append(n);
          return { n, w, h, a, t: Math.atan2(dy, dx), v: 26 / a };
        });
        const sun = chip(api, '', 447, 237, 64, 64, 42, 'oval', 'background:#00C0FF;color:#fff');
        s.append(sun);
        let raf = 0, last = 0, boost = 1;
        const frame = (ts) => {
          if (!ctx.alive) return;
          const dt = Math.min(0.25, (ts - (last || ts)) / 1000); last = ts;
          for (const p of planets) {
            p.t += p.v * dt * boost;
            p.n.style.left = (CX + Math.cos(p.t) * p.a - p.w / 2) + 'px';
            p.n.style.top = (CY + Math.sin(p.t) * p.a * Q - p.h / 2) + 'px';
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        ctx.onStop(() => cancelAnimationFrame(raf));
        yesNo(ctx, {
          prompt: `هل الحرف الذي على الشمس من أشكال حرف ${ctx.L.name}؟`,
          yes: [24, 439, 72, 72], no: [879, 439, 56, 72],
          async show(g) { sun.textContent = g; sun.className = 'lt oval pop-in'; },
          async result(ok) {
            if (ok) { boost = 6; sun.classList.add('glow'); await api.wait(1100); boost = 1; }
            else { await anim(sun, 'shake', 450); await api.wait(700); }
          },
        });
      },
    },
  };

  /* ---------------- runner ---------------- */
  function run(api, li, id) {
    const meta = LIST.find((g) => g.id === id);
    const G = GAMES[id];
    const L = api.letters[li];
    const { el } = api;
    api.setTop(meta.title + ' — ' + L.name, '#/letter/' + li);
    const prompt = el('p', { class: 'prompt' }, G.title(L.name));
    const top = el('div', { class: 'game-top' }, el('div', { class: 'q-progress' }));
    const stage = makeStage(api, G.bg);
    const hud = el('div', { class: 'scene-hud', hidden: true });
    const toast = el('div', { class: 'scene-toast', hidden: true });
    stage.wrap.append(hud, toast);
    api.view.append(top, prompt, stage.wrap);
    requestAnimationFrame(stage.fit);

    const stops = [];
    let amb = null;
    const ctx = {
      api, L, li, stage, alive: true,
      targets: api.letterGlyphs(L),
      others: api.otherGlyphs(L),
      prompt: (t) => { prompt.textContent = t; },
      hud: (t) => { hud.hidden = false; hud.textContent = t; },
      dots: (n) => { const d = api.dotsBar(n); top.firstChild.replaceChildren(d.node); return d; },
      flash(t, ok) {
        toast.textContent = t; toast.className = 'scene-toast ' + (ok ? 'good' : 'bad'); toast.hidden = false;
        clearTimeout(toast._t); toast._t = setTimeout(() => (toast.hidden = true), 1400);
      },
      onStop: (fn) => stops.push(fn),
      optionsFor(right, n) {
        const pos = posOf(right);
        const set = new Set([right]);
        const tg = new Set(ctx.targets);
        const near = api.shuffle(api.similarFor(L)).map((s) => api.forms(s)[pos]);
        for (const g of near) if (set.size < n && !tg.has(g)) set.add(g);
        for (const g of api.shuffle(ctx.others)) if (set.size < n) set.add(g);
        return api.shuffle([...set]);
      },
      end(stars, line) {
        if (!ctx.alive) return;
        api.finish(li, id, stars, line);
      },
    };

    // intro screen, like the title slide of each game in the file
    const intro = el('div', { class: 'scene-intro' },
      el('div', { class: 'scene-title' }, G.title(L.name)),
      G.intro ? el('img', { class: 'scene-intro-pic' + (G.introFrame ? ' framed' : ''), src: IMG(G.intro), alt: '' }) : null,
      el('button', { class: 'btn orange scene-start' }, 'ابدأ ▶'));
    stage.scene.append(intro);
    api.say(G.title(L.name));
    intro.querySelector('button').onclick = () => {
      api.pop();
      intro.classList.add('gone');
      setTimeout(() => intro.remove(), 400);
      if (G.ambient) amb = api.ambient(G.ambient, G.ambientVol);
      G.run(ctx);
    };
    // in a class game the count has already been done: the game starts at once
    if (api.inGroup && api.inGroup()) intro.querySelector('button').click();
    api.setCleanup(() => {
      ctx.alive = false;
      stops.forEach((f) => f());
      stage.stop();
      if (amb) { amb.pause(); amb = null; }
    });
  }

  window.SCENES = { list: LIST, run, img: IMG };
})();
