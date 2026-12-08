/**
 * UMRPG 고퀄 도트(픽셀 아트) 애니메이션 & 4챕터(집·공원·산·아지트) 배경/스프라이트 렌더러
 */

const spriteCache = new Map();

const PALETTES = {
  hero: {
    k: '#0b0f1a', h: '#1e293b', s: '#fde0c2', e: '#0f172a',
    r: '#ef4444', d: '#b91c1c', w: '#f8fafc', b: '#2563eb',
    n: '#1d4ed8', y: '#facc15', c: '#38bdf8', g: '#94a3b8',
  },
  mom: {
    k: '#1f2937', h: '#5b3a29', s: '#fde0c2', e: '#111827',
    p: '#f472b6', w: '#fff7ed', b: '#60a5fa', y: '#fbbf24',
  },
  villain: {
    k: '#09090b', p: '#581c87', v: '#9333ea', l: '#e879f9',
    r: '#f43f5e', w: '#f8fafc', g: '#334155', y: '#facc15',
  },
  clock: {
    k: '#0f172a', y: '#facc15', o: '#f59e0b', r: '#ef4444',
    d: '#991b1b', w: '#f8fafc', v: '#c084fc', e: '#dc2626',
  },
  toaster: {
    k: '#0f172a', g: '#cbd5e1', s: '#94a3b8', d: '#475569',
    t: '#d97706', b: '#fde68a', r: '#ef4444', o: '#f97316', y: '#fef08a',
  },
  vacuum: {
    k: '#09090b', r: '#dc2626', d: '#7f1d1d', g: '#64748b',
    l: '#cbd5e1', p: '#a855f7', v: '#e879f9', y: '#facc15', w: '#f8fafc',
  },
  washer: {
    k: '#09090b', w: '#f1f5f9', g: '#94a3b8', d: '#475569',
    s: '#1e293b', c: '#38bdf8', b: '#0284c7', p: '#9333ea',
    v: '#e879f9', r: '#f43f5e', y: '#facc15',
  },
  bench: {
    k: '#0f172a', b: '#92400e', o: '#d97706', d: '#451a03',
    g: '#334155', s: '#64748b', r: '#ef4444', y: '#facc15', l: '#4ade80',
  },
  vending: {
    k: '#09090b', r: '#ef4444', d: '#991b1b', w: '#f8fafc',
    c: '#38bdf8', g: '#4ade80', y: '#facc15', s: '#334155', p: '#a855f7',
  },
  clockknight: {
    k: '#09090b', y: '#facc15', o: '#d97706', b: '#78350f',
    w: '#f8fafc', g: '#94a3b8', s: '#334155', p: '#9333ea',
    v: '#e879f9', r: '#f43f5e', c: '#38bdf8',
  },
  lantern: {
    k: '#09090b', g: '#475569', d: '#1e293b', c: '#38bdf8',
    b: '#0284c7', w: '#e0f2fe', y: '#fde047', p: '#a855f7',
  },
  tent: {
    k: '#09090b', g: '#16a34a', d: '#14532d', l: '#4ade80',
    s: '#94a3b8', w: '#f8fafc', r: '#f43f5e', y: '#facc15', p: '#a855f7',
  },
  pylon: {
    k: '#09090b', g: '#94a3b8', s: '#475569', d: '#1e293b',
    c: '#38bdf8', w: '#f8fafc', y: '#fde047', p: '#a855f7', r: '#f43f5e',
  },
  mirror: {
    k: '#09090b', y: '#facc15', o: '#b45309', c: '#bae6fd',
    b: '#38bdf8', w: '#ffffff', p: '#9333ea', v: '#e879f9', r: '#f43f5e',
  },
  dummy: {
    k: '#0f172a', b: '#b45309', o: '#d97706', y: '#fde68a',
    d: '#78350f', r: '#ef4444', w: '#f8fafc', p: '#a855f7',
  },
  dumbbell: {
    k: '#09090b', g: '#94a3b8', s: '#475569', d: '#1e293b',
    w: '#f8fafc', c: '#38bdf8', p: '#a855f7', r: '#f43f5e', y: '#facc15',
  },
  punchbag: {
    k: '#09090b', r: '#dc2626', d: '#7f1d1d', o: '#f97316',
    y: '#facc15', w: '#f8fafc', g: '#94a3b8', s: '#334155', p: '#a855f7',
  },
  shadow_self: {
    k: '#09090b', h: '#1e1b4b', p: '#7e22ce', v: '#c084fc',
    l: '#f0abfc', r: '#f43f5e', d: '#991b1b', s: '#e9d5e8',
    w: '#f8fafc', y: '#fde047', c: '#38bdf8',
  },
  lab_syringe: {
    k: '#09090b', w: '#e2e8f0', g: '#94a3b8', c: '#38bdf8',
    p: '#a855f7', v: '#e879f9', r: '#f43f5e', y: '#fde047',
  },
  lab_capsule: {
    k: '#09090b', g: '#64748b', s: '#334155', c: '#22d3ee',
    b: '#0891b2', p: '#9333ea', v: '#e879f9', w: '#f8fafc', y: '#fde047',
  },
  lab_drone: {
    k: '#09090b', w: '#f8fafc', g: '#94a3b8', s: '#334155',
    r: '#f43f5e', c: '#38bdf8', p: '#a855f7', y: '#facc15',
  },
  lab_core: {
    k: '#09090b', s: '#334155', g: '#94a3b8', c: '#22d3ee',
    p: '#7e22ce', v: '#e879f9', r: '#f43f5e', y: '#fde047', w: '#ffffff',
  },
  mana_entity: {
    k: '#090914', w: '#ffffff', y: '#fde047', o: '#f59e0b',
    c: '#38bdf8', b: '#1e1b4b', d: '#0f172a', p: '#a855f7',
    v: '#f0abfc', r: '#f43f5e', g: '#4ade80',
  },
  omega_villain: {
    k: '#060309', s: '#334155', g: '#64748b', l: '#cbd5e1',
    d: '#1e0826', p: '#581c87', v: '#c026d3', m: '#e879f9',
    r: '#e11d48', f: '#881337', y: '#fde047', w: '#f8fafc',
    e: '#22c55e', c: '#38bdf8',
  },
  mom_boss: {
    k: '#07040a', h: '#1c0a16', d: '#3b0724', s: '#d8cce2',
    e: '#090209', r: '#ff1e42', f: '#be123c', p: '#581c4f',
    w: '#cbd5e1', v: '#9333ea', c: '#38bdf8', y: '#fde047',
    g: '#2e1038', b: '#1e0b24',
  },
  ally_mage: {
    k: '#0b0f1a', h: '#3b2478', m: '#6d28d9', d: '#24144c',
    s: '#fde6d2', f: '#fda4af', e: '#0f172a',
    p: '#7e22ce', v: '#c084fc', l: '#f5d0fe', c: '#38bdf8',
    y: '#fde047', o: '#f59e0b', w: '#ffffff', b: '#4338ca', r: '#f472b6',
  },
  ryuna_monster: {
    k: '#090612', h: '#2e1065', m: '#581c87', d: '#1e0a3c',
    s: '#e9d5ff', f: '#f43f5e', e: '#ff1e56',
    p: '#7e22ce', v: '#c084fc', l: '#f5d0fe', c: '#38bdf8',
    y: '#fde047', r: '#e11d48', w: '#ffffff', g: '#4c1d95',
  },
  ally_archer: {
    k: '#0b0f1a', h: '#1e293b', m: '#94a3b8', q: '#e0f2fe',
    s: '#f1f5f9', e: '#0f172a', g: '#10b981', l: '#6ee7b7',
    d: '#065f46', w: '#ffffff', b: '#0e7490', y: '#fde047',
    c: '#38bdf8', v: '#c084fc',
  },
  shopkeeper: {
    k: '#0b0f1a', p: '#581c87', v: '#a855f7', y: '#facc15',
    o: '#d97706', s: '#fde6d2', e: '#0f172a', w: '#ffffff',
    r: '#ef4444', c: '#38bdf8', b: '#1e293b',
  },
  npc_cat: {
    k: '#0b0f1a', o: '#f59e0b', y: '#fde68a', w: '#ffffff',
    p: '#f472b6', e: '#0f172a', b: '#92400e', c: '#38bdf8',
  },
  npc_neighbor: {
    k: '#0b0f1a', h: '#78350f', s: '#fde0c2', e: '#0f172a',
    g: '#16a34a', l: '#86efac', b: '#1e40af', w: '#f8fafc', y: '#facc15',
  },
  npc_kid: {
    k: '#0b0f1a', h: '#334155', s: '#fde0c2', e: '#0f172a',
    c: '#0284c7', l: '#7dd3fc', y: '#facc15', r: '#ef4444', w: '#ffffff',
  },
  npc_hiker: {
    k: '#0b0f1a', h: '#713f12', s: '#fde0c2', e: '#0f172a',
    r: '#ea580c', o: '#fb923c', g: '#15803d', b: '#475569', y: '#fde047',
  },
  npc_spirit: {
    k: '#0b0f1a', c: '#38bdf8', l: '#bae6fd', w: '#ffffff',
    p: '#a855f7', v: '#e879f9', y: '#fde047', e: '#0f172a',
  },
  npc_robot: {
    k: '#0b0f1a', g: '#94a3b8', d: '#334155', c: '#22d3ee',
    w: '#f8fafc', y: '#facc15', r: '#f43f5e', p: '#a855f7',
  },
  object: {
    k: '#0f172a', y: '#facc15', o: '#d97706', b: '#78350f',
    w: '#f8fafc', c: '#38bdf8', r: '#ef4444', g: '#22c55e',
    p: '#a855f7', s: '#94a3b8', d: '#334155',
  },
  tv_camera: {
    k: '#0b0f1a', d: '#1e293b', g: '#64748b', s: '#cbd5e1',
    r: '#ef4444', c: '#38bdf8', w: '#ffffff', y: '#facc15',
  },
  tv_mic: {
    k: '#0b0f1a', s: '#e2e8f0', g: '#64748b', d: '#334155',
    y: '#fde047', c: '#22d3ee', p: '#e879f9', w: '#ffffff',
  },
  tv_spotlight: {
    k: '#0b0f1a', d: '#1e293b', y: '#fde047', o: '#f59e0b',
    w: '#ffffff', c: '#38bdf8', p: '#c084fc', s: '#94a3b8',
  },
  fridge_yeti: {
    k: '#0b0f1a', w: '#f0f9ff', c: '#7dd3fc', b: '#0284c7',
    d: '#1e3a8a', s: '#cbd5e1', y: '#fde047', r: '#f43f5e',
  },
  arcade_ghost: {
    k: '#0b0f1a', p: '#e879f9', m: '#a21caf', c: '#22d3ee',
    w: '#ffffff', y: '#fde047', r: '#f43f5e', d: '#3b0764',
  },
  tv_host: {
    k: '#0b0f1a', r: '#dc2626', d: '#7f1d1d', y: '#fde047',
    w: '#ffffff', c: '#38bdf8', p: '#e879f9', g: '#94a3b8',
    s: '#1e293b', b: '#0f172a',
  },
};

const SPRITES = {
  hero_idle: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khsesksehk....',
    '..kssssssssk....',
    '...krrrrrrk..kk.',
    '..krrrwrrrrkkwwk',
    '..krrrwrrrrkcwwk',
    '..kddrwrrddkckk.',
    '...kbbbbbbk.k...',
    '...kbbkkbbk.....',
    '...kbb..bbk.....',
    '...knn..nnk.....',
    '..kwwk..kwwk....',
    '..kkkk..kkkk....',
  ],
  hero_walk1: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khsesksehk....',
    '..kssssssssk....',
    '...krrrrrrk..kk.',
    '..krrrwrrrrkkwwk',
    '.krrrwrrrrrkcwwk',
    '..kddrwrrddkckk.',
    '...kbbbbbbk.....',
    '..kbbk..kbbk....',
    '.kbbk....kbbk...',
    '.kwwk....knnk...',
    '.kkkk.....kwwk..',
    '..........kkkk..',
  ],
  hero_walk2: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khsesksehk....',
    '..kssssssssk....',
    '...krrrrrrk.kk..',
    '..krrrwrrrrkwwk.',
    '..krrrwrrrrkwwk.',
    '...kdrwrrdkkck..',
    '...kbbbbbbk.....',
    '...kbbkkbbk.....',
    '...knnk.kbbk....',
    '..kwwk...kwwk...',
    '..kkkk...kkkk...',
    '................',
  ],
  hero_walk3: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khsesksehk....',
    '..kssssssssk....',
    '...krrrrrrk..kk.',
    '..krrrwrrrrkkwwk',
    '..krrrwrrrrkcwwk',
    '..kddrwrrddkckk.',
    '...kbbbbbbk.....',
    '..kbbk..kbbk....',
    '...kbb..kbbk....',
    '...knnk..kwwk...',
    '..kwwk...kkkk...',
    '..kkkk..........',
  ],
  hero_jump: [
    '....kkkkkk...kk.',
    '...khhhhhhk.kwwk',
    '..krrrrrrrrkcwwk',
    '..khhsssshhkckk.',
    '..khsesksehk....',
    '..kssssssssk....',
    '.krrrrrrrrrk....',
    '.krrrwrrrrrk....',
    '..kddrwrrddk....',
    '...kbbbbbbk.....',
    '..kbbk..kbbk....',
    '.kwwk....kwwk...',
    '.kkkk....kkkk...',
    '................',
    '................',
    '................',
  ],
  hero_fly: [
    '.....kkkkkk.....',
    '....khhhhhhk....',
    '...krrrrrrrrk...',
    '...khhsssshhk...',
    '...khsesksehk...',
    '...kssssssssk...',
    '.kkykrrrrrrk.kk.',
    'kyyykrrrwrrkkwwk',
    '.kkykddrwrrkcwwk',
    '....kbbbbbbkckk.',
    '...kbbk..kbbk...',
    '..kwwk....kwwk..',
    '..kkkk....kkkk..',
    '................',
    '................',
    '................',
  ],
  hero_shock: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khwkwswkwk....',
    '..kssskksssk....',
    '.kskrrrrrrksk...',
    '.kk.krrrwrrkk...',
    '....kddrwrrdk...',
    '...kbbbbbbk.....',
    '..kbbk..kbbk....',
    '..kbbk..kbbk....',
    '..kwwk..kwwk....',
    '..kkkk..kkkk....',
    '................',
    '................',
  ],
  hero_hurt: [
    '................',
    '.....kkkkkk.....',
    '....khhhhhhk....',
    '...krrrrrrrrk...',
    '...khhsssshhk...',
    '...kskssskssk...',
    '...kssskksssk...',
    '..kskrrrrrrk....',
    '..krrrwrrrrk....',
    '..kddrwrrddk....',
    '...kbbbbbbk.....',
    '..kbbk..kbbk....',
    '..kwwk..kwwk....',
    '..kkkk..kkkk....',
    '................',
    '................',
  ],
  hero_cheer: [
    '...........kkkk.',
    '..........kwwwwk',
    '....kkkkkkkwwwwk',
    '...khhhhhhkckkk.',
    '..krrrrrrrrkc...',
    '..khhsssshhksk..',
    '..khskssskhkk...',
    '..kssskksssk....',
    '.kskrrrrrrk.....',
    '..kkrrrwrrk.....',
    '...kbbbbbbk.....',
    '...kbbkkbbk.....',
    '..kbbk..kbbk....',
    '..kwwk..kwwk....',
    '..kkkk..kkkk....',
    '................',
  ],
  hero_kneel: [
    '................',
    '................',
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..krrrrrrrrk....',
    '..khhsssshhk....',
    '..khskssskhk....',
    '..kssssssssk....',
    '...krrrrrrk.....',
    '..krrrwrrrrk....',
    '..kddrwrrddk....',
    '..kbbbbbbbbk....',
    '.kwwkbbbbkwwk...',
    '.kkkkbbbbkkkk...',
    '................',
    '................',
  ],
  mom: [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..khhhhhhhhk....',
    '..khhsssshhk....',
    '..khsesksehk....',
    '..khhsssshhk....',
    '...kbbbbbbk.....',
    '..kbbwwwwbbk....',
    '..kbbppppbbk....',
    '..kbbppppbbk....',
    '...kppppppk.....',
    '...kppppppk.....',
    '...kbbkkbbk.....',
    '...kbb..bbk.....',
    '...kyk..kyk.....',
    '...kkk..kkk.....',
  ],
  villain: [
    '....kkkkkk......',
    '...kppppppk.....',
    '..kppvvvvppk....',
    '..kpwwwwwwpk....',
    '..kpwrwwrwpk....',
    '..kpwwwwwwpk....',
    '..kppppppppk....',
    '.kppvppppvppk...',
    '.kppvvppvvppk...',
    '.kppppvvppppk...',
    '.kppppppppppk...',
    '..kppvppvppk....',
    '..kppppppppk....',
    '..kppk..kppk....',
    '.kllk....kllk...',
    '.kkkk....kkkk...',
  ],
  clock: [
    '..kkkk....kkkk..',
    '.kyyyyk..kyyyyk.',
    '.koyyokkkoyyook.',
    '...kkrrrrrrkk...',
    '..krrwwwwwwrrk..',
    '.krwwwwwwwwwwrk.',
    '.krwwewwwwewwrk.',
    '.krwwwwwkwwwwrk.',
    '.krwwwwkwwwwwrk.',
    '.krwwkkwwkkwwrk.',
    '.krwwwwwwwwwwrk.',
    '..krrwwwwwwrrk..',
    '...kddddddddk...',
    '..kyyk....kyyk..',
    '..kkkk....kkkk..',
    '................',
  ],
  toaster: [
    '....kkkkkkkk....',
    '...ktbbbbbbtk...',
    '...ktbttttbtk...',
    '..krrrrrrrrrrk..',
    '.kggggggggggggk.',
    '.kgssggggggssgk.',
    '.kgkkggggggkkgk.',
    '.kgryggggggyrrk.',
    '.kggggggggggggk.',
    '.kgsskkkkkkssgk.',
    '.kssroooooorssk.',
    '.kddddddddddddk.',
    '.kddkkddddkkddk.',
    '.kkkk.kkkk.kkkk.',
    '................',
    '................',
  ],
  vacuum: [
    '..........kkkkkk',
    '.........kgggggk',
    '........kglgggkk',
    '.......kglgggk..',
    '..kkkkkkggggk...',
    '.krrrrrrkggk....',
    'krrppppprrgk....',
    'krpvvvvvprrk....',
    'krpvyyyyvprk....',
    'krpvvvvvprrk....',
    'krrppppprrrk....',
    'krrrrrrrrrrk....',
    'kddddddddddk....',
    '.kllk..kllk.....',
    '.kddk..kddk.....',
    '..kk....kk......',
  ],
  washer: [
    '....kkkkkkkkkkkkkkkk....',
    '...kwwwwwwwwwwwwwwwwk...',
    '..kwggggggggggggggggwk..',
    '..kwgrrggwwggwwggrrgwk..',
    '..kwgrrggccggyyggrrgwk..',
    '..kwddddddddddddddddwk..',
    '.kkwwwwwwwwwwwwwwwwwwkk.',
    'kggwwwwwkkkkkkkkwwwwwggk',
    'kggwwwkkppppppppkkwwwggk',
    'kggwwkpvvvvvvvvvvpkwwggk',
    'ksswwkpvccppppccvpkwwssk',
    'ksswwkpvcpyyyypcvpkwwssk',
    'ksswwkpvcpyrrrpcvpkwwssk',
    'ksswwkpvccppppccvpkwwssk',
    'kggwwkpvvvvvvvvvvpkwwggk',
    'kggwwwkkppppppppkkwwwggk',
    '.kkwwwwwkkkkkkkkwwwwwkk.',
    '..kggggggggggggggggggk..',
    '..kddddddddddddddddddk..',
    '..ksssskksssssskkssssk..',
    '.kssssk..kssssk..kssssk.',
    '.kddddk..kddddk..kddddk.',
    '.kkkkkk..kkkkkk..kkkkkk.',
    '........................',
  ],
  bench: [
    '................',
    '.kkkkkkkkkkkkkk.',
    'kboooooooooooobk',
    'kbbrrbbbbbbbrrbk',
    'kbbyybbbbbbbyybk',
    'kddddddddddddddk',
    '.kggk......kggk.',
    'kboooooooooooobk',
    'kbbbbbbbbbbbbbbk',
    'kddddddddddddddk',
    '.kggk..kk..kggk.',
    '.kssk.kllk.kssk.',
    '.kggk......kggk.',
    'ksssk......ksssk',
    'kkkkk......kkkkk',
    '................',
  ],
  vending: [
    '..kkkkkkkkkkkk..',
    '.krrrrrrrrrrrrk.',
    '.krwwwwwwwwwwrk.',
    '.krwccwggwyywrk.',
    '.krwccwggwyywrk.',
    '.krwwwwwwwwwwrk.',
    '.krwrrwppwrrwrk.',
    '.krwyywppwyywrk.',
    '.krwwwwwwwwwwrk.',
    '.krrrrrrrrrrrrk.',
    '.krrssssssssrrk.',
    '.krrsccccccsrrk.',
    '.krrssssssssrrk.',
    '.kddddddddddddk.',
    '..ksssk..ksssk..',
    '..kkkkk..kkkkk..',
  ],
  clockknight: [
    '.......kkkkkkkkkk.......',
    '.....kkyyyyyyyyyykk.....',
    '....kyyoowwwwwwooyyk....',
    '...kyyowwwwwwwwwwoyyk...',
    '..kyyowwrrwwwwrrwwoyyk..',
    '..kyyowwvvwwwwvvwwoyyk..',
    '..kyyowwwwwkkwwwwwoyyk..',
    '...kyyowwwkwwkwwwoyyk...',
    '....kkyyowwwwwwoyykk....',
    '..kkkkkkoooooooookkkkk..',
    '.kggssyypvvvvvvpyyssggk.',
    'kggssyyppvccccvppyysgggk',
    'ksskkssppvcyycvppsskkssk',
    'kss..kssppvvvvppssk..ssk',
    '.kk..kssppppppppssk..kk.',
    '.....kggggggggggggk.....',
    '.....kssyyssssyyssk.....',
    '.....ksssk....ksssk.....',
    '....ksssk......ksssk....',
    '....koook......koook....',
    '...kyyyyk......kyyyyk...',
    '...kkkkkk......kkkkkk...',
    '........................',
    '........................',
  ],
  lantern: [
    '......kkkk......',
    '.....kggggk.....',
    '....kgkkkkgg....',
    '...kddddddddk...',
    '..kggccccccggk..',
    '.kggccwwwwccggk.',
    '.kgccwyyyywccgk.',
    '.kgccwyyyywccgk.',
    '.kgccwkwwkwccgk.',
    '.kggccwwwwccggk.',
    '..kggccccccggk..',
    '...kddddddddk...',
    '....kppppppk....',
    '.....kppppk.....',
    '......kkkk......',
    '................',
  ],
  tent: [
    '.......kk.......',
    '......kggk......',
    '.....kglggk.....',
    '....kgglgggk....',
    '...kggglggggk...',
    '..kgggglgggggk..',
    '.kgggrrkkrrgggk.',
    '.kgggyykkgyyggk.',
    'kggggdkkkkdggggk',
    'kgggddkppkddgggk',
    'kggdddkppkdddggk',
    'kdddddkppkdddddk',
    'ksskkkddddkkkssk',
    'kss..........ssk',
    'kkk..........kkk',
    '................',
  ],
  pylon: [
    '.........kkkkkk.........',
    '........kcccccck........',
    '.......kcwwwwwwck.......',
    '......kcwyyyyyywck......',
    '..kkkkksssssssssskkkkk..',
    '.kgggggssssssssssgggggk.',
    '..kkkkkssrrssrrsskkkkk..',
    '......kssyyssyyssk......',
    '.....kggssssssssggk.....',
    '....kggssppppppssggk....',
    '...kggssppccccppssggk...',
    '..kggssppcyyyycppssggk..',
    '..kss..kssppppppssk..ssk',
    '.kcck..kggssssssggk..kcc',
    '..kk..kggsskkkkssggk..kk',
    '.....kggssk....kssggk...',
    '....kggssk......kssggk..',
    '...kggssk........kssggk.',
    '..kggssk..........kssggk',
    '..kdddk............kdddk',
    '..kkkkk............kkkkk',
    '........................',
    '........................',
    '........................',
  ],
  mirror: [
    '...kkkkkkkkkk...',
    '..kyyyyyyyyyyk..',
    '.kyoooccccoooyk.',
    '.kyocbwwwwbcoyk.',
    '.kyocbwppwbcoyk.',
    '.kyocbprrpbcoyk.',
    '.kyocbvvvvbcoyk.',
    '.kyocbwwwwbcoyk.',
    '.kyocbccccbcoyk.',
    '.kyocbwwwwbcoyk.',
    '.kyoooccccoooyk.',
    '..kyyyyyyyyyyk..',
    '...kkooooookk...',
    '....kppppppk....',
    '.....kkkkkk.....',
    '................',
  ],
  dummy: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyoooooooy...',
    '...kyokyykoyk...',
    '...kyorryroyk...',
    '....koooooook...',
    'kkkkkbbbbbbkkkkk',
    'kyyyobbbbbboyyyk',
    'kkkkkbbppbbkkkkk',
    '....kbbbbbbk....',
    '....kddddddk....',
    '.....kddddk.....',
    '.....kddddk.....',
    '...kkddddddkk...',
    '..kddddddddddk..',
    '..kkkkkkkkkkkk..',
  ],
  dumbbell: [
    '................',
    '.kkkk......kkkk.',
    'kggggk....kggggk',
    'kgssgk....kgssgk',
    'kgssgkkkkkkgssgk',
    'kgssgwwppwwgssgk',
    'kgssgwrppwrgssgk',
    'kgssgccyyccgssgk',
    'kgssgkkkkkkgssgk',
    'kgssgk....kgssgk',
    'kggggk....kggggk',
    '.kkkk......kkkk.',
    '.....kk..kk.....',
    '....kppkkppk....',
    '....kkkkkkkk....',
    '................',
  ],
  punchbag: [
    '......kkkk......',
    '.....kggggk.....',
    '......kssk......',
    '....kkkkkkkk....',
    '...krrrrrrrrk...',
    '..krrryyyyrrrk..',
    '..krrwkkkkwrrk..',
    '..krrwkrrkwrrk..',
    '..krrrrrrrrrrk..',
    '..krrddddddrrk..',
    '..krrrrrrrrrrk..',
    '..krrpppppprrk..',
    '...kddddddddk...',
    '....kddddddk....',
    '.....kkkkkk.....',
    '................',
  ],
  shadow_self: [
    '...kk..............kk...',
    '..kllk............kllk..',
    '..kvvkk..kkkkkk..kkvvk..',
    '...kppkkhhhhhhhhkkppk...',
    '....kkhhhhhhhhhhhhkk....',
    '....kppppppppppppppk....',
    '....khhsssssssssshhk....',
    '....khhskrrksskrkhhk....',
    '....khhskllksskllhhk....',
    '....khhsssssssssshhk....',
    '.....kssskwwwwksssk.....',
    '.....kddddddddddddk..kk.',
    '....kdddppwwwwppdddkkllk',
    '....kdddppwwwwppdddkvllk',
    '...kdddkppvvvvppkdddkvk.',
    '...kddk.kppppppk.kddkk..',
    '....kk..khhhhhhk..kk....',
    '........khhkkhhk........',
    '.......khhh..hhhk.......',
    '.......kppp..pppk.......',
    '......klllk..klllk......',
    '......kkkkk..kkkkk......',
    '........................',
    '........................',
  ],
  lab_syringe: [
    '.......kk.......',
    '......kwwk......',
    '......kggk......',
    '....kkkkkkkk....',
    '....kwwwwwwk....',
    '....kwppppwk....',
    '....kwprrpwk....',
    '....kwpvvpwk....',
    '....kwpvvpwk....',
    '....kwppppwk....',
    '....kcccccck....',
    '.....kggggk.....',
    '......kggk......',
    '.......kk.......',
    '.......kk.......',
    '................',
  ],
  lab_capsule: [
    '....kkkkkkkk....',
    '...kggggggggk...',
    '..kgssssssssgk..',
    '..kccwwwwwwcck..',
    '..kcwppppppwck..',
    '..kcwpvyyvpwck..',
    '..kcwpvkkvpwck..',
    '..kcwppppppwck..',
    '..kccbbbbbbcck..',
    '..kccbbbbbbcck..',
    '..kgssssssssgk..',
    '...kggggggggk...',
    '....ksskkssk....',
    '...kssk..kssk...',
    '...kkk....kkk...',
    '................',
  ],
  lab_drone: [
    '....kkkkkkkk....',
    '..kkwwwwwwwwkk..',
    '.kwwggggggggwwk.',
    'kwgssssssssssgwk',
    'kwgsccrrrrccsgwk',
    'kwgscryyyyrcsgwk',
    'kwgsccrrrrccsgwk',
    'kwgssssssssssgwk',
    '.kwwppppppppwwk.',
    '..kkggggggggkk..',
    '...kck....kck...',
    '..kcck....kcck..',
    '..kppk....kppk..',
    '...kk......kk...',
    '................',
    '................',
  ],
  lab_core: [
    '......kkkkkkkkkkkk......',
    '....kkggggggggggggkk....',
    '...kggssssssssssssggk...',
    '..kgssccccccccccccssgk..',
    '..kgscwppppppppppwcsgk..',
    '.kggscwpvvvvvvvvpwcsggk.',
    '.kgsscwpvrrrrrrvpwcssgk.',
    '.kgsscwpvryyyyvrpwcssgk.',
    '.kgsscwpvrwkkwrvpwcssgk.',
    '.kgsscwpvryyyyvrpwcssgk.',
    '.kgsscwpvrrrrrrvpwcssgk.',
    '.kggscwpvvvvvvvvpwcsggk.',
    '..kgscwppppppppppwcsgk..',
    '..kgssccccccccccccssgk..',
    '...kggssssssssssssggk...',
    '....kkggggggggggggkk....',
    '.....ksskk....kkssk.....',
    '....ksssk......ksssk....',
    '...kpppk........kpppk...',
    '...kkkk..........kkkk...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  // 불살 루트 최종보스 [마력 · 초월의 천사 (아스리엘 드리무어 형태)] — 24x24: 흰 뿔 달린 우주 천사 신 + 별빛 검은 로브 + 델타 문양 + 무지개 성광!
  mana_entity: [
    '....kk...kkkkkk...kk....',
    '...kwwk.kycvvcyk.kwwk...',
    '..kwwwk..kkkkkk..kwwwk..',
    '..kwwwwkkkkkkkkkkwwwwk..',
    '...kwwwwwwwwwwwwwwwwk...',
    '....kwwkwwwwwwwwkwwk....',
    '....kwwkwwkwwkwwkwwk....',
    '...kwwwkwkwwwwkwkwwwk...',
    '...kwwwkwwkwwkwwkwwwk...',
    '....kwwwkwwwwwwkwwwk....',
    '....kkwwkkwwwwkkwwkk....',
    '..kkbbkwwwwwwwwwwkbbkk..',
    '.kbbbbbkbbcyycbbkbbbbbk.',
    'kbbpbbbbkbcwwcbkbbbbpbbk',
    'kbbvbbbbkbbccbbkbbbbvbbk',
    'kbbbbbbbbkbyybkbbbbbbbbk',
    '.kbbkbbbbbbppbbbbbbkbbk.',
    '.kbbkbbbbvvyyvvbbbbkbbk.',
    '..kk.kbbbbbwwbbbbbk.kk..',
    '.....kbbbbcyycbbbbk.....',
    '....kbbbbbbppbbbbbbk....',
    '....kbbb..kbbk..bbbk....',
    '.....kk....kk....kk.....',
    '........................',
  ],
  // 노말 루트 최종보스 [오메가 마력 괴한 (Ω-MANA · 오메가 플라위 형태)] — 24x24: 깨진 CRT TV 머리 + 광기의 눈·송곳니 미소 + 마력 주입 파이프 + 촉수 가시!
  omega_villain: [
    'kk..kkkkkkkkkkkkkkkk..kk',
    'kpkksggggggggggggggskkpk',
    'kvkkgllllllllllllllgkkvk',
    '.kskglkkkkkkkkkkkklgksk.',
    'kkskglkewkkkkkkweklgkskk',
    'krskglkrrykkkkyrrklgksrk',
    'kfskglkrrwkkkkwrrklgksfk',
    'kkskglkkkkkkkkkkkklgkskk',
    '.kskglkwwkwwwwkwwklgksk.',
    'kkskglkwkrrkkrrkwklgkskk',
    'kvskglkwwkwwwwkwwklgksvk',
    'kpskgsggggggggggggsgkspk',
    'kk.kkssddddddddddsskk.kk',
    '.kffkssddpvvvvpddsskffk.',
    'krrk.ksddpvmmvpddsk.krrk',
    'krfk.ksddvmccmvddsk.kfrk',
    'kfk..ksddpvmmvpddsk..kfk',
    '.kk.kssddpvvvvpddssk.kk.',
    '...kffkddkrrrrkddkffk...',
    '..krrk.kdrrwwrrdk.krrk..',
    '.krfk..kdrwkwrdk..kfrk..',
    '.kfk...kddkkkkddk..kfk..',
    '..k.....kk....kk....k...',
    '........................',
  ],
  // 몰살 루트 최종보스 [엄마 — 절망에 삼켜진 괴물] (뒤틀린 붉은 뿔 · 그림자 발톱 날개 · 공허한 검은 눈동자·붉은 눈물 · 깨진 붉은 심장 코어 · 부유 망령체!)
  mom_boss: [
    '.kk..................kk.',
    'krrk................krrk',
    'krfk....kkkkkkkk....kfrk',
    '.krfk.kkhhhhhhhhkk.kfrk.',
    '..kffkhhddddddddhhkffk..',
    '.kkhhkhdssssssssdhkhhkk.',
    'kbbkhhdsseeessseeshhkbbk',
    'kbgkhhdsseressreshhkgbk.',
    'kbdkhhdssccsssscshhkbdk.',
    'kbdphhdssskkkkssshhpdbk.',
    'kbfpkkhsskwrrwksshkkfbk.',
    '.kbfpkhhsssssssshhkpfbk.',
    '..kbfkkppppffppppkkfbk..',
    '.kbbk.kppffrrffppk.kbbk.',
    'kbrfk.kppfryyrfppk.kfrbk',
    'krwk..kppffrrffppk..kwrk',
    '.kk...kppddffddppk...kk.',
    '.....kpppddddddpppk.....',
    '....kppggppppppggppk....',
    '....kpg.kppddppk.gpk....',
    '...kpk..kpd..dpk..kpk...',
    '...kk...kd.kk.dk...kk...',
    '........k..kk..k........',
    '........................',
  ],
  // 폭주한 반괴 류나 (각성 괴물 형태 — 거대한 쌍크리스탈 뿔 · 어둠의 날개 · 붉은 폭주 눈동자 · 별빛 마력 폭주!)
  ryuna_monster: [
    '..kk................kk..',
    '.krrk..............krrk.',
    '.krflk....kkkk....klfrk.',
    '..krrvk.kkhhhhkk.kvrrk..',
    '...kvppkhhmmmmhhkppvk...',
    '...khhkhhmmmmmmhhkhhk...',
    '.kk.khhmssssssssmhhk.kk.',
    'kddkkhmssskssskssmhkkddk',
    'kdpdkhmsswekkewssmhdkpdk',
    'kdppkhmssfrssrfssmhkppdk',
    'kdpvkhmmssssssssmmhkvpdk',
    'kdvpkhhdkrrwwrrkdhhkpvdk',
    '.kdpkhhkpppffpppkhhkpdk.',
    '..kk.kkppvrrrrvppkk.kk..',
    '....kpppvrvvvvrvpppk....',
    '...kppppvrwwwwrvppppk...',
    '..kpppddvrvvvvrvddpppk..',
    '..kppdddppvyyvppdddppk..',
    '.kppdpppppvvvvpppppdppk.',
    '.kpd.kppvvvvvvvvppk.dpk.',
    '..k..kllk.kvvk.kllk..k..',
    '.....krrk..kk..krrk.....',
    '......kk........kk......',
    '........................',
  ],
  // 류나 (여 · 인간과 괴물의 혼혈 마도사 — 긴 웨이브 보라머리 · 작은 크리스탈 뿔 · 오드아이 · 프릴 별빛 드레스 · 별 지팡이!)
  ally_mage: [
    '....kk.............kk...',
    '...kllk..kkkkkk...kcyk..',
    '...kvvkkhhhhhhhhkkywwyk.',
    '....kpkhhmmmmmmhhkkyck..',
    '...khhmmrrrrrrmmhhk.k...',
    '..khhmmhssssssshmmhk.k..',
    '..khhmhsssksssksshmhk.k.',
    '.khhhmhsscesksvechmhk.k.',
    '.khhhmhssfsrssfsshmmk.k.',
    '.khhmmhhsssssssshhmmk.k.',
    '..khhmmkwwwwwwwwkmmhk.k.',
    '..khhmkpppyyypppkmmhk.k.',
    '..khmkpppvvvvvpppkhhk.k.',
    '...kk.kppvcccvppk.kk..k.',
    '.....kpppvcccvpppk....k.',
    '....kppppvwwwvppppk...k.',
    '....kppddpppppddppk.....',
    '...kpppddpyyypddpppk....',
    '...kpppppppppppppppk....',
    '...kllwwwwwwwwwwwllk....',
    '....kkk.kss..ssk.kkk....',
    '........kbb..bbk........',
    '.......kwwk..kwwk.......',
    '.......kkkk..kkkk.......',
  ],
  // 류나 걷기 1 (우아한 마도사 글라이드 — 치맛자락 뒤로 나부끼며 사뿐 내딛기!)
  ally_mage_walk1: [
    '....kk..............kk..',
    '...kllk..kkkkkk....kcyk.',
    '...kvvkkhhhhhhhhk.kywwyk',
    '....kpkhhmmmmmmhhk.kyck.',
    '...khhmmrrrrrrmmhhk..k..',
    '..khhmmhssssssshmmhk.k..',
    '..khhmhsssksssksshmhk.k.',
    '.khhhmhsscesksvechmhk.k.',
    '.khhhmhssfsrssfsshmmk.k.',
    '.khhmmhhsssssssshhmmk.k.',
    '..khhmmkwwwwwwwwkmmhk.k.',
    '.khhmkpppyyypppkmmhk..k.',
    '.khmkppppvvvvvpppkhhk.k.',
    '..kk.kpppvcccvpppk.kk.k.',
    '....kppppvcccvppppk...k.',
    '...kpppppvwwwvppppk.....',
    '..kpppddppppppddpppk....',
    '..kppddpppyyypppddppk...',
    '.kppppppppppppppppppk...',
    '..kllwwwwwwwwwwwwllk....',
    '...kkk.kss....ssk.kk....',
    '......kbbk....kbbk......',
    '.....kwwk......kwwk.....',
    '.....kkkk......kkkk.....',
  ],
  // 류나 걷기 2 (부드러운 부유 스텝 — 발끝 모으며 살짝 떠오름!)
  ally_mage_walk2: [
    '.....kk............kk...',
    '....kllk.kkkkkk...kcyk..',
    '....kvvkkhhhhhhhhkywwyk.',
    '.....kpkhhmmmmmmhhkyck..',
    '....khhmmrrrrrrmmhhk.k..',
    '...khhmmhssssssshmmhkk..',
    '...khhmhsssksssksshmhk..',
    '..khhhmhsscesksvechmhk..',
    '..khhhmhssfsrssfsshmmk..',
    '..khhmmhhsssssssshhmmk..',
    '...khhmmkwwwwwwwwkmmhk..',
    '...khhmkpppyyypppkmmhk..',
    '...khmkpppvvvvvpppkhhk..',
    '....kk.kppvcccvppk.kk...',
    '......kpppvcccvpppk.....',
    '.....kppppvwwwvppppk....',
    '....kpppddpppppddpppk...',
    '....kppddppyyyppddppk...',
    '....kpppppppppppppppk...',
    '....kllwwwwwwwwwwwllk...',
    '.....kkk..kss.ssk.kk....',
    '..........kbbkbbk.......',
    '.........kwwkkwwk.......',
    '.........kkkkkkkk.......',
  ],
  // 류나 점프 (우아한 마법 부유 점프 — 지팡이 번쩍 + 치마 활짝 + 발끝 모은 공중 자세!)
  ally_mage_jump: [
    '...................kk...',
    '....kk...kkkkkk...kcyk..',
    '...kllkkhhhhhhhhkkywwyk.',
    '...kvvkhhmmmmmmhhkkyck..',
    '...khhmmrrrrrrmmhhk.k...',
    '..khhmmhssssssshmmhkk...',
    '..khhmhsssksssksshmhk...',
    '.khhhmhsscesksvechmhk...',
    '.khhhmhssfsrssfsshmmk...',
    '.khhmmhhsssssssshhmmk...',
    '.khhmmkkwwwwwwwwkkmmhk..',
    'khhmkpppppyyyypppppkhhk.',
    'khmkppppvvvvvvvvppppkhk.',
    '.kk.kpppvccccccvpppk.kk.',
    '...kppppvwwwwwwvppppk...',
    '..kpppddppppppppddpppk..',
    '.kpppddpppyyyypppddpppk.',
    '.kllwwwwwwwwwwwwwwwwllk.',
    '..kkkk..kss..ssk..kkkk..',
    '........kbb..bbk........',
    '.......kwwk..kwwk.......',
    '.......kkkk..kkkk.......',
    '........................',
    '........................',
  ],
  // 카이 (거울 세계에서 태어난 활잡이 — 주인공과 닮은 스파이크 머리+거울 광택 · 프리즘 반다나 · 떠도는 거울 조각 · 수정 활!)
  ally_archer: [
    '......kkkkkkkk..........',
    '....kkhhqqqhhhkk....kk..',
    '...khhhmhhhhhmhhk..kcwk.',
    '...kggggllccggggk.kccwck',
    '..kggggggggggggggkcw.wck',
    '..khhmssssssssmhhkcw.wck',
    '..khhmssekssekmhhkcw.wck',
    '..khhmsscksclkmhhkcyywwk',
    '..khhmssssssssmhhkcw.wck',
    '...khhkssssssskhhkcw.wck',
    '....kkggggggggggkkcw.wck',
    '...kgggwggggggwggkccwck.',
    '..kgggwwggccggwwggkkck..',
    '..kddggwggccggwggddkk...',
    '...kddggggggggggddk.....',
    '....kbbbbcyycbbbbk......',
    '....kbbbbbbbbbbbbk......',
    '....kbbbkkkkkkbbbk......',
    '....kbbk......kbbk......',
    '....kddk......kddk......',
    '....kddk......kddk......',
    '...kqqqk......kqqqk.....',
    '...kwwwk......kwwwk.....',
    '...kkkkk......kkkkk.....',
  ],
  // 카이 걷기 1 (날렵한 궁수 전경 대시 — 보폭을 넓게 뻗으며 활을 전방으로!)
  ally_archer_walk1: [
    '.......kkkkkkkk.........',
    '.....kkhhqqqhhhkk...kk..',
    '....khhhmhhhhhmhhk.kcwk.',
    '....kggggllccggggkkccwck',
    '...kggggggggggggggcw.wck',
    '...khhmssssssssmhhcw.wck',
    '...khhmssekssekmhhcw.wck',
    '...khhmsscksclkmhhcyywwk',
    '...khhmssssssssmhhcw.wck',
    '....khhkssssssskhhcw.wck',
    '.....kkggggggggggkcw.wck',
    '...kggggwggggggwggccwck.',
    '..kggggwwggccggwwggkck..',
    '..kddggwgggcccgwggddk...',
    '...kddggggggggggddk.....',
    '....kbbbbcyycbbbbk......',
    '...kbbbbbbbbbbbbbbk.....',
    '..kbbbk....kkkkbbbk.....',
    '.kbbbk........kbbbk.....',
    '.kddk..........kddk.....',
    'kqqqk..........kqqqk....',
    'kwwwk...........kwwwk...',
    'kkkkk...........kkkkk...',
    '........................',
  ],
  // 카이 걷기 2 (민첩한 교차 스텝 — 몸을 낮추고 추진!)
  ally_archer_walk2: [
    '........................',
    '......kkkkkkkk..........',
    '....kkhhqqqhhhkk....kk..',
    '...khhhmhhhhhmhhk..kcwk.',
    '...kggggllccggggk.kccwck',
    '..kggggggggggggggkcw.wck',
    '..khhmssssssssmhhkcw.wck',
    '..khhmssekssekmhhkcw.wck',
    '..khhmsscksclkmhhkcyywwk',
    '..khhmssssssssmhhkcw.wck',
    '...khhkssssssskhhkcw.wck',
    '....kkggggggggggkkccwck.',
    '...kgggwggggggwggkkck...',
    '..kgggwwggccggwwggkk....',
    '...kddggggggggggddk.....',
    '....kbbbbcyycbbbbk......',
    '.....kbbbbbbbbbbk.......',
    '.....kbbbkkkkbbbk.......',
    '......kbbk..kbbk........',
    '.....kddk....kddk.......',
    '....kqqqk....kqqqk......',
    '....kwwwk....kwwwk......',
    '....kkkkk....kkkkk......',
    '........................',
  ],
  // 카이 점프 (아크로바틱 공중 활시위 도약 — 무릎 접고 공중에서 수정 활 조준!)
  ally_archer_jump: [
    '......kkkkkkkk......kk..',
    '....kkhhqqqhhhkk...kcwk.',
    '...khhhmhhhhhmhhk.kccwck',
    '...kggggllccggggkkcw.wck',
    '..kggggggggggggggkcw.wck',
    '..khhmssssssssmhhkcyywwk',
    '..khhmssekssekmhhkcw.wck',
    '..khhmsscksclkmhhkcw.wck',
    '..khhmssssssssmhhkccwck.',
    '...khhkssssssskhhkkck...',
    '..kkggggggggggggkk......',
    '.kggggwwggccggwwggk.....',
    '.kddggwwggccggwwddk.....',
    '..kddggggggggggddk......',
    '...kbbbbbcyycbbbbk......',
    '..kbbbbk....kbbbbk......',
    '.kbbbk........kbbbk.....',
    '.kddk.........kqqqk.....',
    'kqqqk.........kwwwk.....',
    'kwwwk.........kkkkk.....',
    'kkkkk...................',
    '........................',
    '........................',
    '........................',
  ],
  shopkeeper: [
    '....kkkkkkkk....',
    '...kppppppppk...',
    '...kpvvvvvvpk...',
    '..kkyyyyyyyykk..',
    '.kppppppppppppk.',
    '..kssssssssssk..',
    '..kssesskycyyk..',
    '..ksssssskyyyk..',
    '..ksswkkkkwssk..',
    '...krrrrrrrrk...',
    '..krrryyyyrrrk..',
    '..kbbbywwybbbk..',
    '..kbbbywwybbbk..',
    '..kbbbyyyybbbk..',
    '...kbbbbbbbbk...',
    '...kkkkkkkkkk...',
  ],
  npc_cat: [
    '................',
    '..kk........kk..',
    '.kook......kook.',
    '.kopokkkkkkopok.',
    '.kooooooooooook.',
    '.kooeoooooooeok.',
    '.koooooppoooook.',
    '..koyyyyyyyyok..',
    '..koooowwoooook.',
    '..kbbboooobbbk..',
    '..koooooooooook.',
    '...koooooooookk.',
    '...kook..kookok.',
    '...kwwk..kwwkk..',
    '...kkkk..kkkk...',
    '................',
  ],
  npc_neighbor: [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..khhsssssshhk..',
    '..khseskksehk...',
    '..kssssssssssk..',
    '...ksswkkwssk...',
    '..kggggggggggk..',
    '.kggglwwwwlgggk.',
    '.kggglwwwwlgggk.',
    '..kgggyyyygggk..',
    '...kbbbbbbbbk...',
    '...kbbbkkbbbk...',
    '...kbbk..kbbk...',
    '..kwwk....kwwk..',
    '..kkkk....kkkk..',
    '................',
  ],
  npc_kid: [
    '................',
    '....kkkkkkkk....',
    '...krrrrrrrrk...',
    '..krrrrwwrrrrk..',
    '...khhsssshhk...',
    '...khsesksehk...',
    '...kssssssssk...',
    '...kcccccccck...',
    '..kcccllllccck..',
    '..kcccyyyyccck..',
    '...kcccccccck...',
    '...kcck..kcck...',
    '...kwwk..kwwk...',
    '...kkkk..kkkk...',
    '................',
    '................',
  ],
  npc_hiker: [
    '....kkkkkkkk....',
    '..kkggggggggkk..',
    '.kgggggyygggggk.',
    '..khhsssssshhk..',
    '..khseskksehk...',
    '..kssssssssssk..',
    '..krrrrrrrrrrk..',
    '.krrrooyyoorrrk.',
    '.krrrooooooorrk.',
    '..kbbbbbbbbbbk..',
    '...kbbbkkbbbk...',
    '...kbbk..kbbk...',
    '...khhk..khhk...',
    '..kkkk....kkkk..',
    '................',
    '................',
  ],
  npc_spirit: [
    '.....kkkkkk.....',
    '...kkllllllkk...',
    '..kllcccccccllk.',
    '.kllccwwwwccclk.',
    '.klccwewwwewcclk',
    '.klccwwwwwwwcclk',
    '.klccwpppppwcclk',
    '..klccvvvvccclk.',
    '..kllcccccccllk.',
    '...kllcccccllk..',
    '...kllkllkllk...',
    '....kk.kk.kk....',
    '.....k....k.....',
    '................',
    '................',
    '................',
  ],
  npc_robot: [
    '.......kk.......',
    '......kyyk......',
    '...kkkkkkkkkk...',
    '..kggggggggggk..',
    '..kgddddddddgk..',
    '..kgdccddccdgk..',
    '..kgdwwddwwdgk..',
    '..kgddddddddgk..',
    '...kggggggggk...',
    '..kggccccccggk..',
    '.kddgccyyccgddk.',
    '.kddgccccccgddk.',
    '..kkggggggggkk..',
    '....kdd..ddk....',
    '...kkkk..kkkk...',
    '................',
  ],
  chest_closed: [
    '..kkkkkkkkkkkk..',
    '.kooooooooooook.',
    '.koyyyyyyyyyyok.',
    '.kbbbbbbbbbbbbk.',
    '.kbbbbbyybbbbbk.',
    '.kbbbbbyybbbbbk.',
    '.kbbbbbbbbbbbbk.',
    '.kddddddddddddk.',
    '..kkkkkkkkkkkk..',
  ],
  chest_open: [
    '..kkkkkkkkkkkk..',
    '.koyyyyyyyyyyok.',
    '.kddddddddddddk.',
    '.kddyyyyyyyyddk.',
    '.kbbbbbyybbbbbk.',
    '.kbbbbbbbbbbbbk.',
    '.kddddddddddddk.',
    '..kkkkkkkkkkkk..',
    '................',
  ],
  save_star: [
    '....kk....',
    '...kyyk...',
    '..kywwyk..',
    'kkkywwykkk',
    'kyywwwwyyk',
    '.kywwwwyk.',
    '..kywwyk..',
    '.kyykkyyk.',
    '.kkk..kkk.',
  ],
  relic_orb: [
    '...kkkk...',
    '..kppppk..',
    '.kpwwwwpk.',
    'kpwwccwwpk',
    'kpwccccwpk',
    'kpwwccwwpk',
    '.kpwwwwpk.',
    '..kppppk..',
    '...kkkk...',
  ],
  doldoli: [
    '....kkkkkk..',
    '...kwwwwwwk.',
    '...kwwwwwwk.',
    '...kwwwwwwk.',
    '....kkkkkk..',
    '......kk....',
    '.....kcck...',
    '....kcck....',
    '...kcck.....',
    '..kcck......',
    '..kkk.......',
  ],
  tv_camera: [
    '....kkkk..kk....',
    '...kddddkkrrk...',
    '..kddddddddddk..',
    '.kddkkcccckkddk.',
    '.kdkccwwwwcckdk.',
    '.kdkcwwccwwckdk.',
    '.kdkccwwwwcckdk.',
    '.kddkkcccckkddk.',
    '..kddddyyddddk..',
    '...kkkkkkkkkk...',
    '.....kk..kk.....',
    '....ksskkssk....',
    '...kss.kk.ssk...',
    '..kggk.kk.kggk..',
    '..kkk..kk..kkk..',
    '................',
  ],
  tv_mic: [
    '.....kkkkkk.....',
    '....kssssssk....',
    '...ksscwwcssk...',
    '...ksscyycssk...',
    '...ksspppppsk...',
    '....kssssssk....',
    '.....kddddk.....',
    '...k.kddddk.k...',
    '..kck.kssk.kck..',
    '..kck.kssk.kck..',
    '...k..kssk..k...',
    '......kssk......',
    '.....kddddk.....',
    '...kkddddddkk...',
    '..kddddddddddk..',
    '..kkkkkkkkkkkk..',
  ],
  tv_spotlight: [
    '......kkkk......',
    '.....kddddk.....',
    '..kkkddddddkkk..',
    '.kddkwwwwwwkddk.',
    '.kdkwwyyyywwkdk.',
    '.kdkwywwwwywkdk.',
    '.kdkwwyyyywwkdk.',
    '.kddkwwwwwwkddk.',
    '..kkkddddddkkk..',
    '....kcc..cck....',
    '...kcc....cck...',
    '..kcc..pp..cck..',
    '..kk..pppp..kk..',
    '......kppk......',
    '.......kk.......',
    '................',
  ],
  fridge_yeti: [
    '..kkkkkkkkkkkk..',
    '.kwwwwwwwwwwwwk.',
    '.kwccccccccccwk.',
    '.kwckkwwwwkkcwk.',
    '.kwckrwwwwrkcwk.',
    '.kwcwwwwwwwwcwk.',
    '.kwwccccccccwwk.',
    '.kkkkkkkkkkkkkk.',
    '.kwwwwwwwwwwwwk.',
    '.kwccbbbbbbccwk.',
    '.kwcbwwwwwwbcwk.',
    '.kwccbbbbbbccwk.',
    '.kwwwwwwwwwwwwk.',
    '..kkbbkkkkbbkk..',
    '..kbbk....kbbk..',
    '..kkkk....kkkk..',
  ],
  arcade_ghost: [
    '....kkkkkkkk....',
    '...kppppppppk...',
    '..kppmmmmmmppk..',
    '.kppmmppppmmppk.',
    '.kpmkwwkkwwkmpk.',
    '.kpmkwckkwckmpk.',
    '.kpmkwwkkwwkmpk.',
    '.kppmmppppmmppk.',
    '.kppmmmmmmmmppk.',
    '.kppppyyyyppppk.',
    '.kppmmmmmmmmppk.',
    '.kppmmppppmmppk.',
    '.kpp.kppppk.ppk.',
    '.kpk..kppk..kpk.',
    '..k....kk....k..',
    '................',
  ],
  tv_host: [
    '....kk............kk....',
    '.....kyk........kyk.....',
    '......kck......kck......',
    '.......kck....kck.......',
    '....kkkkkkkkkkkkkkkk....',
    '...kggggggggggggggggk...',
    '...kgkkkkkkkkkkkkkkgk...',
    '...kgkcccccccccccckgk...',
    '...kgkcwkkcccckkwckgk...',
    '...kgkcwkyccccykwckgk...',
    '...kgkcccccccccccckgk...',
    '...kgkccwwwwwwwwcckgk...',
    '...kgkcccwyyyywccckgk...',
    '...kgkkkkkkkkkkkkkkgk...',
    '...kggggggggggggggggk...',
    '....kkkkkkkyykkkkkkk....',
    '...krrrrrkkyykkrrrrrk...',
    '..krrrrrrkwwwwkrrrrrrk..',
    '..krrddrrkwyywkrrddrrk..',
    '..krrddrrkwwwwkrrddrrk..',
    '...krrrrrkkyykkrrrrrk...',
    '....kbbbbk....kbbbbk....',
    '...kbbbbk......kbbbbk...',
    '...kkkkk........kkkkk...',
  ],
};

const HD_SUB = 3; // 3x HD-2D supersampled shaded pixel art for EVERY character, boss, enemy, NPC & item!

function parseHexRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  let h = hex.trim();
  if (!h.startsWith('#')) return null;
  h = h.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length !== 6) return null;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex, delta) {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(rgb[0] + delta)}, ${clamp(rgb[1] + delta)}, ${clamp(rgb[2] + delta)})`;
}

function getSpriteCanvas(name, paletteKey, flipX = false, tintWhite = false) {
  const cacheKey = `hd3|${name}|${paletteKey}|${flipX ? 1 : 0}|${tintWhite ? 1 : 0}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);
  const grid = SPRITES[name];
  const palette = PALETTES[paletteKey];
  if (!grid || !palette || typeof document === 'undefined') return null;

  const h = grid.length;
  const w = grid[0].length;
  const off = document.createElement('canvas');
  off.width = w * HD_SUB;
  off.height = h * HD_SUB;
  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;

  const getCharAt = (c, r) => {
    if (r < 0 || r >= h || c < 0 || c >= w) return '.';
    const rawCol = flipX ? w - 1 - c : c;
    const ch = grid[r]?.[rawCol];
    return !ch || ch === '.' || ch === ' ' ? '.' : ch;
  };

  // Pass 1: Sculpted 3x HD-2D beveled pixel rendering with top-left rim highlights,
  // bottom-right ambient occlusion, vertical volume gradient & contact shading!
  for (let row = 0; row < h; row++) {
    const vNorm = h > 1 ? row / (h - 1) : 0.5;
    for (let col = 0; col < w; col++) {
      const ch = getCharAt(col, row);
      if (ch === '.') continue;
      const baseColor = tintWhite ? '#ffffff' : palette[ch];
      if (!baseColor) continue;

      const x0 = col * HD_SUB;
      const y0 = row * HD_SUB;

      if (tintWhite) {
        octx.fillStyle = '#ffffff';
        octx.fillRect(x0, y0, HD_SUB, HD_SUB);
        continue;
      }

      const rgb = parseHexRgb(baseColor);
      const lum = rgb ? (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) : 128;
      const isOutline = lum < 36;

      // Subtle vertical body illumination (+10 at crown -> -14 at feet)
      const gradShift = isOutline ? 0 : Math.round((0.42 - vNorm) * 24);
      octx.fillStyle = shadeHex(baseColor, gradShift);
      octx.fillRect(x0, y0, HD_SUB, HD_SUB);

      const up = getCharAt(col, row - 1);
      const dn = getCharAt(col, row + 1);
      const lt = getCharAt(col - 1, row);
      const rt = getCharAt(col + 1, row);

      if (!isOutline) {
        // Crisp sunlit top & left edge bevel highlights
        if (up === '.' || up !== ch) {
          octx.fillStyle = shadeHex(baseColor, up === '.' ? 36 : 16);
          octx.fillRect(x0, y0, HD_SUB, 1);
        }
        if (lt === '.' || lt !== ch) {
          octx.fillStyle = shadeHex(baseColor, lt === '.' ? 26 : 12);
          octx.fillRect(x0, y0, 1, HD_SUB);
        }
        // Rich bottom & right volumetric core shading
        if (dn === '.' || dn !== ch) {
          octx.fillStyle = shadeHex(baseColor, dn === '.' ? -34 : -18);
          octx.fillRect(x0, y0 + HD_SUB - 1, HD_SUB, 1);
        }
        if (rt === '.' || rt !== ch) {
          octx.fillStyle = shadeHex(baseColor, rt === '.' ? -26 : -14);
          octx.fillRect(x0 + HD_SUB - 1, y0, 1, HD_SUB);
        }
        // Specular gleam dot on bright eyes, jewels, gold & energy highlights
        if (lum >= 195 && (up === '.' || lt === '.' || up !== ch)) {
          octx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          octx.fillRect(x0, y0, 1, 1);
        }
      } else {
        // Enrich dark ink outlines with deep indigo-violet specular rim on top-facing pixels
        if (up === '.') {
          octx.fillStyle = 'rgba(148, 163, 184, 0.34)';
          octx.fillRect(x0, y0, HD_SUB, 1);
        }
        if (dn === '.') {
          octx.fillStyle = '#03050c';
          octx.fillRect(x0, y0 + HD_SUB - 1, HD_SUB, 1);
        }
      }

      // Crisp 1-subpixel silhouette micro-outline on exposed non-dark edges
      if (!isOutline) {
        octx.fillStyle = 'rgba(6, 9, 20, 0.65)';
        if (up === '.') octx.fillRect(x0, y0, HD_SUB, 1);
        if (dn === '.') octx.fillRect(x0, y0 + HD_SUB - 1, HD_SUB, 1);
        if (lt === '.') octx.fillRect(x0, y0, 1, HD_SUB);
        if (rt === '.') octx.fillRect(x0 + HD_SUB - 1, y0, 1, HD_SUB);
        // Re-apply top-left warm rim highlight just inside the micro-outline!
        if (up === '.') {
          octx.fillStyle = 'rgba(255, 255, 255, 0.38)';
          octx.fillRect(x0 + (lt === '.' ? 1 : 0), y0 + 1, Math.max(1, HD_SUB - (lt === '.' ? 1 : 0) - (rt === '.' ? 1 : 0)), 1);
        }
      }
    }
  }

  spriteCache.set(cacheKey, off);
  return off;
}

/**
 * 부드러운 스쿼시/스트레치 · 회전 · 발광 · 피격 플래시를 지원하는 HD-2D 고퀄 도트 렌더러
 */
export function drawPixelSprite(ctx, name, paletteKey, x, y, scale = 3, flipX = false, opts = null) {
  const img = getSpriteCanvas(name, paletteKey, flipX, Boolean(opts?.tintWhite));
  if (!img) return;
  const drawW = (img.width / HD_SUB) * scale;
  const drawH = (img.height / HD_SUB) * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opts && (opts.scaleX !== undefined || opts.scaleY !== undefined || opts.rotation)) {
    const sx = opts.scaleX ?? 1;
    const sy = opts.scaleY ?? 1;
    // Anchor at bottom-center for crisp natural squash & stretch!
    const ax = x + drawW / 2;
    const ay = y + drawH;
    ctx.translate(Math.round(ax), Math.round(ay));
    if (opts.rotation) ctx.rotate(opts.rotation);
    ctx.scale(sx, sy);
    ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH), Math.round(drawW), Math.round(drawH));
  } else {
    ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(drawW), Math.round(drawH));
  }
  ctx.restore();
}

/**
 * 전투 중 보스/몬스터 주변 고퀄 오라·부속 애니메이션 FX
 */
export function drawEnemyBattleFx(ctx, spriteName, cx, cy, size, time, isPhase2 = false) {
  ctx.save();
  if (spriteName === 'clockknight') {
    // Rotating golden pixel gears behind Clocktower Knight!
    ctx.translate(cx, cy);
    ctx.rotate(time * (isPhase2 ? 2.4 : 1.1));
    ctx.strokeStyle = isPhase2 ? '#e879f9' : '#facc15';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (spriteName === 'pylon') {
    // Crackling lightning arcs around Pylon Giant!
    ctx.strokeStyle = isPhase2 ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = time * 4 + (i * Math.PI) / 2;
      const r1 = size * 0.45;
      const r2 = size * 0.72;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(
        cx + Math.cos(a + 0.15) * ((r1 + r2) / 2),
        cy + Math.sin(a + 0.15) * ((r1 + r2) / 2)
      );
      ctx.lineTo(cx + Math.cos(a - 0.1) * r2, cy + Math.sin(a - 0.1) * r2);
      ctx.stroke();
    }
  } else if (spriteName === 'washer') {
    // Swirling soap bubbles & spin rings!
    ctx.strokeStyle = isPhase2 ? 'rgba(232,121,249,0.55)' : 'rgba(56,189,248,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, size * 0.56 + Math.sin(time * 8) * 4, time * 5, time * 5 + Math.PI * 1.4);
    ctx.stroke();
  } else if (spriteName === 'villain') {
    // Orbiting purple magic runes!
    for (let i = 0; i < 6; i++) {
      const a = time * 2.1 + (i * Math.PI * 2) / 6;
      const rx = cx + Math.cos(a) * (size * 0.78);
      const ry = cy + Math.sin(a) * (size * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#e879f9' : '#f43f5e';
      ctx.fillRect(Math.round(rx - 5), Math.round(ry - 5), 10, 10);
    }
  } else if (spriteName === 'omega_villain') {
    // ===== OMEGA FLOWEY-INSPIRED GROTESQUE BIOMECHANICAL HORROR RIG =====
    const soulColors = ['#38bdf8', '#fb923c', '#3b82f6', '#c084fc', '#4ade80', '#fde047'];
    // 1. Six writhing spiked thorny biomechanical vine-arms stretching left & right!
    for (let side = -1; side <= 1; side += 2) {
      for (let arm = 0; arm < 3; arm++) {
        const yOff = (arm - 1) * (size * 0.24);
        const reach = size * (0.95 + arm * 0.16);
        const wave1 = Math.sin(time * (3.2 + arm * 0.7) + arm * 1.4 + side) * 24;
        const wave2 = Math.cos(time * (4.1 + arm * 0.6) + arm * 2.1) * 30;
        const sx = cx + side * (size * 0.34);
        const sy = cy + yOff;
        const cpx = cx + side * (reach * 0.56);
        const cpy = sy + wave1;
        const ex = cx + side * reach;
        const ey = sy + wave2;
        ctx.strokeStyle = '#1e0826';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();
        ctx.strokeStyle = arm === 1 ? '#e11d48' : '#7e22ce';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();
        // Jagged biomechanical pincer claw at tip!
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(ex, ey, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        // Pulsing trapped-soul mana canister mounted on each pipe!
        const canisterColor = soulColors[(side < 0 ? 0 : 3) + arm];
        const canX = cx + side * (reach * 0.42);
        const canY = sy + wave1 * 0.45;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(Math.round(canX - 8), Math.round(canY - 12), 16, 24);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(canX - 8), Math.round(canY - 12), 16, 24);
        ctx.fillStyle = canisterColor;
        ctx.globalAlpha = 0.7 + Math.sin(time * 9 + arm) * 0.25;
        ctx.fillRect(Math.round(canX - 5), Math.round(canY - 8), 10, 16);
        ctx.globalAlpha = 1;
      }
    }
    // 2. Eerie CRT glitch static bars flickering behind Omega Villain!
    for (let s = 0; s < 5; s++) {
      const sy = cy - size * 0.55 + ((time * 95 + s * 37) % (size * 1.1));
      ctx.fillStyle = s % 2 === 0 ? 'rgba(34, 197, 94, 0.22)' : 'rgba(225, 29, 72, 0.24)';
      ctx.fillRect(Math.round(cx - size * 0.72), Math.round(sy), Math.round(size * 1.44), 3);
    }
  } else if (spriteName === 'mana_entity') {
    // ===== ASRIEL DREEMURR-INSPIRED MASSIVE RAINBOW ANGEL WINGS & COSMIC HALO =====
    const wingCount = isPhase2 ? 7 : 5;
    const wingSpread = isPhase2 ? 1.55 : 1.18;
    // 1. Glowing celestial rainbow halo rings behind head
    for (let r = 0; r < 2; r++) {
      const hue = (time * 120 + r * 140) % 360;
      ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.7)`;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.14, size * (0.58 + r * 0.16) + Math.sin(time * 4 + r) * 4, time * (r === 0 ? 1.6 : -1.2), time * (r === 0 ? 1.6 : -1.2) + Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // 2. Sweeping iridescent rainbow angel wings on BOTH sides!
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < wingCount; i++) {
        const ratio = i / Math.max(1, wingCount - 1);
        const flap = Math.sin(time * 3.8 - ratio * 0.8) * 0.16;
        const baseAng = -0.68 + ratio * 1.25 + flap;
        const len = size * wingSpread * (1.05 - Math.abs(ratio - 0.35) * 0.42);
        const hue = (time * 150 + i * 48 + (side > 0 ? 30 : 0)) % 360;
        const tipX = cx + side * Math.cos(baseAng) * len;
        const tipY = cy - size * 0.08 + Math.sin(baseAng) * len * 0.72;
        const midX = cx + side * Math.cos(baseAng - 0.22) * (len * 0.58);
        const midY = cy - size * 0.08 + Math.sin(baseAng - 0.22) * (len * 0.45);
        ctx.fillStyle = `hsla(${hue}, 95%, 64%, 0.42)`;
        ctx.strokeStyle = `hsla(${(hue + 40) % 360}, 100%, 78%, 0.9)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + side * (size * 0.22), cy - size * 0.05 + (i - 2) * 5);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.quadraticCurveTo(cx + side * (len * 0.45), tipY + 18, cx + side * (size * 0.2), cy + size * 0.12 + i * 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/**
 * 4챕터 전용 다층 패럴랙스 도트 배경 (집 / 공원 / 산 / 괴한의 아지트)
 */
export function drawRoomBackdrop(ctx, w, h, theme, cameraX, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const isPark = theme.startsWith('park');
  const isMountain = theme.startsWith('mountain');
  const isHideout = theme.startsWith('hideout');

  const palettes = {
    bedroom: { top: '#1e1b4b', bot: '#312e81', stripe: '#3730a3', accent: '#6366f1' },
    kitchen: { top: '#172554', bot: '#0f3a4a', stripe: '#164e63', accent: '#38bdf8' },
    laundry: { top: '#150826', bot: '#2e1065', stripe: '#3b0764', accent: '#c084fc' },
    park_gate: { top: '#0c1938', bot: '#164e63', stripe: '#0e7490', accent: '#34d399' },
    park_clock: { top: '#17153b', bot: '#2e236c', stripe: '#433d8b', accent: '#facc15' },
    mountain_trail: { top: '#0f172a', bot: '#1e3a5f', stripe: '#334155', accent: '#38bdf8' },
    mountain_cave: { top: '#090d16', bot: '#1e1b4b', stripe: '#312e81', accent: '#22d3ee' },
    mountain_peak: { top: '#170f2e', bot: '#312e81', stripe: '#4338ca', accent: '#fde047' },
    hideout_hall: { top: '#090514', bot: '#270a3d', stripe: '#3b0764', accent: '#e879f9' },
    hideout_throne: { top: '#120312', bot: '#3b0724', stripe: '#581c87', accent: '#f43f5e' },
  };
  const pal = palettes[theme] || palettes.bedroom;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (isPark) {
    // Twinkling pixel stars
    for (let i = 0; i < 36; i++) {
      const sx = (i * 113) % w;
      const sy = 20 + ((i * 47) % 180);
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : '#e0f2fe';
      ctx.globalAlpha = 0.4 + Math.sin(time * 3 + i) * 0.35;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;
    // Moon
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w - 150, 44, 44, 44);
    ctx.fillStyle = pal.top;
    ctx.fillRect(w - 134, 52, 24, 24);
    // Parallax pixel trees & streetlamps
    const gap = 180;
    const off = Math.floor((-cameraX * 0.35) % gap);
    for (let x = off - gap; x < w + gap; x += gap) {
      // Tree trunk & pixel canopy
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 60, h - 190, 22, 130);
      ctx.fillStyle = '#065f46';
      ctx.fillRect(x + 28, h - 255, 86, 74);
      ctx.fillStyle = '#047857';
      ctx.fillRect(x + 42, h - 280, 58, 32);
      // Warm park lamp
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 145, h - 210, 6, 140);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 139, h - 220, 18, 12);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.beginPath();
      ctx.arc(x + 148, h - 214, 34 + Math.sin(time * 4 + x) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isMountain) {
    // Distant layered pixel mountain silhouettes
    const mGap = 320;
    const mOff = Math.floor((-cameraX * 0.2) % mGap);
    for (let x = mOff - mGap; x < w + mGap; x += mGap) {
      ctx.fillStyle = theme === 'mountain_cave' ? '#1e1b4b' : '#1e293b';
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 160, 120);
      ctx.lineTo(x + 320, h);
      ctx.closePath();
      ctx.fill();
      if (theme !== 'mountain_cave') {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(x + 160, 120);
        ctx.lineTo(x + 124, 190);
        ctx.lineTo(x + 196, 190);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Glowing crystals in cave OR drifting mist clouds
    for (let i = 0; i < 16; i++) {
      const cx = (((i * 129 - cameraX * 0.45) % (w + 60)) + (w + 60)) % (w + 60) - 30;
      const cy = theme === 'mountain_cave' ? 60 + (i % 4) * 90 : 80 + (i % 3) * 55;
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = 0.25 + Math.sin(time * 2.5 + i) * 0.15;
      ctx.fillRect(Math.round(cx), Math.round(cy), theme === 'mountain_cave' ? 12 : 64, theme === 'mountain_cave' ? 24 : 14);
    }
    ctx.globalAlpha = 1;
  } else if (isHideout) {
    // Ominous villain fortress gothic columns & crimson stained glass
    const cGap = 210;
    const cOff = Math.floor((-cameraX * 0.35) % cGap);
    for (let x = cOff - cGap; x < w + cGap; x += cGap) {
      ctx.fillStyle = '#1b0729';
      ctx.fillRect(x, 0, 34, h);
      ctx.fillStyle = '#581c87';
      ctx.fillRect(x + 6, 0, 6, h);
      // Stained glass purple/crimson arch
      ctx.fillStyle = '#090514';
      ctx.fillRect(x + 84, 58, 70, 130);
      ctx.fillStyle = theme === 'hideout_throne' ? '#881337' : '#4c1d95';
      ctx.fillRect(x + 90, 64, 58, 118);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = 0.28 + Math.sin(time * 3 + x) * 0.12;
      ctx.fillRect(x + 104, 82, 30, 60);
      ctx.globalAlpha = 1;
    }
  } else {
    // Ch.1 Home wallpaper + pixel windows
    const stripeW = 48;
    const offset = Math.floor((-cameraX * 0.25) % stripeW);
    ctx.fillStyle = pal.stripe;
    for (let x = offset - stripeW; x < w + stripeW; x += stripeW) {
      ctx.fillRect(x, 0, 14, h);
    }
    const winGap = 260;
    const winOffset = Math.floor((-cameraX * 0.4) % winGap);
    for (let x = winOffset - winGap; x < w + winGap; x += winGap) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 44, 78, 74, 88);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(x + 50, 84, 62, 76);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x + 56, 92, 20, 28);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 79, 78, 4, 88);
      ctx.fillRect(x + 44, 120, 74, 4);
    }
  }

  // Floating purple magic motes across all chapters
  for (let i = 0; i < 18; i++) {
    const mx = (((i * 107 + time * 18 - cameraX * 0.5) % (w + 40)) + (w + 40)) % (w + 40) - 20;
    const my = ((i * 59 + Math.sin(time * 2 + i) * 18) % (h - 90)) + 26;
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = 0.4 + Math.sin(time * 3.5 + i) * 0.25;
    ctx.fillRect(Math.round(mx), Math.round(my), 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawPixelTile(ctx, x, y, w, h, kind = 'floor', theme = 'bedroom', time = 0) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  if (kind === 'floor') {
    const isPark = theme.startsWith('park');
    const isMountain = theme.startsWith('mountain');
    const isHideout = theme.startsWith('hideout');
    const isKitchen = theme === 'kitchen';
    ctx.fillStyle = isPark
      ? '#4d3b27'
      : isMountain
      ? '#475569'
      : isHideout
      ? '#2e1065'
      : isKitchen
      ? '#cbd5e1'
      : '#78350f';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = isPark
      ? '#22c55e'
      : isMountain
      ? '#94a3b8'
      : isHideout
      ? '#9333ea'
      : isKitchen
      ? '#f8fafc'
      : '#b45309';
    ctx.fillRect(rx, ry, rw, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let px = rx; px < rx + rw; px += 36) {
      ctx.fillRect(px, ry + 8, 2, rh - 8);
    }
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'wall') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(rx, ry, 4, rh);
    ctx.fillRect(rx + rw - 4, ry, 4, rh);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'platform') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(rx, ry, rw, 5);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'moving') {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rx + 2, ry + 2, rw - 4, 5);
    ctx.fillStyle = '#e0f2fe';
    const dotX = rx + 8 + (Math.floor(time * 26) % Math.max(8, rw - 20));
    ctx.fillRect(dotX, ry + 9, 8, 4);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'bounce') {
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(rx, ry + 4, rw, rh - 4);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(rx + 4, ry, rw - 8, 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(rx + Math.floor(rw / 2) - 8, ry + 3, 16, 3);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'gate') {
    ctx.fillStyle = '#581c87';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#e879f9';
    for (let py = ry + 6; py < ry + rh - 4; py += 12) {
      ctx.fillRect(rx + 4, py, rw - 8, 4);
    }
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'spike') {
    const count = Math.max(1, Math.floor(rw / 16));
    const sw = rw / count;
    for (let i = 0; i < count; i++) {
      const sx = rx + i * sw;
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#a855f7';
      ctx.beginPath();
      ctx.moveTo(sx, ry + rh);
      ctx.lineTo(sx + sw / 2, ry);
      ctx.lineTo(sx + sw, ry + rh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(sx + sw / 2 - 1), ry + 4, 2, 4);
    }
  } else if (kind === 'crate') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(rx + 4, ry + 4, rw - 8, rh - 8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(rx + 4, ry + Math.floor(rh / 2) - 2, rw - 8, 4);
    ctx.fillRect(rx + Math.floor(rw / 2) - 2, ry + 4, 4, rh - 8);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
  } else if (kind === 'secretWall') {
    // Subtle shimmering secret wall that reveals when approached!
    ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * 언더테일식 2D 탑다운 월드 바닥 타일 & 오브젝트 렌더러
 */
export function drawTopDownFloor(ctx, room, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const themes = {
    home: { base: '#2c1e16', grid: '#3d2a1f', accent: '#6d4c3d' },
    laundry: { base: '#1a1b2e', grid: '#252742', accent: '#4c1d95' },
    park: { base: '#0f2e1f', grid: '#14402b', accent: '#15803d' },
    mountain: { base: '#1e293b', grid: '#293548', accent: '#475569' },
    hideout: { base: '#140821', grid: '#230d38', accent: '#581c87' },
  };
  const pal = themes[room.theme] || themes.home;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, room.width, room.height);

  // Crisp 48x48 pixel floor grid
  const tile = 48;
  ctx.fillStyle = pal.grid;
  for (let y = 0; y < room.height; y += tile) {
    for (let x = 0; x < room.width; x += tile) {
      if (((x / tile) + (y / tile)) % 2 === 0) {
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }

  // Rugs / landmark carpet areas
  for (const rug of room.rugs || []) {
    ctx.fillStyle = rug.color;
    ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
    ctx.strokeStyle = rug.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(rug.x + 2, rug.y + 2, rug.w - 4, rug.h - 4);
    if (rug.label) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = "15px 'Galmuri11', 'DungGeunMo', monospace";
      ctx.textAlign = 'center';
      ctx.fillText(rug.label, rug.x + rug.w / 2, rug.y + 24);
    }
  }

  // Subtle floating magic motes
  for (let i = 0; i < 18; i++) {
    const mx = ((i * 173 + time * 18) % room.width);
    const my = ((i * 127 + Math.sin(time * 2 + i) * 14) % room.height);
    ctx.fillStyle = '#c084fc';
    ctx.globalAlpha = 0.25 + Math.sin(time * 3 + i) * 0.12;
    ctx.fillRect(Math.round(mx), Math.round(my), 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawTopDownObstacle(ctx, obj, theme, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const { x, y, w, h, kind, label } = obj;

  if (kind === 'wall' || kind === 'pillar') {
    const isHideout = theme === 'hideout';
    const isPark = theme === 'park';
    ctx.fillStyle = isHideout ? '#3b0764' : isPark ? '#065f46' : '#334155';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = isHideout ? '#7e22ce' : isPark ? '#10b981' : '#64748b';
    ctx.fillRect(x, y, w, Math.min(12, h));
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  } else if (kind === 'water') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#38bdf8';
    const waveOff = Math.floor(time * 22) % 24;
    for (let wy = y + 12; wy < y + h - 8; wy += 24) {
      ctx.fillRect(x + 8 + (waveOff % 10), wy, Math.max(12, w - 28), 4);
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  } else if (kind === 'rock') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 6, y + 6, w - 12, 10);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  } else {
    // Cozy pixel furniture (sofa, table, counter)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 12);
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = "12px 'DungGeunMo', monospace";
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 4);
  }
  ctx.restore();
}

export function drawJumpMapDevice(ctx, dev, cleared, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const cx = dev.x;
  const cy = dev.y;
  const pulse = Math.sin(time * 5) * 4;

  // Swirling magic rift ring!
  ctx.fillStyle = cleared ? 'rgba(34, 197, 94, 0.25)' : 'rgba(168, 85, 247, 0.34)';
  ctx.beginPath();
  ctx.arc(cx, cy, 30 + pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = cleared ? '#4ade80' : '#e879f9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, time * 3, time * 3 + Math.PI * 1.5);
  ctx.stroke();

  // Inner floating crystal pedestal
  ctx.fillStyle = cleared ? '#22c55e' : '#9333ea';
  ctx.fillRect(cx - 10, cy - 10, 20, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 4, cy - 4, 8, 8);

  // Label banner
  const text = cleared ? `✅ ${dev.label} [Enter 재도전]` : `${dev.label} [Enter 진입!]`;
  ctx.font = "13px 'DungGeunMo', monospace";
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(7, 9, 20, 0.9)';
  ctx.fillRect(cx - tw / 2, cy - 52, tw, 22);
  ctx.strokeStyle = cleared ? '#4ade80' : '#facc15';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - tw / 2, cy - 52, tw, 22);
  ctx.fillStyle = cleared ? '#86efac' : '#fef08a';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, cy - 37);

  ctx.restore();
}

/**
 * 인플레이스 시점 전환 프리즘 (탑다운 ↔ 옆면 전환 오브젝트)
 */
export function drawFlipPrism(ctx, x, y, viewMode, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const bob = Math.sin(time * 4.5) * 4;
  const isSide = viewMode === 'sideview';

  // Outer glowing aura
  ctx.fillStyle = isSide ? 'rgba(56, 189, 248, 0.28)' : 'rgba(232, 121, 249, 0.3)';
  ctx.beginPath();
  ctx.arc(x, y + bob, 26 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
  ctx.fill();

  // Rotating perspective frame ring
  ctx.strokeStyle = isSide ? '#38bdf8' : '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 22, 11 + Math.abs(Math.sin(time * 3)) * 10, time * 1.6, 0, Math.PI * 2);
  ctx.stroke();

  // Pixel diamond prism core
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isSide ? '#0284c7' : '#9333ea';
  ctx.fillRect(-10, -10, 20, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.strokeStyle = '#090914';
  ctx.lineWidth = 2;
  ctx.strokeRect(-10, -10, 20, 20);
  ctx.restore();
}

/**
 * 탑다운에서 건널 수 없는 단절 지형 (마력 틈새 · 공원 연못 · 산악 절벽)
 */
export function drawTopDownChasm(ctx, chasm, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const { x, y, w, h, kind, label } = chasm;

  if (kind === 'water') {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#38bdf8';
    const shift = Math.floor(time * 28) % 36;
    for (let wy = y + 18; wy < y + h - 18; wy += 36) {
      for (let wx = x + 16; wx < x + w - 40; wx += 72) {
        ctx.fillRect(wx + (shift % 14), wy, 28, 4);
      }
    }
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  } else if (kind === 'cliff') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, 16, h);
    ctx.fillRect(x + w - 16, y, 16, h);
    // Floating mist inside canyon
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    for (let i = 0; i < 6; i++) {
      const my = y + ((i * 115 + time * 18) % h);
      ctx.fillRect(x + 24, Math.round(my), w - 48, 16);
    }
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  } else {
    // Purple magic rift chasm!
    ctx.fillStyle = '#0c0318';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
    for (let i = 0; i < 10; i++) {
      const my = y + ((i * 74 + time * 32) % h);
      ctx.fillRect(x + 12, Math.round(my), w - 24, 6);
    }
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }

  if (label) {
    ctx.font = "14px 'Galmuri11', 'DungGeunMo', monospace";
    const tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(5, 7, 15, 0.85)';
    ctx.fillRect(x + w / 2 - tw / 2, y + h / 2 - 14, tw, 28);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + w / 2 - tw / 2, y + h / 2 - 14, tw, 28);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  }
  ctx.restore();
}

/**
 * 주인공 현실감 있는 몸짓 + 휘날리는 빨간 머리띠 + 자연스러운 눈 깜빡임 + 감정 FX 렌더러
 */
export function drawHeroWithExpression(ctx, x, y, scale = 3, flipX = false, opts = {}) {
  const {
    pose = 'idle',
    scaleX = 1,
    scaleY = 1,
    lean = 0,
    time = 0,
    speedRatio = 0,
    expr = 'normal',
    monsterStage = 0,
  } = opts;

  const drawW = 16 * scale;
  const drawH = 16 * scale;
  const u = scale;
  const isWalk = pose === 'walk1' || pose === 'walk2' || pose === 'walk3';
  const isJump = pose === 'jump' || pose === 'fly';
  const isCheer = pose === 'cheer';
  const isHurt = pose === 'hurt' || expr === 'hurt';
  const isKneel = pose === 'kneel';
  const walkSwing = isWalk ? Math.sin(time * (13 + speedRatio * 7)) : 0;

  ctx.save();
  ctx.translate(Math.round(x + drawW / 2), Math.round(y + drawH));
  if (lean) ctx.rotate(lean);
  ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);

  // Stage 2+: Creeping violet monster aura behind Ricky!
  if (monsterStage >= 2) {
    const auraR = drawW * (monsterStage >= 3 ? 0.66 : 0.5) + Math.sin(time * 5.5) * 3;
    const ag = ctx.createRadialGradient(0, -drawH * 0.48, 2, 0, -drawH * 0.48, auraR);
    ag.addColorStop(0, monsterStage >= 3 ? 'rgba(168, 85, 247, 0.48)' : 'rgba(168, 85, 247, 0.25)');
    ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.48, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  const crouchY = isKneel ? u * 2.2 : 0;
  const hopY = isJump ? -u * 1.1 : isCheer ? -Math.abs(Math.sin(time * 10)) * u * 1.2 : 0;
  const oy = crouchY + hopY;

  // 1) Flowing 2-tone crimson bandana ribbon trailing behind head!
  const bandMain = monsterStage >= 3 ? '#a855f7' : '#ef4444';
  const bandHi = monsterStage >= 3 ? '#e879f9' : '#fca5a5';
  const bandDark = monsterStage >= 3 ? '#581c87' : '#991b1b';
  const waveSpeed = 9.5 + speedRatio * 12;
  const amp = (1.6 + speedRatio * 3.8) * (u / 3);
  for (let seg = 0; seg < 4; seg++) {
    const wv = Math.sin(time * waveSpeed - seg * 0.85) * amp * ((seg + 1) / 4);
    const rx = -u * (4.4 + seg * 1.55);
    const ry = -u * 11.4 + oy + wv + seg * u * 0.25;
    ctx.fillStyle = '#090914';
    ctx.fillRect(Math.round(rx - 1), Math.round(ry - 1), Math.round(u * 2.0 + 2), Math.round(u * 1.25 + 2));
    ctx.fillStyle = seg === 3 ? bandDark : bandMain;
    ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(u * 2.0), Math.round(u * 1.25));
    if (seg < 2) {
      ctx.fillStyle = bandHi;
      ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(u * 2.0), Math.max(1, Math.round(u * 0.35)));
    }
  }

  // 2) Sneakers & Animated Legs (navy adventure pants + stylized red-white-gold sneakers!)
  const legSpread = isJump ? u * 1.3 : isWalk ? walkSwing * u * 1.9 : 0;
  const drawLeg = (lx, lyOffset, shade) => {
    ctx.fillStyle = '#090914';
    ctx.fillRect(Math.round(lx - u * 1.5), Math.round(-u * 4.4 + oy + lyOffset), Math.round(u * 3.0), Math.round(u * 3.0));
    ctx.fillStyle = shade ? '#1e3a8a' : '#2563eb';
    ctx.fillRect(Math.round(lx - u * 1.15), Math.round(-u * 4.2 + oy + lyOffset), Math.round(u * 2.3), Math.round(u * 2.4));
    ctx.fillStyle = '#090914';
    ctx.fillRect(Math.round(lx - u * 1.7), Math.round(-u * 2.0 + oy + lyOffset), Math.round(u * 3.7), Math.round(u * 2.1));
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(Math.round(lx - u * 1.4), Math.round(-u * 1.7 + oy + lyOffset), Math.round(u * 3.1), Math.round(u * 1.1));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(lx - u * 1.4), Math.round(-u * 0.7 + oy + lyOffset), Math.round(u * 3.1), Math.round(u * 0.55));
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(lx + u * 0.2), Math.round(-u * 1.5 + oy + lyOffset), Math.round(u * 0.9), Math.round(u * 0.45));
  };
  drawLeg(-u * 1.8 - legSpread * 0.55, isJump ? -u * 0.6 : Math.max(0, -walkSwing) * -u * 0.7, true);
  drawLeg(u * 1.8 + legSpread * 0.55, isJump ? -u * 1.1 : Math.max(0, walkSwing) * -u * 0.7, false);

  // 3) Signature Hammer-Doldoli held at the ready!
  const armSwing = isWalk ? -walkSwing * u * 1.4 : 0;
  ctx.save();
  const dolX = u * 4.8;
  const dolY = -u * 6.8 + oy + (isCheer ? -u * 2.4 : armSwing * 0.5);
  ctx.translate(Math.round(dolX), Math.round(dolY));
  ctx.rotate(isCheer ? -0.45 : isJump ? -0.25 : 0.22);
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 0.6), Math.round(-u * 2.6), Math.round(u * 1.3), Math.round(u * 4.2));
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(Math.round(-u * 0.4), Math.round(-u * 0.8), Math.round(u * 0.9), Math.round(u * 2.2));
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 1.6), Math.round(-u * 3.8), Math.round(u * 3.3), Math.round(u * 2.1));
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(Math.round(-u * 1.3), Math.round(-u * 3.5), Math.round(u * 2.7), Math.round(u * 1.5));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(-u * 1.3), Math.round(-u * 3.5), Math.round(u * 2.7), Math.max(1, Math.round(u * 0.45)));
  ctx.restore();

  // 4) Sculpted Adventure Hoodie Torso (crimson-white layered jacket + gold zipper + collar!)
  const bodyGrad = ctx.createLinearGradient(0, -u * 9.5 + oy, 0, -u * 3.6 + oy);
  bodyGrad.addColorStop(0, monsterStage >= 3 ? '#c084fc' : '#f87171');
  bodyGrad.addColorStop(0.35, monsterStage >= 3 ? '#9333ea' : '#ef4444');
  bodyGrad.addColorStop(1, monsterStage >= 3 ? '#581c87' : '#b91c1c');
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 4.4), Math.round(-u * 9.2 + oy), Math.round(u * 8.8), Math.round(u * 5.6));
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(Math.round(-u * 3.9), Math.round(-u * 8.8 + oy), Math.round(u * 7.8), Math.round(u * 4.8));
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(Math.round(-u * 1.0), Math.round(-u * 8.7 + oy), Math.round(u * 2.0), Math.round(u * 4.5));
  ctx.fillStyle = '#facc15';
  ctx.fillRect(Math.round(-u * 0.25), Math.round(-u * 8.5 + oy), Math.max(1.5, u * 0.5), Math.round(u * 4.2));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(-u * 3.8), Math.round(-u * 4.4 + oy), Math.round(u * 7.6), Math.max(1.5, Math.round(u * 0.55)));
  const lArmY = isCheer ? -u * 11.4 + oy : -u * 8.2 + oy - armSwing * 0.6;
  const rArmY = isCheer ? -u * 11.4 + oy : -u * 8.2 + oy + armSwing * 0.6;
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 5.5), Math.round(lArmY), Math.round(u * 2.0), Math.round(u * 3.6));
  ctx.fillRect(Math.round(u * 3.5), Math.round(rArmY), Math.round(u * 2.0), Math.round(u * 3.6));
  ctx.fillStyle = bandMain;
  ctx.fillRect(Math.round(-u * 5.2), Math.round(lArmY + u * 0.3), Math.round(u * 1.4), Math.round(u * 2.1));
  ctx.fillRect(Math.round(u * 3.8), Math.round(rArmY + u * 0.3), Math.round(u * 1.4), Math.round(u * 2.1));
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(Math.round(-u * 5.1), Math.round(lArmY + u * 2.4), Math.round(u * 1.3), Math.round(u * 0.95));
  ctx.fillRect(Math.round(u * 3.8), Math.round(rArmY + u * 2.4), Math.round(u * 1.3), Math.round(u * 0.95));

  // 5) High-Detail Head, Warm Shaded Face, Layered Spiky Hair & Anime Highlight Arc!
  const headY = -u * 15.0 + oy;
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 4.6), Math.round(headY + u * 1.3), Math.round(u * 9.2), Math.round(u * 5.5));
  const skinGrad = ctx.createLinearGradient(0, headY + u * 1.5, 0, headY + u * 6.6);
  skinGrad.addColorStop(0, '#fef3c7');
  skinGrad.addColorStop(0.68, '#fde68a');
  skinGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(Math.round(-u * 4.1), Math.round(headY + u * 1.7), Math.round(u * 8.2), Math.round(u * 4.7));
  ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.fillRect(Math.round(-u * 3.2), Math.round(headY + u * 4.7), Math.round(u * 1.4), Math.round(u * 0.7));
  ctx.fillRect(Math.round(u * 2.1), Math.round(headY + u * 4.7), Math.round(u * 1.4), Math.round(u * 0.7));

  // Stylized spiky hair silhouette + multi-tone chestnut gradient + shine arc!
  ctx.fillStyle = '#090914';
  ctx.beginPath();
  ctx.moveTo(-u * 5.2, headY + u * 3.2);
  ctx.lineTo(-u * 4.6, headY + u * 0.4);
  ctx.lineTo(-u * 2.2, headY - u * 0.8);
  ctx.lineTo(0, headY + u * 0.2);
  ctx.lineTo(u * 2.4, headY - u * 0.9);
  ctx.lineTo(u * 4.9, headY + u * 0.5);
  ctx.lineTo(u * 5.4, headY + u * 3.2);
  ctx.lineTo(u * 4.0, headY + u * 3.5);
  ctx.lineTo(-u * 4.0, headY + u * 3.5);
  ctx.closePath();
  ctx.fill();

  const hairGrad = ctx.createLinearGradient(0, headY - u * 0.6, 0, headY + u * 3.2);
  hairGrad.addColorStop(0, monsterStage >= 3 ? '#581c87' : '#92400e');
  hairGrad.addColorStop(0.55, monsterStage >= 3 ? '#3b0764' : '#451a03');
  hairGrad.addColorStop(1, '#1c1008');
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(-u * 4.6, headY + u * 2.8);
  ctx.lineTo(-u * 4.0, headY + u * 0.6);
  ctx.lineTo(-u * 2.0, headY - u * 0.3);
  ctx.lineTo(0, headY + u * 0.5);
  ctx.lineTo(u * 2.2, headY - u * 0.4);
  ctx.lineTo(u * 4.3, headY + u * 0.7);
  ctx.lineTo(u * 4.8, headY + u * 2.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = monsterStage >= 3 ? 'rgba(232, 121, 249, 0.55)' : 'rgba(253, 224, 71, 0.45)';
  ctx.fillRect(Math.round(-u * 2.6), Math.round(headY + u * 0.5), Math.round(u * 1.9), Math.max(1.5, u * 0.45));
  ctx.fillRect(Math.round(u * 0.8), Math.round(headY + u * 0.5), Math.round(u * 2.0), Math.max(1.5, u * 0.45));

  // Forehead crimson headband + golden emblem
  ctx.fillStyle = '#090914';
  ctx.fillRect(Math.round(-u * 4.5), Math.round(headY + u * 1.8), Math.round(u * 9.0), Math.round(u * 1.4));
  ctx.fillStyle = bandMain;
  ctx.fillRect(Math.round(-u * 4.2), Math.round(headY + u * 2.0), Math.round(u * 8.4), Math.round(u * 1.0));
  ctx.fillStyle = bandHi;
  ctx.fillRect(Math.round(-u * 4.2), Math.round(headY + u * 2.0), Math.round(u * 8.4), Math.max(1, Math.round(u * 0.3)));
  ctx.fillStyle = '#fde047';
  ctx.fillRect(Math.round(-u * 0.8), Math.round(headY + u * 2.1), Math.round(u * 1.6), Math.round(u * 0.8));

  // 6) Expressive Shaded Anime Eyes + Sparkling Catchlights + Blink + Mouth!
  const blinkCycle = time % 3.8;
  const isBlinking = (pose === 'idle' || isWalk) && blinkCycle > 3.66;
  const eY = Math.round(headY + u * 3.25);
  const e1 = Math.round(-u * 2.4);
  const e2 = Math.round(u * 1.3);
  const eyeW = Math.max(3, Math.round(u * 1.45));
  const eyeH = Math.max(3, Math.round(u * 1.65));
  if (isBlinking) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(e1, Math.round(eY + eyeH * 0.55), eyeW, Math.max(1.5, u * 0.4));
    ctx.fillRect(e2, Math.round(eY + eyeH * 0.55), eyeW, Math.max(1.5, u * 0.4));
  } else if (isHurt) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, u * 0.45);
    ctx.beginPath();
    ctx.moveTo(e1, eY); ctx.lineTo(e1 + eyeW, eY + eyeH);
    ctx.moveTo(e1 + eyeW, eY); ctx.lineTo(e1, eY + eyeH);
    ctx.moveTo(e2, eY); ctx.lineTo(e2 + eyeW, eY + eyeH);
    ctx.moveTo(e2 + eyeW, eY); ctx.lineTo(e2, eY + eyeH);
    ctx.stroke();
  } else {
    const irisCol = monsterStage >= 3 ? '#f43f5e' : monsterStage >= 1 ? '#e879f9' : '#2563eb';
    for (const ex of [e1, e2]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1, eY, eyeW + 1, eyeH);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex, eY, eyeW, eyeH);
      ctx.fillStyle = irisCol;
      ctx.fillRect(ex, Math.round(eY + eyeH * 0.42), eyeW, Math.round(eyeH * 0.52));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, eY, Math.max(1.5, Math.round(eyeW * 0.45)), Math.max(1.5, Math.round(eyeH * 0.42)));
    }
  }
  ctx.fillStyle = isCheer || expr === 'happy' ? '#dc2626' : '#78350f';
  ctx.fillRect(Math.round(-u * 0.6), Math.round(headY + u * 5.35), Math.round(u * 1.8), Math.max(1.5, Math.round(u * (isCheer || expr === 'happy' ? 0.65 : 0.35))));

  // Stage 2~4: Glowing purple crystal horns + drifting wisps!
  if (monsterStage >= 2) {
    const hornH = monsterStage >= 3 ? u * 2.7 : u * 1.6;
    ctx.fillStyle = '#090914';
    ctx.beginPath();
    ctx.moveTo(-u * 3.4, headY + u * 0.6); ctx.lineTo(-u * 4.5, headY - hornH); ctx.lineTo(-u * 1.8, headY + u * 0.3); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(u * 3.4, headY + u * 0.6); ctx.lineTo(u * 4.5, headY - hornH); ctx.lineTo(u * 1.8, headY + u * 0.3); ctx.fill();
    ctx.fillStyle = monsterStage >= 3 ? '#e879f9' : '#c084fc';
    ctx.beginPath();
    ctx.moveTo(-u * 3.1, headY + u * 0.4); ctx.lineTo(-u * 4.0, headY - hornH * 0.78); ctx.lineTo(-u * 2.1, headY + u * 0.2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(u * 3.1, headY + u * 0.4); ctx.lineTo(u * 4.0, headY - hornH * 0.78); ctx.lineTo(u * 2.1, headY + u * 0.2); ctx.fill();
  }
  if (monsterStage >= 1) {
    const wispCount = monsterStage >= 3 ? 5 : monsterStage >= 2 ? 3 : 1;
    for (let i = 0; i < wispCount; i++) {
      const a = time * (2.6 + i * 0.4) + i * ((Math.PI * 2) / wispCount);
      ctx.fillStyle = i % 2 === 0 ? '#c084fc' : monsterStage >= 3 ? '#f43f5e' : '#7e22ce';
      ctx.fillRect(Math.round(Math.cos(a) * drawW * 0.52), Math.round(-drawH * 0.55 + Math.sin(a * 1.4) * drawH * 0.3), 4, 4);
    }
  }
  if (expr === 'shock' || pose === 'shock') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(u * 5.2), Math.round(headY + ((time * 24) % 8)), 4, 7);
  } else if (expr === 'happy' || pose === 'cheer') {
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + i * 2.1;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.fillRect(Math.round(Math.cos(a) * drawW * 0.6), Math.round(headY - 4 + Math.sin(a) * 6), 4, 4);
    }
  }

  ctx.restore();
}

/**
 * 전투 중 몬스터/보스의 감정(화남·아픔·진정·자비·폭주) 표정 & 몸짓 FX 오버레이
 */
export function drawEnemyExpressionOverlay(ctx, cx, cy, size, expr, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const topY = cy - size * 0.52;

  if (expr === 'hurt') {
    // Sweat drops & recoil impact stars
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(cx + size * 0.46), Math.round(topY + 12 + (time * 30) % 10), 5, 9);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(cx - size * 0.54), Math.round(topY + 6), 6, 6);
  } else if (expr === 'calm' || expr === 'mercy') {
    // Soft rosy pixel blush cheeks on the monster + floating musical notes / hearts!
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.fillRect(Math.round(cx - size * 0.28), Math.round(cy - 2), 12, 6);
    ctx.fillRect(Math.round(cx + size * 0.16), Math.round(cy - 2), 12, 6);

    const floatY = Math.sin(time * 4) * 6;
    ctx.font = "16px 'DungGeunMo', monospace";
    ctx.textAlign = 'center';
    ctx.fillStyle = expr === 'mercy' ? '#fde047' : '#f472b6';
    ctx.fillText(expr === 'mercy' ? '♥ ✨' : '♪', cx + size * 0.48, topY + 10 + floatY);
  } else if (expr === 'enraged') {
    // Comic anger vein mark & fiery sparks!
    const vx = Math.round(cx + size * 0.42);
    const vy = Math.round(topY + 10 + Math.sin(time * 24) * 2);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vx - 6, vy - 6);
    ctx.lineTo(vx - 2, vy - 2);
    ctx.lineTo(vx - 6, vy + 2);
    ctx.moveTo(vx + 6, vy - 6);
    ctx.lineTo(vx + 2, vy - 2);
    ctx.lineTo(vx + 6, vy + 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 언더테일/델타룬 스타일 8비트 라이브 표정 초상화 (눈 깜빡임 + 말할 때 입 움직임 + 감정별 눈썹/눈빛!)
 */
export function drawCharacterPortrait(ctx, who, expr = 'normal', size = 96, time = 0, isTalking = false, monsterStage = 0) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  // Retro framed backdrop (subtle purple creep on hero portrait as monsterStage increases!)
  const bgMap = {
    hero:
      monsterStage >= 3
        ? '#220636'
        : monsterStage >= 2
        ? '#1a0c2c'
        : expr === 'angry' || expr === 'determined'
        ? '#2c1024'
        : '#111827',
    mom: '#271429',
    villain: '#1d072e',
    doldoli: '#0c2135',
    relic: '#241436',
  };
  ctx.fillStyle = bgMap[who] || '#0f172a';
  ctx.fillRect(0, 0, size, size);

  const p = Math.floor(size / 24); // 24x24 pixel portrait grid!
  const ox = Math.floor((size - p * 24) / 2);
  const oy = Math.floor((size - p * 24) / 2);
  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * p, oy + gy * p, gw * p, gh * p);
  };

  const blink = (time % 3.6) > 3.46;
  const mouthOpen = isTalking && Math.floor(time * 12) % 2 === 0;
  const bobY = Math.round(Math.sin(time * (expr === 'shock' || expr === 'scared' ? 18 : 3.2)) * (expr === 'shock' || expr === 'scared' ? 1 : 0.4));

  if (who === 'doldoli' || who === 'relic') {
    drawPixelSprite(
      ctx,
      who === 'doldoli' ? 'doldoli' : 'relic_orb',
      who === 'doldoli' ? 'hero' : 'object',
      size * 0.2,
      size * 0.16 + Math.sin(time * 4) * 4,
      Math.max(4, Math.floor(size / 18)),
      false
    );
    ctx.restore();
    return;
  }

  // Boss & Mini-Boss & Shopkeeper & Town NPC pixel sprite portraits inside dialogue box!
  if (['vacuum', 'washer', 'vending', 'clockknight', 'tent', 'pylon', 'mirror', 'punchbag', 'shadow_self', 'lab_drone', 'lab_core', 'mana_entity', 'omega_villain', 'tv_host', 'tv_camera', 'tv_mic', 'tv_spotlight', 'fridge_yeti', 'arcade_ghost', 'shopkeeper', 'npc_cat', 'npc_neighbor', 'npc_kid', 'npc_hiker', 'npc_spirit', 'npc_robot'].includes(who)) {
    const isBig = ['washer', 'clockknight', 'pylon', 'shadow_self', 'lab_core', 'mana_entity', 'omega_villain', 'tv_host'].includes(who);
    const sc = isBig ? 3.4 : 4.6;
    const pxW = (isBig ? 24 : 16) * sc;
    const sx = (size - pxW) / 2;
    const sy = (size - pxW) / 2 + Math.sin(time * (isTalking ? 14 : 4)) * (isTalking ? 3 : 2);
    drawPixelSprite(ctx, who, who, sx, sy, sc, false);
    ctx.restore();
    return;
  }

  // ===== 몰살 루트 [엄마 — 절망에 삼켜진 괴물] 전용 24x24 공포 초상화! =====
  if (who === 'mom_boss') {
    ctx.fillStyle = '#0c030a';
    ctx.fillRect(0, 0, size, size);
    // Creeping dark crimson shadow wisps in background
    px(1, 3 + (Math.floor(time * 7) % 4), 2, 4, '#881337');
    px(21, 5 + (Math.floor(time * 7 + 2) % 4), 2, 4, '#be123c');
    // Massive jagged obsidian-crimson horns
    px(1, 0 + bobY, 3, 6, '#be123c');
    px(2, 1 + bobY, 2, 3, '#ff1e42');
    px(20, 0 + bobY, 3, 6, '#be123c');
    px(20, 1 + bobY, 2, 3, '#ff1e42');
    // Disheveled dark shadow hair & jagged eldritch tendrils
    px(2, 4 + bobY, 20, 19, '#1c0a16');
    px(4, 3 + bobY, 16, 4, '#3b0724');
    px(0, 10 + bobY, 3, 12, '#2e1038');
    px(21, 10 + bobY, 3, 12, '#2e1038');
    // Ashen-pale weeping monster face
    px(6, 7 + bobY, 12, 11, '#d8cce2');
    px(6, 6 + bobY, 12, 2, '#1c0a16');
    // Hollow pitch-black sockets with glowing crimson pupils & weeping tears!
    px(7, 9 + bobY, 4, 4, '#07040a');
    px(8, 10 + bobY, 2, 2, '#ff1e42');
    px(13, 9 + bobY, 4, 4, '#07040a');
    px(14, 10 + bobY, 2, 2, '#ff1e42');
    // Streaming dark-crimson & icy nightmare tears
    px(8, 13 + bobY, 2, 4, '#38bdf8');
    px(14, 13 + bobY, 2, 4, '#ff1e42');
    // Jagged fanged agonizing mouth
    px(9, 15 + bobY, 6, 3, '#07040a');
    px(10, 15 + bobY, 1, 1, '#ffffff');
    px(12, 15 + bobY, 1, 1, '#ffffff');
    px(14, 15 + bobY, 1, 1, '#ffffff');
    px(11, 17 + bobY, 2, 1, '#ff1e42');
    // Torn dark apron with cracked glowing crimson heart core!
    px(5, 19 + bobY, 14, 5, '#581c4f');
    px(10, 20 + bobY, 4, 3, '#ff1e42');
    px(11, 21 + bobY, 2, 1, '#fde047');
    ctx.restore();
    return;
  }

  // ===== 폭주한 반괴 류나 (각성 괴물 형태) 전용 24x24 초상화! =====
  if (who === 'ryuna_monster') {
    ctx.fillStyle = '#140524';
    ctx.fillRect(0, 0, size, size);
    // Pulsing crimson-violet monster energy aura
    px(1, 2 + (Math.floor(time * 8) % 4), 2, 2, '#f43f5e');
    px(21, 4 + (Math.floor(time * 8 + 2) % 4), 2, 2, '#c084fc');
    // Massive twin awakened crystal horns!
    px(2, 0 + bobY, 3, 5, '#e11d48');
    px(3, 1 + bobY, 2, 3, '#f5d0fe');
    px(19, 0 + bobY, 3, 5, '#e11d48');
    px(19, 1 + bobY, 2, 3, '#f5d0fe');
    // Wild flaring dark-purple monster hair & wings
    px(2, 5 + bobY, 20, 18, '#2e1065');
    px(4, 3 + bobY, 16, 4, '#581c87');
    px(0, 11 + bobY, 3, 10, '#4c1d95');
    px(21, 11 + bobY, 3, 10, '#4c1d95');
    // Pale-violet face with glowing monster rune scars
    px(6, 7 + bobY, 12, 11, '#e9d5ff');
    px(6, 6 + bobY, 12, 2, '#3b0764');
    px(6, 13 + bobY, 2, 3, '#e11d48');
    px(16, 13 + bobY, 2, 3, '#a855f7');
    // Glowing berserk crimson-gold slit eyes!
    px(8, 10 + bobY, 3, 3, '#090612');
    px(8, 11 + bobY, 3, 2, '#ff1e56');
    px(9, 10 + bobY, 1, 2, '#ffffff');
    px(13, 10 + bobY, 3, 3, '#090612');
    px(13, 11 + bobY, 3, 2, '#fde047');
    px(14, 10 + bobY, 1, 2, '#ff1e56');
    // Fanged mouth (or sorrowful trembling mouth)
    if (expr === 'sad' || expr === 'scared') {
      px(10, 15 + bobY, 4, 1, '#581c87');
      px(8, 13 + bobY, 1, 2, '#38bdf8');
    } else {
      px(9, 15 + bobY, 6, 2, '#4c0519');
      px(10, 15 + bobY, 1, 1, '#ffffff');
      px(13, 15 + bobY, 1, 1, '#ffffff');
    }
    // Awakened crimson-violet collar & dark star gem
    px(5, 18 + bobY, 14, 6, '#581c87');
    px(9, 19 + bobY, 6, 3, '#e11d48');
    px(11, 20 + bobY, 2, 2, '#fde047');
    ctx.restore();
    return;
  }

  // ===== 류나 (여 · 인간×괴물 혼혈 마도사) 전용 24x24 고디테일 표정 초상화! =====
  if (who === 'ally_mage') {
    ctx.fillStyle = '#1b0d33';
    ctx.fillRect(0, 0, size, size);
    // Floating starlight mana dust in background
    px(2, 3 + (Math.floor(time * 5) % 4), 2, 2, '#fde047');
    px(20, 5 + (Math.floor(time * 5 + 2) % 4), 2, 2, '#38bdf8');
    // Long flowing lavender-indigo hair behind shoulders
    px(3, 4 + bobY, 18, 19, '#3b2478');
    px(2, 8 + bobY, 20, 14, '#5b21b6');
    px(4, 3 + bobY, 16, 4, '#6d28d9');
    // Asymmetrical glowing monster crystal horn (left) + pink hair ribbon (right)
    px(4, 0 + bobY, 2, 4, '#c084fc');
    px(3, 0 + bobY, 2, 2, '#f5d0fe');
    px(16, 3 + bobY, 4, 2, '#f472b6');
    px(17, 2 + bobY, 2, 1, '#fbcfe8');
    // Pointed half-monster ear peeking out
    px(4, 11 + bobY, 2, 2, '#fde6d2');
    px(18, 11 + bobY, 2, 2, '#fde6d2');
    // Starry purple mage dress + white frill collar + golden crescent gem
    px(5, 18 + bobY, 14, 6, '#7e22ce');
    px(7, 18 + bobY, 10, 2, '#ffffff');
    px(11, 20 + bobY, 2, 2, '#fde047');
    // Face & soft bangs
    px(6, 7 + bobY, 12, 11, '#fde6d2');
    px(6, 6 + bobY, 12, 2, '#4c1d95');
    px(6, 8 + bobY, 2, 3, '#6d28d9');
    px(16, 8 + bobY, 2, 3, '#6d28d9');
    // Odd-Eyes (Left: Human Sky Cyan / Right: Monster Violet-Gold!)
    if (blink) {
      px(8, 12 + bobY, 3, 1, '#0f172a');
      px(13, 12 + bobY, 3, 1, '#0f172a');
    } else if (expr === 'happy') {
      px(8, 11 + bobY, 3, 1, '#0f172a');
      px(9, 10 + bobY, 1, 1, '#38bdf8');
      px(13, 11 + bobY, 3, 1, '#0f172a');
      px(14, 10 + bobY, 1, 1, '#c084fc');
    } else {
      px(8, 10 + bobY, 3, 3, '#0f172a');
      px(8, 11 + bobY, 2, 2, '#38bdf8');
      px(9, 10 + bobY, 1, 1, '#ffffff');
      px(13, 10 + bobY, 3, 3, '#0f172a');
      px(14, 11 + bobY, 2, 2, '#c084fc');
      px(14, 10 + bobY, 1, 1, '#fde047');
    }
    // Rosy blush + subtle monster rune mark on right cheek
    px(7, 13 + bobY, 2, 1, '#fda4af');
    px(15, 13 + bobY, 2, 1, '#fda4af');
    px(16, 14 + bobY, 1, 2, '#a855f7');
    // Mouth
    px(10, 15 + bobY, 4, mouthOpen ? 2 : 1, '#be185d');
    ctx.restore();
    return;
  }

  // ===== 카이 (거울 세계에서 태어난 활잡이) 전용 24x24 고디테일 표정 초상화! =====
  if (who === 'ally_archer') {
    ctx.fillStyle = '#07222b';
    ctx.fillRect(0, 0, size, size);
    // Shimmering mirror-world glass crack & prism shards in background
    px(1, 2, 1, 10, '#38bdf8');
    px(2, 6, 1, 6, '#e0f2fe');
    px(20, 4 + (Math.floor(time * 6) % 4), 2, 2, '#6ee7b7');
    px(19, 14 + (Math.floor(time * 6 + 2) % 3), 2, 2, '#bae6fd');
    // Emerald & cyan mirror cloak shoulders
    px(4, 18 + bobY, 16, 6, '#10b981');
    px(8, 18 + bobY, 8, 6, '#e0f2fe');
    px(11, 19 + bobY, 2, 4, '#38bdf8');
    // Hero-like spiky hair with bright silver-glass mirror sheen!
    px(5, 2 + bobY, 14, 5, '#1e293b');
    px(4, 5 + bobY, 16, 5, '#1e293b');
    px(7, 3 + bobY, 4, 2, '#94a3b8');
    px(13, 3 + bobY, 3, 1, '#e0f2fe');
    // Glowing emerald-cyan prism headband (twin to hero's red bandana!)
    px(4, 6 + bobY, 16, 2, '#10b981');
    px(9, 6 + bobY, 6, 2, '#6ee7b7');
    px(18, 7 + bobY, 3, 2, '#38bdf8');
    // Pale mirror-born complexion
    px(6, 8 + bobY, 12, 10, '#f1f5f9');
    px(6, 8 + bobY, 2, 2, '#1e293b');
    px(16, 8 + bobY, 2, 2, '#1e293b');
    // Mirror prism eyes (emerald + diamond cyan glint!)
    if (blink) {
      px(8, 11 + bobY, 3, 1, '#0f172a');
      px(13, 11 + bobY, 3, 1, '#0f172a');
    } else {
      px(8, 10 + bobY, 2, 3, '#0f172a');
      px(8, 11 + bobY, 2, 1, '#10b981');
      px(8, 10 + bobY, 1, 1, '#ffffff');
      px(14, 10 + bobY, 2, 3, '#0f172a');
      px(14, 11 + bobY, 2, 1, '#38bdf8');
      px(14, 10 + bobY, 1, 1, '#fde047');
    }
    // Confident grin
    px(9, 15 + bobY, 6, mouthOpen ? 2 : 1, '#0f766e');
    if (mouthOpen) px(10, 15 + bobY, 4, 1, '#ffffff');
    ctx.restore();
    return;
  }

  if (who === 'ally_glitch') {
    const jitter = Math.sin(time * 28) > 0.65 ? 1 : 0;
    // RGB chromatic glitch backdrop
    px(2 + jitter, 2, 20, 20, '#090914');
    px(3 - jitter, 3, 18, 3, '#f43f5e');
    px(3 + jitter, 18, 18, 3, '#22d3ee');
    // Corrupted dark hood + flickering glitch shards
    px(4, 4 + bobY, 16, 16, '#1e1b4b');
    px(6, 5 + bobY, 12, 13, '#0f172a');
    // Neon asymmetric error eyes (X and glowing cyan block)
    px(7, 9 + bobY, 3, 3, '#f43f5e');
    px(8, 10 + bobY, 1, 1, '#ffffff');
    px(14 + jitter, 9 + bobY, 3, 3, '#22d3ee');
    px(15 + jitter, 10 + bobY, 1, 1, '#fde047');
    // Static mouth bar
    px(8, 14 + bobY, 8, mouthOpen ? 2 : 1, jitter ? '#22d3ee' : '#f43f5e');
    // Floating error bits
    px(2, 6 + (Math.floor(time * 12) % 8), 2, 2, '#f43f5e');
    px(20, 4 + (Math.floor(time * 15) % 10), 2, 2, '#22d3ee');
    ctx.restore();
    return;
  }

  if (who === 'villain') {
    // Hood & Cloak
    px(3, 2 + bobY, 18, 20, '#3b0764');
    px(5, 4 + bobY, 14, 16, '#581c87');
    // Pale creepy mask
    px(6, 6 + bobY, 12, 12, '#f8fafc');
    px(7, 17 + bobY, 10, 2, '#cbd5e1');
    // Glowing crimson eyes depending on expr!
    if (expr === 'shock') {
      px(7, 9 + bobY, 4, 4, '#090914');
      px(13, 9 + bobY, 4, 4, '#090914');
      px(8, 10 + bobY, 2, 2, '#f43f5e');
      px(14, 10 + bobY, 2, 2, '#f43f5e');
    } else if (expr === 'evil') {
      px(7, 10 + bobY, 4, 2, '#f43f5e');
      px(13, 10 + bobY, 4, 2, '#f43f5e');
      px(8, 9 + bobY, 2, 1, '#fde047');
      px(14, 9 + bobY, 2, 1, '#fde047');
      // Evil aura sparks
      px(2, 4 + ((Math.floor(time * 8)) % 4), 2, 2, '#e879f9');
      px(20, 6 + ((Math.floor(time * 8 + 2)) % 4), 2, 2, '#e879f9');
    } else {
      // Smug narrowed eyes
      px(7, 11 + bobY, 4, 1, '#f43f5e');
      px(13, 11 + bobY, 4, 1, '#f43f5e');
    }
    // Smug / laughing mouth slit
    px(9, 15 + bobY, 6, mouthOpen ? 2 : 1, '#090914');
    ctx.restore();
    return;
  }

  if (who === 'mom') {
    // Warm hair & shoulders
    px(4, 3 + bobY, 16, 15, '#5b3a29');
    px(5, 18 + bobY, 14, 6, '#f472b6');
    px(8, 18 + bobY, 8, 6, '#fff7ed');
    // Face
    px(6, 7 + bobY, 12, 10, '#fde0c2');
    px(6, 6 + bobY, 12, 2, '#5b3a29');
    // Eyes
    if (expr === 'scared') {
      px(8, 10 + bobY, 2, 3, '#111827');
      px(14, 10 + bobY, 2, 3, '#111827');
      px(8, 10 + bobY, 1, 1, '#ffffff');
      px(14, 10 + bobY, 1, 1, '#ffffff');
      // Worried eyebrows + sweat
      px(7, 8 + bobY, 3, 1, '#5b3a29');
      px(14, 8 + bobY, 3, 1, '#5b3a29');
      px(18, 9 + bobY, 2, 3, '#38bdf8');
      px(10, 14 + bobY, 4, mouthOpen ? 2 : 1, '#991b1b');
    } else {
      if (blink) {
        px(8, 11 + bobY, 2, 1, '#111827');
        px(14, 11 + bobY, 2, 1, '#111827');
      } else {
        px(8, 10 + bobY, 2, 2, '#111827');
        px(14, 10 + bobY, 2, 2, '#111827');
      }
      // Warm blush & gentle smile
      px(7, 13 + bobY, 2, 1, '#fda4af');
      px(15, 13 + bobY, 2, 1, '#fda4af');
      px(10, 14 + bobY, 4, mouthOpen ? 2 : 1, '#b91c1c');
    }
    ctx.restore();
    return;
  }

  // HERO (리키) — Full expressive 6-emotion pixel portrait + progressive hidden monsterization (Stage 0..3)!
  if (monsterStage >= 2) {
    // Swirling faint violet monster wisps in portrait background
    px(2, 4 + (Math.floor(time * 6) % 4), 2, 2, monsterStage >= 3 ? '#e879f9' : '#7e22ce');
    px(20, 6 + (Math.floor(time * 6 + 2) % 4), 2, 2, monsterStage >= 3 ? '#f43f5e' : '#a855f7');
  }
  // Hoodie shoulders
  px(4, 18 + bobY, 16, 6, monsterStage >= 3 ? '#991b1b' : '#ef4444');
  px(9, 18 + bobY, 6, 6, monsterStage >= 3 ? '#e9d5ff' : '#f8fafc');
  // Stage 2~3: Sprouting Monster Horns!
  if (monsterStage >= 2) {
    const hornColor = monsterStage >= 3 ? '#c084fc' : '#7e22ce';
    const hornTip = monsterStage >= 3 ? '#f0abfc' : '#a855f7';
    px(5, 0 + bobY, 2, 3, hornColor);
    px(17, 0 + bobY, 2, 3, hornColor);
    if (monsterStage >= 3) {
      px(4, 0 + bobY, 2, 2, hornTip);
      px(18, 0 + bobY, 2, 2, hornTip);
    }
  }
  // Dark spiky hair
  px(5, 2 + bobY, 14, 5, '#1e293b');
  px(4, 5 + bobY, 16, 5, '#1e293b');
  // Iconic red headband (corrupted violet edge at Stage 3)
  px(4, 6 + bobY, 16, 2, monsterStage >= 3 ? '#a855f7' : '#ef4444');
  px(18, 7 + bobY, 3, 2, monsterStage >= 3 ? '#581c87' : '#b91c1c');
  // Face (slightly paler lilac shadow tint at Stage 3!)
  px(6, 8 + bobY, 12, 10, monsterStage >= 3 ? '#e9d5e8' : '#fde0c2');
  px(6, 8 + bobY, 2, 2, '#1e293b');
  px(16, 8 + bobY, 2, 2, '#1e293b');
  // Subtle violet corruption cracks on cheeks (Stage 1: faint 1-pixel mark; Stage 2-3: growing violet crack!)
  if (monsterStage >= 1) {
    px(16, 13 + bobY, 1, 2, '#a855f7');
  }
  if (monsterStage >= 2) {
    px(7, 13 + bobY, 1, 2, '#a855f7');
    px(15, 14 + bobY, 2, 1, '#7e22ce');
  }
  if (monsterStage >= 3) {
    px(6, 12 + bobY, 2, 1, '#c084fc');
    px(16, 12 + bobY, 2, 1, '#c084fc');
  }

  const eyeRColor = monsterStage >= 3 ? '#f43f5e' : monsterStage >= 1 ? '#c084fc' : null;
  const eyeLColor = monsterStage >= 3 ? '#e879f9' : monsterStage >= 2 ? '#c084fc' : null;

  if (expr === 'angry' || expr === 'determined') {
    // Fierce slanted eyebrows!
    px(7, 9 + bobY, 3, 1, '#1e293b');
    px(9, 10 + bobY, 2, 1, '#1e293b');
    px(14, 9 + bobY, 3, 1, '#1e293b');
    px(13, 10 + bobY, 2, 1, '#1e293b');
    // Sharp eyes with fiery/monster shine
    px(8, 11 + bobY, 2, 2, '#0f172a');
    px(14, 11 + bobY, 2, 2, '#0f172a');
    px(8, 11 + bobY, 1, 1, eyeLColor || (expr === 'determined' ? '#38bdf8' : '#facc15'));
    px(14, 11 + bobY, 1, 1, eyeRColor || (expr === 'determined' ? '#38bdf8' : '#facc15'));
    // Shouting / gritted mouth (+ tiny monster fangs at Stage 3!)
    if (mouthOpen) {
      px(9, 14 + bobY, 6, 3, '#7f1d1d');
      px(10, 14 + bobY, 4, 1, '#ffffff');
      if (monsterStage >= 3) {
        px(10, 15 + bobY, 1, 1, '#ffffff');
        px(13, 15 + bobY, 1, 1, '#ffffff');
      }
    } else {
      px(9, 15 + bobY, 6, 1, '#7f1d1d');
      if (monsterStage >= 3) {
        px(10, 16 + bobY, 1, 1, '#ffffff');
        px(13, 16 + bobY, 1, 1, '#ffffff');
      }
    }
    if (expr === 'angry') px(18, 9 + bobY, 2, 2, monsterStage >= 3 ? '#e879f9' : '#ef4444');
  } else if (expr === 'shock') {
    // Wide shocked eyes + sweat drop + open O mouth!
    px(7, 10 + bobY, 3, 3, '#ffffff');
    px(14, 10 + bobY, 3, 3, '#ffffff');
    px(8, 11 + bobY, 1, 1, eyeLColor || '#0f172a');
    px(15, 11 + bobY, 1, 1, eyeRColor || '#0f172a');
    px(19, 9 + bobY, 2, 4, '#38bdf8');
    px(10, 14 + bobY, 4, 3, '#7f1d1d');
  } else if (expr === 'hurt') {
    // Squeezed >_< eyes!
    px(7, 11 + bobY, 3, 1, '#0f172a');
    px(9, 12 + bobY, 1, 1, '#0f172a');
    px(14, 11 + bobY, 3, 1, '#0f172a');
    px(14, 12 + bobY, 1, 1, '#0f172a');
    px(9, 15 + bobY, 6, 2, '#7f1d1d');
    px(18, 10 + bobY, 2, 3, '#38bdf8');
  } else if (expr === 'happy') {
    // Joyful ^ ^ arched eyes + bright grin (+ ironic little fangs at Stage 3!)
    px(7, 11 + bobY, 3, 1, '#0f172a');
    px(8, 10 + bobY, 1, 1, '#0f172a');
    px(14, 11 + bobY, 3, 1, '#0f172a');
    px(15, 10 + bobY, 1, 1, '#0f172a');
    px(7, 13 + bobY, 2, 1, '#fda4af');
    px(15, 13 + bobY, 2, 1, '#fda4af');
    px(9, 14 + bobY, 6, mouthOpen ? 2 : 1, '#b91c1c');
    px(10, 14 + bobY, 4, 1, '#ffffff');
    if (monsterStage >= 3) {
      px(10, 15 + bobY, 1, 1, '#ffffff');
      px(13, 15 + bobY, 1, 1, '#ffffff');
    }
  } else {
    // Normal lively eyes with natural blink
    if (blink) {
      px(8, 11 + bobY, 2, 1, '#0f172a');
      px(14, 11 + bobY, 2, 1, '#0f172a');
    } else {
      px(8, 10 + bobY, 2, 3, '#0f172a');
      px(14, 10 + bobY, 2, 3, '#0f172a');
      px(8, 10 + bobY, 1, 1, eyeLColor || '#ffffff');
      px(14, 10 + bobY, 1, 1, eyeRColor || '#ffffff');
    }
    px(10, 15 + bobY, 4, mouthOpen ? 2 : 1, '#7f1d1d');
    if (monsterStage >= 3) {
      px(10, 16 + bobY, 1, 1, '#ffffff');
      px(13, 16 + bobY, 1, 1, '#ffffff');
    }
  }

  ctx.restore();
}

export function drawPartyMemberSprite(ctx, charId, x, y, scale = 3, flipX = false, opts = {}) {
  const time = opts.time || 0;
  const speedRatio = opts.speedRatio || 0;
  const pose = opts.pose || 'idle';
  const isWalking = pose === 'walk1' || pose === 'walk2' || pose === 'walk3';

  if (!charId || charId === 'hero') {
    const isHeroJump = pose === 'jump' || pose === 'fly';
    if (isHeroJump) {
      // Hero Jump: Crisp fiery-gold kinetic boost arc under boots!
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + 8 * scale, y + 16 * scale + 2, 14, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 8 * scale, y + 16 * scale + 6, 10, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.restore();
    }
    // Add subtle rhythmic stride arc bounce when walking for Hero too!
    const strideBounce = isWalking ? -Math.abs(Math.sin(time * (10 + speedRatio * 6))) * 3.4 * (scale / 3) : 0;
    const strideSquash = isWalking ? Math.sin(time * (20 + speedRatio * 12)) * 0.035 : 0;
    drawHeroWithExpression(ctx, x, y + strideBounce, scale, flipX, {
      ...opts,
      scaleX: (opts.scaleX || 1) + strideSquash,
      scaleY: (opts.scaleY || 1) - strideSquash,
    });
    return;
  }

  if (charId === 'glitch') {
    // 👾 Ultra High-Detail Secret Glitch Phantom [ERR-00]:
    // Sculpted cyber-hood, tattered gradient cloak, holographic halo, neon asymmetric visor eyes & floating code blade!
    const wPx = 16 * scale;
    const hPx = 16 * scale;
    const floatY = Math.sin(time * 6.2) * 3.8 * (scale / 3);
    const jitterX = Math.sin(time * 32) > 0.78 ? (Math.sin(time * 91) > 0 ? 2.5 : -2.5) : 0;
    const cxG = x + wPx * 0.5 + jitterX;
    const topY = y + floatY;
    const dir = flipX ? -1 : 1;
    ctx.save();

    // 1) Soft luminous crimson-cyan radial aura behind phantom
    const aura = ctx.createRadialGradient(cxG, topY + hPx * 0.48, 2, cxG, topY + hPx * 0.48, wPx * 0.72);
    aura.addColorStop(0, 'rgba(244, 63, 94, 0.36)');
    aura.addColorStop(0.55, 'rgba(34, 211, 238, 0.18)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cxG, topY + hPx * 0.48, wPx * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // 2) Floating fractured neon data-ring halo above hood
    ctx.strokeStyle = Math.floor(time * 8) % 2 === 0 ? '#22d3ee' : '#f43f5e';
    ctx.lineWidth = Math.max(1.5, scale * 0.55);
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.ellipse(cxG, topY + hPx * 0.04, wPx * 0.34, hPx * 0.1, 0, time * 3, time * 3 + Math.PI * 1.65);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3) Chromatic RGB split silhouettes (left crimson, right cyan)
    const drawCloakPath = (ox, oy) => {
      ctx.beginPath();
      ctx.moveTo(cxG + ox, topY + oy + hPx * 0.08);
      ctx.lineTo(cxG + ox + wPx * 0.34, topY + oy + hPx * 0.28);
      ctx.lineTo(cxG + ox + wPx * 0.42, topY + oy + hPx * 0.88);
      ctx.lineTo(cxG + ox + wPx * 0.18, topY + oy + hPx * 0.78);
      ctx.lineTo(cxG + ox, topY + oy + hPx * 0.94);
      ctx.lineTo(cxG + ox - wPx * 0.18, topY + oy + hPx * 0.78);
      ctx.lineTo(cxG + ox - wPx * 0.42, topY + oy + hPx * 0.88);
      ctx.lineTo(cxG + ox - wPx * 0.34, topY + oy + hPx * 0.28);
      ctx.closePath();
    };
    ctx.fillStyle = 'rgba(244, 63, 94, 0.48)';
    drawCloakPath(-3, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(34, 211, 238, 0.48)';
    drawCloakPath(3, 0);
    ctx.fill();

    // 4) Sculpted deep-indigo shaded cloak with metallic neon trim
    const cloakGrad = ctx.createLinearGradient(cxG, topY + hPx * 0.08, cxG, topY + hPx * 0.94);
    cloakGrad.addColorStop(0, '#312e81');
    cloakGrad.addColorStop(0.45, '#0f172a');
    cloakGrad.addColorStop(1, '#04060e');
    ctx.fillStyle = cloakGrad;
    drawCloakPath(0, 0);
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = Math.max(1.5, scale * 0.6);
    ctx.stroke();

    // Inner bright cyan-crimson shoulder lapel highlights
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cxG - wPx * 0.24, topY + hPx * 0.52);
    ctx.lineTo(cxG, topY + hPx * 0.64);
    ctx.lineTo(cxG + wPx * 0.24, topY + hPx * 0.52);
    ctx.stroke();

    // 5) Dark recessed hood visor face + glowing asymmetric neon eyes with specular gleams!
    ctx.fillStyle = '#03040a';
    ctx.beginPath();
    ctx.ellipse(cxG + dir * 1.5, topY + hPx * 0.34, wPx * 0.24, hPx * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    const eyeS = Math.max(4, Math.round(scale * 1.65));
    // Left crimson 'X' core eye
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(Math.round(cxG - wPx * 0.14 + dir * 2), Math.round(topY + hPx * 0.29), eyeS, eyeS);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(cxG - wPx * 0.12 + dir * 2), Math.round(topY + hPx * 0.3), Math.max(2, Math.round(eyeS * 0.42)), Math.max(2, Math.round(eyeS * 0.42)));
    // Right cyan glowing data eye
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(Math.round(cxG + wPx * 0.05 + dir * 2), Math.round(topY + hPx * 0.29), eyeS, eyeS);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(Math.round(cxG + wPx * 0.07 + dir * 2), Math.round(topY + hPx * 0.3), Math.max(2, Math.round(eyeS * 0.42)), Math.max(2, Math.round(eyeS * 0.42)));

    // 6) Floating corrupted code blade [NULL_PTR] orbiting at side!
    const bladeX = cxG + dir * (wPx * 0.44);
    const bladeY = topY + hPx * 0.44 + Math.sin(time * 8.5) * 4;
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(Math.round(bladeX - 2), Math.round(bladeY - hPx * 0.22), 4, Math.round(hPx * 0.42));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(bladeX - 1), Math.round(bladeY - hPx * 0.2), 2, Math.round(hPx * 0.34));
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(Math.round(bladeX - 5), Math.round(bladeY + hPx * 0.1), 10, 3);

    // 7) Orbiting holographic error sparks
    for (let k = 0; k < 4; k++) {
      const ang = time * 4.8 + k * 1.57;
      ctx.fillStyle = k % 2 === 0 ? '#f43f5e' : '#22d3ee';
      ctx.fillRect(
        Math.round(cxG + Math.cos(ang) * (wPx * 0.56)),
        Math.round(topY + hPx * 0.46 + Math.sin(ang) * (hPx * 0.38)),
        Math.max(3, Math.round(scale * 1.05)),
        Math.max(3, Math.round(scale * 1.05))
      );
    }
    ctx.restore();
    return;
  }

  // Character-Specific Sprite Frame Selection & Signature Walk/Jump Motions!
  const isJumpPose = pose === 'jump' || pose === 'fly';
  let spriteKey = charId === 'mage' ? 'ally_mage' : 'ally_archer';
  if (isJumpPose) {
    spriteKey = charId === 'mage' ? 'ally_mage_jump' : 'ally_archer_jump';
  } else if (isWalking) {
    const walkAlt = pose === 'walk1' || pose === 'walk3';
    spriteKey = charId === 'mage'
      ? (walkAlt ? 'ally_mage_walk1' : 'ally_mage_walk2')
      : (walkAlt ? 'ally_archer_walk1' : 'ally_archer_walk2');
  }

  const phaseOff = charId === 'mage' ? 1.4 : 2.7;
  // Distinct motion physics per character!
  // - Ryuna (mage): graceful hovering glide when walking (gentle sinusoidal float, upright posture!) + magic ring jump!
  // - Kai (archer): agile low hunter stride (snappy faster steps, strong forward lean!) + acrobatic prism-burst jump!
  const strideFreq = charId === 'mage' ? 7.2 + speedRatio * 3.8 : 12.5 + speedRatio * 7.5;
  const walkArc = isJumpPose
    ? (charId === 'mage' ? -6.5 : -4.5) * (scale / 3)
    : pose === 'cheer'
    ? -Math.abs(Math.sin(time * 9)) * 6 * (scale / 3)
    : isWalking
    ? charId === 'mage'
      ? (-3.8 + Math.sin(time * strideFreq) * 2.2) * (scale / 3) // Floating mage glide!
      : -Math.abs(Math.sin(time * strideFreq)) * 5.2 * (scale / 3) // Snappy archer sprint!
    : Math.sin(time * 3.2 + phaseOff) * (charId === 'mage' ? 2.2 : 1.3);

  const breathe = isWalking
    ? Math.sin(time * strideFreq * 2) * (charId === 'mage' ? 0.02 : 0.05)
    : Math.sin(time * 3.2 + phaseOff) * 0.025;
  const sxFinal = (opts.scaleX || 1) - breathe;
  const syFinal = (opts.scaleY || 1) + breathe;
  const swayRot = isJumpPose
    ? (charId === 'archer' ? (flipX ? -0.14 : 0.14) : Math.sin(time * 5) * 0.04)
    : isWalking
    ? (charId === 'mage' ? Math.sin(time * strideFreq) * 0.028 : Math.sin(time * strideFreq) * 0.075)
    : Math.sin(time * 2.2 + phaseOff) * 0.015;
  const autoLean =
    charId === 'mage'
      ? (speedRatio > 0.25 ? (flipX ? -0.05 : 0.05) * speedRatio : 0)
      : (speedRatio > 0.25 ? (flipX ? -0.15 : 0.15) * speedRatio : 0);

  // 24x24 high-detail sprite scaled cleanly to match hero height (16*scale = 24*(scale*2/3))!
  const hiScale = scale * (16 / 24);
  const wPx = 24 * hiScale;
  const hPx = 24 * hiScale;
  const dir = flipX ? 1 : -1;

  // Unique Jump Ground/Air Signature Effect under feet!
  if (isJumpPose) {
    ctx.save();
    if (charId === 'mage') {
      // Ryuna Jump: Glowing lavender-cyan levitation magic circle under her feet!
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x + wPx * 0.5, y + hPx + 2, 18 + Math.sin(time * 16) * 2, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fill();
    } else if (charId === 'archer') {
      // Kai Jump: Crisp emerald-cyan mirror prism burst ring!
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.88)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + wPx * 0.5, y + hPx - 5);
      ctx.lineTo(x + wPx * 0.5 + 16, y + hPx + 2);
      ctx.lineTo(x + wPx * 0.5, y + hPx + 9);
      ctx.lineTo(x + wPx * 0.5 - 16, y + hPx + 2);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Secondary trailing hair/cape/bandana cloth physics BEHIND character!
  ctx.save();
  if (charId === 'mage') {
    // Ryuna: flowing lavender-indigo long hair & starry cloak ribbon!
    const anchorX = x + (flipX ? wPx * 0.68 : wPx * 0.30);
    const anchorY = y + walkArc + hPx * 0.42;
    for (let seg = 0; seg < 3; seg++) {
      const wv = Math.sin(time * (7.5 + speedRatio * 9) - seg * 0.9) * (2.5 + speedRatio * 4.2);
      ctx.fillStyle = seg === 0 ? '#5b21b6' : seg === 1 ? '#7e22ce' : '#c084fc';
      ctx.fillRect(
        Math.round(anchorX + dir * (2 + seg * (3.2 + speedRatio * 3.2))),
        Math.round(anchorY + wv + seg * 2.2),
        Math.round(dir * (4 + speedRatio * 3)),
        Math.max(3, Math.round(scale * (1.8 - seg * 0.3)))
      );
    }
  } else if (charId === 'archer') {
    // Kai: flowing emerald-cyan prism bandana tail matching hero's bandana!
    const anchorX = x + (flipX ? wPx * 0.72 : wPx * 0.25);
    const anchorY = y + walkArc + hPx * 0.18;
    for (let seg = 0; seg < 3; seg++) {
      const wv = Math.sin(time * (9 + speedRatio * 12) - seg * 0.95) * (2 + speedRatio * 4.5) * ((seg + 1) / 3);
      ctx.fillStyle = seg === 2 ? '#38bdf8' : seg === 1 ? '#6ee7b7' : '#10b981';
      ctx.fillRect(
        Math.round(anchorX + dir * (2 + seg * (3.2 + speedRatio * 3.6))),
        Math.round(anchorY + wv + seg * 0.6),
        Math.round(dir * (3.6 + speedRatio * 3.2)),
        Math.max(2, Math.round(scale * (1.05 - (seg === 2 ? 0.25 : 0))))
      );
    }
  }
  ctx.restore();

  drawPixelSprite(ctx, spriteKey, charId === 'mage' ? 'ally_mage' : 'ally_archer', x, y + walkArc, hiScale, flipX, {
    scaleX: sxFinal,
    scaleY: syFinal,
    rotation: (opts.rotation || 0) + swayRot,
    lean: opts.lean !== undefined ? opts.lean : autoLean,
  });

  // Live signature visual detail overlays!
  ctx.save();
  if (charId === 'mage') {
    // Ryuna (Half-Human Half-Monster Female Mage): starry radial aura, astral crescent halo, staff crystal flare & orbiting starlight!
    const aura = ctx.createRadialGradient(x + wPx * 0.5, y + walkArc + hPx * 0.48, 2, x + wPx * 0.5, y + walkArc + hPx * 0.48, wPx * 0.68);
    aura.addColorStop(0, 'rgba(192, 132, 252, 0.24)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x + wPx * 0.5, y + walkArc + hPx * 0.48, wPx * 0.68, 0, Math.PI * 2);
    ctx.fill();
    const gemX = flipX ? x + wPx * 0.14 : x + wPx * 0.86;
    const gemY = y + walkArc + hPx * 0.14;
    ctx.fillStyle = `rgba(253, 224, 71, ${0.52 + Math.sin(time * 8) * 0.24})`;
    ctx.beginPath();
    ctx.arc(gemX, gemY, 6.5 + Math.sin(time * 8) * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(gemX - 1.5), Math.round(gemY - 5), 3, 10);
    ctx.fillRect(Math.round(gemX - 5), Math.round(gemY - 1.5), 10, 3);
    for (let i = 0; i < 4; i++) {
      const a = time * 2.5 + i * ((Math.PI * 2) / 4);
      const sx = x + wPx * 0.5 + Math.cos(a) * (wPx * 0.56);
      const sy = y + walkArc + hPx * 0.44 + Math.sin(a * 1.35) * 10;
      ctx.fillStyle = i % 3 === 0 ? '#f0abfc' : i % 3 === 1 ? '#38bdf8' : '#fde047';
      ctx.fillRect(Math.round(sx), Math.round(sy), 3.5, 3.5);
    }
  } else if (charId === 'archer') {
    // Kai (Mirror-World-Born Archer): emerald prism aura + 3 orbiting shimmering glass mirror shards & tiny holo-key glint!
    const aura = ctx.createRadialGradient(x + wPx * 0.5, y + walkArc + hPx * 0.48, 2, x + wPx * 0.5, y + walkArc + hPx * 0.48, wPx * 0.64);
    aura.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x + wPx * 0.5, y + walkArc + hPx * 0.48, wPx * 0.64, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = time * 3.1 + i * ((Math.PI * 2) / 3);
      const sx = x + wPx * 0.5 + Math.cos(a) * (wPx * 0.58);
      const sy = y + walkArc + hPx * 0.42 + Math.sin(a) * 10;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 4.2 + i);
      ctx.fillStyle = i === 0 ? '#bae6fd' : i === 1 ? '#34d399' : '#fde047';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
      ctx.restore();
    }
  }
  ctx.restore();
}
