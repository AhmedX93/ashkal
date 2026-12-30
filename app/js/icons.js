/* Illustrated icon set for the letters program (hand-authored SVG, no third-party art).
   One style for all: soft gradients, a dark plum outline, a white shine and a ground shadow. */
(() => {
  const O = '#2b2350';            // outline colour
  let uid = 0;
  // every icon gets its own gradient ids, so the same icon can appear many times on one page
  const wrap = (body, defs = '') => (id) => `<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${defs.replace(/ID/g, id)}<g stroke="${O}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${body.replace(/ID/g, id)}</g></svg>`;
  const lg = (n, a, b, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="ID-${n}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rg = (n, a, b, cx = .35, cy = .3) => `<radialGradient id="ID-${n}" cx="${cx}" cy="${cy}" r=".75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const shadow = (cx = 48, cy = 86, rx = 30) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="4.5" fill="#2b2350" opacity=".14" stroke="none"/>`;
  const shine = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="3.4" opacity=".75"/>`;

  const MAZE_WALLS = 'M22 24h52M22 24v24M36 38h24M74 24v44M22 62h30M36 38v12M52 50v28M62 50h12';
  const eye = (x, y, r = 3.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}" stroke="none"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff" stroke="none"/>`;
  const FLAKE = 'M48 16v64M20.3 32l55.4 32M20.3 64l55.4-32M48 16l-7 7M48 16l7 7M48 80l-7-7M48 80l7-7M20.3 32l2.6 9.6M20.3 32l9.6-2.6M75.7 64l-2.6-9.6M75.7 64l-9.6 2.6M20.3 64l9.6 2.6M20.3 64l2.6-9.6M75.7 32l-9.6-2.6M75.7 32l-2.6 9.6';
  const SCENE_ICONS = {
    // bunny face with long ears
    rabbit: wrap(
      shadow(48, 88, 26) +
      '<path d="M30 46C22 30 22 12 30 9s12 18 10 34z" fill="url(#ID-f)"/><path d="M66 46c8-16 8-34 0-37s-12 18-10 34z" fill="url(#ID-f)"/>' +
      '<path d="M31 40c-4-10-4-21 0-24 3 4 5 14 4 24z" fill="#ffb3cc" stroke="none"/><path d="M65 40c4-10 4-21 0-24-3 4-5 14-4 24z" fill="#ffb3cc" stroke="none"/>' +
      '<ellipse cx="48" cy="60" rx="27" ry="24" fill="url(#ID-f)"/>' +
      eye(38, 56) + eye(58, 56) +
      '<ellipse cx="31" cy="66" rx="5" ry="3" fill="#ff9fbe" opacity=".7" stroke="none"/><ellipse cx="65" cy="66" rx="5" ry="3" fill="#ff9fbe" opacity=".7" stroke="none"/>' +
      '<path d="M44.5 63h7l-3.5 4z" fill="#ff6f9a" stroke-width="2"/><path d="M48 67c-1 4-6 5-8 2M48 67c1 4 6 5 8 2" fill="none" stroke-width="2.4"/>',
      lg('f', '#ffffff', '#e9e3f5')),
    // sailboat on a wave
    sailboat: wrap(
      '<path d="M8 80c8-6 14-6 20 0s14 6 20 0 14-6 20 0 14 6 20 0v10H8z" fill="url(#ID-w)"/>' +
      '<path d="M16 64h64l-9 15H25z" fill="url(#ID-h)"/>' +
      '<path d="M47 12v52" fill="none"/>' +
      '<path d="M47 14l25 42H47z" fill="url(#ID-s)"/><path d="M45 22L24 56h21z" fill="url(#ID-s2)"/>' +
      '<path d="M47 12l14 5-14 5z" fill="#ff5d73"/>' +
      shine('M52 26l11 19'),
      lg('w', '#7fd3ff', '#2f8fe0') + lg('h', '#ff9a5a', '#e2582b') + lg('s', '#ffffff', '#dfe8f5') + lg('s2', '#fff3c4', '#ffd36a')),
    // round apple tree
    appletree: wrap(
      shadow(48, 88, 30) +
      '<path d="M42 86V60h12v26z" fill="url(#ID-t)"/>' +
      '<path d="M20 52c-8-6-6-20 4-22 0-12 14-18 24-12 8-8 24-4 26 8 10 2 12 18 4 24 2 10-10 16-18 12-6 6-18 6-24 0-10 4-20-2-16-10z" fill="url(#ID-g)"/>' +
      [[34, 34], [58, 30], [66, 52], [30, 54], [48, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="url(#ID-a)" stroke-width="2.6"/><path d="M${x} ${y - 6}l2-4" fill="none" stroke-width="2.2"/>`).join(''),
      lg('t', '#b07a4c', '#7a4e2a') + rg('g', '#9be070', '#3f9e3f') + rg('a', '#ff8a7a', '#e02f3a')),
    butterfly: wrap(
      shadow(48, 88, 26) +
      '<path d="M46 44C34 20 10 18 12 36c2 12 18 16 34 12z" fill="url(#ID-a)"/><path d="M50 44c12-24 36-26 34-8-2 12-18 16-34 12z" fill="url(#ID-a)"/>' +
      '<path d="M46 50c-16 0-28 10-24 22 4 10 18 6 24-10z" fill="url(#ID-b)"/><path d="M50 50c16 0 28 10 24 22-4 10-18 6-24-10z" fill="url(#ID-b)"/>' +
      '<circle cx="26" cy="34" r="5" fill="#fff" opacity=".8" stroke="none"/><circle cx="70" cy="34" r="5" fill="#fff" opacity=".8" stroke="none"/>' +
      '<rect x="44" y="34" width="8" height="40" rx="4" fill="url(#ID-c)"/>' +
      '<path d="M46 35c-4-8-8-12-12-13M50 35c4-8 8-12 12-13" fill="none" stroke-width="2.6"/><circle cx="34" cy="22" r="2.8" fill="' + O + '"/><circle cx="62" cy="22" r="2.8" fill="' + O + '"/>',
      lg('a', '#c9a6ff', '#7a5cf0') + lg('b', '#ffb3e0', '#ff5fae') + lg('c', '#5a4a8a', '#2b2350')),
    snowflake: wrap(
      '<circle cx="48" cy="48" r="38" fill="url(#ID-bg)" stroke="none"/>' +
      `<path d="${FLAKE}" fill="none" stroke-width="9"/>` +
      `<path d="${FLAKE}" fill="none" stroke="url(#ID-f)" stroke-width="4.4"/>` +
      '<circle cx="48" cy="48" r="7" fill="url(#ID-f)"/>',
      rg('bg', '#ffffff', '#cfe8ff', .5, .5) + lg('f', '#ffffff', '#8fd0ff')),
    // target with an arrow in the middle
    archery: wrap(
      shadow(44, 88, 28) +
      '<circle cx="44" cy="50" r="32" fill="url(#ID-r)"/><circle cx="44" cy="50" r="22" fill="#fff"/><circle cx="44" cy="50" r="12" fill="url(#ID-r)"/><circle cx="44" cy="50" r="4" fill="#ffd34d"/>' +
      '<path d="M44 50L84 14" fill="none" stroke-width="4"/><path d="M76 12l10-2-2 10M72 18l8-1-1 8" fill="url(#ID-fe)" stroke-width="2.6"/>',
      rg('r', '#ff8a7a', '#e2343f', .4, .35) + lg('fe', '#7fd3ff', '#2f8fe0')),
    plane: wrap(
      shadow(48, 88, 30) +
      '<path d="M12 50c0-6 6-10 14-10h40c10 0 18 4 20 10-2 6-10 10-20 10H26c-8 0-14-4-14-10z" fill="url(#ID-b)"/>' +
      '<path d="M40 44L28 20h12l18 24z" fill="url(#ID-w)"/><path d="M40 56L28 80h12l18-24z" fill="url(#ID-w)"/>' +
      '<path d="M76 42l8-14h6l-4 16z" fill="url(#ID-w)"/>' +
      [32, 44, 56].map((x) => `<circle cx="${x}" cy="49" r="3.4" fill="#bfe6ff" stroke-width="2"/>`).join('') +
      '<path d="M14 50h-6" fill="none"/>',
      lg('b', '#ffffff', '#d5e3f3') + lg('w', '#7fd3ff', '#2f7fe0')),
    // watering can and a little sprout
    sprout: wrap(
      shadow(48, 88, 32) +
      '<path d="M54 86c0-12 0-20 0-26" fill="none" stroke-width="4"/>' +
      '<path d="M54 64c-10-2-16-10-14-18 10 0 16 8 14 18z" fill="url(#ID-l)"/><path d="M54 60c4-10 14-14 20-10-2 8-10 12-20 10z" fill="url(#ID-l)"/>' +
      '<path d="M40 86h30l-3-10H43z" fill="url(#ID-p)"/>' +
      '<path d="M10 30h22a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="url(#ID-c)" transform="rotate(-18 24 42)"/>' +
      '<path d="M36 34l14-10 4 4-12 12z" fill="url(#ID-c)"/>' +
      '<path d="M54 30l2 6M58 34l3 5M52 37l1 6" fill="none" stroke="#3aa6ff" stroke-width="2.6"/>',
      lg('l', '#9be070', '#3f9e3f') + lg('p', '#d98a5a', '#a85a2e') + lg('c', '#7fd3ff', '#2f8fe0')),
    fish: wrap(
      '<circle cx="72" cy="20" r="6" fill="url(#ID-bb)" stroke-width="2.4"/><circle cx="82" cy="34" r="4" fill="url(#ID-bb)" stroke-width="2.2"/><circle cx="64" cy="8" r="3.4" fill="url(#ID-bb)" stroke-width="2"/>' +
      '<path d="M14 54l16-14v28z" fill="url(#ID-t)"/>' +
      '<path d="M26 54c6-16 24-22 38-18 10 3 16 10 18 18-2 8-8 15-18 18-14 4-32-2-38-18z" fill="url(#ID-f)"/>' +
      '<path d="M44 40c4 6 4 22 0 28" fill="none" stroke-width="2.6"/>' +
      '<path d="M50 38c4-8 12-10 16-6" fill="url(#ID-t)" stroke-width="2.6"/>' +
      eye(68, 50, 4.4) + '<path d="M78 60c-2 2-4 2-6 1" fill="none" stroke-width="2.4"/>',
      lg('f', '#ffd36a', '#ff8a1f') + lg('t', '#ff9a5a', '#e2582b') + rg('bb', '#ffffff', '#b9e6ff')),
    // football in front of the goal
    goal: wrap(
      '<path d="M10 70V22h76v48" fill="none" stroke-width="5"/><path d="M10 22h76" fill="none" stroke="#fff" stroke-width="2"/>' +
      '<path d="M18 28v42M30 28v42M42 28v42M54 28v42M66 28v42M78 28v42M14 36h68M14 48h68M14 60h68" fill="none" stroke="#9fb0c8" stroke-width="1.4"/>' +
      shadow(56, 88, 16) +
      '<circle cx="56" cy="70" r="16" fill="url(#ID-b)"/>' +
      '<path d="M56 62l7 5-3 8h-8l-3-8z" fill="' + O + '" stroke-width="1.6"/><path d="M56 54v8M63 67l9-3M60 75l4 8M52 75l-4 8M49 67l-9-3" fill="none" stroke-width="2"/>',
      rg('b', '#ffffff', '#d7dde8')),
    crosshair: wrap(
      '<circle cx="48" cy="48" r="34" fill="url(#ID-a)"/><circle cx="48" cy="48" r="23" fill="#fff" stroke-width="2.6"/><circle cx="48" cy="48" r="12" fill="url(#ID-a)" stroke-width="2.6"/>' +
      '<path d="M48 6v20M48 70v20M6 48h20M70 48h20" fill="none" stroke-width="4"/>' +
      '<circle cx="48" cy="48" r="4" fill="#ffd34d" stroke-width="2.4"/>',
      rg('a', '#7fe0b0', '#1f9e6a', .4, .35)),
    // a red race car seen from the side
    car: wrap(
      shadow(48, 80, 38) +
      '<path d="M8 62c0-8 4-12 12-13l12-2 10-11c3-3 6-4 10-4h12c5 0 9 2 12 6l6 9c6 1 8 5 8 10v5c0 2-1 3-3 3H11c-2 0-3-1-3-3z" fill="url(#ID-b)"/>' +
      '<path d="M40 47l8-9c2-2 4-3 7-3h8v12zM67 35h1c3 0 6 2 8 4l5 8H67z" fill="url(#ID-w)" stroke-width="2.6"/>' +
      '<path d="M14 58h70" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/>' +
      '<circle cx="28" cy="68" r="10" fill="#3a3550"/><circle cx="28" cy="68" r="4" fill="#cfd3dc" stroke-width="2.2"/>' +
      '<circle cx="72" cy="68" r="10" fill="#3a3550"/><circle cx="72" cy="68" r="4" fill="#cfd3dc" stroke-width="2.2"/>' +
      shine('M46 40l4-4'),
      lg('b', '#ff6b5a', '#c8102e') + lg('w', '#bfe6ff', '#5aa9e6')),
    planet: wrap(
      '<path d="M16 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM80 70l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ffd34d" stroke-width="1.8"/>' +
      '<circle cx="48" cy="48" r="24" fill="url(#ID-p)"/>' +
      '<path d="M30 40c8 2 22 0 34-6M28 54c12 2 26 0 38-6" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>' +
      '<ellipse cx="48" cy="50" rx="42" ry="11" fill="none" stroke-width="9" transform="rotate(-14 48 50)"/>' +
      '<ellipse cx="48" cy="50" rx="42" ry="11" fill="none" stroke="url(#ID-r)" stroke-width="4.6" transform="rotate(-14 48 50)"/>',
      rg('p', '#c9a6ff', '#6a4fd8') + lg('r', '#ffe89a', '#ff9a2e', 0, 0, 1, 0)),
    bee: wrap(
      '<path d="M70 86c0-10 0-16 2-24" fill="none" stroke="#3f9e3f" stroke-width="4"/>' +
      [0, 72, 144, 216, 288].map((a) => `<ellipse cx="72" cy="50" rx="7" ry="11" fill="url(#ID-pt)" stroke-width="2.4" transform="rotate(${a} 72 60)"/>`).join('') +
      '<circle cx="72" cy="60" r="6.5" fill="#ffd34d" stroke-width="2.4"/>' +
      '<ellipse cx="34" cy="28" rx="10" ry="14" fill="url(#ID-w)" transform="rotate(-25 34 28)"/><ellipse cx="46" cy="26" rx="9" ry="13" fill="url(#ID-w)" transform="rotate(20 46 26)"/>' +
      '<ellipse cx="36" cy="48" rx="20" ry="15" fill="url(#ID-y)"/>' +
      '<path d="M30 34c-2 8-2 20 0 28M40 34c-2 8-2 20 0 28" fill="none" stroke="' + O + '" stroke-width="5"/>' +
      '<path d="M15 48l-6 2 6 2" fill="' + O + '" stroke-width="2"/>' +
      eye(48, 44, 3.4) + '<path d="M50 52c-2 2-5 2-6 0" fill="none" stroke-width="2.2"/>',
      lg('y', '#ffe066', '#ffb11a') + lg('w', '#ffffff', '#cfeaff') + lg('pt', '#ffc0dd', '#ff5fae')),
    firefly: wrap(
      '<circle cx="48" cy="48" r="40" fill="url(#ID-n)" stroke="none"/>' +
      '<path d="M70 18a12 12 0 1 0 8 20 10 10 0 1 1-8-20z" fill="#fff3b0" stroke-width="2.4"/>' +
      '<circle cx="34" cy="62" r="16" fill="url(#ID-glow)" stroke="none"/>' +
      '<ellipse cx="44" cy="44" rx="8" ry="12" fill="url(#ID-w)" stroke-width="2.4" transform="rotate(-30 44 44)"/><ellipse cx="54" cy="48" rx="7" ry="11" fill="url(#ID-w)" stroke-width="2.4" transform="rotate(25 54 48)"/>' +
      '<ellipse cx="44" cy="56" rx="12" ry="9" fill="url(#ID-b)" transform="rotate(-30 44 56)"/>' +
      '<circle cx="34" cy="62" r="7" fill="#fff36a" stroke-width="2.4"/>' +
      '<path d="M54 48c4-6 8-8 12-8M52 46c2-6 4-10 8-12" fill="none" stroke-width="2"/>' +
      '<circle cx="20" cy="26" r="2" fill="#fff36a" stroke="none"/><circle cx="76" cy="66" r="2.4" fill="#fff36a" stroke="none"/><circle cx="60" cy="80" r="1.8" fill="#fff36a" stroke="none"/>',
      rg('n', '#5b5fd8', '#24215a', .5, .5) + rg('glow', 'rgba(255,240,120,.9)', 'rgba(255,240,120,0)', .5, .5) + lg('w', '#ffffff', '#cfe1ff') + lg('b', '#6a5aa0', '#2b2350')),
  };
  const ICONS = {
    // a little garden maze seen from above, with a path to the flag
    maze: wrap(
      shadow(48, 88, 34) +
      '<rect x="10" y="10" width="76" height="76" rx="16" fill="url(#ID-g)"/>' +
      `<path d="${MAZE_WALLS}" fill="none" stroke-width="11"/>` +
      `<path d="${MAZE_WALLS}" fill="none" stroke="url(#ID-h)" stroke-width="5.6"/>` +
      '<path d="M29 72c0-8 0-12 0-16" fill="none" stroke="#ff9a2e" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>' +
      '<circle cx="29" cy="74" r="6" fill="url(#ID-o)"/>' +
      '<path d="M63 74V56" fill="none" stroke-width="3"/><path d="M63 56l12 4-12 5z" fill="#ff5d73"/>',
      lg('g', '#c9f2a6', '#8fd46b') + lg('h', '#62c05a', '#2f8f45') + rg('o', '#ffd28a', '#ff8a1f')),
    // a bed seen from above with a pillow and a blanket (the tidy-the-room game)
    room: wrap(
      shadow(48, 88, 32) +
      '<rect x="16" y="8" width="64" height="16" rx="7" fill="url(#ID-w)"/>' +
      '<rect x="18" y="18" width="60" height="66" rx="9" fill="url(#ID-w)"/>' +
      '<rect x="23" y="22" width="50" height="58" rx="7" fill="#fff"/>' +
      '<rect x="31" y="26" width="34" height="13" rx="6" fill="#f1ecff"/>' +
      '<path d="M23 46h50v28a6 6 0 0 1-6 6H29a6 6 0 0 1-6-6z" fill="url(#ID-b)"/>' +
      '<path d="M48 56l2.4 4.8 5.3.8-3.9 3.7.9 5.3-4.7-2.5-4.7 2.5.9-5.3-3.9-3.7 5.3-.8z" fill="#ffe27a" stroke-width="1.6"/>' +
      shine('M28 50h12'),
      lg('w', '#d9a06a', '#a8693a') + lg('b', '#8fb6ff', '#7a5cf0', 0, 0, 1, 1)),
    // a red barn
    farm: wrap(
      shadow(48, 88, 34) +
      '<path d="M14 44L30 22L48 12L66 22L82 44V84H14z" fill="url(#ID-r)"/>' +
      '<path d="M30 22L48 12L66 22" fill="none" stroke="#fff" stroke-width="4"/>' +
      '<rect x="34" y="54" width="28" height="30" fill="#a93630"/>' +
      '<path d="M34 54L62 84M62 54L34 84" stroke="#fff" stroke-width="3"/>' +
      '<rect x="34" y="54" width="28" height="30" fill="none" stroke="#fff" stroke-width="3"/>' +
      '<rect x="40" y="30" width="16" height="14" fill="#fff4dc"/>' +
      shine('M22 48h10'),
      lg('r', '#ff7a6e', '#d6453d')),
    // open book with a letter on the page
    book: wrap(
      shadow(48, 84, 34) +
      '<path d="M10 26c12-5 26-5 38 3v50c-12-7-26-7-38-2z" fill="url(#ID-l)"/>' +
      '<path d="M86 26c-12-5-26-5-38 3v50c12-7 26-7 38-2z" fill="url(#ID-r)"/>' +
      '<path d="M48 29v50" fill="none"/>' +
      '<path d="M16 34c8-2 17-1 25 2M16 42c8-2 17-1 25 2M16 50c8-2 17-1 25 2" fill="none" stroke="#c6b9a6" stroke-width="2.4"/>' +
      '<text x="67" y="62" text-anchor="middle" font-family="Calibri, Cairo, Tahoma, sans-serif" font-weight="900" font-size="30" fill="#ff6b57" stroke="none">ب</text>' +
      '<path d="M70 22v20l5-4 5 4V24" fill="#ff6b57"/>',
      lg('l', '#fffaf0', '#f1e6d3') + lg('r', '#ffffff', '#f4ead8')),

    // magnifying glass looking at a letter
    lens: wrap(
      shadow(50, 86, 26) +
      '<path d="M58 60l20 20a6 6 0 0 1-8.5 8.5L49.5 68.5" fill="url(#ID-h)"/>' +
      '<circle cx="40" cy="40" r="27" fill="url(#ID-rim)"/>' +
      '<circle cx="40" cy="40" r="19" fill="url(#ID-g)"/>' +
      '<text x="40" y="51" text-anchor="middle" font-family="Calibri, Cairo, Tahoma, sans-serif" font-weight="900" font-size="26" fill="#2b2350" stroke="none">ب</text>' +
      shine('M28 31a14 14 0 0 1 9-7'),
      lg('h', '#ff9b45', '#e8642c') + lg('rim', '#7fd0ff', '#2f8fe0') + rg('g', '#ffffff', '#cfeeff')),

    // two puzzle pieces fitting together
    // a picture puzzle: four pieces, one lifted out
    // a painter's palette with a brush
    palette: wrap(
      shadow(48, 88, 34) +
      '<path d="M48 12C26 12 10 28 10 48s15 34 32 34c6 0 8-4 6-8s0-9 6-9h10c14 0 22-8 22-20C86 26 70 12 48 12z" fill="url(#ID-a)"/>' +
      '<circle cx="30" cy="40" r="6" fill="#ff5a5a"/><circle cx="44" cy="27" r="6" fill="#ffd34d"/><circle cx="62" cy="29" r="6" fill="#4fc36b"/><circle cx="72" cy="45" r="6" fill="#4f9be6"/><circle cx="30" cy="60" r="6" fill="#a46cf0"/>' +
      '<path d="M80 60L58 84" fill="none" stroke-width="5"/><path d="M58 84c-4 4-10 4-12 2 3-2 3-7 6-9z" fill="#ff8a3d"/>' +
      shine('M24 26a20 20 0 0 1 10-7'),
      lg('a', '#fff3d6', '#f2cf8f')),
    jigsaw: wrap(
      shadow(48, 88, 34) +
      '<rect x="12" y="14" width="64" height="64" rx="8" fill="url(#ID-a)"/>' +
      '<path d="M44 14v64M12 46h64" fill="none" stroke-width="2.6"/>' +
      '<circle cx="30" cy="34" r="8" fill="#fff6c2" stroke-width="2.4"/><path d="M14 72l16-18 12 12 10-8 22 14" fill="#7ad36a" stroke-width="2.4"/>' +
      '<path d="M50 50h16a7 7 0 1 1 12 0h10v14a7 7 0 1 0 0 12v12H50V76a7 7 0 1 0 0-12z" fill="url(#ID-b)" transform="rotate(10 68 68)"/>' +
      shine('M20 22h10'),
      lg('a', '#9fd8ff', '#4f9be6') + lg('b', '#ffd85a', '#ff9a1f')),
    // a microphone with sound waves
    mic: wrap(
      shadow(48, 88, 26) +
      '<path d="M26 44c0 30 44 30 44 0M48 67v15M34 83h28" fill="none" stroke-width="5"/>' +
      '<rect x="34" y="10" width="28" height="46" rx="14" fill="url(#ID-a)"/>' +
      '<path d="M36 28h24M36 38h24" fill="none" stroke-width="2.4"/>' +
      '<path d="M15 24q-7 12 0 24M81 24q7 12 0 24" fill="none" stroke-width="4"/>' +
      shine('M41 18v5'),
      lg('a', '#ffb3a0', '#ff6a55')),
    // a picture card under an open eye
    recall: wrap(
      shadow(48, 88, 34) +
      '<rect x="22" y="34" width="52" height="46" rx="8" fill="#fff"/>' +
      '<path d="M28 74l13-15 9 9 8-7 12 13z" fill="#7ad36a" stroke-width="2.4"/>' +
      '<path d="M12 30Q48 -4 84 30Q48 62 12 30z" fill="#fff"/>' +
      '<circle cx="48" cy="29" r="13" fill="url(#ID-a)"/><circle cx="48" cy="29" r="5.5" fill="#2b2350" stroke="none"/><circle cx="52.5" cy="24.5" r="3" fill="#fff" stroke="none"/>',
      lg('a', '#8fd6ff', '#3f86e0')),
    // two cards: one face down, one showing a star
    memory: wrap(
      shadow(48, 88, 34) +
      '<rect x="14" y="20" width="38" height="54" rx="7" fill="url(#ID-a)" transform="rotate(-10 33 47)"/>' +
      '<text x="33" y="55" text-anchor="middle" font-family="Calibri, Cairo, Tahoma, sans-serif" font-weight="900" font-size="27" fill="#fff" stroke="none" transform="rotate(-10 33 47)">؟</text>' +
      '<rect x="44" y="24" width="38" height="54" rx="7" fill="#fff" transform="rotate(8 63 51)"/>' +
      '<path d="M63 37l4.3 8.8 9.7 1.4-7 6.8 1.7 9.6-8.7-4.6-8.7 4.6 1.7-9.6-7-6.8 9.7-1.4z" fill="url(#ID-b)" stroke-width="2.6" transform="rotate(8 63 51)"/>' +
      shine('M18 34l1 8'),
      lg('a', '#a98bff', '#7350e0') + lg('b', '#ffe066', '#ffa61f')),
    puzzle: wrap(      shadow(48, 86, 32) +
      '<path d="M14 30h14a8 8 0 1 1 14 0h12v13a8 8 0 1 0 0 14v13H14z" fill="url(#ID-a)" transform="rotate(-6 34 50)"/>' +
      '<path d="M54 36h28v34H69a8 8 0 1 0-14 0h0V57a8 8 0 1 1 0-14z" fill="url(#ID-b)" transform="rotate(8 68 53)"/>' +
      shine('M20 40v8') + shine('M62 42l6-1'),
      lg('a', '#a98bff', '#7350e0') + lg('b', '#ffd85a', '#ffad1f')),

    // woven basket with a picture card inside
    basket: wrap(
      shadow(48, 86, 34) +
      '<path d="M30 38c0-14 36-14 36 0" fill="none" stroke-width="5"/>' +
      '<path d="M30 38c0-14 36-14 36 0" fill="none" stroke="#c98a45" stroke-width="2"/>' +
      '<rect x="36" y="20" width="22" height="26" rx="4" fill="#fff" transform="rotate(-10 47 33)"/>' +
      '<circle cx="45" cy="30" r="5" fill="#ff6b57" transform="rotate(-10 47 33)"/>' +
      '<path d="M12 42h72l-8 38a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5z" fill="url(#ID-w)"/>' +
      '<path d="M18 54h60M21 66h54" fill="none" stroke="#a8692c" stroke-width="2.6"/>' +
      '<path d="M34 44l3 39M48 44v41M62 44l-3 39" fill="none" stroke="#a8692c" stroke-width="2.6"/>' +
      '<path d="M10 42h76" stroke-width="6"/><path d="M10 42h76" stroke="#e7a85a" stroke-width="3"/>',
      lg('w', '#f2b768', '#d68a3c')),

    // stacked toy letter blocks (front face, lit top, shaded side)
    blocks: wrap(
      shadow(50, 88, 38) +
      ['12,58,a,#fff1c2,#e89a12,ك', '46,58,b,#d4fbe3,#249553,ب', '29,26,c,#e6ddff,#5a3ccc,ت'].map((v) => {
        const [x, y, g, top, side, ch] = v.split(','); const X = +x, Y = +y;
        return `<path d="M${X} ${Y}l8-8h26l-8 8z" fill="${top}"/>` +
          `<path d="M${X + 26} ${Y}l8-8v26l-8 8z" fill="${side}"/>` +
          `<rect x="${X}" y="${Y}" width="26" height="26" rx="3" fill="url(#ID-${g})"/>` +
          `<text x="${X + 13}" y="${Y + 21}" text-anchor="middle" font-family="Calibri, Cairo, Tahoma, sans-serif" font-weight="900" font-size="19" fill="#2b2350" stroke="none">${ch}</text>`;
      }).join(''),
      lg('a', '#ffd95e', '#f6b02a') + lg('b', '#6fe09b', '#36b86b') + lg('c', '#ab93ff', '#7b5cf0')),
    // pencil writing a curvy line
    pencil: wrap(
      '<path d="M10 80c10-10 18 4 28-4s12-14 20-8" fill="none" stroke="#ff6b57" stroke-width="5"/>' +
      '<path d="M26 70l44-44 10 10-44 44-14 4z" fill="url(#ID-b)"/>' +
      '<path d="M26 70l10 10-14 4z" fill="#f6d3a3"/><path d="M22 80l-1 4 4-1z" fill="#2b2350"/>' +
      '<path d="M64 32l10 10" fill="none"/>' +
      '<path d="M70 26l6-6a5 5 0 0 1 7 0l3 3a5 5 0 0 1 0 7l-6 6z" fill="#ff8fb4"/>' +
      shine('M36 62l26-26'),
      lg('b', '#ffd34d', '#ffa51f', 0, 0, 1, 1)),

    // light bulb with circling arrows (smart review)
    bulb: wrap(
      shadow(48, 88, 18) +
      '<path d="M48 12a24 24 0 0 0-14 43c3 3 4 6 4 10h20c0-4 1-7 4-10a24 24 0 0 0-14-43z" fill="url(#ID-g)"/>' +
      '<path d="M38 66h20v8a4 4 0 0 1-4 4H42a4 4 0 0 1-4-4z" fill="#a7b2cf"/><path d="M38 72h20" fill="none"/>' +
      '<path d="M42 46l6-8 6 8" fill="none" stroke="#e08a00" stroke-width="3"/><path d="M48 38v18" fill="none" stroke="#e08a00" stroke-width="3"/>' +
      shine('M36 26a14 14 0 0 1 8-6') +
      '<path d="M48 2v5M20 14l4 4M76 14l-4 4M10 38h5M86 38h-5" fill="none" stroke="#ffb31a" stroke-width="4"/>',
      rg('g', '#fffbe0', '#ffd24a', .4, .35)),

    // a letter tile with a shadda on it
    shadda: wrap(
      shadow(48, 88, 30) +
      '<rect x="14" y="14" width="68" height="70" rx="18" fill="url(#ID-s)"/>' +
      '<path d="M26 32v10c0 15 21 15 21 0v-8v8c0 15 23 15 23 0V32" fill="none" stroke="#fff" stroke-width="8"/>' +
      '<path d="M34 70h28" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/>',
      lg('s', '#ffb66b', '#f07a2e')),

    // a letter tile pulled out like a rubber band
    madd: wrap(
      shadow(48, 88, 30) +
      '<rect x="46" y="16" width="38" height="40" rx="12" fill="url(#ID-s)"/>' +
      '<path d="M58 48L26 70" fill="none" stroke="#ff9a2e" stroke-width="11"/>' +
      '<path d="M55 40h20M65 27v0" fill="none" stroke="#fff" stroke-width="7"/>' +
      '<circle cx="24" cy="70" r="14" fill="#fff" stroke="#7a5cf0" stroke-width="5"/><path d="M24 63v14" fill="none" stroke="#5a3fcf" stroke-width="5"/>',
      lg('s', '#ffb66b', '#f07a2e')),

    // a letter tile under a sukun, with a stop sign's bars
    sukun: wrap(
      shadow(48, 88, 30) +
      '<rect x="14" y="30" width="68" height="54" rx="18" fill="url(#ID-s)"/>' +
      '<circle cx="48" cy="16" r="10" fill="#fff" stroke="#e0452e" stroke-width="6"/>' +
      '<path d="M40 46v22M56 46v22" fill="none" stroke="#fff" stroke-width="8"/>',
      lg('s', '#ff8f7a', '#e0452e')),

    // an ear that hears a tanween
    tanween: wrap(
      shadow(44, 88, 22) +
      '<path d="M22 44a24 24 0 0 1 48 0c0 14-12 16-14 26-2 9-8 14-15 14-8 0-13-6-13-13" fill="url(#ID-e)"/>' +
      '<path d="M33 45a13 13 0 0 1 26 0c0 8-9 9-9 16-4-1-7-3-8-6" fill="none"/>' +
      '<path d="M72 18l14-6M74 29l14-6" fill="none" stroke="#7350e0" stroke-width="6"/>' + shine('M29 38a16 16 0 0 1 8-10'),
      lg('e', '#ffe0c2', '#ffb98a')),

    // wrapped gift (sticker album)
    gift: wrap(
      shadow(48, 87, 32) +
      '<path d="M48 30c-6-12-22-14-22-4 0 6 12 6 22 4zM48 30c6-12 22-14 22-4 0 6-12 6-22 4z" fill="#ff8fb4"/>' +
      '<rect x="18" y="44" width="60" height="38" rx="5" fill="url(#ID-a)"/>' +
      '<rect x="14" y="30" width="68" height="16" rx="5" fill="url(#ID-b)"/>' +
      '<path d="M41 30h14v52H41z" fill="#ffd34d"/>' + shine('M22 36h14'),
      lg('a', '#a98bff', '#7350e0') + lg('b', '#c4adff', '#9474ff')),

    // two children (profiles)
    kids: wrap(
      shadow(48, 87, 36) +
      // girl
      '<path d="M8 84c0-14 8-22 22-22s22 8 22 22z" fill="#ff8fb4"/>' +
      '<circle cx="30" cy="40" r="18" fill="#7a4a2c"/>' +
      '<circle cx="30" cy="44" r="14" fill="url(#ID-s)"/>' +
      '<path d="M16 40c2-12 26-14 28 0-8-6-20-6-28 0z" fill="#7a4a2c"/>' +
      '<circle cx="25" cy="45" r="1.8" fill="#2b2350" stroke="none"/><circle cx="35" cy="45" r="1.8" fill="#2b2350" stroke="none"/>' +
      '<path d="M26 51c2.5 2 5.5 2 8 0" fill="none" stroke-width="2.4"/>' +
      '<circle cx="21" cy="50" r="2.6" fill="#ff9fb0" stroke="none" opacity=".8"/><circle cx="39" cy="50" r="2.6" fill="#ff9fb0" stroke="none" opacity=".8"/>' +
      // boy
      '<path d="M44 84c0-14 8-22 22-22s22 8 22 22z" fill="#4fb0ff"/>' +
      '<circle cx="66" cy="44" r="14" fill="url(#ID-s)"/>' +
      '<path d="M52 42c-1-12 26-16 28-2-6-4-10-1-14-4-4 4-9 2-14 6z" fill="#3a2a22"/>' +
      '<circle cx="61" cy="45" r="1.8" fill="#2b2350" stroke="none"/><circle cx="71" cy="45" r="1.8" fill="#2b2350" stroke="none"/>' +
      '<path d="M62 51c2.5 2 5.5 2 8 0" fill="none" stroke-width="2.4"/>' +
      '<circle cx="57" cy="50" r="2.6" fill="#ff9fb0" stroke="none" opacity=".8"/><circle cx="75" cy="50" r="2.6" fill="#ff9fb0" stroke="none" opacity=".8"/>',
      lg('s', '#ffe2c6', '#f6c59a')),

    // clipboard with a bar chart (parent report)
    report: wrap(
      shadow(48, 88, 28) +
      '<rect x="18" y="14" width="60" height="72" rx="8" fill="url(#ID-b)"/>' +
      '<rect x="25" y="22" width="46" height="58" rx="4" fill="#fff"/>' +
      '<rect x="36" y="9" width="24" height="12" rx="4" fill="#a7b2cf"/>' +
      '<path d="M33 70V56h8v14zM45 70V44h8v26zM57 70V50h8v20z" fill="url(#ID-c)" stroke-width="2.6"/>' +
      '<path d="M31 72h36" fill="none" stroke-width="2.6"/>' +
      '<path d="M32 36l5 5 9-10" fill="none" stroke="#2fae62" stroke-width="3.6"/>',
      lg('b', '#ffb066', '#ff8a3d') + lg('c', '#5fd68d', '#2fae62')),

    // golden trophy
    trophy: wrap(
      shadow(48, 88, 24) +
      '<path d="M26 20h44v14a22 22 0 0 1-44 0z" fill="url(#ID-g)"/>' +
      '<path d="M26 24H14v6a14 14 0 0 0 14 14M70 24h12v6a14 14 0 0 1-14 14" fill="none" stroke-width="4"/>' +
      '<path d="M42 54h12v12H42z" fill="#f4a91f"/>' +
      '<path d="M30 72a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v10H30z" fill="#8f5d33"/>' +
      '<path d="M48 26l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff6c2" stroke-width="2"/>' + shine('M32 26v8'),
      lg('g', '#ffe27a', '#f4a91f')),

    // medal on a ribbon (certificate)
    medal: wrap(
      shadow(48, 88, 20) +
      '<path d="M28 8h14l10 30H38zM68 8H54L44 38h14z" fill="url(#ID-r)"/>' +
      '<circle cx="48" cy="58" r="24" fill="url(#ID-g)"/>' +
      '<circle cx="48" cy="58" r="16" fill="none" stroke="#e08a00" stroke-width="2.4"/>' +
      '<path d="M48 47l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.5-7 3.5 1.5-7.5-5.5-5 7.5-1z" fill="#fff6c2" stroke="#e08a00" stroke-width="2"/>' +
      shine('M33 50a16 16 0 0 1 6-8'),
      lg('r', '#ff7d8f', '#e0405a') + lg('g', '#ffe27a', '#f4a91f')),

    // padlock (locked sticker)
    lock: wrap(
      shadow(48, 86, 22) +
      '<path d="M32 42V30a16 16 0 0 1 32 0v12" fill="none" stroke-width="7"/>' +
      '<path d="M32 42V30a16 16 0 0 1 32 0v12" fill="none" stroke="#b9c2d6" stroke-width="3.6"/>' +
      '<rect x="22" y="40" width="52" height="42" rx="9" fill="url(#ID-g)"/>' +
      '<path d="M48 56a5 5 0 0 0-3 9v6h6v-6a5 5 0 0 0-3-9z" fill="#8f5d33"/>' + shine('M28 48v10'),
      lg('g', '#ffd34d', '#f4a91f')),

    // folded map with a dotted path (letters journey)
    map: wrap(
      shadow(48, 86, 34) +
      '<path d="M10 22l24-8 28 8 24-8v60l-24 8-28-8-24 8z" fill="url(#ID-m)"/>' +
      '<path d="M34 14v60M62 22v60" fill="none" stroke-width="2.6"/>' +
      '<path d="M18 62c8-2 10-14 20-14s12 10 22 6 10-16 18-20" fill="none" stroke="#ff6b57" stroke-width="3.4" stroke-dasharray="1 6"/>' +
      '<path d="M76 24c-5 0-8 4-8 8 0 6 8 12 8 12s8-6 8-12c0-4-3-8-8-8z" fill="#ff6b57"/><circle cx="76" cy="32" r="3" fill="#fff" stroke="none"/>',
      lg('m', '#fff3cf', '#ffdf91')),

    // a shining star (stars counter)
    star: wrap(
      '<path d="M48 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" fill="url(#ID-g)"/>' + shine('M34 36l6-1'),
      lg('g', '#ffe27a', '#f6a91a')),

    // printer
    printer: wrap(
      shadow(48, 88, 30) +
      '<rect x="28" y="12" width="40" height="22" rx="3" fill="#fff"/>' +
      '<rect x="12" y="30" width="72" height="36" rx="9" fill="url(#ID-b)"/>' +
      '<rect x="28" y="54" width="40" height="28" rx="3" fill="#fff"/><path d="M36 64h24M36 72h16" fill="none" stroke-width="2.6"/>' +
      '<circle cx="72" cy="42" r="3.4" fill="#5fd68d"/>',
      lg('b', '#8fa2ff', '#5b6fe0')),
  };

  // icon(name) returns fresh markup every time (unique gradient ids per copy)
  Object.assign(ICONS, SCENE_ICONS);
  window.icon = (name, cls = '') => {
    const f = ICONS[name];
    if (!f) return '';
    return `<span class="ic ${cls}">${f('i' + (++uid))}</span>`;
  };
  window.ICON_NAMES = Object.keys(ICONS);
})();
