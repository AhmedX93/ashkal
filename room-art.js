/* Art of the "tidy the room" game: a child's bedroom seen from above (the same view as the maze).
   Hand-drawn SVG, one cell of the room = 100 units. Every thing has a messy and a tidy look.
   window.ROOM_ART[name][state] is a ready image address (data: URI). */
(() => {
  const O = '#2b2350';
  const svg = (w, h, body, defs = '') => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>` +
    `<g stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const shade = (x, y, w, h, r = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#3a2a1a" opacity=".18" stroke="none"/>`;
  const WOOD = lg('wd', '#d9a06a', '#b0743f') + lg('wd2', '#c88a54', '#94592d') + lg('wdl', '#ecc596', '#d39e66');

  /* ---------- bed: 2 x 3 cells, the headboard rises 0.4 cell onto the wall ---------- */
  const bedFrame =
    shade(10, 52, 192, 286, 16) +
    '<rect x="4" y="4" width="192" height="56" rx="18" fill="url(#wd2)"/>' +
    '<path d="M24 18h152M24 32h152" fill="none" stroke="#7a4a24" stroke-width="2.4" opacity=".6"/>' +
    '<rect x="8" y="44" width="184" height="288" rx="14" fill="url(#wd)"/>' +
    '<rect x="15" y="50" width="170" height="274" rx="12" fill="#fbfaff"/>';
  const bedTidy = svg(200, 340, bedFrame +
    '<rect x="38" y="62" width="124" height="54" rx="24" fill="url(#pl)"/><path d="M52 89h96" fill="none" stroke="#c9bff2" stroke-width="2.4"/>' +
    '<rect x="15" y="130" width="170" height="30" rx="6" fill="#ffffff"/>' +
    '<path d="M15 150h170V312a12 12 0 0 1-12 12H27a12 12 0 0 1-12-12z" fill="url(#bl)"/>' +
    '<path d="M28 166h144" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-dasharray="6 8" opacity=".85"/>' +
    '<path d="M28 308h144" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-dasharray="6 8" opacity=".85"/>' +
    [[60, 205], [100, 235], [140, 205], [60, 270], [140, 270]].map(([x, y]) => `<path d="M${x} ${y - 9}l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffe27a" stroke-width="1.8"/>`).join(''),
    WOOD + lg('pl', '#ffffff', '#ece7ff') + lg('bl', '#8fb6ff', '#7a5cf0', 1, 1));
  const bedMessy = svg(200, 340, bedFrame +
    '<path d="M30 70c30 10 50 40 100 30M40 130c40-6 70 14 120 0M30 190c30 10 60-6 100 6" fill="none" stroke="#d8d2ee" stroke-width="2.4"/>' +
    '<g transform="rotate(-32 70 104)"><rect x="18" y="80" width="112" height="50" rx="22" fill="url(#pl)"/><path d="M32 105h84" fill="none" stroke="#c9bff2" stroke-width="2.4"/></g>' +
    '<path d="M44 196c22-26 60-8 86-30 22-18 48-12 66 6l4 2v150c-40 4-80-12-118 2-20 6-40-6-54-26-10-30 4-74 16-104z" fill="url(#bl)"/>' +
    '<path d="M70 230c30-10 60 8 90-4M60 270c36 6 70-12 110 2M96 196c10 30 0 60 14 96" fill="none" stroke="#5b46c7" stroke-width="2.4" opacity=".7"/>' +
    '<path d="M150 184c18-8 34-4 46 10l-26 30c-8-16-14-28-20-40z" fill="#d6ccff"/>' +
    '<path d="M120 112c10-4 18 2 18 10l-2 18c-2 6-12 6-14 0z" fill="#ff8fb1" transform="rotate(24 128 126)"/>' +
    '<rect x="132" y="70" width="40" height="30" rx="4" fill="#5fc0ff" transform="rotate(18 152 85)"/><path d="M152 72v28" fill="none" stroke-width="2" transform="rotate(18 152 85)"/>',
    WOOD + lg('pl', '#ffffff', '#ece7ff') + lg('bl', '#8fb6ff', '#7a5cf0', 1, 1));

  /* ---------- wardrobe: 2 x 1 cells, 1.1 cell tall onto the wall ---------- */
  const wardrobeClosed = svg(200, 210,
    shade(10, 196, 186, 14, 6) +
    '<path d="M14 8h172l8 16H6z" fill="url(#wdl)"/>' +
    '<rect x="6" y="22" width="188" height="178" rx="6" fill="url(#wd)"/>' +
    '<rect x="14" y="30" width="84" height="158" rx="5" fill="url(#wdl)"/><rect x="102" y="30" width="84" height="158" rx="5" fill="url(#wdl)"/>' +
    '<rect x="26" y="44" width="60" height="58" rx="4" fill="none" stroke="#a96e3c" stroke-width="2.4"/><rect x="26" y="116" width="60" height="58" rx="4" fill="none" stroke="#a96e3c" stroke-width="2.4"/>' +
    '<rect x="114" y="44" width="60" height="58" rx="4" fill="none" stroke="#a96e3c" stroke-width="2.4"/><rect x="114" y="116" width="60" height="58" rx="4" fill="none" stroke="#a96e3c" stroke-width="2.4"/>' +
    '<circle cx="91" cy="110" r="5" fill="#ffd36b"/><circle cx="109" cy="110" r="5" fill="#ffd36b"/>' +
    '<rect x="14" y="198" width="14" height="8" rx="2" fill="#7a4a24"/><rect x="172" y="198" width="14" height="8" rx="2" fill="#7a4a24"/>',
    WOOD);
  const wardrobeOpen = svg(200, 210,
    shade(10, 196, 186, 14, 6) +
    '<path d="M38 8h124l8 16H30z" fill="url(#wdl)"/>' +
    '<rect x="30" y="22" width="140" height="178" rx="6" fill="url(#wd)"/>' +
    '<rect x="38" y="30" width="124" height="158" rx="4" fill="url(#in)"/>' +
    '<path d="M40 50h120" fill="none" stroke="#cfd3e6" stroke-width="5"/>' +
    [64, 100, 136].map((x) => `<path d="M${x} 50v6M${x - 16} 72l16-14 16 14z" fill="none" stroke="#e8ecf8" stroke-width="2.6"/>`).join('') +
    '<path d="M38 150h124" fill="none" stroke="#8a5a34" stroke-width="5"/>' +
    '<path d="M30 24L4 36v156l26 10z" fill="url(#wdl)"/><path d="M170 24l26 12v156l-26 10z" fill="url(#wdl)"/>' +
    '<circle cx="12" cy="112" r="4" fill="#ffd36b"/><circle cx="188" cy="112" r="4" fill="#ffd36b"/>' +
    '<rect x="38" y="198" width="14" height="8" rx="2" fill="#7a4a24"/><rect x="148" y="198" width="14" height="8" rx="2" fill="#7a4a24"/>',
    WOOD + lg('in', '#4a3324', '#6d4a30'));

  /* ---------- desk: 2 x 1 cells, 0.5 cell onto the wall ---------- */
  const deskBase =
    shade(10, 120, 186, 28, 6) +
    '<rect x="12" y="104" width="16" height="42" rx="3" fill="url(#wd2)"/><rect x="172" y="104" width="16" height="42" rx="3" fill="url(#wd2)"/>' +
    '<rect x="4" y="94" width="192" height="28" rx="5" fill="url(#wd2)"/><path d="M84 108h32" fill="none" stroke="#ffd36b" stroke-width="4"/>' +
    '<rect x="4" y="8" width="192" height="92" rx="8" fill="url(#wdl)"/>';
  const deskTidy = svg(200, 150, deskBase +
    '<rect x="16" y="56" width="52" height="14" rx="3" fill="#ff7a6b"/><rect x="19" y="43" width="48" height="14" rx="3" fill="#5fc0ff"/><rect x="16" y="30" width="52" height="14" rx="3" fill="#ffd36b"/><rect x="20" y="17" width="44" height="14" rx="3" fill="#7fd68a"/>' +
    '<rect x="84" y="34" width="56" height="44" rx="4" fill="#ffffff"/><path d="M112 34v44M92 46h14M92 56h14M118 46h14M118 56h14" fill="none" stroke-width="2"/>' +
    '<ellipse cx="170" cy="76" rx="14" ry="6" fill="#7a5cf0"/><path d="M170 74V40" fill="none" stroke-width="3.4"/><path d="M152 46c4-20 32-20 36 0z" fill="#ffe27a"/>' +
    '<rect x="146" y="68" width="0" height="0"/>' +
    '<rect x="148" y="16" width="16" height="20" rx="4" fill="#ff8fb1"/><path d="M152 16l-2-10M157 16v-11M161 16l3-9" fill="none" stroke-width="2.6"/>',
    WOOD);
  const paper = (x, y, a, w = 34, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#ffffff" transform="rotate(${a} ${x + w / 2} ${y + h / 2})"/><path d="M${x + 6} ${y + 8}h${w - 12}M${x + 6} ${y + 15}h${w - 16}" fill="none" stroke="#b8b0d8" stroke-width="2" transform="rotate(${a} ${x + w / 2} ${y + h / 2})"/>`;
  const ball = (x, y, r = 9) => `<path d="M${x - r} ${y}c0-${r * 0.7} ${r * 0.4}-${r} ${r}-${r}s${r} ${r * 0.5} ${r} ${r}-${r * 0.5} ${r}-${r} ${r}-${r}-${r * 0.4}-${r}-${r}z" fill="#f4f1ff"/><path d="M${x - r * 0.4} ${y - r * 0.3}l${r * 0.6} ${r * 0.5}" fill="none" stroke-width="1.6"/>`;
  const deskMessy = svg(200, 150, deskBase +
    paper(10, 14, -18) + paper(52, 40, 24) + paper(120, 12, 10, 40, 30) + paper(150, 56, -30) + paper(-4, 66, 12) +
    '<rect x="60" y="14" width="46" height="14" rx="3" fill="#5fc0ff" transform="rotate(-24 83 21)"/><rect x="88" y="62" width="50" height="14" rx="3" fill="#ff7a6b" transform="rotate(38 113 69)"/><rect x="24" y="44" width="44" height="14" rx="3" fill="#7fd68a" transform="rotate(70 46 51)"/>' +
    ball(110, 46) + ball(176, 30, 8) + ball(36, 84, 8) +
    '<path d="M150 40l30-8M60 86l26 10M128 90l22-16" fill="none" stroke="#ff9a2e" stroke-width="4"/>' +
    '<ellipse cx="176" cy="88" rx="16" ry="7" fill="#8a5a34" opacity=".75" stroke="none"/><rect x="160" y="72" width="20" height="14" rx="4" fill="#ffffff" transform="rotate(80 170 79)"/>',
    WOOD);

  /* ---------- chair: 1 cell, 0.35 cell high ---------- */
  const chairTidy = svg(100, 135,
    shade(16, 108, 72, 22, 10) +
    '<rect x="20" y="96" width="9" height="30" rx="3" fill="url(#wd2)"/><rect x="71" y="96" width="9" height="30" rx="3" fill="url(#wd2)"/>' +
    '<rect x="16" y="22" width="68" height="62" rx="10" fill="url(#wdl)"/><rect x="24" y="30" width="52" height="46" rx="8" fill="#ff8fb1"/>' +
    '<rect x="12" y="78" width="76" height="26" rx="8" fill="url(#wd)"/><path d="M30 82v18M50 82v18M70 82v18" fill="none" stroke="#7a4a24" stroke-width="2.4"/>',
    WOOD);
  const chairFallen = svg(100, 135,
    '<g transform="rotate(-16 50 72)">' + shade(4, 96, 92, 26, 10) +
    '<rect x="6" y="80" width="88" height="34" rx="8" fill="url(#wd)"/><path d="M26 84v26M50 84v26M74 84v26" fill="none" stroke="#7a4a24" stroke-width="2.4"/>' +
    '<rect x="12" y="46" width="76" height="34" rx="6" fill="url(#wd2)"/><rect x="20" y="52" width="60" height="22" rx="5" fill="#e07399"/>' +
    '<path d="M20 48L10 8M80 48L90 8" fill="none" stroke="#94592d" stroke-width="9"/><path d="M20 48L10 8M80 48L90 8" fill="none" stroke="#c88a54" stroke-width="4"/>' +
    '<path d="M34 50L30 20M66 50l4-30" fill="none" stroke="#94592d" stroke-width="7" opacity=".8"/></g>',
    WOOD);

  /* ---------- trash on the floor, and the bin it goes into: 1 cell ---------- */
  const trashMessy = svg(100, 130,
    ball(22, 58, 11) + ball(70, 112, 10) + ball(84, 52, 9) +
    '<path d="M40 96c-10-14-6-26 6-30 4 10 10 14 22 10 2 12-8 22-18 24l8 14-6 2-8-12-10 8-4-4z" fill="#ffe066"/><path d="M46 66c2 8 8 12 16 10" fill="none" stroke="#b08a10" stroke-width="2"/>' +
    '<g transform="rotate(-20 36 108)"><rect x="24" y="96" width="24" height="28" rx="3" fill="#7fd68a"/><path d="M42 96l4-12" fill="none" stroke="#ff5d73" stroke-width="3"/><circle cx="36" cy="110" r="5" fill="#ffd36b" stroke-width="2"/></g>' +
    '<path d="M60 74l14-6 6 12-14 6z" fill="#ff8fb1"/><path d="M56 72l4 2M80 80l4-2" fill="none" stroke-width="2.4"/>' +
    '<ellipse cx="60" cy="36" rx="10" ry="6" fill="#ffffff" transform="rotate(30 60 36)"/>');
  const trashTidy = svg(100, 130,
    shade(24, 112, 56, 16, 8) +
    '<path d="M24 46h52l-6 74H30z" fill="url(#bn)"/><path d="M38 56l2 54M50 56v54M62 56l-2 54" fill="none" stroke="#1f7f7a" stroke-width="2.4"/>' +
    '<ellipse cx="50" cy="44" rx="31" ry="10" fill="url(#ld)"/><path d="M42 36c0-8 16-8 16 0" fill="none" stroke-width="3.4"/>',
    lg('bn', '#5fd6c8', '#2aa69a') + lg('ld', '#7fe3d6', '#3fbfb2'));

  /* ---------- things that are already tidy ---------- */
  const nightstand = svg(100, 140,
    shade(10, 120, 84, 18, 6) +
    '<rect x="10" y="40" width="80" height="20" rx="6" fill="url(#wdl)"/><rect x="10" y="56" width="80" height="70" rx="6" fill="url(#wd)"/>' +
    '<path d="M18 90h64" fill="none" stroke="#7a4a24" stroke-width="2.4"/><circle cx="50" cy="74" r="4" fill="#ffd36b"/><circle cx="50" cy="106" r="4" fill="#ffd36b"/>' +
    '<ellipse cx="50" cy="48" rx="12" ry="5" fill="#7a5cf0"/><path d="M50 46V24" fill="none" stroke-width="3.4"/><path d="M32 30c4-26 32-26 36 0z" fill="#ffb3c8"/>',
    WOOD);
  const plant = svg(100, 150,
    shade(22, 128, 60, 18, 8) +
    '<path d="M50 96C30 70 14 64 8 40c18 2 34 16 42 40M50 96c4-30 2-50-6-78 18 10 22 40 12 70M50 96c18-28 30-34 44-50-2 24-20 40-40 54" fill="#5fcf74"/>' +
    '<path d="M50 96c-8-20-24-34-34-46M50 96c2-24 0-42-4-62M50 96c12-18 26-30 36-38" fill="none" stroke="#2f8f45" stroke-width="2"/>' +
    '<path d="M24 92h52l-8 42H32z" fill="url(#pt)"/><rect x="20" y="88" width="60" height="12" rx="4" fill="#ff9a6b"/>',
    lg('pt', '#ff8a5c', '#e2622e'));

  window.ROOM_ART = {
    bed: { messy: bedMessy, tidy: bedTidy },
    wardrobe: { messy: wardrobeOpen, tidy: wardrobeClosed },
    desk: { messy: deskMessy, tidy: deskTidy },
    chair: { messy: chairFallen, tidy: chairTidy },
    trash: { messy: trashMessy, tidy: trashTidy },
    nightstand: { tidy: nightstand },
    plant: { tidy: plant },
  };
})();
