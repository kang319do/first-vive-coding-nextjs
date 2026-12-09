export const SAVE_KEY = 'umrpg-save-v6';
export const META_KEY = 'umrpg-meta-v1';

// Genocide 1-hit immunity: Clockknight (Ch.2), Mirror Monster Self (Ch.7 forced duel), Monster Ryuna (Ch.8/Genocide), and Mom (Ch.8 Genocide Final Boss!)
export const GENOCIDE_IMMUNE_BOSSES = ['clockknight_boss', 'mirror_monster_self', 'ryuna_monster_boss', 'mom_boss_genocide'];

export function createInitialPlayerState(playerName = '리키') {
  return {
    name: playerName || '리키',
    chapter: 1,
    roomId: 'ch1_home',
    lastSaveRoom: 'ch1_home',
    lastSaveX: 140,
    lastSaveY: 260,
    level: 1,
    exp: 0,
    nextExp: 45,
    hp: 95,
    maxHp: 95,
    tp: 20,
    gold: 0,
    kills: 0,
    spares: 0,
    clearedChapters: [],
    chapterBonusAtk: 0,
    monsterStage: 0, // Hidden! 0(Ch.1) -> 1(Ch.2) -> 2(Ch.3) -> 3(Ch.4~5) -> 4(Ch.6 lab experiment peak!) -> weakened in Ch.7!
    weakenedByMirror: false,
    manaWhispersSeen: [],
    weaponId: 'doldoli',
    weapons: ['doldoli'],
    armorId: 'hoodie',
    armors: ['hoodie'],
    inventory: {
      bandage: 2,
      onigiri: 1,
    },
    relics: [],
    openedChests: [],
    solvedPuzzles: [],
    activatedTargets: [],
    discoveredLore: [], // 'hero_monster' | 'ryuna_hybrid' | 'kai_mirror'
    learnedSkills: ['hero_breaker'], // 1 skill learned per chapter (Ch.1 ~ Ch.8)!
    discoveredSynergies: [], // Discovered by combining specific skills on the same turn!
    party: ['hero'],
    activeChar: 'hero',
    defeatedAmbushes: [],
    visitedRooms: ['ch1_home'],
    error404Count: 0,
    hasHoverboard: false,
    foundHiddenClues: [],
    unlockedHiddenBosses: [],
    tutorialStep: 0,
    playTimeSec: 0,
    endingReached: null, // 'pacifist' | 'neutral' | 'genocide'
  };
}

export function getPlayerRoute(state) {
  if (!state) return 'pacifist';
  const kills = state.kills || 0;
  const spares = state.spares || 0;
  if (kills === 0) return 'pacifist';
  if (spares === 0 && kills >= 2) return 'genocide';
  return 'neutral';
}

/**
 * 챕터가 끝날 때마다 주인공은 더 강해지지만, 본인도 모르게 점점 괴물이 되어간다!
 * Ch.6 실험실에서 괴물화가 정점(4단계)에 달했다가, Ch.7 거울 세계에서 괴물화된 나를 죽이면
 * 고통과 함께 몸이 약해지며(weakenedByMirror) 괴물의 힘이 빠져나간다!
 */
export function getMonsterStage(state) {
  if (!state) return 0;
  if (state.weakenedByMirror) return 1; // Weakened & returning to human after killing Mirror Self in Ch.8!
  const ch = typeof state.chapter === 'number' ? state.chapter : 1;
  const fromChapter = ch >= 7 ? 4 : Math.max(0, Math.min(3, ch - 1));
  return Math.max(state.monsterStage || 0, fromChapter);
}

export function applyChapterGrowth(state, newChapter) {
  if (!state || typeof newChapter !== 'number' || newChapter <= 1 || newChapter > 6) return null;
  state.clearedChapters = state.clearedChapters || [];
  const clearedCh = newChapter - 1;
  if (state.clearedChapters.includes(clearedCh)) return null;

  state.clearedChapters.push(clearedCh);
  const atkGains = { 1: 2, 2: 3, 3: 3, 4: 4, 5: 4 };
  const hpGains = { 1: 20, 2: 24, 3: 28, 4: 34, 5: 40 };
  const gainedAtk = atkGains[clearedCh] || 2;
  const gainedHp = hpGains[clearedCh] || 20;

  state.chapterBonusAtk = (state.chapterBonusAtk || 0) + gainedAtk;
  state.maxHp += gainedHp;
  state.hp = state.maxHp;
  state.monsterStage = Math.max(state.monsterStage || 0, clearedCh >= 5 ? 4 : Math.min(3, clearedCh));

  return { clearedCh, gainedAtk, gainedHp, stage: state.monsterStage };
}

/**
 * Ch.7 거울 세계에서 [괴물화된 나]를 죽였을 때:
 * 그동안 강해졌던 괴물의 힘이 빠져나가며 오히려 약해지고 고통을 겪는다!
 */
export function applyMirrorWeakening(state) {
  if (!state || state.weakenedByMirror) return null;
  state.weakenedByMirror = true;
  const lostAtk = Math.max(12, Math.round((state.chapterBonusAtk || 0) * 0.65));
  const lostHp = Math.min(80, Math.max(35, state.maxHp - 110));
  state.chapterBonusAtk = Math.max(0, (state.chapterBonusAtk || 0) - lostAtk);
  state.maxHp = Math.max(100, state.maxHp - lostHp);
  state.hp = Math.min(state.maxHp, Math.max(45, Math.round(state.maxHp * 0.65)));
  state.monsterStage = 1;
  return { lostAtk, lostHp };
}

export function applyExpGain(state, expGain, goldGain, isSpare = false) {
  state.gold += goldGain;
  if (isSpare) {
    // Pacifist/Spare: NO LV gain (classic Undertale challenge! Small maxHP resilience on boss spares handled separately)
    return false;
  }
  state.exp += expGain;
  let leveledUp = false;
  while (state.exp >= state.nextExp) {
    state.exp -= state.nextExp;
    state.level += 1;
    state.nextExp = Math.round(state.nextExp * 1.42 + 18);
    state.maxHp += 18;
    state.hp = state.maxHp;
    leveledUp = true;
  }
  return leveledUp;
}

export function saveGame(state) {
  try {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...state, savedAt: Date.now() })
    );
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.roomId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearRunSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function loadMeta() {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return { clearedEndings: [], lastEnding: null, totalClears: 0, visitedChapters: [] };
    const parsed = JSON.parse(raw);
    return {
      clearedEndings: Array.isArray(parsed?.clearedEndings) ? parsed.clearedEndings : [],
      lastEnding: parsed?.lastEnding || null,
      totalClears: parsed?.totalClears || 0,
      visitedChapters: Array.isArray(parsed?.visitedChapters) ? parsed.visitedChapters : [],
    };
  } catch {
    return { clearedEndings: [], lastEnding: null, totalClears: 0, visitedChapters: [] };
  }
}

export function recordVisitedChapterInMeta(chapter) {
  if (
    chapter === null ||
    chapter === undefined ||
    chapter === 'shop' ||
    chapter === 'side_ryuna' ||
    chapter === 'side_kai'
  ) {
    return loadMeta();
  }
  const meta = loadMeta();
  const list = Array.isArray(meta.visitedChapters) ? [...meta.visitedChapters] : [];
  if (!list.includes(chapter)) {
    list.push(chapter);
    meta.visitedChapters = list;
    saveMeta(meta);
  }
  return meta;
}

export function saveMeta(meta) {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}

export function recordEndingInMeta(endingType) {
  const meta = loadMeta();
  if (endingType && !meta.clearedEndings.includes(endingType)) {
    meta.clearedEndings.push(endingType);
  }
  meta.lastEnding = endingType || meta.lastEnding;
  meta.totalClears = (meta.totalClears || 0) + 1;
  saveMeta(meta);
  return meta;
}

export function resetWorldAfterGenocide() {
  const meta = loadMeta();
  meta.lastEnding = null;
  saveMeta(meta);
  clearRunSave();
  return meta;
}

const ROOM_TO_CHAPTER = {
  ch0_epilogue: 0,
  ch1_home: 1,
  ch1_laundry: 1,
  ch2_park: 2,
  ch3_mountain: 3,
  ch9_tv_studio: 4,
  ch4_hideout: 5,
  ch5_training: 6,
  ch6_lab: 7,
  ch7_mirror: 8,
  ch8_finale: 9,
  ch_void: 'void',
};

const CHAPTER_DISPLAY_NAMES = {
  0: 'Ch.0 평화로운 아침',
  1: 'Ch.1 우리 집',
  2: 'Ch.2 밤의 공원',
  3: 'Ch.3 험준한 산',
  4: 'Ch.4 생방송 TV 스튜디오',
  5: 'Ch.5 괴한의 아지트',
  6: 'Ch.6 숨겨진 수련장',
  7: 'Ch.7 비밀 마력 실험실',
  8: 'Ch.8 거울 세계',
  9: 'Ch.9 최후의 심판장',
  void: 'Ch.??? 침묵의 공허',
};

/**
 * 챕터의 이름은 가 본 곳만 알려준다! (미방문 챕터는 🔒 Ch.X ???로 비공개!)
 * + 엔딩마다 챕터가 추가되거나 사라지는 메타 월드 규칙
 */
export function getChapterWorldStatus(meta, visitedRooms = []) {
  const last = meta?.lastEnding || null;
  const cleared = meta?.clearedEndings || [];
  const visitedSet = new Set(Array.isArray(meta?.visitedChapters) ? meta.visitedChapters : []);
  if (Array.isArray(visitedRooms)) {
    for (const rId of visitedRooms) {
      if (ROOM_TO_CHAPTER[rId] !== undefined) visitedSet.add(ROOM_TO_CHAPTER[rId]);
    }
  }

  const labelFor = (chId, allowAlways = false) => {
    if (allowAlways || visitedSet.has(chId)) return CHAPTER_DISPLAY_NAMES[chId] || `Ch.${chId}`;
    return chId === 'void' ? 'Ch.??? ???' : `🔒 Ch.${chId} ???`;
  };
  const isUnvisited = (chId) => !visitedSet.has(chId);

  if (last === 'genocide') {
    return {
      mode: 'genocide',
      banner: '💀 몰살 엔딩의 여파: 모든 챕터가 사라지고, 오직 [Ch.??? 침묵의 공허]만 남았다...',
      startRoom: 'ch_void',
      chapters: [
        { id: 1, label: 'Ch.1~9', status: 'vanished', note: '소멸됨' },
        { id: 'void', label: 'Ch.??? 침묵의 공허', status: 'added', roomId: 'ch_void', note: '몰살 세계' },
      ],
    };
  }

  if (last === 'pacifist') {
    return {
      mode: 'pacifist',
      banner: '💛 불살 엔딩의 기적: [Ch.0 평화로운 아침]이 추가되고 어두운 챕터들은 정화되어 사라졌다!',
      startRoom: 'ch1_home',
      chapters: [
        { id: 0, label: 'Ch.0 평화로운 아침', status: 'added', roomId: 'ch0_epilogue', note: '불살 추가 챕터!' },
        ...[1, 2, 3, 4, 5, 6].map((n) => ({
          id: n,
          label: labelFor(n),
          status: 'normal',
          unvisited: isUnvisited(n),
          roomId: n === 1 ? 'ch1_home' : n === 4 ? 'ch9_tv_studio' : undefined,
        })),
        { id: 7, label: labelFor(7), status: 'vanished', note: '정화되어 사라짐' },
        { id: 8, label: labelFor(8), status: 'normal', unvisited: isUnvisited(8), roomId: 'ch7_mirror' },
        { id: 9, label: labelFor(9), status: 'vanished', note: '정화되어 사라짐' },
      ],
    };
  }

  if (last === 'neutral') {
    return {
      mode: 'neutral',
      banner: '⚖️ 노말 엔딩 달성! 가 보았던 챕터들의 기억 회랑이 열렸다!',
      startRoom: 'ch1_home',
      chapters: [
        ...[1, 2, 3, 4, 5, 6].map((n) => ({
          id: n,
          label: labelFor(n),
          status: 'normal',
          unvisited: isUnvisited(n),
          roomId: n === 4 ? 'ch9_tv_studio' : 'ch1_home',
        })),
        { id: 7, label: labelFor(7), status: 'added', unvisited: isUnvisited(7), roomId: 'ch6_lab', note: '바로 진입!' },
        { id: 8, label: labelFor(8), status: 'added', unvisited: isUnvisited(8), roomId: 'ch7_mirror', note: '바로 진입!' },
        { id: 9, label: labelFor(9), status: 'added', unvisited: isUnvisited(9), roomId: 'ch8_finale', note: '바로 진입!' },
      ],
    };
  }

  return {
    mode: 'default',
    banner:
      cleared.length > 0
        ? '✨ 복원된 세계 — 다시 처음부터 새로운 여정을 시작할 수 있습니다!'
        : '미지의 챕터들을 탐험하며 엄마를 구하러 떠나자! (가 본 챕터의 이름만 공개됩니다)',
    startRoom: 'ch1_home',
    chapters: [
      { id: 1, label: labelFor(1), status: 'normal', unvisited: isUnvisited(1), roomId: 'ch1_home' },
      { id: 2, label: labelFor(2), status: 'normal', unvisited: isUnvisited(2), roomId: 'ch2_park' },
      { id: 3, label: labelFor(3), status: 'normal', unvisited: isUnvisited(3), roomId: 'ch3_mountain' },
      { id: 4, label: labelFor(4), status: 'normal', unvisited: isUnvisited(4), roomId: 'ch9_tv_studio' },
      { id: 5, label: labelFor(5), status: 'normal', unvisited: isUnvisited(5), roomId: 'ch4_hideout' },
      { id: 6, label: labelFor(6), status: 'normal', unvisited: isUnvisited(6), roomId: 'ch5_training' },
      { id: 7, label: labelFor(7), status: 'normal', unvisited: isUnvisited(7), roomId: 'ch6_lab' },
      { id: 8, label: labelFor(8), status: 'normal', unvisited: isUnvisited(8), roomId: 'ch7_mirror' },
      { id: 9, label: labelFor(9), status: 'normal', unvisited: isUnvisited(9), roomId: 'ch8_finale' },
    ],
  };
}
