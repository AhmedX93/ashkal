/* Art of the farm game: SVG drawings turned into data URIs.
   Every piece is drawn standing on the bottom of its box, so it can be placed on the bottom of a field cell. */
(() => {
  'use strict';
  const uri = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
  const OL = 'stroke="#3b2a1a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const shadow = (cx, cy, rx, ry = 6) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".15"/>`;

  /* ---------- the whole farm land: sky and buildings on top, grass below ---------- */
  function background(W, H, f) {
    const fx = f.x0, fy = f.y0, fw = f.cols * f.cw, fh = f.rows * f.ch;
    const posts = [];
    for (let x = 6; x < W; x += 46) posts.push(`<rect x="${x}" y="212" width="12" height="48" rx="3" fill="#c98b4e" ${OL}/>`);
    const flowers = [];
    for (let i = 0; i < 46; i++) {
      const side = i % 4;
      const x = side === 0 ? 10 + (i * 7) % 30 : side === 1 ? W - 40 + (i * 5) % 30 : 60 + (i * 211) % (W - 120);
      const y = side < 2 ? fy + 40 + (i * 97) % (fh - 60) : H - 26 + (i % 3) * 6;
      const c = ['#ff7aa8', '#ffd84a', '#ffffff', '#c18bff'][i % 4];
      flowers.push(`<g transform="translate(${x} ${y})"><circle r="4" cx="-4" fill="${c}"/><circle r="4" cx="4" fill="${c}"/><circle r="4" cy="-4" fill="${c}"/><circle r="4" cy="4" fill="${c}"/><circle r="3" fill="#f6a623"/></g>`);
    }
    const trees = [];
    for (let x = 260; x < W - 100; x += 170) {
      if (x > 520 && x < 900) continue;
      if (x > 1700 && x < 2180) continue;
      const s = 0.8 + ((x * 7) % 5) / 10;
      trees.push(`<g transform="translate(${x} ${196}) scale(${s})"><rect x="-5" y="-14" width="10" height="20" fill="#8a5a32"/><circle cy="-30" r="22" fill="#5cb048"/><circle cx="-14" cy="-20" r="14" fill="#4ea33c"/><circle cx="14" cy="-20" r="14" fill="#4ea33c"/></g>`);
    }
    return uri(W, H, `
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#d6f0ff"/></linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd650"/><stop offset="1" stop-color="#6cbf3a"/></linearGradient>
        <pattern id="tuft" width="150" height="110" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#4c9a2a" stroke-width="2" stroke-linecap="round" opacity=".5">
            <path d="M20 30l3 -9l2 9l3 -7l2 7"/><path d="M96 74l3 -9l2 9l3 -7l2 7"/><path d="M60 100l3 -8l2 8"/><path d="M128 20l3 -8l2 8l3 -6l2 6"/>
          </g>
          <circle cx="44" cy="70" r="3" fill="#a5e06a" opacity=".6"/><circle cx="120" cy="96" r="2.5" fill="#a5e06a" opacity=".6"/>
        </pattern>
      </defs>
      <rect width="${W}" height="270" fill="url(#sky)"/>
      <circle cx="${W - 150}" cy="70" r="40" fill="#ffe15a"/><circle cx="${W - 150}" cy="70" r="54" fill="#ffe15a" opacity=".25"/>
      <g fill="#fff" opacity=".95">
        <ellipse cx="260" cy="60" rx="60" ry="20"/><ellipse cx="300" cy="46" rx="38" ry="20"/>
        <ellipse cx="980" cy="80" rx="70" ry="19"/><ellipse cx="1020" cy="66" rx="40" ry="18"/>
        <ellipse cx="1500" cy="44" rx="46" ry="14"/><ellipse cx="1760" cy="96" rx="58" ry="16"/><ellipse cx="1790" cy="84" rx="32" ry="15"/>
      </g>
      <path d="M0 190 Q200 120 420 176 T860 166 T1300 160 T1760 150 T2200 170 T${W} 160 V270 H0Z" fill="#a6dc6c"/>
      <path d="M0 214 Q300 166 640 204 T1300 196 T1960 190 T${W} 196 V270 H0Z" fill="#94d05c"/>
      ${trees.join('')}
      <!-- the farmhouse -->
      <g transform="translate(90 60) scale(1.15)">
        <rect x="0" y="56" width="140" height="92" fill="#fff4dc" ${OL}/>
        <path d="M-12 60 L70 0 L152 60Z" fill="#e2574c" ${OL}/>
        <rect x="56" y="94" width="30" height="54" rx="4" fill="#a8683a" ${OL}/>
        <circle cx="80" cy="122" r="2.5" fill="#3b2a1a"/>
        <rect x="14" y="78" width="30" height="26" fill="#9fd8ff" ${OL}/><path d="M29 78v26M14 91h30" stroke="#3b2a1a" stroke-width="2"/>
        <rect x="98" y="78" width="30" height="26" fill="#9fd8ff" ${OL}/><path d="M113 78v26M98 91h30" stroke="#3b2a1a" stroke-width="2"/>
        <rect x="100" y="12" width="16" height="30" fill="#b0563e" ${OL}/>
      </g>
      <!-- a windmill -->
      <g transform="translate(700 40)">
        <path d="M30 180 L44 40 L76 40 L90 180Z" fill="#f2e3c6" ${OL}/>
        <rect x="50" y="130" width="20" height="50" rx="8" fill="#a8683a" ${OL}/>
        <g transform="translate(60 44)" fill="#fff" ${OL}>
          <path d="M0 0 L-8 -70 L8 -70Z"/><path d="M0 0 L70 -8 L70 8Z"/><path d="M0 0 L8 70 L-8 70Z"/><path d="M0 0 L-70 8 L-70 -8Z"/>
          <circle r="8" fill="#e2574c"/>
        </g>
      </g>
      <!-- the big barn and a silo -->
      <g transform="translate(${W - 520} 40)">
        <g transform="translate(-60 34)"><rect x="0" y="20" width="46" height="126" fill="#cfd8dc" ${OL}/><path d="M0 20 Q23 -10 46 20Z" fill="#90a4ae" ${OL}/><path d="M0 54h46M0 88h46M0 122h46" stroke="#90a4ae" stroke-width="2"/></g>
        <path d="M0 70 L34 24 L100 0 L166 24 L200 70 V180 H0Z" fill="#d6453d" ${OL}/>
        <path d="M34 24 L100 0 L166 24" fill="none" stroke="#fff" stroke-width="6"/>
        <rect x="64" y="104" width="72" height="76" fill="#a93630" ${OL}/>
        <path d="M64 104 L136 180 M136 104 L64 180" stroke="#fff" stroke-width="5"/>
        <rect x="64" y="104" width="72" height="76" fill="none" stroke="#fff" stroke-width="5"/>
        <rect x="82" y="46" width="36" height="30" fill="#fff4dc" ${OL}/>
      </g>
      <rect y="252" width="${W}" height="${H - 252}" fill="url(#grass)"/>
      <rect y="252" width="${W}" height="${H - 252}" fill="url(#tuft)"/>
      ${posts.join('')}
      <rect x="0" y="222" width="${W}" height="9" fill="#e0a868" ${OL}/>
      <rect x="0" y="242" width="${W}" height="9" fill="#e0a868" ${OL}/>
      <!-- the land the child builds on -->
      <rect x="${fx - 10}" y="${fy - 10}" width="${fw + 20}" height="${fh + 20}" rx="30" fill="#83cf4a" opacity=".55" stroke="#5aa830" stroke-width="4" stroke-dasharray="16 12"/>
      ${flowers.join('')}
    `);
  }

  /* ---------- soil and crops (box 100 x 100, soil on the bottom) ---------- */
  const soil = `
    <ellipse cx="50" cy="80" rx="47" ry="18" fill="#6b3f1f"/>
    <ellipse cx="50" cy="77" rx="45" ry="16" fill="#9a6034"/>
    <path d="M14 72 Q50 64 86 72 M10 80 Q50 72 90 80 M16 88 Q50 82 84 88" stroke="#6b3f1f" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const SPOTS = [[24, 76], [50, 72], [76, 76]];
  const at = (fn) => SPOTS.map(([x, y], i) => `<g transform="translate(${x} ${y})">${fn(i)}</g>`).join('');
  const seedsArt = () => uri(100, 100, soil + at(() => `<ellipse cx="-4" cy="2" rx="3" ry="2" fill="#f1d08a"/><ellipse cx="4" cy="0" rx="3" ry="2" fill="#f1d08a"/>`));
  const sproutArt = () => uri(100, 100, soil + at(() => `<path d="M0 2 V-10" stroke="#3f8f23" stroke-width="3" stroke-linecap="round"/><path d="M0 -8 Q-12 -16 -12 -6 Q-6 -4 0 -8Z" fill="#6cc644" stroke="#2f6e19" stroke-width="1.5"/><path d="M0 -10 Q12 -18 12 -8 Q6 -6 0 -10Z" fill="#7ed957" stroke="#2f6e19" stroke-width="1.5"/>`));
  const growArt = (tint) => uri(100, 100, soil + at(() => `<path d="M0 2 V-26" stroke="#3f8f23" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M0 -10 Q-18 -20 -18 -6 Q-8 -2 0 -10Z M0 -18 Q18 -30 18 -14 Q8 -10 0 -18Z M0 -26 Q-12 -38 -14 -24 Q-6 -20 0 -26Z" fill="${tint}" stroke="#2f6e19" stroke-width="1.5"/>`));
  const leafBush = (w = 17, h = 11, c = '#4fae32') => `<ellipse cx="0" cy="-8" rx="${w}" ry="${h}" fill="${c}" stroke="#2f6e19" stroke-width="1.6"/><path d="M-10 -10 Q0 -16 10 -10 M-6 -4 Q0 -8 6 -4" stroke="#2f6e19" stroke-width="1.2" fill="none"/>`;

  const RIPE = {
    wheat: () => at(() => `<g stroke="#a7781a" stroke-width="2.4" stroke-linecap="round"><path d="M-6 2 L-10 -34"/><path d="M0 2 V-40"/><path d="M6 2 L10 -34"/></g>
      ${[[-10, -34], [0, -40], [10, -34]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-8" rx="4.5" ry="11" fill="#f2c94c" stroke="#a7781a" stroke-width="1.6"/><path d="M-4 -10l-4 -4M4 -10l4 -4M-4 -4l-4 -4M4 -4l4 -4M0 -19v-8" stroke="#a7781a" stroke-width="1.4"/></g>`).join('')}`),
    carrot: () => at(() => `<path d="M-6 -4 Q0 22 6 -4Z" fill="#ff8a1f" stroke="#a64b00" stroke-width="1.6"/><path d="M-3 4h4M-2 10h3" stroke="#a64b00" stroke-width="1.2"/>
      <path d="M0 -4 Q-10 -24 -14 -26 M0 -4 Q0 -26 0 -32 M0 -4 Q10 -24 14 -26" stroke="#3f9a23" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    tomato: () => at((i) => `<path d="M0 2 V-34" stroke="#3f8f23" stroke-width="3.5"/><ellipse cx="0" cy="-22" rx="17" ry="16" fill="#58b23a" stroke="#2f6e19" stroke-width="1.6"/>
      ${[[-8, -18], [7, -26], [6, -10], [-6, -30]].slice(0, 3 + (i % 2)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ef3b36" stroke="#9e1d1a" stroke-width="1.4"/><circle cx="${x - 2}" cy="${y - 2}" r="1.6" fill="#fff" opacity=".7"/>`).join('')}`),
    corn: () => at(() => `<path d="M0 2 V-50" stroke="#4a9b2a" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M0 -14 Q-18 -22 -22 -10 M0 -26 Q18 -36 22 -22 M0 -40 Q-14 -50 -18 -44" stroke="#5cb338" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g transform="translate(5 -32) rotate(18)"><ellipse rx="5.5" ry="12" fill="#ffd54a" stroke="#b08a10" stroke-width="1.5"/><path d="M-2 -8v16M2 -8v16M-5 -3h10M-5 3h10" stroke="#d8a81a" stroke-width="1"/><path d="M-6 8 Q-6 -6 -3 -12 M6 8 Q6 -6 3 -12" stroke="#5cb338" stroke-width="3" fill="none"/></g>`),
    strawberry: () => at(() => `<ellipse cx="0" cy="-6" rx="17" ry="10" fill="#4fae32" stroke="#2f6e19" stroke-width="1.6"/>
      ${[[-9, -2], [8, -4], [0, -12]].map(([x, y]) => `<path d="M${x - 6} ${y - 3} Q${x} ${y + 12} ${x + 6} ${y - 3} Q${x} ${y - 6} ${x - 6} ${y - 3}Z" fill="#ff3d5a" stroke="#a3132c" stroke-width="1.3"/><path d="M${x - 4} ${y - 4} l4 -3 l4 3" stroke="#2f8f1c" stroke-width="2" fill="none"/><circle cx="${x - 2}" cy="${y + 1}" r=".9" fill="#ffe27a"/><circle cx="${x + 2}" cy="${y + 3}" r=".9" fill="#ffe27a"/>`).join('')}`),
    potato: () => at(() => `${leafBush(16, 12, '#5aa83a')}<ellipse cx="-8" cy="4" rx="8" ry="6" fill="#d6a35a" stroke="#7a5320" stroke-width="1.5"/><ellipse cx="7" cy="5" rx="7" ry="5" fill="#c99448" stroke="#7a5320" stroke-width="1.5"/><circle cx="-10" cy="3" r="1" fill="#7a5320"/><circle cx="5" cy="4" r="1" fill="#7a5320"/>`),
    eggplant: () => at(() => `<path d="M0 2 V-34" stroke="#3f8f23" stroke-width="3.5"/><ellipse cx="0" cy="-26" rx="15" ry="10" fill="#4fa83a" stroke="#2f6e19" stroke-width="1.6"/>
      <g transform="translate(-7 -16) rotate(14)"><ellipse cy="8" rx="6" ry="12" fill="#6b2d8c" stroke="#341145" stroke-width="1.5"/><path d="M-5 -3 L0 -6 L5 -3" fill="#3f8f23" stroke="#2f6e19" stroke-width="1.5"/><ellipse cx="-2" cy="4" rx="1.6" ry="4" fill="#fff" opacity=".35"/></g>
      <g transform="translate(8 -18) rotate(-12)"><ellipse cy="8" rx="5.5" ry="11" fill="#7a35a0" stroke="#341145" stroke-width="1.5"/><path d="M-5 -3 L0 -6 L5 -3" fill="#3f8f23" stroke="#2f6e19" stroke-width="1.5"/></g>`),
    pepper: () => at((i) => `<path d="M0 2 V-34" stroke="#3f8f23" stroke-width="3.5"/><ellipse cx="0" cy="-24" rx="16" ry="13" fill="#4fae32" stroke="#2f6e19" stroke-width="1.6"/>
      ${[[-8, -14, i ? '#e5352b' : '#3fae2a'], [8, -18, '#e5352b'], [0, -30, '#f0a020']].map(([x, y, c]) => `<path d="M${x - 5} ${y - 6} Q${x - 6} ${y + 8} ${x} ${y + 12} Q${x + 6} ${y + 8} ${x + 5} ${y - 6}Z" fill="${c}" stroke="#5a1410" stroke-width="1.3"/><path d="M${x} ${y - 6} v-4" stroke="#2f6e19" stroke-width="2"/>`).join('')}`),
    cabbage: () => at(() => `<ellipse cx="0" cy="-6" rx="18" ry="9" fill="#3f9a2f" stroke="#2f6e19" stroke-width="1.5"/><circle cy="-12" r="12" fill="#a8dc6a" stroke="#4a8a2a" stroke-width="1.8"/><path d="M-6 -20 Q0 -10 -2 -2 M6 -20 Q2 -10 4 -2 M-10 -12 Q0 -16 10 -12" stroke="#5f9c34" stroke-width="1.4" fill="none"/>`),
    sunflower: () => at(() => `<path d="M0 2 V-52" stroke="#3f8f23" stroke-width="4" stroke-linecap="round"/><path d="M0 -18 Q-14 -26 -16 -14 Q-8 -12 0 -18Z M0 -30 Q14 -38 16 -26 Q8 -24 0 -30Z" fill="#4fae32" stroke="#2f6e19" stroke-width="1.4"/>
      <g transform="translate(0 -56)">${Array.from({ length: 10 }, (_, k) => `<ellipse rx="4" ry="9" transform="rotate(${k * 36}) translate(0 -9)" fill="#ffd21f" stroke="#b07a00" stroke-width="1.1"/>`).join('')}<circle r="7.5" fill="#7a4a1a" stroke="#3b2a1a" stroke-width="1.4"/><circle cx="-2" cy="-2" r="1.2" fill="#c08a40"/><circle cx="2" cy="1" r="1.2" fill="#c08a40"/></g>`),
    pumpkin: () => `<path d="M14 74 Q30 60 44 70 M60 66 Q76 58 88 72" stroke="#3f8f23" stroke-width="3" fill="none"/>
      <ellipse cx="20" cy="66" rx="10" ry="6" fill="#4fae32" stroke="#2f6e19" stroke-width="1.4"/><ellipse cx="84" cy="66" rx="10" ry="6" fill="#4fae32" stroke="#2f6e19" stroke-width="1.4"/>
      <g transform="translate(50 64)"><ellipse rx="26" ry="19" fill="#ff8c1a" stroke="#9a4a00" stroke-width="2"/><ellipse rx="13" ry="19" fill="none" stroke="#c86400" stroke-width="2"/><ellipse rx="2" ry="19" fill="none" stroke="#c86400" stroke-width="1.6"/><path d="M0 -18 q2 -8 7 -9" stroke="#3f7a1f" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="-14" cy="-6" rx="4" ry="6" fill="#fff" opacity=".3"/></g>`,
    watermelon: () => `<path d="M8 80 Q30 66 50 74 Q70 66 92 80" stroke="#3f8f23" stroke-width="3" fill="none"/>
      ${[[32, 70, -8], [68, 72, 8]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="20" ry="13" fill="#3e9b34" stroke="#1d5a16" stroke-width="2"/><path d="M-14 -8 Q-16 0 -14 8 M-5 -12 Q-7 0 -5 12 M5 -12 Q7 0 5 12 M14 -8 Q16 0 14 8" stroke="#1d5a16" stroke-width="2.6" fill="none"/><ellipse cx="-8" cy="-6" rx="5" ry="2.5" fill="#fff" opacity=".3"/></g>`).join('')}
      <ellipse cx="50" cy="56" rx="9" ry="5" fill="#4fae32" stroke="#2f6e19" stroke-width="1.4"/>`,
  };
  const ripeArt = (k) => uri(100, 100, soil + RIPE[k]());

  /* ---------- trees (box 120 x 150) ---------- */
  const FRUIT = {
    apple: { c: '#e8322f', s: '#8e1614', shape: 'round', stem: true },
    orange: { c: '#ff9a1f', s: '#a85a00', shape: 'round' },
    lemon: { c: '#ffe23a', s: '#a18a00', shape: 'oval' },
    mango: { c: '#ffb52e', s: '#a86200', shape: 'mango' },
    peach: { c: '#ffab7a', s: '#b0553a', shape: 'round', blush: '#ff6f7d' },
    cherry: { c: '#c8102e', s: '#5e0614', shape: 'pair' },
    pomegranate: { c: '#b3202c', s: '#5e0a12', shape: 'crown' },
    guava: { c: '#b8d86a', s: '#5f7a1e', shape: 'round', blush: '#f2e48a' },
    olive: { c: '#4f6b2a', s: '#26350f', shape: 'small' },
    fig: { c: '#7b3f8c', s: '#3a1544', shape: 'drop' },
  };
  function fruitDot(k, x, y, z = 1) {
    const f = FRUIT[k], r = 7 * z, sw = 1.5 * Math.max(1, z * 0.8);
    const shine = `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.26}" fill="#fff" opacity=".65"/>`;
    const blush = f.blush ? `<circle cx="${x + r * 0.3}" cy="${y + r * 0.2}" r="${r * 0.5}" fill="${f.blush}" opacity=".55"/>` : '';
    switch (f.shape) {
      case 'oval': return `<ellipse cx="${x}" cy="${y}" rx="${r * 1.15}" ry="${r * 0.85}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/>${shine}`;
      case 'mango': return `<ellipse cx="${x}" cy="${y}" rx="${r * 0.85}" ry="${r * 1.2}" transform="rotate(-25 ${x} ${y})" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.4}" r="${r * 0.5}" fill="#ff5a3a" opacity=".5"/>${shine}`;
      case 'pair': return `<path d="M${x - r * 0.6} ${y} Q${x} ${y - r * 2.2} ${x + r * 0.2} ${y - r * 2.2} M${x + r * 0.7} ${y + r * 0.2} Q${x + r * 0.4} ${y - r * 1.4} ${x + r * 0.2} ${y - r * 2.2}" stroke="#4a6b1e" stroke-width="${sw}" fill="none"/><circle cx="${x - r * 0.6}" cy="${y}" r="${r * 0.62}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/><circle cx="${x + r * 0.7}" cy="${y + r * 0.2}" r="${r * 0.62}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/>`;
      case 'crown': return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/><path d="M${x - r * 0.4} ${y - r * 0.8} l${r * 0.2} ${-r * 0.5} l${r * 0.2} ${r * 0.3} l${r * 0.2} ${-r * 0.3} l${r * 0.2} ${r * 0.5}Z" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/>${shine}`;
      case 'small': return `<ellipse cx="${x - r * 0.4}" cy="${y}" rx="${r * 0.45}" ry="${r * 0.6}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw * 0.8}"/><ellipse cx="${x + r * 0.5}" cy="${y + r * 0.3}" rx="${r * 0.45}" ry="${r * 0.6}" fill="#6f8f3a" stroke="${f.s}" stroke-width="${sw * 0.8}"/>`;
      case 'drop': return `<path d="M${x} ${y - r * 1.2} Q${x + r * 1.1} ${y} ${x} ${y + r} Q${x - r * 1.1} ${y} ${x} ${y - r * 1.2}Z" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/>${shine}`;
      default: return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f.c}" stroke="${f.s}" stroke-width="${sw}"/>${blush}${f.stem ? `<path d="M${x} ${y - r} l${2 * z} ${-4 * z}" stroke="#5a3a1e" stroke-width="${2 * z}"/>` : ''}${shine}`;
    }
  }
  const LEAF = { apple: '#4caf3c', lemon: '#5fbf3f', orange: '#3f9d3a', mango: '#2f8f3a', peach: '#5aae3f', cherry: '#47a83a', pomegranate: '#3e9a3a', guava: '#62b84a', olive: '#8fae6a', fig: '#3c8c36' };
  const FRUIT_AT = [[38, 58], [70, 46], [86, 72], [52, 84], [30, 86], [64, 66], [94, 50]];
  function treeArt(k, fruit) {
    if (k === 'palm') {
      const dates = fruit ? `<g fill="#b4561e" stroke="#5e2a0a" stroke-width="1.2">${[[52, 50], [58, 54], [64, 50], [55, 58], [62, 58], [70, 54], [48, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="4.6"/>`).join('')}</g>` : '';
      return uri(120, 150, `
        ${shadow(60, 144, 30)}
        <path d="M54 144 Q50 100 58 46 L66 46 Q62 100 68 144Z" fill="#b07a45" ${OL}/>
        <path d="M54 130h13M53 114h13M53 98h12M54 82h11M56 66h10" stroke="#7c5228" stroke-width="2"/>
        ${dates}
        <g fill="#3fae3a" ${OL}>
          <path d="M62 44 Q30 22 4 48 Q30 34 62 48Z"/><path d="M62 44 Q92 20 118 46 Q92 34 62 48Z"/>
          <path d="M62 44 Q40 8 18 12 Q44 22 60 46Z"/><path d="M62 44 Q84 6 104 12 Q80 22 64 46Z"/>
          <path d="M62 44 Q58 12 62 2 Q68 14 64 44Z"/>
        </g>`);
    }
    const leaf = LEAF[k] || '#4caf3c';
    const spots = k === 'olive' ? FRUIT_AT.concat([[46, 40], [78, 82], [22, 70]]) : FRUIT_AT;
    const fr = fruit ? spots.map(([x, y]) => fruitDot(k, x, y)).join('') : '';
    const crown = k === 'olive'
      ? `<g fill="${leaf}" ${OL}><ellipse cx="34" cy="70" rx="28" ry="22"/><ellipse cx="86" cy="70" rx="28" ry="22"/><ellipse cx="60" cy="44" rx="34" ry="26"/><ellipse cx="60" cy="82" rx="30" ry="20"/></g>`
      : `<g fill="${leaf}" ${OL}><circle cx="34" cy="72" r="26"/><circle cx="86" cy="72" r="26"/><circle cx="60" cy="44" r="30"/><circle cx="60" cy="80" r="26"/></g>`;
    return uri(120, 150, `
      ${shadow(60, 144, 32, 7)}
      <path d="M50 144 Q54 118 52 96 L68 96 Q66 118 72 144Z" fill="${k === 'olive' ? '#8a7a5a' : '#9b6236'}" ${OL}/>
      <path d="M58 104 Q46 96 40 86 M62 104 Q74 94 80 88" stroke="#7a4a26" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${crown}
      <g fill="#fff" opacity=".18"><circle cx="50" cy="36" r="12"/><circle cx="26" cy="64" r="8"/></g>
      ${fr}`);
  }

  /* ---------- animals (side view, facing left) ---------- */
  const animals = {
    chicken: () => uri(80, 80, `
      ${shadow(40, 76, 22, 4)}
      <path d="M34 62v12M46 62v12M30 74h8M42 74h8" stroke="#f0a020" stroke-width="3" stroke-linecap="round"/>
      <path d="M60 40 Q74 28 72 50 Q70 58 62 56Z" fill="#f7f2e8" ${OL}/>
      <ellipse cx="44" cy="48" rx="22" ry="17" fill="#fffaf0" ${OL}/>
      <path d="M40 46 Q50 40 56 50 Q48 56 40 46Z" fill="#efe6d4" stroke="#3b2a1a" stroke-width="1.6"/>
      <circle cx="26" cy="30" r="12" fill="#fffaf0" ${OL}/>
      <path d="M20 19 Q22 12 26 17 Q28 11 32 18 Q30 22 22 22Z" fill="#e8322f" ${OL}/>
      <path d="M14 30 L6 33 L14 36Z" fill="#f6a623" ${OL}/>
      <path d="M17 37 Q15 43 19 42" fill="#e8322f" stroke="#3b2a1a" stroke-width="1.4"/>
      <circle cx="22" cy="28" r="2.4" fill="#2b1d10"/>`),
    duck: () => uri(80, 80, `
      ${shadow(42, 76, 22, 4)}
      <path d="M36 62v12M48 62v12" stroke="#f08a10" stroke-width="3" stroke-linecap="round"/><path d="M30 74h10M42 74h10" stroke="#f08a10" stroke-width="4" stroke-linecap="round"/>
      <path d="M58 44 Q76 34 72 52 Q68 60 58 58Z" fill="#fffdf6" ${OL}/>
      <ellipse cx="46" cy="52" rx="24" ry="15" fill="#fffdf6" ${OL}/>
      <path d="M40 50 Q52 42 62 52 Q52 58 40 50Z" fill="#eee9dc" stroke="#3b2a1a" stroke-width="1.6"/>
      <path d="M30 46 Q26 34 28 28" stroke="#3b2a1a" stroke-width="2.2" fill="none"/><path d="M28 50 Q22 36 26 26 L34 30 Q30 38 36 46Z" fill="#fffdf6"/>
      <circle cx="28" cy="24" r="11" fill="#fffdf6" ${OL}/>
      <path d="M18 24 Q8 24 6 30 Q12 32 20 29Z" fill="#ff9f1a" ${OL}/>
      <circle cx="25" cy="21" r="2.4" fill="#2b1d10"/>`),
    sheep: () => uri(110, 90, `
      ${shadow(56, 86, 34, 5)}
      <g fill="#3b3433"><rect x="32" y="60" width="7" height="24" rx="3"/><rect x="46" y="62" width="7" height="22" rx="3"/><rect x="66" y="62" width="7" height="22" rx="3"/><rect x="80" y="60" width="7" height="24" rx="3"/></g>
      <g fill="#fbfbf6" ${OL}><circle cx="40" cy="44" r="16"/><circle cx="58" cy="36" r="17"/><circle cx="78" cy="42" r="16"/><circle cx="88" cy="56" r="12"/><circle cx="66" cy="58" r="15"/><circle cx="44" cy="60" r="14"/></g>
      <path d="M44 40 Q60 28 80 40 Q86 56 64 64 Q42 64 44 40Z" fill="#fbfbf6"/>
      <ellipse cx="22" cy="42" rx="13" ry="16" fill="#3b3433" ${OL}/>
      <ellipse cx="14" cy="32" rx="8" ry="4" fill="#3b3433" transform="rotate(-25 14 32)"/>
      <ellipse cx="32" cy="30" rx="8" ry="4" fill="#3b3433" transform="rotate(25 32 30)"/>
      <g fill="#fbfbf6" ${OL}><circle cx="24" cy="27" r="6"/><circle cx="30" cy="29" r="5"/></g>
      <circle cx="18" cy="40" r="2.6" fill="#fff"/><circle cx="18" cy="40" r="1.3" fill="#000"/>
      <ellipse cx="16" cy="52" rx="3" ry="2" fill="#8a7a78"/>`),
    goat: () => uri(110, 94, `
      ${shadow(58, 90, 34, 5)}
      <g fill="#e9e1d4" ${OL}><rect x="34" y="58" width="7" height="30" rx="3"/><rect x="48" y="60" width="7" height="28" rx="3"/><rect x="70" y="60" width="7" height="28" rx="3"/><rect x="84" y="58" width="7" height="30" rx="3"/></g>
      <g fill="#5a4636"><rect x="34" y="84" width="7" height="5" rx="2"/><rect x="48" y="84" width="7" height="5" rx="2"/><rect x="70" y="84" width="7" height="5" rx="2"/><rect x="84" y="84" width="7" height="5" rx="2"/></g>
      <path d="M94 40 Q104 34 100 46" stroke="#3b2a1a" stroke-width="3" fill="#e9e1d4"/>
      <rect x="30" y="34" width="68" height="32" rx="16" fill="#f4eee4" ${OL}/>
      <path d="M62 38 Q72 46 66 56 Q56 54 56 44Z" fill="#c9b7a0"/>
      <path d="M34 44 Q30 30 26 22 L40 18 Q44 30 46 40Z" fill="#f4eee4" ${OL}/>
      <path d="M22 18 Q34 8 28 2 M30 16 Q44 8 40 0" stroke="#8a7458" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M10 24 Q14 12 28 14 Q38 16 36 28 L30 40 Q22 44 14 40 Q8 34 10 24Z" fill="#f4eee4" ${OL}/>
      <ellipse cx="34" cy="20" rx="9" ry="4" fill="#f4eee4" ${OL} transform="rotate(25 34 20)"/>
      <path d="M16 40 Q16 52 22 54 Q24 46 22 40Z" fill="#c9b7a0" ${OL}/>
      <circle cx="22" cy="24" r="2.6" fill="#2b1d10"/><ellipse cx="12" cy="32" rx="2" ry="1.4" fill="#8a7a78"/>`),
    cow: () => uri(120, 96, `
      ${shadow(62, 92, 40, 5)}
      <g fill="#f7f4ee" ${OL}><rect x="36" y="58" width="9" height="32" rx="3"/><rect x="50" y="60" width="9" height="30" rx="3"/><rect x="78" y="60" width="9" height="30" rx="3"/><rect x="92" y="58" width="9" height="32" rx="3"/></g>
      <g fill="#3b3433"><rect x="36" y="84" width="9" height="6" rx="2"/><rect x="50" y="84" width="9" height="6" rx="2"/><rect x="78" y="84" width="9" height="6" rx="2"/><rect x="92" y="84" width="9" height="6" rx="2"/></g>
      <path d="M106 42 Q118 52 112 68" stroke="#3b2a1a" stroke-width="3" fill="none"/><circle cx="112" cy="70" r="4" fill="#3b3433"/>
      <rect x="32" y="30" width="78" height="40" rx="20" fill="#f7f4ee" ${OL}/>
      <path d="M56 32 Q66 40 60 52 Q50 50 50 40Z M86 44 Q98 40 100 54 Q90 62 84 54Z M40 54 Q48 52 48 62 Q40 66 36 60Z" fill="#3b3433"/>
      <ellipse cx="74" cy="70" rx="9" ry="5" fill="#ffb3c1" ${OL}/>
      <path d="M14 18 Q10 8 16 6 M36 18 Q40 8 34 6" stroke="#e9dcc0" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="8" cy="28" rx="9" ry="5" fill="#f7f4ee" ${OL} transform="rotate(-20 8 28)"/>
      <ellipse cx="44" cy="28" rx="9" ry="5" fill="#f7f4ee" ${OL} transform="rotate(20 44 28)"/>
      <rect x="10" y="16" width="32" height="40" rx="15" fill="#f7f4ee" ${OL}/>
      <path d="M14 22 Q22 18 24 30 Q16 34 12 28Z" fill="#3b3433"/>
      <ellipse cx="26" cy="50" rx="16" ry="10" fill="#ffb3c1" ${OL}/>
      <ellipse cx="20" cy="50" rx="2.4" ry="3" fill="#a55a6a"/><ellipse cx="32" cy="50" rx="2.4" ry="3" fill="#a55a6a"/>
      <circle cx="18" cy="32" r="3" fill="#2b1d10"/><circle cx="34" cy="32" r="3" fill="#2b1d10"/>`),
    horse: () => uri(120, 104, `
      ${shadow(64, 100, 40, 5)}
      <g fill="#a0612f" ${OL}><rect x="38" y="62" width="9" height="34" rx="3"/><rect x="52" y="64" width="9" height="32" rx="3"/><rect x="80" y="64" width="9" height="32" rx="3"/><rect x="94" y="62" width="9" height="34" rx="3"/></g>
      <g fill="#3b2a1a"><rect x="38" y="91" width="9" height="6" rx="2"/><rect x="52" y="91" width="9" height="6" rx="2"/><rect x="80" y="91" width="9" height="6" rx="2"/><rect x="94" y="91" width="9" height="6" rx="2"/></g>
      <path d="M106 44 Q124 56 114 86 Q108 70 104 56Z" fill="#5a3418" ${OL}/>
      <rect x="34" y="38" width="76" height="34" rx="17" fill="#b5703a" ${OL}/>
      <path d="M30 50 Q26 30 22 16 L40 12 Q46 30 50 44Z" fill="#b5703a" ${OL}/>
      <path d="M8 26 Q10 10 26 8 Q38 8 40 18 L36 30 Q30 40 18 40 Q8 40 8 26Z" fill="#b5703a" ${OL}/>
      <ellipse cx="12" cy="32" rx="8" ry="7" fill="#d9a070" ${OL}/>
      <circle cx="10" cy="31" r="1.6" fill="#3b2a1a"/>
      <circle cx="24" cy="18" r="2.8" fill="#2b1d10"/>
      <path d="M28 6 L32 -2 L36 8Z" fill="#b5703a" ${OL}/>
      <path d="M36 8 Q46 18 44 30 Q52 36 50 46 Q42 40 40 30 Q34 20 30 10Z" fill="#5a3418" ${OL}/>`),
  };

  /* ---------- the houses the animals live in ---------- */
  const planks = (x, y, w, h, step, c = '#c98b4e') => Array.from({ length: Math.floor(h / step) }, (_, i) => `<path d="M${x} ${y + (i + 1) * step}h${w}" stroke="${c}" stroke-width="2"/>`).join('');
  const homes = {
    coop: () => uri(220, 170, `
      ${shadow(110, 162, 104, 8)}
      <rect x="34" y="70" width="152" height="88" fill="#f4c27a" ${OL}/>
      ${planks(34, 70, 152, 88, 14)}
      <rect x="34" y="70" width="152" height="88" fill="none" ${OL}/>
      <path d="M16 78 L110 14 L204 78Z" fill="#e2574c" ${OL}/>
      <path d="M40 66 L110 22 L180 66" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>
      <circle cx="110" cy="52" r="12" fill="#fff4dc" ${OL}/><path d="M104 54 q6 -10 12 0" fill="#ffd34a" stroke="#3b2a1a" stroke-width="1.4"/>
      <path d="M92 158 V122 Q110 100 128 122 V158Z" fill="#5a3418" ${OL}/>
      <path d="M96 158 L122 158 L150 168 L120 168Z" fill="#b5803f" ${OL}/>
      <rect x="50" y="96" width="26" height="22" rx="3" fill="#9fd8ff" ${OL}/><rect x="144" y="96" width="26" height="22" rx="3" fill="#9fd8ff" ${OL}/>
      <path d="M40 158 q10 -8 20 0 q10 -8 20 0" fill="#f2d16b" stroke="#b08a10" stroke-width="1.6"/>`),
    barn: () => uri(290, 250, `
      ${shadow(145, 242, 140, 9)}
      <path d="M14 98 L58 34 L145 4 L232 34 L276 98 V240 H14Z" fill="#d6453d" ${OL}/>
      ${planks(16, 98, 258, 140, 18, '#b9382f')}
      <path d="M14 98 L58 34 L145 4 L232 34 L276 98 V240 H14Z" fill="none" ${OL}/>
      <path d="M8 102 L58 28 L145 -2 L232 28 L282 102" fill="none" stroke="#fff" stroke-width="8"/>
      <rect x="95" y="138" width="100" height="102" fill="#a93630" ${OL}/>
      <path d="M95 138 L195 240 M195 138 L95 240" stroke="#fff" stroke-width="6"/>
      <rect x="95" y="138" width="100" height="102" fill="none" stroke="#fff" stroke-width="6"/>
      <path d="M145 138 V240" stroke="#fff" stroke-width="4"/>
      <rect x="120" y="56" width="50" height="44" fill="#fff4dc" ${OL}/>
      <path d="M124 100 q8 -18 14 -4 q6 -16 12 -2 q6 -14 12 2 l4 4Z" fill="#f2d16b" stroke="#b08a10" stroke-width="1.6"/>
      <rect x="34" y="150" width="40" height="34" fill="#fff4dc" ${OL}/><path d="M54 150v34M34 167h40" stroke="#3b2a1a" stroke-width="2"/>
      <rect x="216" y="150" width="40" height="34" fill="#fff4dc" ${OL}/><path d="M236 150v34M216 167h40" stroke="#3b2a1a" stroke-width="2"/>`),
    stable: () => uri(220, 220, `
      ${shadow(110, 212, 104, 8)}
      <rect x="20" y="80" width="180" height="126" fill="#b5803f" ${OL}/>
      ${planks(20, 80, 180, 126, 16, '#946330')}
      <rect x="20" y="80" width="180" height="126" fill="none" ${OL}/>
      <path d="M4 88 L40 26 H180 L216 88Z" fill="#6f8f3a" ${OL}/>
      <path d="M22 70 h176" stroke="#56722a" stroke-width="3"/>
      <g fill="#7a4a26" ${OL}><rect x="36" y="124" width="58" height="82"/><rect x="126" y="124" width="58" height="82"/></g>
      <path d="M36 164h58M126 164h58" stroke="#3b2a1a" stroke-width="2.2"/>
      <path d="M36 124 L94 164 M94 124 L36 164 M126 124 L184 164 M184 124 L126 164" stroke="#c99a5e" stroke-width="3"/>
      <path d="M100 44 Q96 70 110 70 Q124 70 120 44 L114 44 Q116 62 110 62 Q104 62 106 44Z" fill="#ffd34a" ${OL}/>`),
  };

  /* ---------- fences, paths and things to decorate with ---------- */
  // a fence piece joins the pieces next to it: N=1, E=2, S=4, W=8 (box 72 x 110, the cell is the bottom 60)
  function fence(mask) {
    const rail = (x, w) => `<rect x="${x}" y="64" width="${w}" height="7" rx="2" fill="#e0a868" ${OL}/><rect x="${x}" y="82" width="${w}" height="7" rx="2" fill="#e0a868" ${OL}/>`;
    let s = shadow(36, 104, 28, 4);
    if (mask & 1) s += `<rect x="29" y="4" width="6" height="66" rx="2" fill="#e0a868" ${OL}/><rect x="38" y="10" width="6" height="66" rx="2" fill="#d39a5c" ${OL}/>`;
    if (mask & 8) s += rail(-2, 40);
    if (mask & 2) s += rail(34, 40);
    if (!(mask & 10) && !(mask & 1)) s += rail(10, 52);
    s += `<rect x="29" y="52" width="14" height="50" rx="3" fill="#c98b4e" ${OL}/><path d="M29 56 L36 48 L43 56" fill="#c98b4e" ${OL}/>`;
    return uri(72, 110, s);
  }
  const decor = {
    path: () => uri(72, 60, `<rect width="72" height="60" fill="#e6d3a3"/>
      <g fill="#cbb98f" stroke="#a8946a" stroke-width="1.6"><ellipse cx="16" cy="14" rx="12" ry="8"/><ellipse cx="50" cy="12" rx="14" ry="8"/><ellipse cx="30" cy="34" rx="13" ry="9"/><ellipse cx="60" cy="38" rx="10" ry="8"/><ellipse cx="12" cy="50" rx="10" ry="7"/><ellipse cx="44" cy="54" rx="13" ry="6"/></g>`),
    flowers: () => uri(72, 60, [[14, 16, '#ff7aa8'], [40, 10, '#ffd84a'], [60, 22, '#c18bff'], [24, 40, '#ffffff'], [50, 44, '#ff7aa8'], [10, 54, '#ffd84a'], [64, 52, '#ffffff']]
      .map(([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M0 6 v6" stroke="#3f8f23" stroke-width="2"/><circle r="4" cx="-4" fill="${c}" stroke="#0002"/><circle r="4" cx="4" fill="${c}" stroke="#0002"/><circle r="4" cy="-4" fill="${c}" stroke="#0002"/><circle r="4" cy="4" fill="${c}" stroke="#0002"/><circle r="3" fill="#f6a623"/></g>`).join('')),
    bush: () => uri(70, 62, `${shadow(35, 56, 30, 5)}<g fill="#4ea33c" ${OL}><circle cx="20" cy="38" r="16"/><circle cx="50" cy="38" r="16"/><circle cx="35" cy="26" r="18"/></g><path d="M22 56 H48 Q52 44 35 42 Q18 44 22 56Z" fill="#4ea33c"/><g fill="#ff7aa8"><circle cx="24" cy="26" r="3"/><circle cx="44" cy="20" r="3"/><circle cx="50" cy="38" r="3"/><circle cx="18" cy="42" r="3"/></g><circle cx="30" cy="18" r="6" fill="#fff" opacity=".2"/>`),
    haystack: () => uri(70, 66, `${shadow(35, 60, 30, 5)}<path d="M6 60 Q4 20 35 8 Q66 20 64 60Z" fill="#f2d16b" ${OL}/><path d="M14 54 q4 -16 2 -28 M26 56 q2 -22 4 -40 M40 56 q-2 -22 0 -40 M54 54 q-4 -16 -2 -28" stroke="#c9a23a" stroke-width="2" fill="none"/><path d="M8 40 Q35 46 62 40" stroke="#a5642e" stroke-width="4" fill="none"/>`),
    scarecrow: () => uri(70, 112, `${shadow(35, 106, 20, 4)}<rect x="32" y="40" width="6" height="66" fill="#8a5a32" ${OL}/><rect x="6" y="46" width="58" height="6" fill="#8a5a32" ${OL}/>
      <path d="M18 46 H52 L56 82 H14Z" fill="#4f7fd8" ${OL}/><path d="M28 60h14M30 70h10" stroke="#ffd34a" stroke-width="3"/>
      <path d="M8 48 l-6 6 M8 48 l-6 -2 M62 48 l6 6 M62 48 l6 -2" stroke="#f2d16b" stroke-width="3" stroke-linecap="round"/>
      <circle cx="35" cy="30" r="13" fill="#f2d16b" ${OL}/><circle cx="30" cy="28" r="2" fill="#3b2a1a"/><circle cx="40" cy="28" r="2" fill="#3b2a1a"/><path d="M30 36 q5 4 10 0" stroke="#3b2a1a" stroke-width="2" fill="none"/>
      <path d="M14 20 H56 L48 16 L44 2 H26 L22 16Z" fill="#a5642e" ${OL}/>`),
    lamp: () => uri(40, 120, `${shadow(20, 114, 14, 4)}<rect x="17" y="30" width="6" height="84" fill="#3b4a5a" ${OL}/><rect x="10" y="108" width="20" height="8" rx="2" fill="#3b4a5a" ${OL}/>
      <circle cx="20" cy="18" r="22" fill="#fff6a8" opacity=".35"/><path d="M8 10 H32 L28 30 H12Z" fill="#ffe58a" ${OL}/><path d="M6 10 L20 0 L34 10Z" fill="#3b4a5a" ${OL}/>`),
    mailbox: () => uri(46, 80, `${shadow(23, 76, 16, 4)}<rect x="20" y="34" width="6" height="42" fill="#8a5a32" ${OL}/><path d="M4 36 V20 Q4 8 23 8 Q42 8 42 20 V36Z" fill="#2f7fd8" ${OL}/><rect x="36" y="12" width="4" height="16" fill="#e8322f" ${OL}/><rect x="34" y="10" width="10" height="7" fill="#e8322f" ${OL}/>`),
    bench: () => uri(130, 70, `${shadow(65, 64, 58, 5)}<g fill="#3b4a5a" ${OL}><rect x="14" y="40" width="6" height="26"/><rect x="110" y="40" width="6" height="26"/></g>
      <g fill="#c98b4e" ${OL}><rect x="8" y="8" width="114" height="10" rx="3"/><rect x="8" y="22" width="114" height="10" rx="3"/><rect x="4" y="36" width="122" height="10" rx="3"/></g>`),
    well: () => uri(130, 140, `${shadow(65, 132, 58, 7)}<rect x="22" y="24" width="8" height="80" fill="#8a5a32" ${OL}/><rect x="100" y="24" width="8" height="80" fill="#8a5a32" ${OL}/>
      <path d="M8 30 L65 0 L122 30Z" fill="#e2574c" ${OL}/><rect x="30" y="44" width="70" height="6" fill="#6b4a2a" ${OL}/><path d="M65 50 V74" stroke="#3b2a1a" stroke-width="2"/><rect x="56" y="74" width="18" height="16" rx="3" fill="#a5642e" ${OL}/>
      <path d="M12 96 Q12 84 65 84 Q118 84 118 96 V128 Q118 136 65 136 Q12 136 12 128Z" fill="#b9b2a6" ${OL}/>
      <ellipse cx="65" cy="96" rx="53" ry="12" fill="#5d87b8" ${OL}/>
      <path d="M20 108h20M48 116h24M84 108h24M28 124h22M78 124h24" stroke="#8a8378" stroke-width="2.4"/>`),
    pond: () => uri(216, 120, `<ellipse cx="108" cy="64" rx="104" ry="52" fill="#b9b2a6" ${OL}/><ellipse cx="108" cy="62" rx="94" ry="44" fill="#5fb3e8"/><ellipse cx="108" cy="66" rx="84" ry="36" fill="#4aa0d8"/>
      <ellipse cx="80" cy="52" rx="30" ry="7" fill="#fff" opacity=".35"/><ellipse cx="140" cy="76" rx="18" ry="4" fill="#fff" opacity=".3"/>
      <g fill="#5cb048" stroke="#2f6e19" stroke-width="1.5"><path d="M150 50 a10 7 0 1 0 2 0 l-6 6Z"/><path d="M60 78 a9 6 0 1 0 2 0 l-6 5Z"/></g><circle cx="152" cy="46" r="4" fill="#ff7aa8"/>
      <g stroke="#3f8f23" stroke-width="3" stroke-linecap="round"><path d="M22 60 v-26M28 62 v-32M16 64 v-20"/></g><g fill="#7a4a26"><ellipse cx="22" cy="32" rx="3" ry="7"/><ellipse cx="28" cy="28" rx="3" ry="7"/></g>`),
  };

  /* ---------- what is collected (box 40 x 40) ---------- */
  const products = {
    egg: uri(40, 40, `<ellipse cx="20" cy="22" rx="11" ry="14" fill="#fff6e6" ${OL}/><ellipse cx="16" cy="16" rx="3" ry="4" fill="#fff" opacity=".9"/>`),
    feather: uri(40, 40, `<path d="M30 6 Q8 12 10 34 Q30 30 30 6Z" fill="#fffdf6" ${OL}/><path d="M28 8 Q18 20 8 36" stroke="#3b2a1a" stroke-width="2" fill="none"/>`),
    wool: uri(40, 40, `<g fill="#fbfbf6" ${OL}><circle cx="13" cy="22" r="8"/><circle cx="22" cy="15" r="9"/><circle cx="28" cy="24" r="8"/><circle cx="19" cy="27" r="8"/></g>`),
    cheese: uri(40, 40, `<path d="M4 30 L32 12 L36 16 V32 H4Z" fill="#ffd34a" ${OL}/><path d="M4 30 L32 12 L36 16 L8 30Z" fill="#ffe58a" stroke="#3b2a1a" stroke-width="1.6"/><g fill="#e8b02a"><circle cx="16" cy="28" r="2.5"/><circle cx="26" cy="26" r="2"/><circle cx="30" cy="22" r="1.6"/></g>`),
    milk: uri(40, 40, `<path d="M14 6h12v6l4 6v18H10V18l4-6Z" fill="#fff" ${OL}/><rect x="13" y="3" width="14" height="5" rx="2" fill="#3f8fe8" ${OL}/><rect x="10" y="22" width="20" height="8" fill="#9fd0ff"/>`),
    horseshoe: uri(40, 40, `<path d="M9 8 Q4 34 20 34 Q36 34 31 8 L25 8 Q28 27 20 27 Q12 27 15 8Z" fill="#ffd34a" ${OL}/><g fill="#a77b10"><circle cx="11" cy="16" r="1.6"/><circle cx="29" cy="16" r="1.6"/><circle cx="13" cy="25" r="1.6"/><circle cx="27" cy="25" r="1.6"/></g>`),
    dates: uri(40, 40, `<g fill="#b4561e" stroke="#5e2a0a" stroke-width="1.4">${[[14, 18], [24, 16], [19, 26], [28, 26], [10, 28]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6.5"/>`).join('')}</g>`),
  };
  Object.keys(FRUIT).forEach((k) => { products[k] = uri(40, 40, fruitDot(k, 20, k === 'cherry' ? 26 : 21, 1.7)); });

  /* ---------- the buttons on the farm ---------- */
  const shopIcon = uri(80, 80, `
    <path d="M10 30 L18 12 H62 L70 30Z" fill="#ff6b6b" ${OL}/>
    <path d="M18 12 L22 30 M30 12 L32 30 M42 12 L42 30 M54 12 L52 30" stroke="#fff" stroke-width="4"/>
    <path d="M10 30 Q16 38 22 30 Q28 38 34 30 Q40 38 46 30 Q52 38 58 30 Q64 38 70 30" fill="#ff6b6b" ${OL}/>
    <rect x="14" y="34" width="52" height="36" fill="#fff4dc" ${OL}/>
    <rect x="22" y="44" width="16" height="26" fill="#a8683a" ${OL}/>
    <rect x="44" y="44" width="16" height="14" fill="#9fd8ff" ${OL}/>`);
  const quizIcon = uri(80, 80, `
    <rect x="12" y="10" width="56" height="62" rx="8" fill="#7a5cf0" ${OL}/>
    <rect x="18" y="16" width="44" height="50" rx="5" fill="#fff"/>
    <text x="40" y="54" font-size="38" font-weight="900" text-anchor="middle" fill="#7a5cf0" font-family="sans-serif">؟</text>`);
  const designIcon = uri(80, 80, `
    <g fill="#e0a868" ${OL}><rect x="8" y="40" width="64" height="8" rx="2"/><rect x="8" y="56" width="64" height="8" rx="2"/></g>
    <g fill="#c98b4e" ${OL}><rect x="12" y="32" width="10" height="42" rx="2"/><rect x="58" y="32" width="10" height="42" rx="2"/></g>
    <g transform="rotate(-35 44 30)"><rect x="40" y="14" width="8" height="44" rx="3" fill="#a5642e" ${OL}/><rect x="28" y="6" width="32" height="14" rx="3" fill="#90a4ae" ${OL}/></g>`);

  const basketIcon = uri(80, 80, `
    <path d="M18 38 Q40 2 62 38" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
    <circle cx="28" cy="34" r="9" fill="#e53935" ${OL}/><circle cx="44" cy="30" r="9" fill="#ffb300" ${OL}/><circle cx="54" cy="36" r="8" fill="#7cb342" ${OL}/>
    <ellipse cx="38" cy="40" rx="7" ry="8" fill="#fffdf5" ${OL}/>
    <path d="M10 38 H70 L62 72 H18Z" fill="#d79a5a" ${OL}/>
    <path d="M14 50 H66 M16 61 H64 M30 38 L32 72 M50 38 L48 72" stroke="#8a5a2b" stroke-width="2.5"/>`);

  window.FARM_ART = {
    background, seedsArt, sproutArt, growArt, ripeArt, treeArt, animals, homes, fence, decor, products, shopIcon, quizIcon, designIcon, basketIcon,
  };
})();
