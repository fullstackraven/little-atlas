// Original Discover illustrations. Render once at build-authoring time, so
// offscreen scenery costs no React nodes and can use native image loading.
import { mkdirSync, writeFileSync } from 'node:fs'

const path = (fill, d) => `<path fill="#${fill}" d="${d}"/>`
const dot = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#${c}"/>`
const at = (x, y, k, art) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${art}</g>`
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const paper = 'fff6dc',
  ice = 'e4f9ff',
  pine = '215449',
  sea = '317fa4',
  fern = '509268'
const shore = (c, y) => path(c, `M0 ${y}H450V220H0Z`)
const cloud = path(paper, 'M0 10Q8 -3 22 2Q39 -23 56 0Q80 -6 87 10Z')
function scene(id, art, sky = '9cd5e1', sun = 75) {
  const shapes =
    shore(sky, 0) +
    dot(sun, 54, 31, 'ffdf89') +
    at(18, 61, 0.73, cloud) +
    at(251, 35, 0.82, cloud) +
    art
  writeFileSync(
    'public/postcards/' + id + '.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 220">${shapes}</svg>\n`,
  )
}
mkdirSync('public/postcards', { recursive: true })
const ridge = (c, h = 0) =>
  at(0, h, 1, path(c, 'M0 120Q51 57 130 96T282 95T450 105V240H0Z'))
const hills = ridge('6ca19b') + ridge('46827a', 32)
const crags = (c) =>
  path(
    c,
    'M0 123L65 83 88 94 144 49 163 75 182 59 240 115 325 73 359 108 404 88 450 125V220H0Z',
  )
const snow = path(
  ice,
  'M98 86L144 49 163 75 182 59 214 90 180 76 168 94 145 68 128 91 131 78Z',
)
const water = (y = 135, c = sea) =>
  shore(c, y) +
  repeat(9, (i) =>
    path(
      'bfe5da',
      `M${(i * 113 + 23) % 390} ${y + 9 + i * 9}h${22 + i * 4}l-11 3h-29Z`,
    ),
  )
const fir = (c) =>
  path(
    c,
    'M0 0L-28 0 -17 -21 -23 -21 -11 -43 -17 -43 0 -80 17 -43 11 -43 23 -21 17 -21 28 0Z',
  )
const grove = (c, n, k = 1) =>
  repeat(n, (i) =>
    at((i * 450) / (n - 1), 222, (k * (8 + ((i * 7) % 8))) / 12, fir(c)),
  )
const grass = path('374f3b', 'M0 0L-16 -25 -3 -14 1 -34 5 -12 20 -22 7 0Z')
const tufts = (n) =>
  repeat(n, (i) =>
    at((72 * i + 35) % 447, 182 + ((i * 31) % 43), 0.6 + (i % 3) * 0.16, grass),
  )
const canopy = (c) =>
  dot(-21, -56, 24, c) + dot(19, -65, 29, c) + dot(-6, -86, 27, c)
const tree = (c) =>
  path('704933', 'M-6 0L-3 -49 -25 -67 -4 -58 1 -90 5 -52 24 -70 5 -44 8 0Z') +
  canopy(c)
const jungle = (c, n, y = 223) =>
  repeat(n, (i) =>
    at((i * 450) / (n - 1), y, 0.65 + ((i * 7) % 9) / 12, tree(c)),
  )
const lake = (c) => hills + water(138, c)
const peak = (c, cap) =>
  path(c, 'M0 173Q109 154 190 42H243Q337 145 450 170V220H0Z') +
  path('385971', 'M240 48Q337 145 450 170L230 137 302 152 228 83 205 99Z') +
  path(
    cap,
    'M135 103L190 42H243L295 93 248 73 254 90 226 65 213 82 202 71 170 100 179 76Z',
  )
const cliff = (c) =>
  path(c, 'M0 165L60 133 72 71 135 62 149 71 288 64 314 119 450 153V220H0Z') +
  path(
    '674953',
    'M72 71L123 65 145 148 58 143ZM153 70L168 69 174 123 164 105ZM220 70L243 68 248 129 228 95Z',
  )
const spires = (c, d, n) =>
  repeat(n, (i) =>
    at(
      28 + (i * 414) / n,
      186,
      0.55 + ((i * 13) % 8) * 0.085,
      path(c, 'M-36 0L-21 -80 -15 -125 11 -132 20 -116 23 -52 38 0Z') +
        path(d, 'M-15 -125L-7 -111 -9 -37 3 -95 0 0H-36L-21 -80Z') +
        dot(0, -131, 11, fern) +
        dot(-12, -125, 8, pine),
    ),
  )
scene(
  'kilimanjaro',
  peak('847787', ice) +
    ridge('bb9b54', 78) +
    at(83, 205, 0.8, tree(pine)) +
    tufts(5),
  'f9cb98',
  306,
)
scene(
  'fuji',
  peak('4a7391', ice) + water(171) + at(367, 220, 1, tree('dc8685')),
  'f6c9b6',
)
scene(
  'denali',
  crags('8eacbf') +
    snow +
    at(104, -9, 1.13, crags('547996') + snow) +
    water(163) +
    grove('204658', 12, 0.41),
)
scene(
  'appalachians',
  hills + ridge('315f62', 63) + grove(pine, 20, 0.55),
  'ffc897',
  184,
)
scene(
  'atlas',
  crags('a95d41') + snow + ridge('d28852', 56) + ridge('eeb769', 97) + tufts(6),
  'fbd298',
)
scene(
  'urals',
  ridge('688486') +
    crags('5c7375') +
    ridge('92a56a', 51) +
    path('647169', 'M0 220L59 176 123 185 223 153 304 200 450 165V220Z') +
    tufts(5),
)
scene(
  'carpathians',
  crags('587587') +
    ridge('62986e', 49) +
    grove('357052', 18, 0.7) +
    grove(pine, 11, 0.58),
  'daebd8',
  214,
)
scene(
  'aoraki',
  at(0, -34, 1.35, crags('425e78') + snow) +
    path('a3d5ed', 'M0 125L121 170 223 139 172 179 373 220H0Z') +
    path(ice, 'M0 151L106 179 91 190 218 220H0Z'),
)
scene(
  'vinson',
  crags('819db7') + snow + ridge('bbdcec', 45) + ridge(ice, 74),
  'acd2eb',
  289,
)
scene(
  'table-mountain',
  cliff('a37a65') +
    at(132, 60, 1.6, cloud) +
    ridge(fern, 73) +
    water(185, '318bac'),
)
scene(
  'zhangjiajie',
  ridge('7ca99a') +
    spires('987964', '615452', 11) +
    at(26, 161, 2.7, cloud) +
    jungle(pine, 9, 285),
  'd6e7de',
)
const boat =
  path('b64f36', 'M-50 0H47L36 13H-30Z') +
  path(paper, 'M-18 0V-16H20V0ZM-10 -16V-25H8V-16Z')
const bridge =
  path('7e5343', 'M0 0H450V9H358V42H344V9H111V42H96V9H0Z') +
  path(
    '996751',
    'M0 -1Q100 -62 225 -2Q330 -62 450 -1V6Q328 -46 225 6Q106 -46 0 6Z',
  )
const bend = (bank, c, x) =>
  ridge(bank, 28) +
  path(c, `M${x} 108Q397 116 247 142T310 221H80Q22 175 202 142T${x} 108`) +
  path(
    'fbf0cc',
    `M${x} 110Q367 119 235 144T180 220H168Q65 176 230 143T${x} 110`,
  )
const bank = (c) =>
  path(c, 'M0 141Q108 147 164 220H0ZM450 150Q375 154 332 220H450Z')
const channels = path(
  '479faa',
  'M196 122L81 185 142 192 0 202V211L177 196V184L118 180 235 130ZM267 132L425 183 340 193 450 214V220H406L321 196 349 181 242 142Z',
)
scene(
  'colorado',
  cliff('b35f42') + bend('e39655', '287e8c', 41) + bank('974434'),
  'ffda94',
)
scene(
  'danube',
  lake('489fab') + at(0, 131, 1, bridge) + at(218, 183, 0.72, boat),
)
scene(
  'ganges',
  ridge('ce9964') +
    water(119, '87b2a6') +
    path('d18b46', 'M0 75H56V100H80V117H109V132H141V146H160V154H0Z') +
    at(265, 175, 0.95, boat),
  'f5c691',
  174,
)
scene(
  'mekong',
  spires('578776', '325956', 7) +
    water(145, '949959') +
    bank(fern) +
    at(189, 173, 0.7, boat),
)
scene(
  'congo-river',
  hills +
    bend('72af63', '4199aa', 307) +
    channels +
    at(45, 216, 1.23, tree(pine)) +
    at(411, 222, 1.4, tree(pine)),
)
scene(
  'rhine',
  crags('688697') +
    water(130) +
    bank(fern) +
    at(163, 162, 1.16, boat) +
    at(261, 186, 0.62, boat),
)
scene(
  'yellow-river',
  cliff('ba7848') + bend('eebc76', 'ac632c', 289) + bank('a04d36'),
  'f2dab3',
)
scene(
  'murray',
  hills +
    bend('c6b568', sea, 81) +
    at(380, 197, 1.26, tree('49684a')) +
    tufts(4),
  'f6d8a5',
)
scene(
  'yukon',
  crags('547893') +
    snow +
    bend('a1ba88', '40879c', 15) +
    at(50, 210, 1.19, fir(pine)) +
    at(362, 218, 0.93, fir(pine)),
)
scene(
  'volga',
  ridge('87a571') + bend(fern, '479faa', 152) + channels + water(203, '479faa'),
)
const falls = (top, w, c) =>
  (c ? shore(c, top) : '') +
  repeat(w, (i) =>
    at(
      220 - w * 12 + 24 * i,
      top - 3,
      1,
      path(i % 3 ? 'c7edf1' : 'fff8ea', `M0 0Q16 36 0 ${200 - top}H34L24 0Z`),
    ),
  ) +
  water(189, '4b99ac') +
  repeat(w + 2, (i) =>
    dot(210 - w * 12 + 24 * i, 190, 16 + (i % 3) * 6, 'eff9ef'),
  )
scene('zambezi', hills + falls(111, 8, '844f40') + bank('8b6441'))
scene(
  'niagara',
  ridge('396774') + shore('3baab3', 91) + falls(100, 14, '405669'),
)
scene(
  'iguazu',
  ridge(fern) +
    falls(93, 12, '604236') +
    at(165, 172, 0.77, tree(pine)) +
    at(304, 192, 0.6, tree(fern)) +
    bank(pine),
)
scene(
  'angel',
  at(12, -42, 1, cliff('985241')) + falls(35, 1) + jungle(pine, 13, 288),
)
const island = (c) =>
  path(c, 'M43 173Q98 167 119 145L211 110L249 141L302 144L379 173Z') +
  path('305563', 'M211 110L249 141L302 144L379 173H265Z')
scene(
  'titicaca',
  crags('668393') + snow + water(132) + at(118, 170, 0.82, boat) + tufts(7),
)
scene(
  'dead-sea',
  crags('b57858') + ridge('c39878', 29) + water(135, '49b8b5') + bank(paper),
  'f7d397',
)
scene(
  'caspian',
  ridge('918580') +
    water(112, '4588ab') +
    path('87ad72', 'M0 220V151L59 159 66 150 152 171 94 178 209 220Z') +
    tufts(2),
)
scene(
  'tanganyika',
  lake('31759a') + bank('3f6761') + at(45, 190, 0.92, tree(pine)),
)
scene(
  'malawi',
  lake('359baa') +
    repeat(4, (i) =>
      at(
        64 + i * 82,
        170 + (i % 2) * 21,
        0.68,
        path(
          i % 2 ? 'f7a33d' : 'ffd661',
          'M-28 0Q-2 -27 25 -3L44 -17V17L25 4Q-6 25 -28 0',
        ) + dot(-14, -3, 4, '142934'),
      ),
    ),
)
scene(
  'crater-lake',
  crags('577584') +
    snow +
    water(118, '245e98') +
    at(25, 80, 0.51, island(pine)) +
    grove(pine, 14, 0.36),
)
scene(
  'hillier',
  water(92, '397da2') +
    shore(fern, 125) +
    path('f29ca4', 'M46 183Q61 135 216 133T398 158Q412 188 245 203T46 183Z') +
    repeat(10, (i) => at(15 + i * 46, 220, 0.5, grass)),
)
scene(
  'geneva',
  crags('6394a7') +
    snow +
    water(127, '4a91b4') +
    at(
      219,
      177,
      0.73,
      boat + path(paper, 'M3 -19V-89L37 -19ZM-4 -19V-74L-36 -19Z'),
    ),
)
scene(
  'vostok',
  ridge(ice, -32) +
    shore('9fd5e9', 116) +
    shore('95bed9', 137) +
    ridge('5a798f', 107) +
    path('166596', 'M62 170Q255 128 403 172Q231 220 62 170Z') +
    at(
      180,
      96,
      0.48,
      path('c15a40', 'M0 0V-28H82V0Z') +
        path(
          '263b58',
          'M-5 -28L9 -36H70L87 -28ZM9 -20H21V-10H9ZM29 -20H41V-10H29ZM60 0V-20H73V0Z',
        ),
    ),
)
scene('toba', lake('367d99') + island('8db655') + bank(pine))
scene(
  'eyre',
  ridge('bc7452') +
    water(120, '9ececa') +
    path(paper, 'M0 124Q207 148 79 160T333 183L283 162L450 146V220H0Z') +
    bank('dc9e65'),
)
const dune = (c, d) =>
  path(c, 'M0 145Q117 144 289 82Q361 148 450 124V220H0Z') +
  path(d, 'M289 82Q361 148 450 124V220L165 201Q294 146 289 82Z')
scene(
  'namib',
  water(101) +
    at(0, 16, 1, dune('ef9846', 'b94f32')) +
    at(-11, 110, 1.3, cloud),
)
scene(
  'kalahari',
  ridge('a99e60') +
    shore('e99a5c', 126) +
    at(286, 163, 0.8, tree('616839')) +
    tufts(11),
  'f5d991',
)
scene(
  'arabian',
  dune('e99d4d', 'b85a31') +
    at(-74, 91, 0.8, dune('ffc359', 'd17b3a')) +
    ridge('ab4e37', 107),
  'ffe5a2',
)
scene(
  'mojave',
  crags('b5806c') +
    ridge('ce9d65', 42) +
    at(
      155,
      203,
      1.3,
      path(
        '65432c',
        'M-9 0L-2 -43 -28 -60 -37 -91 -26 -87 -12 -62 -3 -58 1 -105 9 -111 8 -74 34 -83 42 -103 45 -77 7 -56 12 0Z',
      ) +
        at(1, -99, 1, grass) +
        at(-32, -83, 1, grass) +
        at(40, -90, 1, grass),
    ) +
    tufts(7),
)
scene(
  'sonoran',
  ridge('bd7652') +
    shore('edba68', 129) +
    repeat(4, (i) =>
      at(
        57 + 105 * i,
        190 + (i % 2) * 23,
        [0.6, 1.2, 0.46, 0.86][i],
        '<path fill="none" stroke="#337158" stroke-width="15" stroke-linecap="round" d="M0 0V-113M-26 -74V-47Q-26 -36 0 -36M26 -88V-69Q26 -50 0 -50"/>',
      ),
    ),
)
scene(
  'great-victoria',
  dune('bc734d', '985045') + shore('f6e3bb', 166) + bank('c6884e') + tufts(10),
)
scene(
  'antarctic-desert',
  ridge('a2c4dd', 8) +
    ridge(ice, 31) +
    ridge('b2ddf2', 87) +
    ridge('f5fcff', 99),
  '95bbdd',
  222,
)
scene(
  'wadi-rum',
  cliff('b5532d') + ridge('ec9555', 79) + at(307, 86, 0.35, cliff('b5532d')),
  'fbd997',
)
scene(
  'thar',
  dune('e6ae53', 'ce773c') +
    ridge('efd387', 95) +
    at(80, 175, 0.57, tree('686930')) +
    tufts(4),
  'f3c195',
  199,
)
scene(
  'yellowstone',
  ridge('458172') +
    shore('cf9862', 129) +
    water(170, '3caca9') +
    path(
      'effafa',
      'M151 177Q210 151 147 68L190 89L176 36L213 67L248 18L238 91L280 64Q219 157 273 177Z',
    ) +
    at(133, 67, 1.6, cloud),
)
scene(
  'causeway',
  water(103) +
    repeat(11, (i) =>
      at(
        2 + i * 41,
        187 - (i % 4) * 13 - i * 6,
        1,
        path('4b5360', 'M-22 0H22V140H-22Z') +
          path('323749', 'M0 13L22 0V140H0Z') +
          path('89838a', 'M-22 0L-12 -10H13L22 0L12 13H-12Z'),
      ),
    ),
)
scene(
  'uyuni',
  ridge('957870', 22) +
    water(121, '8fc5df') +
    dot(75, 184, 31, 'ffe9aa') +
    at(250, 181, 1, cloud) +
    path(ice, 'M0 190L16 220H0ZM450 172L388 220H450Z'),
)
scene(
  'uluru',
  shore('c98853', 136) +
    path(
      'be482b',
      'M0 166L59 122 88 82 126 70 257 63 325 84 377 126 444 166Z',
    ) +
    path(
      '863835',
      'M88 82L126 70 109 99 87 128 81 166H0L59 122ZM206 68L211 92 195 127 192 157 185 101ZM305 84L337 124 355 164 307 121Z',
    ) +
    tufts(10),
)
scene(
  'pamukkale',
  ridge('978766') +
    repeat(5, (i) =>
      at(
        0,
        i * 26,
        1,
        path(ice, 'M0 64Q91 121 214 90T450 93V195H0Z') +
          path('55c2cc', 'M0 70Q97 120 214 94T450 96Q356 86 193 116T0 70Z'),
      ),
    ),
)
const cave =
  path('554153', 'M0 220V0H450V220H371Q406 112 268 52Q41 50 87 220Z') +
  path(
    '866052',
    'M11 220L45 110 57 158 58 220ZM93 45L135 88 155 32ZM279 15L315 96 334 62 358 122 430 32Z',
  )
scene(
  'waitomo',
  water(166, '205272') +
    cave +
    repeat(55, (i) =>
      dot(75 + ((i * 121) % 290), 29 + ((i * 83) % 108), (i % 3) + 1, '85eafe'),
    ) +
    at(177, 191, 0.76, boat),
  '102442',
)
scene(
  'ha-long',
  spires('5e856a', '375859', 7) +
    water(147, '3eaba5') +
    at(146, 188, 0.57, boat + path('b94930', 'M-32 -24L-13 -97 34 -35Z')),
)
scene(
  'etna',
  peak('695856', '494450') +
    path('ed713a', 'M195 44H235L190 85L208 101L142 155L191 102L181 82Z') +
    at(180, 25, 1.2, cloud) +
    ridge(fern, 93),
)
scene(
  'mammoth',
  water(181, '336271') + cave + at(119, 68, 0.47, cave) + bank('80523d'),
  '302937',
)
const ocean = water(109)
scene(
  'rapa-nui',
  ocean +
    island('8da853') +
    ridge('5a803f', 98) +
    repeat(3, (i) =>
      at(
        49 + i * 49,
        201,
        0.81,
        path(
          '544952',
          'M-17 0L-12 -33 -9 -80H19L14 -53 20 -41H10L10 -28 24 0Z',
        ),
      ),
    ),
)
scene(
  'socotra',
  ridge('cb945e') +
    at(
      194,
      201,
      1.5,
      path(
        '81563d',
        'M-9 0L-5 -46 -52 -83 -28 -78 0 -54 30 -87 49 -83 5 -46 11 0Z',
      ) + path('48652d', 'M-71 -77Q-66 -110 0 -110T74 -77Q10 -91 -71 -77Z'),
    ) +
    tufts(6),
)
scene(
  'svalbard',
  crags('405073') + snow + water(134, '505a82') + bank(ice),
  'f5bb8d',
  238,
)
scene(
  'madagascar',
  ridge('9ca54c') +
    shore('cf7747', 161) +
    repeat(5, (i) =>
      at(
        52 + 87 * i,
        182 + (i % 2) * 34,
        i % 2 ? 1.38 : 0.93,
        path('90503c', 'M-15 0L-8 -79 -26 -96 0 -85 24 -95 10 -77 15 0Z') +
          at(0, -74, 0.43, canopy(pine)),
      ),
    ),
  'ffca84',
  157,
)
scene(
  'tristan',
  ocean +
    island(fern) +
    repeat(5, (i) =>
      at(
        113 + 29 * i,
        151,
        0.53,
        path('fff8df', 'M0 0L21 -20 42 0V25H0Z') +
          path('bd684b', 'M-5 1L21 -24 47 1Z'),
      ),
    ),
)
scene(
  'kerguelen',
  ocean +
    at(-60, 4, 1, island('836849')) +
    at(228, 85, 0.74, island('4b6952')) +
    bank('645f40') +
    tufts(4),
)
scene(
  'south-georgia',
  crags('4e7184') +
    snow +
    water(130) +
    shore('a69f8d', 177) +
    repeat(5, (i) =>
      at(
        68 + 59 * i,
        209,
        1 - (i % 2) * 0.33,
        path(
          '16344a',
          'M-23 -8Q-26 -86 -7 -88Q4 -99 10 -79L25 -75L11 -69Q39 -9 10 0H-14Z',
        ) +
          dot(1, -57, 10, 'f6b643') +
          path(paper, 'M1 -51Q17 -59 20 -8L8 -4Q-7 -21 1 -51Z'),
      ),
    ),
)
scene(
  'pitcairn',
  ocean + at(60, 38, 0.68, island(fern)) + at(-21, 70, 1, cloud),
)
scene(
  'nemo',
  water(93) +
    repeat(4, (i) =>
      at(
        i * 111,
        162 + (i % 2) * 28,
        1,
        path('78ccdc', 'M0 0Q30 -30 66 0Q36 -13 0 0Z'),
      ),
    ),
)
scene(
  'dry-valleys',
  crags('816361') +
    snow +
    ridge('b38261', 62) +
    path('b9e5f7', 'M333 220L130 168 264 142 198 126 297 143 209 169 431 220Z'),
)
const trunks = (width, c) =>
  repeat(7, (i) =>
    at(
      i * 68,
      220,
      1,
      path(c, `M-${width} 0L-${width / 2} -220H${width / 2}L${width} 0Z`) +
        path('672f28', `M0 0V-220H${width / 2}L${width} 0Z`),
    ),
  )
scene(
  'daintree',
  hills +
    water(148, '42b2ad') +
    at(0, 0, 0.83, jungle(fern, 7)) +
    bank(pine) +
    at(31, 218, 1.7, tree(pine)) +
    tufts(6),
)
scene(
  'borneo',
  hills + jungle('528b49', 11) + at(212, 218, 1.8, tree(pine)) + tufts(11),
)
scene(
  'boreal',
  lake('5197b3') + grove('2a6551', 21, 0.68) + at(85, 199, 1.72, fir(pine)),
)
scene(
  'taiga',
  ridge('60858d') +
    grove('bd7230', 17, 1.37) +
    grove('e5ad47', 13) +
    ridge(ice, 108),
  'a7cddf',
)
scene(
  'redwoods',
  jungle(fern, 9) + trunks(15, 'a45c3b') + grove(pine, 17, 0.47),
)
scene(
  'sequoias',
  grove(fern, 16, 1.4) +
    trunks(11, 'bb6134') +
    path('a44a2b', 'M52 220Q150 177 138 0H272Q264 172 340 220Z') +
    path(
      '6b3225',
      'M201 220L220 0H272Q264 172 340 220ZM111 212L167 95 154 202Z',
    ) +
    tufts(8),
)
scene(
  'black-forest',
  hills + grove('2c6754', 17) + grove('153d3b', 9, 1.55),
  'f4c3a6',
)
scene(
  'bamboo',
  path('ffddaa', 'M0 220L211 139H242L450 220Z') +
    repeat(16, (i) =>
      at(
        i < 8 ? 23 * i : 453 - 23 * (i - 8),
        231 - (i % 8) * 9,
        1,
        path(i % 2 ? '6c973a' : '336449', 'M-13 0L-6 -250H9L11 0Z') +
          repeat(4, (j) => path('b3c65b', `M-10 -${j * 54 + 26}h21v4h-21Z`)),
      ),
    ) +
    tufts(3),
  'bbdb71',
)
scene(
  'sundarbans',
  lake('769e83') +
    repeat(6, (i) =>
      at(
        [26, 74, 133, 327, 369, 422][i],
        186,
        i % 2 ? 1.4 : 1,
        tree(pine) +
          path('583b2d', 'M-6 -27L-37 23 -14 2 -3 -11 4 25 10 3 37 22 4 -27Z'),
      ),
    ),
)
scene(
  'monteverde',
  hills +
    jungle('598564', 10) +
    at(6, 142, 3, cloud) +
    at(381, 215, 1.4, tree(pine)) +
    tufts(8) +
    repeat(
      3,
      (i) =>
        dot(49 + i * 23, 151 + (i % 2) * 14, 13, 'd78397') +
        dot(49 + i * 23, 151 + (i % 2) * 14, 5, 'fee185'),
    ),
)
scene(
  'valdivian',
  crags('597a86') +
    snow +
    jungle('3f7f65', 8) +
    grove(pine, 9, 0.7) +
    tufts(12),
)
scene(
  'bialowieza',
  hills +
    jungle('7e943e', 9) +
    at(52, 175, 1.6, tree(pine)) +
    path(
      '583a2e',
      'M105 148Q142 114 219 133Q238 108 284 114L309 132L320 173L275 191L240 173L232 212H220L217 176H142L134 213H120Z',
    ) +
    path(paper, 'M275 144Q298 133 298 111Q320 142 275 144Z') +
    tufts(9),
)
