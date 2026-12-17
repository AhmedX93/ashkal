/* Word pictures: takes the white background off a picture and trims the empty space around it.
   cutPicture(source) -> canvas. A photo whose edges are not white keeps its background. */
(() => {
  'use strict';
  // White closed inside the drawing is left alone: an eye or a shirt looks the same as a gap. For the pictures of the
  // program the gaps were chosen by eye: opt.seeds are pixels inside them. opt.main drops small parts away from the
  // drawing, such as a caption. opt.white: how light a background pixel is.
  window.cutPicture = function cutPicture(src, opt = {}) {
    const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height, N = W * H;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, 0, 0);
    const id = g.getImageData(0, 0, W, H), d = id.data;
    const WHITE = opt.white || 240;
    const low = (i) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    const isBg = (i) => d[i * 4 + 3] < 16 || low(i) >= WHITE;

    // white all around the edge?
    let edge = 0, white = 0;
    const border = [];
    for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
    for (let y = 1; y < H - 1; y++) border.push(y * W, y * W + W - 1);
    for (const i of border) if (d[i * 4 + 3] >= 200) { edge++; if (low(i) >= WHITE) white++; }
    const cut = opt.force || (edge > border.length * 0.2 && white > edge * 0.6);

    if (cut || opt.seeds) {
      const bg = new Uint8Array(N), st = [];
      const flood = (seeds) => {
        for (const s of seeds) if (!bg[s] && isBg(s)) { bg[s] = 1; st.push(s); }
        while (st.length) {
          const i = st.pop(), x = i % W;
          if (x > 0 && !bg[i - 1] && isBg(i - 1)) { bg[i - 1] = 1; st.push(i - 1); }
          if (x < W - 1 && !bg[i + 1] && isBg(i + 1)) { bg[i + 1] = 1; st.push(i + 1); }
          if (i >= W && !bg[i - W] && isBg(i - W)) { bg[i - W] = 1; st.push(i - W); }
          if (i < N - W && !bg[i + W] && isBg(i + W)) { bg[i + W] = 1; st.push(i + W); }
        }
      };
      if (cut) flood(border);
      if (opt.seeds) flood(opt.seeds);

      // the rim is the drawing mixed with white: work out how much of it is drawing, and take the white out
      const dist = new Uint8Array(N).fill(9);
      let ring = [];
      for (let i = 0; i < N; i++) if (bg[i]) { dist[i] = 0; ring.push(i); }
      const around = (i) => { const x = i % W, o = []; if (x > 0) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (i >= W) o.push(i - W); if (i < N - W) o.push(i + W); return o; };
      const layers = [];
      for (let k = 1; k <= 4; k++) {
        const next = [];
        for (const i of ring) for (const j of around(i)) if (dist[j] === 9) { dist[j] = k; next.push(j); }
        layers.push(next); ring = next;
      }
      const out = new Uint8ClampedArray(d);
      for (const i of layers[0].concat(layers[1])) {
        // the darkest pixel a little further in stands for the true colour
        const x = i % W, y = (i / W) | 0;
        let ref = -1, best = 256;
        for (let yy = Math.max(0, y - 2); yy <= Math.min(H - 1, y + 2); yy++) for (let xx = Math.max(0, x - 2); xx <= Math.min(W - 1, x + 2); xx++) {
          const j = yy * W + xx;
          if (dist[j] > dist[i] && low(j) < best) { best = low(j); ref = j; }
        }
        if (ref < 0 || best > 225) continue;
        const a = Math.min(1, (255 - low(i)) / (255 - best));
        if (a >= 0.97) continue;
        for (let c = 0; c < 3; c++) out[i * 4 + c] = a > 0.05 ? (d[i * 4 + c] - 255 * (1 - a)) / a : d[ref * 4 + c];
        out[i * 4 + 3] = Math.round(d[i * 4 + 3] * a);
      }
      for (let i = 0; i < N; i++) if (bg[i]) out[i * 4 + 3] = 0;
      // specks left over from the compression
      const seen = new Uint8Array(N), parts = [];
      for (let s = 0; s < N; s++) if (!seen[s] && out[s * 4 + 3] > 8) {
        const part = [s]; seen[s] = 1;
        for (let k = 0; k < part.length; k++) for (const j of around(part[k])) if (!seen[j] && out[j * 4 + 3] > 8) { seen[j] = 1; part.push(j); }
        parts.push(part);
      }
      const least = opt.main ? Math.max(...parts.map((q) => q.length)) * 0.02 : N * 0.0002;
      parts.forEach((q) => { if (q.length < least) q.forEach((i) => { out[i * 4 + 3] = 0; }); });
      id.data.set(out);
      g.putImageData(id, 0, 0);
    }

    // trim the empty space, so every picture is measured by its drawing
    const q = id.data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (q[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const out = document.createElement('canvas');
    if (x1 < 0) { out.width = W; out.height = H; out.getContext('2d').drawImage(src, 0, 0); return out; }
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, -x0, -y0);
    out.x0 = x0; out.y0 = y0; out.cut = cut;
    return out;
  };
})();
