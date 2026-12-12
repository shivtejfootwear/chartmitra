// Picture logos for every game (SVG, 100x100). Each game gets a drawing of what the game is about.
(function () {
  const W = '#FFFFFF';
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const t = f < 0 ? 0 : 255, p = Math.abs(f); r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  const C = (cx, cy, r, f, ex) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${ex || ''}/>`;
  const R = (x, y, w, h, rx, f, ex) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${ex || ''}/>`;
  const P = (d, f, ex) => `<path d="${d}" fill="${f}" ${ex || ''}/>`;
  const S = (d, s, w, ex) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex || ''}/>`;
  const RED = '#E53935', GOLD = '#FFD23F', SKIN = '#FFD3A6', GREEN = '#43A047', BLUE = '#2F80ED', DARK = '#1B1B2F';

  const M = {
    // ---- top games (detailed) ----
    ludo: (d) => R(18, 18, 64, 64, 8, W) + R(18, 18, 26, 26, 6, RED) + R(56, 18, 26, 26, 6, GREEN) + R(18, 56, 26, 26, 6, BLUE) + R(56, 56, 26, 26, 6, GOLD) + P('M50 38L62 50L50 62L38 50Z', d) + C(31, 31, 6, W) + C(69, 69, 6, W) + C(69, 31, 6, W) + C(31, 69, 6, W),
    bat: (d) => R(46, 66, 8, 22, 3, '#E8D2A6') + P('M58 14L72 20L50 72L40 68Z', '#E8C27A') + P('M58 14L64 16.6L44 70.5L40 68Z', '#F6E2B8') + C(30, 30, 11, RED) + S('M22 26Q30 30 38 26', W, 2) + S('M22 34Q30 30 38 34', W, 2) + R(64, 70, 4, 18, 2, W) + R(71, 70, 4, 18, 2, W) + R(78, 70, 4, 18, 2, W),
    blocks: (d) => [[22, 50, '#FF4F8B'], [50, 50, '#FFA41B'], [36, 24, '#3DDBC3'], [64, 24, '#A78BFA']].map((b) => R(b[0], b[1] + 4, 26, 24, 6, shade(b[2], -0.35)) + R(b[0], b[1], 26, 22, 6, b[2]) + R(b[0] + 4, b[1] + 3, 18, 4, 2, 'rgba(255,255,255,.5)')).join(''),
    train: (d) => R(24, 18, 52, 62, 14, W) + R(30, 26, 40, 22, 6, '#3A4A7A') + C(36, 62, 6, GOLD) + C(64, 62, 6, GOLD) + R(30, 80, 10, 8, 2, DARK) + R(60, 80, 10, 8, 2, DARK) + C(76, 26, 9, GOLD, `stroke="${shade(GOLD, -0.4)}" stroke-width="3"`),
    arrow: (d) => [[18, 18, 0], [52, 18, 90], [18, 52, 270], [52, 52, 0]].map((t, i) => { const col = ['#FFB020', '#FF5C8A', '#5CE1C6', W][i]; return R(t[0], t[1] + 4, 30, 28, 7, shade(col, -0.35)) + R(t[0], t[1], 30, 26, 7, col) + `<g transform="rotate(${t[2]} ${t[0] + 15} ${t[1] + 13})">` + S(`M${t[0] + 7} ${t[1] + 13}H${t[0] + 23}M${t[0] + 17} ${t[1] + 7}L${t[0] + 23} ${t[1] + 13}L${t[0] + 17} ${t[1] + 19}`, '#1A1438', 4) + '</g>'; }).join(''),
    neon: (d) => `<defs><linearGradient id="nsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE59A"/><stop offset="1" stop-color="#FF4F8B"/></linearGradient></defs>` + C(50, 46, 24, 'url(#nsun)') + R(20, 46, 60, 3, 0, '#2B0B4A') + R(20, 54, 60, 4, 0, '#2B0B4A') + R(20, 62, 60, 5, 0, '#2B0B4A') + R(8, 70, 84, 22, 0, '#120620') + P('M44 70H56L74 92H26Z', '#3A1A66') + S('M8 70H92', '#FF4FD8', 2.5) + S('M50 74V78M50 82V88', '#6BF2FF', 2.5) + S('M18 70Q20 52 24 40', '#120620', 3) + P('M24 40Q14 38 8 44Q16 40 24 41Q30 34 38 36Q30 38 24 40Z', '#120620'),
    goal: (d) => S('M14 70V30H86V70', W, 5) + S('M14 30L22 40H78L86 30M22 40V70M78 40V70', 'rgba(255,255,255,.55)', 2) + S('M30 40V70M42 40V70M54 40V70M66 40V70M22 52H78M22 62H78', 'rgba(255,255,255,.35)', 1.5) + C(56, 80, 10, W) + P('M56 74L61 77.5L59 83.5H53L51 77.5Z', DARK) + R(30, 44, 12, 22, 5, GOLD) + C(36, 40, 5, SKIN),
    stack: (d) => [0, 1, 2, 3].map((i) => { const y = 70 - i * 13, w = 52 - i * 4, x = 50 - w / 2; const col = ['#FF5C8A', '#FFB020', '#5CE1C6', '#A78BFA'][i]; return P(`M${x} ${y}L50 ${y - 8}L${x + w} ${y}L50 ${y + 8}Z`, shade(col, 0.25)) + P(`M${x} ${y}L50 ${y + 8}V${y + 16}L${x} ${y + 8}Z`, shade(col, -0.15)) + P(`M50 ${y + 8}L${x + w} ${y}V${y + 8}L50 ${y + 16}Z`, shade(col, -0.4)); }).join(''),
    // ---- others ----
    football: (d) => C(50, 50, 28, W) + P('M50 36L62 45L57 59H43L38 45Z', DARK) + S('M50 36V22M62 45L76 40M57 59L66 72M43 59L34 72M38 45L24 40', DARK, 2.5),
    basketball: (d) => C(50, 50, 28, '#F57C00') + S('M22 50H78M50 22V78M30 30Q44 50 30 70M70 30Q56 50 70 70', DARK, 2.5),
    volleyball: (d) => C(50, 50, 28, W) + S('M50 22Q40 46 58 74M24 42Q48 46 74 34M30 70Q50 54 76 58', '#2F80ED', 3),
    hockey: (d) => S('M30 18L50 72Q52 80 62 78L78 74', W, 7) + C(30, 76, 7, DARK),
    bowling: (d) => P('M40 82Q34 60 42 46Q38 34 42 24Q46 16 50 16Q54 16 58 24Q62 34 58 46Q66 60 60 82Z', W) + R(41, 36, 18, 4, 2, RED) + R(42, 42, 16, 3, 1.5, RED) + C(74, 70, 12, DARK) + C(71, 66, 2, W) + C(77, 66, 2, W),
    golf: (d) => S('M46 80V20', W, 4) + P('M46 20L74 30L46 40Z', RED) + P('M24 82Q50 70 78 82Z', '#7CCB5B') + C(64, 74, 5, W),
    pool: (d) => C(50, 50, 28, DARK) + C(50, 50, 14, W) + `<text x="50" y="57" font-size="20" font-weight="900" text-anchor="middle" fill="${DARK}" font-family="sans-serif">8</text>` + C(40, 36, 5, 'rgba(255,255,255,.5)'),
    car: (d) => P('M16 62L24 44Q28 38 36 38H64Q72 38 76 44L84 62V72H16Z', W) + P('M30 46H70L74 56H26Z', '#3A4A7A') + C(32, 72, 8, DARK) + C(68, 72, 8, DARK) + C(32, 72, 3, '#BBB') + C(68, 72, 3, '#BBB') + R(18, 60, 8, 4, 2, GOLD) + R(74, 60, 8, 4, 2, GOLD),
    rickshaw: (d) => P('M22 66V42Q22 26 40 26H60Q74 26 76 42L80 66Z', GOLD) + P('M30 42Q32 32 42 32H58Q68 32 70 42Z', '#3A4A7A') + R(22, 60, 58, 8, 3, GREEN) + C(30, 72, 8, DARK) + C(72, 72, 8, DARK) + C(51, 74, 6, DARK),
    bike: (d) => C(28, 66, 13, 'none', `stroke="${W}" stroke-width="5"`) + C(72, 66, 13, 'none', `stroke="${W}" stroke-width="5"`) + S('M28 66L44 44H62L72 66M44 44L50 66H62M56 34H66', W, 5),
    truck: (d) => R(12, 34, 48, 32, 4, W) + P('M60 42H76L86 56V66H60Z', GOLD) + R(66, 46, 10, 8, 2, '#3A4A7A') + C(26, 70, 8, DARK) + C(72, 70, 8, DARK) + R(18, 40, 36, 4, 2, 'rgba(0,0,0,.15)'),
    bus: (d) => R(14, 26, 72, 44, 8, GOLD) + [20, 36, 52, 68].map((x) => R(x, 32, 12, 14, 2, '#3A4A7A')).join('') + R(14, 54, 72, 6, 0, RED) + C(28, 72, 8, DARK) + C(72, 72, 8, DARK),
    house: (d) => P('M50 18L84 46H74V82H26V46H16Z', W) + P('M50 18L84 46H16Z', RED) + R(42, 58, 16, 24, 2, '#8D5A2B') + R(30, 52, 10, 10, 2, '#7FB2FF') + R(60, 52, 10, 10, 2, '#7FB2FF'),
    cup: (d) => P('M24 40H68L64 78Q62 84 56 84H36Q30 84 28 78Z', W) + S('M68 48Q82 50 78 62Q74 70 66 68', W, 5) + P('M28 44H64L63 52H29Z', '#B5651D') + S('M38 30Q42 24 38 18M50 30Q54 24 50 18', W, 3),
    plate: (d) => C(50, 54, 30, W) + C(50, 54, 20, '#F2F2F2') + C(44, 50, 7, '#E85D2A') + C(56, 56, 6, GREEN) + C(48, 60, 5, GOLD) + S('M14 26V44M20 26V44M17 44V82M86 26Q78 36 82 48V82', W, 3),
    book: (d) => P('M18 24H46Q50 24 50 28V80Q50 76 46 76H18Z', W) + P('M82 24H54Q50 24 50 28V80Q50 76 54 76H82Z', '#F2F2F2') + S('M24 36H42M24 46H42M58 36H76M58 46H76', '#9AA4C8', 3),
    cross: (d) => C(50, 50, 32, W) + R(42, 26, 16, 48, 3, RED) + R(26, 42, 48, 16, 3, RED),
    badge: (d) => P('M50 14L80 26V48Q80 72 50 86Q20 72 20 48V26Z', W) + P('M50 30L55 42H68L58 50L62 63L50 55L38 63L42 50L32 42H45Z', GOLD),
    fire: (d) => P('M50 14Q72 36 70 58Q68 82 50 84Q30 82 30 60Q30 46 40 36Q42 50 50 52Q46 30 50 14Z', '#FF7043') + P('M50 44Q62 56 60 68Q58 80 50 80Q42 80 42 68Q42 58 50 44Z', GOLD),
    barn: (d) => P('M16 48L50 22L84 48V82H16Z', RED) + R(38, 56, 24, 26, 2, W) + S('M38 56L62 82M62 56L38 82', RED, 3) + P('M16 48L50 22L84 48', 'none', `stroke="${W}" stroke-width="4"`),
    paw: (d) => P('M50 50Q68 50 70 66Q70 80 58 78Q50 74 42 78Q30 80 30 66Q32 50 50 50Z', W) + C(30, 42, 8, W) + C(42, 30, 8, W) + C(58, 30, 8, W) + C(70, 42, 8, W),
    stairs: (d) => [[14, 64, '#FF5C8A'], [32, 50, '#FFB020'], [50, 36, '#5CE1C6'], [68, 22, '#A78BFA']].map((s) => R(s[0], s[1] + 4, 18, 14, 3, shade(s[2], -0.35)) + R(s[0], s[1], 18, 12, 3, s[2])).join('') + R(72, 10, 4, 12, 1, W) + P('M76 10L86 14L76 18Z', RED),
    lava: (d) => R(10, 70, 80, 20, 4, '#FF5722') + S('M10 74Q20 68 30 74T50 74T70 74T90 74', GOLD, 3) + R(20, 52, 20, 10, 3, W) + R(58, 40, 20, 10, 3, W) + C(68, 30, 6, SKIN),
    leaf: (d) => P('M20 80Q20 30 80 20Q74 76 20 80Z', '#66BB6A') + S('M22 78Q46 54 76 24M40 60L38 44M52 48L58 36M56 54L68 52', '#2E7D32', 3),
    star: (d) => P('M50 12L58 42L88 50L58 58L50 88L42 58L12 50L42 42Z', W) + C(50, 50, 7, DARK),
    chest: (d) => P('M18 44Q18 26 50 26Q82 26 82 44Z', '#A1662F') + R(18, 44, 64, 36, 4, '#8D5524') + R(18, 44, 64, 6, 0, GOLD) + R(44, 46, 12, 14, 2, GOLD) + C(30, 40, 4, GOLD) + C(70, 38, 4, GOLD),
    mountain: (d) => P('M8 82L38 30L52 52L62 40L92 82Z', W) + P('M38 30L46 44L38 40L30 44Z', '#DDE6F7') + P('M44 82Q50 64 56 82Z', DARK),
    tower: (d) => R(34, 22, 32, 62, 3, W) + P('M30 22H70L66 12H34Z', RED) + [30, 44, 58].map((y) => R(44, y, 12, 8, 2, '#3A4A7A')).join('') + R(44, 72, 12, 12, 2, '#8D5A2B'),
    rope: (d) => S('M50 10V54', '#C9A66B', 4) + S('M20 10H80', W, 4) + C(50, 64, 10, SKIN) + R(42, 72, 16, 14, 4, BLUE),
    ship: (d) => P('M14 60H86L76 80H24Z', '#8D5524') + S('M50 60V14', W, 4) + P('M52 18L78 52H52Z', W) + P('M48 22L26 52H48Z', '#F2F2F2') + P('M50 14L62 18L50 22Z', RED),
    rocket: (d) => P('M50 10Q66 26 66 52V68H34V52Q34 26 50 10Z', W) + C(50, 40, 7, '#7FB2FF') + P('M34 52L22 70H34ZM66 52L78 70H66Z', RED) + P('M40 70Q50 92 60 70Z', GOLD),
    fist: (d) => R(28, 34, 44, 40, 14, SKIN) + S('M40 34V50M50 34V50M60 34V50', shade(SKIN, -0.3), 3) + R(30, 72, 40, 12, 4, '#FF7043'),
    belt: (d) => R(10, 42, 80, 18, 6, '#6D4C41') + C(50, 51, 18, GOLD) + C(50, 51, 11, shade(GOLD, -0.25)) + P('M50 43L53 49H59L54 53L56 59L50 55L44 59L46 53L41 49H47Z', W),
    glove: (d) => P('M30 40Q30 18 54 18Q78 18 78 42V58Q78 72 62 72H40Q30 72 30 60Z', RED) + R(34, 70, 36, 16, 4, W) + P('M30 46Q18 44 18 54Q18 64 30 62Z', shade(RED, -0.15)),
    sword: (d) => P('M66 12L74 20L38 56L30 48Z', W) + R(20, 54, 30, 7, 3, GOLD, 'transform="rotate(-45 35 57)"') + S('M28 62L16 74', '#8D5524', 7) + C(14, 76, 4, GOLD),
    tank: (d) => R(16, 58, 68, 16, 8, DARK) + R(22, 44, 56, 18, 6, '#558B2F') + R(36, 34, 28, 14, 6, '#689F38') + R(60, 38, 30, 6, 3, '#689F38') + [24, 36, 48, 60, 72].map((x) => C(x + 2, 66, 4, '#9E9E9E')).join(''),
    robot: (d) => R(28, 30, 44, 34, 8, W) + C(40, 46, 6, '#3A4A7A') + C(60, 46, 6, '#3A4A7A') + R(40, 56, 20, 4, 2, '#3A4A7A') + S('M50 30V18', W, 3) + C(50, 16, 4, RED) + R(32, 66, 36, 18, 4, '#CFD8DC'),
    splat: (d) => P('M50 18Q58 34 72 24Q66 40 84 46Q66 52 76 70Q58 62 52 82Q44 64 26 74Q34 56 16 50Q34 44 24 26Q42 34 50 18Z', '#FF4F8B') + C(80, 22, 5, '#5CE1C6') + C(20, 80, 4, GOLD),
    snow: (d) => S('M50 14V86M19 32L81 68M19 68L81 32', W, 5) + S('M42 20L50 28L58 20M42 80L50 72L58 80', W, 4),
    shield: (d) => P('M50 12L82 24V48Q82 74 50 88Q18 74 18 48V24Z', W) + P('M50 22L72 30V48Q72 66 50 78Z', RED),
    bolt: (d) => P('M56 10L24 56H48L42 90L76 42H52Z', GOLD) + S('M14 30H30M70 74H86', '#FF4F8B', 4),
    num: (d) => R(14, 14, 34, 34, 7, W) + R(52, 14, 34, 34, 7, GOLD) + R(14, 52, 34, 34, 7, '#FF8A65') + R(52, 52, 34, 34, 7, W) + `<g font-family="sans-serif" font-weight="900" text-anchor="middle" fill="${DARK}"><text x="31" y="38" font-size="20">2</text><text x="69" y="38" font-size="20">4</text><text x="31" y="76" font-size="18">8</text><text x="69" y="74" font-size="14">16</text></g>`,
    letter: (d) => R(18, 18, 30, 30, 6, W) + R(52, 18, 30, 30, 6, GOLD) + R(35, 52, 30, 30, 6, W) + `<g font-family="sans-serif" font-weight="900" text-anchor="middle" fill="${DARK}" font-size="22"><text x="33" y="41">W</text><text x="67" y="41">O</text><text x="50" y="75">R</text></g>`,
    piece: (d) => P('M24 30H40Q38 18 50 18Q62 18 60 30H76V46Q88 44 88 56Q88 68 76 66V82H24V66Q36 68 36 56Q36 44 24 46Z', W),
    grid: (d) => R(16, 16, 68, 68, 6, W) + S('M38.6 16V84M61.3 16V84M16 38.6H84M16 61.3H84', '#9AA4C8', 2) + `<g font-family="sans-serif" font-weight="900" text-anchor="middle" fill="${DARK}" font-size="16"><text x="27" y="33">5</text><text x="50" y="56">3</text><text x="73" y="79">9</text><text x="73" y="33">1</text></g>`,
    tubes: (d) => [24, 50, 76].map((x, i) => R(x - 9, 20, 18, 62, 9, 'rgba(255,255,255,.35)') + R(x - 7, 46 - i * 6, 14, 34 + i * 6, 7, ['#FF4F8B', '#FFB020', '#5CE1C6'][i]) + R(x - 7, 60, 14, 20, 7, ['#5CE1C6', '#FF4F8B', '#FFB020'][i])).join(''),
    pipe: (d) => S('M14 30H44Q56 30 56 42V58Q56 70 68 70H86', W, 12) + S('M14 30H44Q56 30 56 42V58Q56 70 68 70H86', '#4FC3F7', 5),
    laddoo: (d) => C(36, 58, 18, '#FFA726') + C(64, 58, 18, '#FFB74D') + C(50, 34, 18, '#FF9800') + [[30, 52], [42, 62], [58, 54], [70, 64], [46, 30], [56, 38]].map((p) => C(p[0], p[1], 2, '#E65100')).join(''),
    brain: (d) => P('M50 20Q34 16 28 28Q16 32 20 46Q14 58 26 64Q28 78 44 76Q50 84 56 76Q72 78 74 64Q86 58 80 46Q84 32 72 28Q66 16 50 20Z', '#F8BBD0') + S('M50 22V76M36 36Q44 40 40 48M64 36Q56 40 60 48M34 60Q42 56 46 62M66 60Q58 56 54 62', '#C2185B', 3),
    carrom: (d) => R(14, 14, 72, 72, 6, '#8D5524') + R(20, 20, 60, 60, 4, '#F3D9A4') + C(24, 24, 4, DARK) + C(76, 24, 4, DARK) + C(24, 76, 4, DARK) + C(76, 76, 4, DARK) + C(50, 50, 8, RED) + C(38, 44, 6, W) + C(60, 58, 6, DARK) + C(56, 40, 6, W),
    knight: (d) => P('M30 84H72V74H66Q64 54 70 44Q72 26 54 18L50 12L46 20Q30 28 28 46L38 50Q44 46 48 48Q38 62 36 74H30Z', W) + C(54, 32, 3, DARK),
    ladder: (d) => S('M34 86V14M66 86V14M34 26H66M34 42H66M34 58H66M34 74H66', '#C9A66B', 5) + S('M20 30Q40 40 30 56Q20 72 46 80', GREEN, 7) + C(20, 28, 5, GREEN),
    ttt: (d) => S('M38 16V84M62 16V84M16 38H84M16 62H84', W, 4) + S('M20 20L34 34M34 20L20 34M66 66L80 80M80 66L66 80', GOLD, 5) + C(50, 50, 8, 'none', `stroke="#FF4F8B" stroke-width="5"`) + C(73, 27, 7, 'none', `stroke="#FF4F8B" stroke-width="5"`),
    disc: (d) => C(36, 56, 18, RED) + C(36, 52, 18, shade(RED, 0.2)) + C(64, 48, 18, DARK) + C(64, 44, 18, '#3A3A55') + C(64, 44, 9, 'none', `stroke="${GOLD}" stroke-width="3"`),
    domino: (d) => R(30, 12, 40, 76, 8, W) + S('M34 50H66', DARK, 3) + [[42, 26], [58, 38], [50, 32], [42, 62], [58, 62], [42, 76], [58, 76]].map((p) => C(p[0], p[1], 4, DARK)).join(''),
    cards: (d) => R(20, 22, 38, 54, 6, W, 'transform="rotate(-12 39 49)"') + R(42, 20, 38, 54, 6, W, 'transform="rotate(10 61 47)"') + P('M62 36Q70 28 74 38Q78 46 62 58Q46 46 50 38Q54 28 62 36Z', RED),
    dice: (d) => R(18, 18, 64, 64, 14, W) + [[34, 34], [66, 34], [50, 50], [34, 66], [66, 66]].map((p) => C(p[0], p[1], 6, RED)).join(''),
    kite: (d) => P('M50 10L80 44L50 78L20 44Z', '#FF5C8A') + P('M50 10L80 44H20Z', GOLD) + S('M50 10V78M20 44H80', W, 2) + S('M50 78Q42 86 50 92Q58 96 52 100', W, 2),
    fruit: (d) => C(50, 56, 28, '#E53935') + P('M50 30Q54 18 64 16Q60 26 52 30Z', GREEN) + P('M22 56H78', 'none', `stroke="${W}" stroke-width="5"`) + C(40, 46, 5, 'rgba(255,255,255,.4)'),
    bubbles: (d) => C(36, 58, 20, '#4FC3F7') + C(64, 40, 16, '#FF8A80') + C(68, 72, 12, '#FFD54F') + C(30, 52, 5, 'rgba(255,255,255,.6)') + C(59, 35, 4, 'rgba(255,255,255,.6)'),
    helix: (d) => R(46, 10, 8, 80, 4, W) + [24, 46, 68].map((y, i) => R(18, y, 64, 12, 6, ['#FF5C8A', '#FFB020', '#5CE1C6'][i])).join('') + C(66, 18, 6, '#FF7043'),
    balloon: (d) => P('M50 14Q74 14 74 40Q74 62 50 68Q26 62 26 40Q26 14 50 14Z', '#FF5C8A') + P('M46 68H54L50 74Z', '#FF5C8A') + S('M50 74Q44 84 52 92', W, 2) + C(40, 30, 6, 'rgba(255,255,255,.5)'),
    dart: (d) => C(50, 50, 32, W) + C(50, 50, 22, RED) + C(50, 50, 12, W) + C(50, 50, 4, RED) + S('M50 50L84 16', DARK, 4) + P('M84 16L90 10L92 20Z', GOLD),
    snake: (d) => S('M18 72H50Q66 72 66 58Q66 44 50 44H40Q26 44 26 32Q26 20 40 20H80', '#7CCB5B', 10) + C(80, 20, 7, '#7CCB5B') + C(82, 18, 2, DARK) + C(24, 86, 5, RED),
    brick: (d) => [[12, 18, '#FF5C8A'], [40, 18, '#FFB020'], [68, 18, '#5CE1C6'], [26, 32, '#A78BFA'], [54, 32, '#FF5C8A']].map((b) => R(b[0], b[1], 24, 10, 3, b[2])).join('') + C(56, 62, 6, W) + R(38, 80, 30, 7, 3, W),
    shop: (d) => R(18, 42, 64, 40, 3, W) + P('M14 28H86L82 44H18Z', RED) + P('M14 28H86', 'none', `stroke="${W}" stroke-width="2"`) + R(26, 54, 20, 28, 2, '#8D5A2B') + R(54, 54, 20, 16, 2, '#7FB2FF'),
    clipboard: (d) => R(24, 18, 52, 68, 6, W) + R(38, 12, 24, 12, 4, '#8D5524') + S('M34 40H66M34 52H66M34 64H54', '#9AA4C8', 3) + C(66, 68, 8, RED),
    city: (d) => R(14, 40, 20, 46, 2, W) + R(38, 22, 24, 64, 2, '#F2F2F2') + R(66, 48, 20, 38, 2, W) + [[18, 46], [26, 46], [18, 58], [26, 58], [42, 28], [52, 28], [42, 42], [52, 42], [70, 54], [78, 54]].map((p) => R(p[0], p[1], 5, 6, 1, '#7FB2FF')).join(''),
    plane: (d) => P('M86 44Q92 50 86 56L56 54L40 84H32L40 54L20 52L14 60H8L12 50L8 40H14L20 48L40 46L32 16H40L56 46Z', W),
    crane: (d) => S('M30 86V18H84M30 26L46 18M76 18V46', GOLD, 5) + R(68, 46, 16, 12, 2, W) + R(20, 80, 22, 6, 2, DARK),
    fish: (d) => P('M18 50Q40 24 66 40L84 28V72L66 60Q40 76 18 50Z', '#4FC3F7') + C(32, 46, 4, DARK) + S('M46 38Q52 50 46 62', W, 3),
    pick: (d) => S('M28 84L66 34', '#8D5524', 7) + P('M30 26Q54 14 80 36Q60 28 44 34Z', '#B0BEC5') + P('M30 26Q24 40 30 46Q34 34 44 34Z', '#90A4AE') + C(74, 76, 7, '#4FC3F7') + C(84, 64, 5, GOLD),
    pot: (d) => P('M18 46H82V64Q82 82 64 82H36Q18 82 18 64Z', '#B0BEC5') + R(14, 40, 72, 8, 4, '#90A4AE') + S('M40 32Q44 24 40 16M54 32Q58 24 54 16', W, 3),
    ghost: (d) => P('M24 84V44Q24 16 50 16Q76 16 76 44V84L68 76L59 84L50 76L41 84L32 76Z', W) + C(40, 44, 6, DARK) + C(60, 44, 6, DARK) + P('M44 60Q50 66 56 60', 'none', `stroke="${DARK}" stroke-width="3"`),
    mansion: (d) => P('M14 50L50 20L86 50V84H14Z', '#5E4B8B') + P('M14 50L50 20L86 50', 'none', `stroke="${W}" stroke-width="3"`) + [[24, 56], [66, 56]].map((p) => R(p[0], p[1], 10, 12, 2, GOLD)).join('') + R(42, 62, 16, 22, 8, DARK) + C(76, 18, 8, '#FFF6C2'),
    key: (d) => C(32, 50, 16, 'none', `stroke="${GOLD}" stroke-width="7"`) + S('M48 50H86M74 50V62M82 50V58', GOLD, 7),
    moon: (d) => P('M62 14Q36 22 36 50Q36 78 62 86Q30 92 18 62Q10 34 36 18Q48 12 62 14Z', '#FFF6C2') + C(70, 30, 3, W) + C(80, 52, 2, W) + C(66, 70, 2.5, W),
    hand: (d) => P('M30 88V52L24 34Q22 26 28 26Q32 26 34 34L38 46V20Q38 14 43 14Q48 14 48 20V44V16Q48 10 53 10Q58 10 58 16V44V22Q58 16 63 16Q68 16 68 22V60Q68 80 56 88Z', '#9CCC65') + S('M40 64L48 70M52 60L58 68', '#558B2F', 3),
    glass: (d) => C(42, 42, 22, 'rgba(255,255,255,.25)', `stroke="${W}" stroke-width="7"`) + S('M58 58L82 82', W, 9) + C(34, 34, 5, 'rgba(255,255,255,.7)'),
    eye: (d) => P('M10 50Q50 12 90 50Q50 88 10 50Z', W) + C(50, 50, 16, '#3A4A7A') + C(50, 50, 7, DARK) + C(45, 45, 3, W),
    maze: (d) => R(14, 14, 72, 72, 4, W) + S('M24 14V40H40M56 24H76V56M24 56H48V76M64 76V66H86M40 40V30', DARK, 4) + C(70, 40, 5, RED),
    torch: (d) => P('M44 46H56L54 84H46Z', '#8D5524') + P('M50 14Q66 28 62 40Q58 48 50 48Q42 48 38 40Q34 28 50 14Z', '#FF7043') + P('M50 26Q58 34 56 40Q54 44 50 44Q46 44 44 40Q42 34 50 26Z', GOLD)
  };

  window.KM_LOGO = function (g) {
    const c1 = shade(g.c1, g.tint > 0 ? g.tint * 0.4 : 0), c2 = shade(g.c2, g.tint < 0 ? g.tint * 0.5 : 0);
    const id = 'lg' + g.id, dark = shade(g.c2, -0.45);
    const fn = M[g.motif] || M.star;
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${g.name} logo">` +
      `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` +
      `<radialGradient id="${id}h" cx=".25" cy=".15" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
      `<rect width="100" height="100" rx="24" fill="url(#${id})"/><rect width="100" height="100" rx="24" fill="url(#${id}h)"/>` +
      `<g transform="translate(0 3)" opacity=".28">${fn(dark).replace(/fill="(?!none)[^"]*"/g, `fill="${dark}"`).replace(/stroke="[^"]*"/g, `stroke="${dark}"`)}</g>` +
      `<g>${fn(dark)}</g></svg>`;
  };
})();
