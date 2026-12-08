/**
 * UMRPG 3인 파티 시스템 (델타룬 스타일 전투 & 실시간 필드 캐릭터 교체!)
 * - hero   : 주인공(리키) — 인간 · 육탄전 스킬 + 🪝 그래플링 훅 스윙 + 🔨 오브제 타격 이동
 * - mage   : 류나(여 · 인간×괴물 혼혈족 · Ch.1 중반 합류) — 높은 마력 · 공격/회복 마법 + ✨ 짧은 순간이동
 * - archer : 카이(거울 세계에서 태어난 아이 · Ch.2 중반 합류) — 주인공과 닮은 활 콤보 궁수 + 🏹 활 사격으로 길 생성!
 */

export const PARTY_MEMBERS = {
  hero: {
    id: 'hero',
    name: '리키',
    gender: '남',
    loreKey: 'hero_monster',
    speciesHidden: '인간',
    originHidden: '우리 집',
    bioHidden: '괴한에게 납치된 엄마를 구하기 위해 집의 돌돌이를 들고 모험을 떠난 평범한 소년.',
    species: '인간 (숨겨진 괴물화 각성)',
    origin: '평범한 우리 집',
    weapon: '망치형 돌돌이 & 현실 무기',
    role: '육탄전 · 훅/타격',
    color: '#ef4444',
    accent: '#fca5a5',
    sprite: 'hero_idle',
    palette: 'hero',
    portrait: 'hero',
    fieldSkillName: '🪝 훅 스윙 / 🔨 오브제 타격',
    fieldSkillDesc: 'F키: 갈고리 앵커에 매달려 스윙하거나, 탄성 오브제를 쳐서 멀리 도약!',
    bio: '챕터를 넘기고 비밀 실험실을 거치며 숨겨져 있던 괴물의 힘이 깨어났다는 진실을 알게 되었다. 거울 세계에서 괴물화된 자신과 맞서 싸운다.',
  },
  mage: {
    id: 'mage',
    name: '류나',
    gender: '여',
    loreKey: 'ryuna_hybrid',
    speciesHidden: '??? (알려지지 않음)',
    originHidden: '???',
    bioHidden: '강한 마력을 다루는 신비로운 소녀 마도사. 왼쪽 머리의 작은 뿔과 오드아이에는 아직 알지 못한 비밀이 숨겨져 있는 듯하다...',
    species: '인간 × 괴물 혼혈족 (반인반괴)',
    origin: '인간과 괴물의 경계 마을',
    weapon: '별빛 수정 지팡이',
    role: '고마력 · 공격/회복 마법',
    color: '#a855f7',
    accent: '#f0abfc',
    sprite: 'ally_mage',
    palette: 'ally_mage',
    portrait: 'ally_mage',
    fieldSkillName: '✨ 짧은 순간이동',
    fieldSkillDesc: 'F키: 마력으로 짧게 순간이동하여 레이저·틈새·벽 너머를 돌파!',
    bio: '인간과 괴물 두 종족의 피를 함께 이어받은 소녀 마도사. 왼쪽 머리의 작은 보라빛 크리스탈 뿔과 하늘·보라 오드아이가 특징이며, 주인공이 괴물화되는 고통을 누구보다 깊이 공감한다.',
  },
  archer: {
    id: 'archer',
    name: '카이',
    gender: '남',
    loreKey: 'kai_mirror',
    speciesHidden: '??? (알려지지 않음)',
    originHidden: '???',
    bioHidden: '주인공과 묘하게 닮은 열혈 활잡이 소년. 빛나는 수정 활과 주위를 맴도는 유리 조각의 정체는 아직 알 수 없다...',
    species: '거울 세계의 아이 (프리즘 출생)',
    origin: '끝없는 거울 세계',
    weapon: '거울 프리즘 수정궁 & 홀로그램 키보드',
    role: '⌨️ 키보드 버프·디버프 / 활',
    color: '#10b981',
    accent: '#6ee7b7',
    sprite: 'ally_archer',
    palette: 'ally_archer',
    portrait: 'ally_archer',
    fieldSkillName: '🏹 마력 화살 사격 (마력 8)',
    fieldSkillDesc: 'F키: 마력(TP)을 소비해 빛의 화살을 쏴 과녁(🎯)을 맞춘다! 거울 세계에서는 카이만 정상 방향으로 움직인다!',
    bio: '차원의 틈 너머 [거울 세계]에서 태어난 소년 궁수. 전투 중 홀로그램 키보드를 펼쳐 몬스터에게 강력한 디버프를 걸고 우리 팀을 버프해 준다! 거울 세계에서는 카이만 똑바로 움직이며, 화살은 마력(TP)을 소비한다.',
  },
  glitch: {
    id: 'glitch',
    name: 'ERR-00',
    gender: '???',
    loreKey: 'glitch_secret',
    speciesHidden: '⚠️ 치명적 오류 개체 (SECRET)',
    originHidden: '0x00FF 깨진 메모리 섹터',
    bioHidden: '파티 인원 한계(3명)를 깨고 강제로 합류한 정체불명의 비밀 오류 동료.',
    species: '⚠️ 치명적 오류 개체 (SECRET)',
    origin: '0x00FF 깨진 메모리 섹터',
    weapon: '손상된 코드 칼날 [NULL_PTR]',
    role: '비밀 동료 · 극한 난이도 & 압도적 화력',
    color: '#f43f5e',
    accent: '#22d3ee',
    sprite: 'ally_glitch',
    palette: 'ally_glitch',
    portrait: 'ally_glitch',
    fieldSkillName: '👾 글리치 위상 도약',
    fieldSkillDesc: 'F키: 코드 오류를 일으켜 벽·틈새·레이저를 무시하고 앞으로 순간 돌파! (이동속도 1.35×)',
    bio: '파티 한계를 깨고 세계에 강제 접속한 비밀 오류 동료. 함께하는 순간 곳곳에 에러가 터지고 적의 체력·공격·탄막 속도가 극한으로 폭주하지만, 아군 전체 화력이 1.4배로 치솟고 ERR-00 본인은 압도적인 파괴력을 발휘한다!',
  },
};

export const PARTY_ORDER = ['hero', 'mage', 'archer', 'glitch'];

/**
 * 전투 스킬 & 델타룬 시너지 콤보 목록 (밸런스 너프 + 한 챕터당 1개 습득 + 조합 발견 시너지!)
 * - unlockChapter: 일반 스킬은 챕터 1~8마다 정확히 1개씩 순차 해금!
 * - isSynergy + comboRecipes: 시너지 스킬은 같은 턴에 특정 스킬들을 함께 예약해 조합하면 발견 & 영구 해금!
 */
export const BATTLE_SKILLS = [
  // Ch.1 해금 (리키)
  {
    id: 'hero_breaker',
    owner: 'hero',
    unlockChapter: 1,
    requiredMembers: ['hero'],
    name: '🥊 돌돌이 강타',
    tpCost: 22,
    anim: 'melee_smash',
    power: 1.18,
    defDown: 1,
    desc: '[Ch.1 습득] 돌진 정면 강타 + 적 방어 소폭 하락',
  },
  // Ch.2 해금 (류나)
  {
    id: 'mage_star_bolt',
    owner: 'mage',
    unlockChapter: 2,
    requiredMembers: ['mage'],
    name: '✨ 성운 마력탄 (류나)',
    tpCost: 24,
    anim: 'mage_cast',
    power: 1.24,
    pierce: true,
    desc: '[Ch.2 습득] 방어 무시 별빛 마력탄 (단일 마법 피해)',
  },
  // Ch.3 해금 (카이 — 홀로그램 키보드 버프 & 디버프!)
  {
    id: 'archer_combo_volley',
    owner: 'archer',
    unlockChapter: 3,
    requiredMembers: ['archer'],
    name: '⌨️ [키보드] 팀 공격·속도 버프 & 적 약화 (카이)',
    tpCost: 22,
    anim: 'kai_keyboard',
    atkTurns: 3,
    speedTurns: 2,
    defDown: 3,
    atkDown: 2,
    desc: '[Ch.3 습득] 홀로그램 키보드를 펼쳐 아군 공격·속도 버프 + 몬스터 방어·공격 디버프!',
  },
  // Ch.4 해금 (류나)
  {
    id: 'mage_heal_light',
    owner: 'mage',
    unlockChapter: 4,
    requiredMembers: ['mage'],
    name: '💚 치유의 빛 (류나)',
    tpCost: 28,
    anim: 'mage_heal',
    heal: 34,
    defTurns: 1,
    desc: '[Ch.4 습득] 파티 HP +34 회복 + 1턴 별빛 방어 강화',
  },
  // Ch.5 해금 (리키)
  {
    id: 'hero_guard_stance',
    owner: 'hero',
    unlockChapter: 5,
    requiredMembers: ['hero'],
    name: '🛡️ 철벽 기합',
    tpCost: 20,
    anim: 'buff',
    heal: 16,
    defTurns: 2,
    shieldHits: 1,
    desc: '[Ch.5 습득] HP +16 회복 + 2턴 방어 강화 + 1회 반감 방어막',
  },
  // Ch.6 해금 (리키)
  {
    id: 'hero_cyclone',
    owner: 'hero',
    unlockChapter: 6,
    requiredMembers: ['hero'],
    name: '🌪️ 육탄 3연 회전격',
    tpCost: 30,
    anim: 'melee_combo',
    hits: 3,
    power: 1.38,
    desc: '[Ch.6 습득] 몸을 날려 3연속으로 몰아치는 육탄 콤보 타격',
  },
  // Ch.7 해금 (카이 — 홀로그램 키보드 방벽 & 적 슬로우 패치!)
  {
    id: 'archer_mirror_shot',
    owner: 'archer',
    unlockChapter: 7,
    requiredMembers: ['archer'],
    name: '⌨️ [키보드] 팀 방벽·회복 & 적 슬로우 (카이)',
    tpCost: 26,
    anim: 'kai_keyboard',
    heal: 22,
    defTurns: 3,
    shieldHits: 2,
    atkDown: 3,
    slowTurns: 2,
    desc: '[Ch.7 습득] 키보드를 펼쳐 아군 HP+22·방어·보호막 버프 + 몬스터 공격 하락·탄막 슬로우 디버프!',
  },
  // Ch.8 해금 (류나)
  {
    id: 'mage_astral_barrier',
    owner: 'mage',
    unlockChapter: 8,
    requiredMembers: ['mage'],
    name: '🌙 별빛 성운 결계 (류나)',
    tpCost: 30,
    anim: 'mage_heal',
    heal: 24,
    defTurns: 2,
    shieldHits: 1,
    atkDown: 1,
    desc: '[Ch.8 습득] HP +24 회복 + 2턴 결계 방어 + 적 공격 약화',
  },

  // 카이 고유 홀로그램 키보드 (몬스터 풀 디버프 + 우리 팀 올 버프 + 시스템 해킹 해제!)
  {
    id: 'archer_system_override',
    owner: 'archer',
    isSystemSkill: true,
    requiredMembers: ['archer'],
    name: '⌨️ [키보드] 팀 올 버프 & 적 풀 디버프 (카이)',
    tpCost: 24,
    anim: 'kai_keyboard',
    atkTurns: 3,
    defTurns: 3,
    speedTurns: 2,
    shieldHits: 1,
    defDown: 3,
    atkDown: 3,
    slowTurns: 2,
    counterHack: true,
    desc: '[카이 고유 키보드 기술!] 홀로그램 키보드를 펼쳐 우리 팀 공·방·속·방벽 버프 + 몬스터 공·방·속 디버프 & 해킹 해제!!',
  },

  // ===== 조합으로 발견하는 비밀 시너지 스킬 (발견 전엔 비공개!) =====
  {
    id: 'synergy_warp_strike',
    owner: 'synergy',
    isSynergy: true,
    requiredMembers: ['hero', 'mage'],
    comboRecipes: [
      ['hero_breaker', 'mage_star_bolt'],
      ['hero_cyclone', 'mage_star_bolt'],
    ],
    comboHint: '리키의 [육탄 강타 계열] + 류나의 [성운 마력탄]',
    name: '⚡ [시너지] 차원 워프 스매시!',
    tpCost: 42,
    anim: 'synergy_warp',
    power: 1.72,
    pierce: true,
    atkDown: 1,
    desc: '류나가 포털로 주인공을 순간이동시켜 적중시키는 방어 무시 협공!',
  },
  {
    id: 'synergy_star_aegis',
    owner: 'synergy',
    isSynergy: true,
    requiredMembers: ['hero', 'mage'],
    comboRecipes: [
      ['hero_guard_stance', 'mage_heal_light'],
      ['hero_guard_stance', 'mage_astral_barrier'],
    ],
    comboHint: '리키의 [철벽 기합] + 류나의 [치유/결계 마법]',
    name: '🛡️ [시너지] 성운 수호진!',
    tpCost: 40,
    anim: 'mage_heal',
    heal: 42,
    defTurns: 3,
    shieldHits: 2,
    desc: '철벽 기합과 별빛 마력이 공명! HP +42 회복 + 3턴 방어 + 2회 보호막!',
  },
  {
    id: 'synergy_triple_storm',
    owner: 'synergy',
    isSynergy: true,
    requiredMembers: ['hero', 'mage', 'archer'],
    comboRecipes: [
      ['hero_breaker', 'mage_star_bolt', 'archer_combo_volley'],
      ['hero_cyclone', 'mage_star_bolt', 'archer_combo_volley'],
      ['hero_breaker', 'mage_star_bolt', 'archer_mirror_shot'],
      ['hero_cyclone', 'mage_star_bolt', 'archer_mirror_shot'],
    ],
    comboHint: '리키 [강타/회전격] + 류나 [성운 마력탄] + 카이 [활 사격]',
    name: '🌟 [3인 시너지] 워프 애로우 스매시!!',
    tpCost: 56,
    anim: 'synergy_triple',
    hits: 5,
    power: 2.15,
    pierce: true,
    heal: 18,
    desc: '워프 포털 + 거울 화살 연사 + 육탄 마무리! 3인 합동 필살기!',
  },
  // ===== 👾 비밀 오류 동료 ERR-00 전용 초화력 스킬! =====
  {
    id: 'glitch_corrupt_slash',
    owner: 'glitch',
    isSystemSkill: true,
    requiredMembers: ['glitch'],
    name: '👾 [ERR] 메모리 파쇄 4연격',
    tpCost: 26,
    anim: 'glitch_burst',
    hits: 4,
    power: 2.15,
    pierce: true,
    desc: '[비밀 동료 전용] 적의 방어를 완전히 무시하는 4연속 오류 난도질!!',
  },
  {
    id: 'glitch_null_collapse',
    owner: 'glitch',
    isSystemSkill: true,
    requiredMembers: ['glitch'],
    name: '💀 [ERR] 0xFF 시스템 붕괴',
    tpCost: 42,
    anim: 'glitch_burst',
    hits: 1,
    power: 3.15,
    pierce: true,
    defDown: 4,
    desc: '[비밀 동료 전용] 치명적 오류 폭발로 적을 초토화 + 방어력 대폭 파괴!!',
  },
  {
    id: 'synergy_glitch_override',
    owner: 'synergy',
    isSynergy: true,
    requiredMembers: ['glitch', 'archer'],
    comboRecipes: [
      ['glitch_corrupt_slash', 'archer_combo_volley'],
      ['glitch_null_collapse', 'archer_combo_volley'],
      ['glitch_corrupt_slash', 'archer_mirror_shot'],
      ['glitch_null_collapse', 'archer_mirror_shot'],
      ['glitch_corrupt_slash', 'kai_system_hack'],
    ],
    comboHint: 'ERR-00 [오류 스킬] + 카이 [활 사격 / 시스템 해킹]',
    name: '💥 [시너지] 0xDEAD 차원 붕괴 오버라이드!!',
    tpCost: 48,
    anim: 'glitch_burst',
    hits: 6,
    power: 3.55,
    pierce: true,
    desc: '거울 코드와 치명적 오류의 합동 폭주! 6연속 방어 무시 극딜!!',
  },
];

export const CHAPTER_SKILL_MAP = BATTLE_SKILLS.filter((s) => !s.isSynergy && !s.isSystemSkill && s.unlockChapter).reduce((acc, s) => {
  acc[s.unlockChapter] = s;
  return acc;
}, {});

export const SYNERGY_SKILLS = BATTLE_SKILLS.filter((s) => s.isSynergy);

/**
 * 현재 챕터(1~8)까지 습득한 일반 스킬인지 판별 (한 챕터당 1개!)
 */
export function getUnlockedChapterNum(playerState) {
  if (!playerState) return 1;
  const rawCh = typeof playerState.chapter === 'number' ? playerState.chapter : 1;
  const maxCleared = Array.isArray(playerState.clearedChapters) && playerState.clearedChapters.length
    ? Math.max(...playerState.clearedChapters) + 1
    : 1;
  const maxLearned = Array.isArray(playerState.learnedSkills)
    ? playerState.learnedSkills.reduce((mx, sid) => {
        const sk = BATTLE_SKILLS.find((s) => s.id === sid);
        return Math.max(mx, sk?.unlockChapter || 1);
      }, 1)
    : 1;
  // Ch.0 (epilogue) counts as having completed all 8 chapters!
  if (rawCh === 0) return 8;
  return Math.max(1, Math.min(8, Math.max(rawCh, maxCleared, maxLearned)));
}

export function isSkillUnlockedForState(skill, playerState) {
  if (!skill) return false;
  const party = Array.isArray(playerState?.party) && playerState.party.length ? playerState.party : ['hero'];
  if (!skill.requiredMembers.every((m) => party.includes(m))) return false;
  if (skill.isSystemSkill) return true;
  if (skill.isSynergy) {
    const disc = Array.isArray(playerState?.discoveredSynergies) ? playerState.discoveredSynergies : [];
    return disc.includes(skill.id);
  }
  const chNum = getUnlockedChapterNum(playerState);
  const learned = Array.isArray(playerState?.learnedSkills) ? playerState.learnedSkills : [];
  return (skill.unlockChapter || 1) <= chNum || learned.includes(skill.id);
}

/**
 * 같은 턴에 예약된 스킬 조합이 시너지 레시피와 일치하는지 검사 (3인 조합 우선 매칭!)
 */
export function matchSynergyCombo(queuedActions = []) {
  const skillActs = queuedActions
    .map((a, idx) => ({ act: a, idx }))
    .filter((entry) => entry.act.type === 'skill' && entry.act.payload);
  if (skillActs.length < 2) return null;

  // Check 3-member synergies first, then 2-member synergies!
  const sortedSynergies = [...SYNERGY_SKILLS].sort(
    (a, b) => (b.requiredMembers?.length || 0) - (a.requiredMembers?.length || 0)
  );
  for (const syn of sortedSynergies) {
    for (const recipe of syn.comboRecipes || []) {
      const matchedIndices = [];
      let allFound = true;
      for (const reqSkillId of recipe) {
        const found = skillActs.find(
          (entry) => entry.act.payload === reqSkillId && !matchedIndices.includes(entry.idx)
        );
        if (!found) {
          allFound = false;
          break;
        }
        matchedIndices.push(found.idx);
      }
      if (allFound) {
        return {
          synergy: syn,
          matchedIndices,
          recipeSkillNames: recipe.map((id) => BATTLE_SKILLS.find((s) => s.id === id)?.name || id),
        };
      }
    }
  }
  return null;
}
