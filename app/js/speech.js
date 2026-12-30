/* Reads a recorded word and tells how well it was pronounced, harakat included. Works without internet.
   Model: NVIDIA stt_ar_fastconformer_hybrid_large_pcd_v1.0 (CC-BY-4.0), CTC output, run by onnxruntime-web (MIT).
   The files are in the speech folder as scripts (base64), because a page opened from the disk cannot fetch files.
   They are made by _build/make_speech.py. */
(() => {
  'use strict';

  /* ---------------- everything in this function runs in a worker ---------------- */
  function workerMain() {
    const MARKS = 'َُِْ';           // fatha, damma, kasra, sukun
    const TANWEEN = 'ًٌٍ';
    const SHADDA = 'ّ', BLK = 1024, START = '▁';
    const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ';
    let session = null, vocab = [], trie = null;

    self.onmessage = async (e) => {
      const { id, type } = e.data;
      try {
        if (type === 'init') await init(e.data);
        const res = type === 'score' ? await score(e.data.pcm, e.data.word) : true;
        self.postMessage({ id, res });
      } catch (err) { self.postMessage({ id, err: String((err && err.message) || err) }); }
    };

    async function init(d) {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmBinary = d.wasm;
      // the runtime looks for its .wasm next to itself; here it is given directly, and a blob has no "next to itself"
      const mjs = d.mjs.replace(/\(new URL\("ort-wasm[^"]*",\s*import\.meta\.url\)\)\.href/g, '"x.wasm"');
      ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(new Blob([mjs], { type: 'text/javascript' })) };
      session = await ort.InferenceSession.create(d.model, { executionProviders: ['wasm'] });
      vocab = new TextDecoder().decode(d.vocab).split('\n').filter(Boolean).map((l) => l.slice(0, l.lastIndexOf(' ')));
      trie = { kids: new Map(), tok: -1 };
      vocab.forEach((t, i) => {
        if (i === 0 || i === BLK) return;
        let n = trie;
        for (const c of t) { if (!n.kids.has(c)) n.kids.set(c, { kids: new Map(), tok: -1 }); n = n.kids.get(c); }
        n.tok = i;
      });
    }

    /* ---- sound → log mel (the same numbers as NeMo: 80 bands, 25 ms windows every 10 ms) ---- */
    const NFFT = 512, HOP = 160, WIN = 400, MELS = 80;
    const hann = Float64Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)));
    const bank = (() => {
      const toMel = (f) => (f < 1000 ? f / (200 / 3) : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27));
      const toHz = (m) => (m < 15 ? m * (200 / 3) : 1000 * Math.exp((m - 15) * (Math.log(6.4) / 27)));
      const top = toMel(8000), p = Array.from({ length: MELS + 2 }, (_, i) => toHz((top * i) / (MELS + 1)));
      return Array.from({ length: MELS }, (_, m) => {
        const row = [];
        for (let k = 0; k <= NFFT / 2; k++) {
          const f = (k * 16000) / NFFT;
          const v = Math.min((f - p[m]) / (p[m + 1] - p[m]), (p[m + 2] - f) / (p[m + 2] - p[m + 1]));
          if (v > 0) row.push([k, (v * 2) / (p[m + 2] - p[m])]);
        }
        return row;
      });
    })();
    function fft(re, im) {
      const n = re.length;
      for (let i = 1, j = 0; i < n; i++) {
        let b = n >> 1;
        for (; j & b; b >>= 1) j ^= b;
        j ^= b;
        if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
      }
      for (let len = 2; len <= n; len <<= 1) {
        const a = (-2 * Math.PI) / len, h = len >> 1;
        for (let k = 0; k < h; k++) {
          const c = Math.cos(a * k), s = Math.sin(a * k);
          for (let i = k; i < n; i += len) {
            const x = re[i + h] * c - im[i + h] * s, y = re[i + h] * s + im[i + h] * c;
            re[i + h] = re[i] - x; im[i + h] = im[i] - y; re[i] += x; im[i] += y;
          }
        }
      }
    }
    function features(pcm) {
      const x = new Float64Array(pcm.length + NFFT);   // half a window of silence on both sides
      for (let i = 0; i < pcm.length; i++) x[i + NFFT / 2] = pcm[i] - (i ? 0.97 * pcm[i - 1] : 0);
      const T = Math.floor(pcm.length / HOP) + 1, len = Math.floor(pcm.length / HOP), out = new Float32Array(MELS * T);
      const off = (NFFT - WIN) / 2;
      for (let t = 0; t < len; t++) {
        const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
        for (let i = 0; i < WIN; i++) re[i + off] = (x[t * HOP + i + off] || 0) * hann[i];
        fft(re, im);
        for (let m = 0; m < MELS; m++) {
          let s = 0;
          for (const [k, w] of bank[m]) s += w * (re[k] * re[k] + im[k] * im[k]);
          out[m * T + t] = Math.log(s + 2 ** -24);
        }
      }
      for (let m = 0; m < MELS; m++) {
        let a = 0, v = 0;
        for (let t = 0; t < len; t++) a += out[m * T + t];
        a /= len;
        for (let t = 0; t < len; t++) v += (out[m * T + t] - a) ** 2;
        const sd = Math.sqrt(v / (len - 1)) + 1e-5;
        for (let t = 0; t < len; t++) out[m * T + t] = (out[m * T + t] - a) / sd;
      }
      return { data: out, T, len };
    }

    /* ---- how likely is a text, given the sound ----
       A text is a list of slots; a slot is a list of spellings that are all accepted there.
       All the ways of cutting the text into the model's tokens are added up (CTC forward over a graph). */
    const NEG = -1e30;
    const add = (a, b) => (a < b ? (b === NEG ? NEG : b + Math.log1p(Math.exp(a - b))) : a === NEG ? NEG : a + Math.log1p(Math.exp(b - a)));
    function graph(slots) {
      const nodes = [{ ch: [], eps: [] }];
      const node = () => { nodes.push({ ch: [], eps: [] }); return nodes.length - 1; };
      let at = 0;
      for (const alts of slots) {
        const to = node();
        for (const a of alts) {
          if (!a) { nodes[at].eps.push(to); continue; }
          let n = at;
          const cs = [...a];
          cs.forEach((c, i) => { const m = i === cs.length - 1 ? to : node(); nodes[n].ch.push([c, m]); n = m; });
        }
        at = to;
      }
      const edges = [], seen = new Set();
      const walk = (from, n, tr) => {
        for (const m of nodes[n].eps) walk(from, m, tr);
        for (const [c, m] of nodes[n].ch) {
          const k = tr.kids.get(c);
          if (!k) continue;
          const key = from * 1e8 + m * 2048 + k.tok;
          if (k.tok >= 0 && !seen.has(key)) { seen.add(key); edges.push({ from, to: m, tok: k.tok }); }
          walk(from, m, k);
        }
      };
      nodes.forEach((_, n) => walk(n, n, trie));
      const ends = nodes.map(() => []);
      edges.forEach((e, i) => ends[e.to].push(i));
      const closes = (n) => n === at || nodes[n].eps.some(closes);
      return { n: nodes.length, edges, ends, accept: nodes.map((_, i) => closes(i)) };
    }
    function likelihood(lp, slots) {
      const g = graph(slots), E = g.edges.length;
      let b = new Float64Array(g.n).fill(NEG), e = new Float64Array(E).fill(NEG);
      b[0] = lp[0][BLK];
      g.edges.forEach((x, i) => { if (x.from === 0) e[i] = lp[0][x.tok]; });
      for (let t = 1; t < lp.length; t++) {
        const b2 = new Float64Array(g.n), e2 = new Float64Array(E), f = lp[t];
        for (let n = 0; n < g.n; n++) {
          let s = b[n];
          for (const k of g.ends[n]) s = add(s, e[k]);
          b2[n] = s === NEG ? NEG : s + f[BLK];
        }
        for (let i = 0; i < E; i++) {
          const x = g.edges[i];
          let s = add(e[i], b[x.from]);
          for (const k of g.ends[x.from]) if (g.edges[k].tok !== x.tok) s = add(s, e[k]);
          e2[i] = s === NEG ? NEG : s + f[x.tok];
        }
        b = b2; e = e2;
      }
      let s = NEG;
      for (let n = 0; n < g.n; n++) if (g.accept[n]) { s = add(s, b[n]); for (const k of g.ends[n]) s = add(s, e[k]); }
      return s;
    }

    async function listen(pcm) {
      const f = features(pcm);
      const feeds = {};
      const [a, l] = session.inputNames;
      feeds[a] = new ort.Tensor('float32', f.data, [1, MELS, f.T]);
      feeds[l] = new ort.Tensor('int64', BigInt64Array.from([BigInt(f.len)]), [1]);
      const out = (await session.run(feeds))[session.outputNames[0]];
      const [, T, V] = out.dims, lp = [];
      for (let t = 0; t < T; t++) lp.push(out.data.subarray(t * V, (t + 1) * V));
      let heard = '', last = -1, best = 0;
      for (const r of lp) {
        let k = 0;
        for (let i = 1; i < V; i++) if (r[i] > r[k]) k = i;
        best += r[k];
        if (k !== last && k !== BLK && k) heard += vocab[k];
        last = k;
      }
      return { lp, best, heard: heard.replace(/▁/g, ' ').trim() };
    }

    /* ---- the mark of one word ----
       Checked: every letter against the letters that sound like it, and every haraka inside the word against the others.
       Not checked: the haraka or tanween on the last letter (stopping on a word without it is correct, and the model
       cannot hear it), the shadda, and a haraka before its own long vowel (the long vowel is checked as a letter).
       A correct reading must not be refused, so a doubtful letter or haraka is let pass. */
    const SOUNDS = {
      'ت': 'طدث', 'ط': 'تض', 'د': 'ضت', 'ض': 'دظ', 'س': 'صشثز', 'ص': 'سز', 'ث': 'سفت', 'ذ': 'زظد', 'ز': 'ذسظ', 'ظ': 'ضزذ',
      'ح': 'هخع', 'ه': 'حأ', 'خ': 'حغك', 'غ': 'خعق', 'ع': 'أحغ', 'أ': 'عه', 'إ': 'عه', 'آ': 'عه', 'ء': 'عه', 'ئ': 'عي', 'ؤ': 'عو', 'ق': 'كغأ', 'ك': 'قتخ',
      'ب': 'فمد', 'ف': 'بثس', 'م': 'نب', 'ن': 'مل', 'ل': 'رن', 'ر': 'لغ', 'ج': 'شدز', 'ش': 'سج', 'ي': 'وا', 'و': 'يا', 'ا': 'وي',
    };
    const isMark = (c) => /[ً-ْ]/.test(c);
    const sig = (x) => 1 / (1 + Math.exp(-x));

    function slowDown(x, f) {   // longer without changing the pitch: short words give the model too few steps
      const N = 480, H = 240, S = 160, n = Math.floor(x.length * f), o = new Float32Array(n + N);
      const w = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
      let prev = 0;
      for (let k = 0; k * H + N < n; k++) {
        let t = Math.round((k * H) / f);
        if (k) {
          const r = prev + H;
          let best = -Infinity, bt = t;
          for (let s = -S; s <= S; s += 2) {
            const q = t + s;
            if (q < 0 || q + N > x.length || r + N > x.length) continue;
            let c = 0;
            for (let i = 0; i < N; i += 2) c += x[q + i] * x[r + i];
            if (c > best) { best = c; bt = q; }
          }
          t = bt;
        }
        for (let i = 0; i < N; i++) o[k * H + i] += (x[t + i] || 0) * w[i];
        prev = t;
      }
      return o;
    }
    const padded = (x, n) => { const q = new Float32Array(x.length + 2 * n); q.set(x, n); return q; };

    // the spoken parts of the recording, divided where the child stopped for a moment; empty when nothing was said
    function spoken(x) {
      const W = 320, n = Math.floor(x.length / W), e = [];
      for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < W; k++) s += x[i * W + k] ** 2; e.push(Math.sqrt(s / W)); }
      const order = e.slice().sort((a, b) => a - b), noise = order[Math.floor(n * 0.1)] || 0, top = order[Math.floor(n * 0.98)] || 0;
      if (top < 0.003 || top < noise * 2) return [];
      const lim = Math.max(noise * 1.7, top * 0.06), GAP = 12, parts = [];   // 12 steps are a quarter of a second
      for (let i = 0; i < n; i++) {
        if (e[i] < lim) continue;
        const p = parts[parts.length - 1];
        if (p && i - p[1] <= GAP) p[1] = i; else parts.push([i, i]);
      }
      const g = 0.1 / top, cut = ([a, b]) => x.slice(Math.max(0, a - 5) * W, Math.min(n, b + 6) * W).map((v) => v * g);
      const real = parts.filter(([a, b]) => b - a >= 6);   // shorter ones are clicks
      if (!real.length) return [];
      // a word said again and again is marked by its best reading; all of it together is for a word read in pieces
      return real.length === 1 ? [cut(real[0])] : [...real.slice(-3).reverse(), [real[0][0], real[real.length - 1][1]]].map(cut);
    }

    async function score(pcm, word) {
      let best = null;
      for (const x of spoken(pcm)) {
        const r = await mark(x, word);
        if (!best || r.pct > best.pct) best = r;
        if (best.pct >= 85) break;
      }
      return best || { quiet: true };
    }
    const plain = (t) => t.replace(/[^ء-ي]/g, '').replace(/ـ/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ا');
    async function mark(x, word) {
      const slow = slowDown(x, x.length < 20000 ? 1.5 : 1.25);
      const runs = [await listen(padded(x, 4800)), await listen(padded(slow, 6400))];
      const exact = runs.some((r) => plain(r.heard) === plain(word));   // the listener wrote the very same letters: a doubt about a haraka is then mostly the listener's own mistake
      const cs = [...word].filter((c) => c !== 'ـ').map((c) => (c === ' ' ? START : c)), END = ['', '.'];
      let last = cs.length - 1;
      while (last > 0 && isMark(cs[last])) last--;
      if (cs[last] === 'ا' && cs[last - 1] === 'ً') last -= 2;   // ـًا
      // what is accepted at every place when nothing is being checked
      const base = cs.map((c, i) => {
        if (i > last) return c === SHADDA ? ['', c] : ['', c, 'ن', 'ون'];
        if (isMark(c)) return ['', c];
        if (c === 'ة') return ['ة', 'ت', 'ه'];
        if ('أإآ'.includes(c)) return [c, 'ا'];
        if (c === 'ى') return ['ى', 'ا'];
        return [c];
      });
      const test = (i, alts) => {   // the mean over the two recordings
        const s = [[START], ...base, END];
        if (i >= 0) s[i + 1] = alts;
        return runs.reduce((a, r) => a + likelihood(r.lp, s), 0) / runs.length;
      };
      const best = runs.reduce((a, r) => a + r.best, 0) / runs.length, me = test(-1);
      const letters = cs.filter((c) => !isMark(c)).length;
      const whole = sig(((me - best) / letters + 3.8) / 0.8);
      const units = [];
      cs.forEach((c, i) => {
        if (!isMark(c)) {
          if (!SOUNDS[c]) return;
          const d = Math.max(...[...SOUNDS[c]].map((o) => test(i, [o]))) - me;
          units.push({ i, kind: 'letter', p: exact ? 1 : sig((LETTER - d) / EASE), d });
        } else if (i < last && MARKS.includes(c)) {
          const next = cs[i + 1];
          if ((c === FATHA && 'اى'.includes(next)) || (c === DAMMA && next === 'و') || (c === KASRA && next === 'ي')) return;
          if (cs[i - 1] === 'ا' || cs[i - 1] === 'إ') return;
          const opts = [FATHA, DAMMA, KASRA].concat(c === SUKUN ? [SUKUN] : []);
          const v = opts.map((o) => test(i, [o]) + (o === FATHA ? 0 : 1)), mine = v[opts.indexOf(c)];
          const k = v.map((y, j) => (opts[j] === c ? -Infinity : y)), d = Math.max(...k) - mine;
          units.push({ i, kind: 'mark', p: Math.max(exact ? 0.7 : 0, sig((HARAKA - d) / EASE)), heard: opts[k.indexOf(Math.max(...k))], d });
        }
      });
      const mean = (k) => { const a = units.filter((u) => u.kind === k); return a.length ? a.reduce((s, u) => s + u.p, 0) / a.length : 1; };
      const low = units.reduce((a, u) => Math.min(a, u.p), 1);
      const pct = Math.min(100, Math.round(108 * whole * (0.6 * mean('letter') + 0.4 * mean('mark')) * (0.6 + 0.4 * low)));
      // what to show the child: the weakest place, when the word itself was heard
      const weak = whole > 0.5 ? units.filter((u) => u.p < 0.4).sort((a, b) => a.p - b.p)[0] : null;
      return { pct, whole: +whole.toFixed(2), weak: weak ? { at: weak.i, kind: weak.kind, heard: weak.heard } : null, heard: runs[0].heard, units };
    }
    // how much better another letter or haraka must fit before it counts as a mistake, and how sharply
    const LETTER = 4, HARAKA = 3, EASE = 1.2;
  }

  /* ---------------- loading, and talking to the worker ---------------- */
  let files = null, got = null, ready = null, worker = null, seq = 0, off = null;
  const jobs = new Map(), watchers = new Set();
  const tell = (v) => watchers.forEach((f) => f(v));
  const script = (src) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => { s.remove(); ok(); };
    s.onerror = () => { s.remove(); no(new Error('missing ' + src)); };
    document.head.append(s);
  });
  async function bytes(b64) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64);
    return new Uint8Array(await (await fetch('data:application/octet-stream;base64,' + b64)).arrayBuffer());
  }
  const ask = (type, data = {}, move = []) => new Promise((ok, no) => {
    const id = ++seq;
    jobs.set(id, { ok, no });
    worker.postMessage(Object.assign({ id, type }, data), move);
  });
  async function start() {
    await script('speech/index.js');
    got = {};
    for (const [k, n] of Object.entries(files.sizes)) got[k] = new Uint8Array(n);
    let parts = [];
    window.SPEECH.part = (name, at, b64) => parts.push(bytes(b64).then((b) => got[name].set(b, at)));
    let n = 0;
    for (const f of files.names) { await script('speech/' + f); await Promise.all(parts); parts = []; tell((++n / files.names.length) * 0.8); }
    const text = (b) => new TextDecoder().decode(b);
    const src = URL.createObjectURL(new Blob([text(got.ort), '\n;(', workerMain.toString(), ')();'], { type: 'text/javascript' }));
    worker = new Worker(src);
    const stop = (why) => { jobs.forEach((j) => j.no(new Error(why))); jobs.clear(); };
    worker.onmessage = (e) => { const j = jobs.get(e.data.id); if (!j) return; jobs.delete(e.data.id); if (e.data.err) j.no(new Error(e.data.err)); else j.ok(e.data.res); };
    worker.onerror = (e) => stop(e.message || 'worker');
    const g = got; got = null;
    await ask('init', { mjs: text(g.mjs), wasm: g.wasm.buffer, vocab: g.vocab, model: g.model }, [g.wasm.buffer, g.model.buffer]);
    URL.revokeObjectURL(src);
    tell(1);
  }
  window.SPEECH = {
    files(f) { files = f; },
    // ready to listen; onProgress gets 0 … 1
    load(onProgress) {
      clearTimeout(off);
      if (onProgress) watchers.add(onProgress);
      if (!ready) ready = start().catch((e) => { if (worker) worker.terminate(); worker = null; ready = null; throw e; });
      return ready.finally(() => watchers.delete(onProgress));
    },
    // the model takes a lot of memory: it is let go some minutes after the game is left
    rest() {
      clearTimeout(off);
      off = setTimeout(() => { if (worker && !jobs.size) { worker.terminate(); worker = null; ready = null; } }, 180000);
    },
    // pcm: Float32Array at 16 kHz → { pct, weak: { at, kind, heard } | null } or { quiet: true }
    score: (pcm, word) => ask('score', { pcm, word }),
  };
})();
