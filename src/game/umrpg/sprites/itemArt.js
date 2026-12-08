/**
 * UMRPG 전 아이템·무기·방어구·유물·호버보드 고유 HD 픽셀 일러스트 렌더러
 * (글자 대신 실제 물건 생김새 그림을 캔버스 & UI 아이콘으로 선명하게 그려줍니다!)
 */

const itemUrlCache = new Map();

function drawBoxedBg(ctx, s, accent = '#38bdf8') {
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, '#131b35');
  g.addColorStop(1, '#070b18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = `${accent}26`;
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

export function drawItemIllustration(ctx, itemId, x, y, size = 44, withFrame = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const u = size / 16; // 16x16 logical HD pixel grid scaled crisply!
  const px = (gx, gy, gw, gh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(gx * u), Math.round(gy * u), Math.max(1, Math.round(gw * u)), Math.max(1, Math.round(gh * u)));
  };

  if (withFrame) {
    drawBoxedBg(ctx, size, '#38bdf8');
  }

  switch (itemId) {
    // ===== WEAPONS =====
    case 'doldoli':
    case 'golden_doldoli':
    case 'rubber_mallet': {
      const isGold = itemId === 'golden_doldoli';
      const isRubber = itemId === 'rubber_mallet';
      const head = isGold ? '#fde047' : isRubber ? '#f97316' : '#f8fafc';
      const hi = isGold ? '#ffffff' : isRubber ? '#fed7aa' : '#ffffff';
      const shade = isGold ? '#d97706' : isRubber ? '#c2410c' : '#cbd5e1';
      const grip = isGold ? '#a855f7' : isRubber ? '#fde047' : '#38bdf8';
      // Roller/mallet head
      px(3, 2, 10, 6, '#090914');
      px(4, 3, 8, 4, head);
      px(4, 3, 8, 1, hi);
      px(4, 6, 8, 1, shade);
      if (isGold) {
        px(2, 1, 1, 1, '#fde047');
        px(13, 1, 1, 1, '#e879f9');
        px(14, 5, 1, 1, '#fef08a');
      }
      // Stem & angled handle
      px(7, 8, 2, 2, '#64748b');
      px(6, 9, 3, 2, '#090914');
      px(5, 10, 3, 2, grip);
      px(4, 11, 3, 2, grip);
      px(3, 12, 3, 2, '#090914');
      px(4, 12, 2, 1, '#ffffff');
      break;
    }
    case 'frying_pan': {
      // Heavy cast-iron skillet
      px(4, 2, 9, 9, '#090914');
      px(5, 3, 7, 7, '#475569');
      px(6, 4, 5, 5, '#1e293b');
      px(6, 4, 2, 1, '#cbd5e1');
      px(5, 3, 7, 1, '#94a3b8');
      // Skillet handle
      px(3, 10, 3, 2, '#090914');
      px(2, 11, 3, 2, '#f97316');
      px(1, 12, 2, 2, '#9a3412');
      break;
    }
    case 'umbrella_sword': {
      // Sky-blue sleek umbrella blade
      px(11, 1, 2, 2, '#e2e8f0');
      px(9, 2, 3, 3, '#38bdf8');
      px(7, 4, 4, 4, '#2563eb');
      px(5, 6, 4, 4, '#60a5fa');
      px(8, 3, 2, 1, '#ffffff');
      // Handle & J-hook
      px(4, 10, 2, 2, '#334155');
      px(2, 11, 3, 2, '#f59e0b');
      px(2, 13, 2, 2, '#b45309');
      px(4, 13, 1, 2, '#f59e0b');
      break;
    }
    case 'hiking_spear': {
      // Titanium trekking spear
      px(12, 1, 2, 2, '#f8fafc');
      px(10, 2, 3, 3, '#34d399');
      px(8, 5, 2, 2, '#10b981');
      px(6, 7, 2, 2, '#94a3b8');
      px(4, 9, 2, 2, '#cbd5e1');
      px(2, 11, 3, 3, '#fbbf24');
      px(1, 13, 2, 2, '#0f172a');
      break;
    }
    case 'wrench_hammer':
    case 'meteor_wrench': {
      const isMeteor = itemId === 'meteor_wrench';
      // Heavy wrench / meteor warhammer
      px(7, 1, 7, 6, '#090914');
      px(8, 2, 5, 4, isMeteor ? '#f43f5e' : '#facc15');
      px(8, 2, 5, 1, '#fef08a');
      if (!isMeteor) px(11, 3, 2, 2, '#090914'); // wrench notch
      else px(10, 3, 2, 2, '#fde047'); // meteor star core
      // Shaft
      px(6, 6, 3, 3, '#64748b');
      px(4, 8, 3, 3, '#94a3b8');
      px(2, 10, 3, 3, isMeteor ? '#fb923c' : '#ef4444');
      px(1, 12, 3, 3, '#090914');
      break;
    }
    case 'spark_broom': {
      // Violet magic broom with lightning bristles
      px(2, 11, 3, 3, '#7e22ce');
      px(4, 9, 3, 3, '#a855f7');
      px(6, 7, 3, 3, '#c084fc');
      px(8, 4, 4, 4, '#f59e0b');
      px(10, 2, 4, 5, '#fde047');
      px(12, 1, 2, 2, '#ffffff');
      px(9, 1, 2, 1, '#38bdf8');
      break;
    }
    case 'mirror_bow_blade': {
      // Twin emerald-cyan prism blades
      px(2, 2, 2, 2, '#ffffff');
      px(3, 3, 3, 3, '#34d399');
      px(5, 5, 3, 3, '#10b981');
      px(12, 2, 2, 2, '#ffffff');
      px(10, 3, 3, 3, '#38bdf8');
      px(8, 5, 3, 3, '#0284c7');
      px(6, 8, 4, 2, '#fde047');
      px(4, 10, 2, 4, '#0f766e');
      px(10, 10, 2, 4, '#0369a1');
      break;
    }
    case 'starlight_bat': {
      // Big tactical flashlight with glowing star beam
      px(10, 1, 5, 5, 'rgba(253, 224, 71, 0.55)');
      px(11, 2, 3, 3, '#fef08a');
      px(7, 4, 4, 4, '#38bdf8');
      px(8, 5, 2, 2, '#ffffff');
      px(4, 7, 4, 4, '#1e3a8a');
      px(2, 10, 4, 4, '#0f172a');
      px(3, 11, 2, 1, '#facc15');
      break;
    }

    // ===== ARMORS =====
    case 'hoodie': {
      px(5, 2, 6, 3, '#991b1b');
      px(6, 3, 4, 2, '#ef4444');
      px(2, 5, 12, 8, '#090914');
      px(3, 6, 10, 7, '#ef4444');
      px(3, 6, 10, 1, '#fca5a5');
      px(6, 9, 4, 3, '#b91c1c');
      px(7, 6, 1, 3, '#ffffff');
      px(9, 6, 1, 3, '#ffffff');
      break;
    }
    case 'padded_vest': {
      px(3, 3, 10, 11, '#090914');
      px(4, 4, 8, 9, '#0284c7');
      px(4, 5, 8, 2, '#38bdf8');
      px(4, 8, 8, 2, '#38bdf8');
      px(4, 11, 8, 2, '#0369a1');
      px(7, 4, 2, 9, '#e2e8f0');
      break;
    }
    case 'pot_helmet': {
      // Shiny golden pot helmet with side handles
      px(1, 7, 2, 3, '#b45309');
      px(13, 7, 2, 3, '#b45309');
      px(3, 4, 10, 9, '#090914');
      px(4, 5, 8, 7, '#facc15');
      px(5, 5, 4, 2, '#fef9c3');
      px(4, 10, 8, 2, '#ca8a04');
      px(6, 2, 4, 2, '#fde047');
      break;
    }
    case 'starlight_cloak': {
      px(5, 2, 6, 3, '#fde047');
      px(2, 4, 12, 10, '#090914');
      px(3, 5, 10, 8, '#6b21a8');
      px(4, 5, 8, 2, '#a855f7');
      px(5, 8, 1, 1, '#fef08a');
      px(10, 7, 1, 1, '#38bdf8');
      px(8, 11, 1, 1, '#fef08a');
      px(7, 4, 2, 2, '#facc15');
      break;
    }
    case 'mirror_mail': {
      px(3, 3, 10, 11, '#090914');
      px(4, 4, 8, 9, '#059669');
      px(5, 5, 6, 3, '#34d399');
      px(6, 6, 4, 4, '#38bdf8');
      px(7, 7, 2, 2, '#ffffff');
      px(4, 11, 8, 2, '#047857');
      break;
    }
    case 'aegis_apron': {
      px(2, 2, 12, 12, '#090914');
      px(3, 3, 10, 10, '#eab308');
      px(4, 4, 8, 3, '#fef08a');
      px(6, 6, 4, 4, '#38bdf8');
      px(7, 7, 2, 2, '#ffffff');
      px(3, 11, 10, 2, '#a16207');
      break;
    }

    // ===== CONSUMABLES =====
    case 'bandage': {
      // Cute tilted adhesive bandage strip
      px(2, 5, 12, 6, '#090914');
      px(3, 6, 10, 4, '#fda4af');
      px(3, 6, 10, 1, '#fecdd3');
      px(6, 6, 4, 4, '#ffffff');
      px(4, 7, 1, 1, '#f43f5e');
      px(4, 9, 1, 1, '#f43f5e');
      px(11, 7, 1, 1, '#f43f5e');
      px(11, 9, 1, 1, '#f43f5e');
      break;
    }
    case 'onigiri': {
      // Classic triangular rice ball with crispy nori wrap!
      px(6, 2, 4, 2, '#090914');
      px(4, 4, 8, 3, '#090914');
      px(2, 7, 12, 6, '#090914');
      px(6, 3, 4, 2, '#ffffff');
      px(5, 5, 6, 3, '#f8fafc');
      px(3, 8, 10, 4, '#f1f5f9');
      px(5, 8, 6, 5, '#0f172a'); // Nori seaweed
      px(6, 9, 1, 3, '#1e293b');
      break;
    }
    case 'park_soda': {
      // Sparkling blue glass soda bottle
      px(6, 1, 4, 2, '#e2e8f0');
      px(6, 3, 4, 3, '#090914');
      px(7, 3, 2, 3, '#bae6fd');
      px(4, 6, 8, 9, '#090914');
      px(5, 7, 6, 7, '#0ea5e9');
      px(6, 8, 2, 5, '#7dd3fc');
      px(5, 10, 6, 2, '#ffffff');
      px(8, 8, 1, 1, '#ffffff');
      break;
    }
    case 'cup_noodle': {
      // Steaming orange cup ramen
      px(5, 1, 1, 2, '#e2e8f0');
      px(8, 1, 1, 2, '#ffffff');
      px(11, 1, 1, 2, '#e2e8f0');
      px(2, 4, 12, 3, '#090914');
      px(3, 5, 10, 2, '#fde047');
      px(3, 7, 10, 7, '#090914');
      px(4, 8, 8, 5, '#f97316');
      px(4, 9, 8, 2, '#ffffff');
      px(5, 9, 6, 1, '#ef4444');
      break;
    }
    case 'insulation_tape': {
      // Neat blue electrical tape coil
      px(3, 3, 10, 10, '#090914');
      px(4, 4, 8, 8, '#2563eb');
      px(4, 4, 8, 2, '#60a5fa');
      px(6, 6, 4, 4, '#f8fafc');
      px(7, 7, 2, 2, '#0f172a');
      px(11, 10, 3, 2, '#3b82f6');
      break;
    }
    case 'energy_drink': {
      // Neon green power energy can with lightning bolt
      px(4, 2, 8, 12, '#090914');
      px(5, 3, 6, 1, '#cbd5e1');
      px(5, 4, 6, 9, '#15803d');
      px(5, 4, 2, 9, '#4ade80');
      px(8, 5, 2, 2, '#fde047');
      px(7, 7, 3, 2, '#fef08a');
      px(7, 9, 2, 2, '#fde047');
      break;
    }
    case 'star_cookie': {
      // Golden star-shaped cookie with sprinkles!
      px(7, 2, 2, 12, '#d97706');
      px(2, 6, 12, 3, '#d97706');
      px(4, 4, 8, 8, '#f59e0b');
      px(5, 5, 6, 6, '#fde047');
      px(6, 6, 1, 1, '#f43f5e');
      px(9, 7, 1, 1, '#38bdf8');
      px(7, 9, 1, 1, '#4ade80');
      break;
    }
    case 'prism_candy': {
      // Sparkling wrapped rainbow crystal candy!
      px(1, 6, 3, 4, '#f0abfc');
      px(12, 6, 3, 4, '#38bdf8');
      px(4, 4, 8, 8, '#090914');
      px(5, 5, 6, 6, '#c084fc');
      px(5, 5, 3, 3, '#f472b6');
      px(8, 8, 3, 3, '#38bdf8');
      px(6, 6, 2, 2, '#ffffff');
      break;
    }
    case 'mega_potion': {
      // Glowing crystal mana elixir flask!
      px(6, 1, 4, 2, '#d97706');
      px(6, 3, 4, 3, '#e2e8f0');
      px(3, 6, 10, 8, '#090914');
      px(4, 7, 8, 6, '#7e22ce');
      px(4, 9, 8, 4, '#c084fc');
      px(5, 8, 2, 4, '#fde047');
      px(9, 10, 2, 2, '#ffffff');
      break;
    }

    // ===== SPECIAL ITEMS =====
    case 'hoverboard': {
      // Sleek cyan-gold rocket hoverboard!
      px(1, 7, 3, 3, '#f97316');
      px(2, 8, 2, 1, '#fef08a');
      px(3, 5, 11, 6, '#090914');
      px(4, 6, 9, 4, '#0284c7');
      px(5, 6, 7, 2, '#38bdf8');
      px(6, 7, 5, 2, '#fde047');
      px(12, 7, 2, 2, '#ffffff');
      break;
    }
    case 'gold': {
      px(4, 4, 8, 9, '#090914');
      px(5, 5, 6, 7, '#eab308');
      px(6, 6, 4, 5, '#fde047');
      px(7, 7, 2, 3, '#ffffff');
      break;
    }

    // ===== 8 RELICS =====
    case 'parry': {
      // Sturdy steel pot lid
      px(6, 2, 4, 2, '#f59e0b');
      px(2, 4, 12, 10, '#090914');
      px(3, 5, 10, 8, '#94a3b8');
      px(4, 6, 8, 6, '#cbd5e1');
      px(5, 6, 3, 2, '#ffffff');
      break;
    }
    case 'sprint': {
      // Classic blue-white running sneaker
      px(3, 4, 5, 6, '#090914');
      px(2, 9, 12, 5, '#090914');
      px(4, 5, 4, 5, '#0284c7');
      px(3, 9, 10, 3, '#38bdf8');
      px(3, 12, 10, 1, '#ffffff');
      px(6, 7, 3, 2, '#fde047');
      break;
    }
    case 'flightBoost': {
      // Folded mint paper airplane
      px(2, 7, 12, 3, '#090914');
      px(3, 5, 10, 5, '#34d399');
      px(4, 4, 9, 3, '#a7f3d0');
      px(5, 8, 8, 2, '#059669');
      px(11, 5, 3, 2, '#ffffff');
      break;
    }
    case 'doubleJump': {
      // Rainbow jump rope
      px(2, 9, 3, 5, '#f472b6');
      px(11, 9, 3, 5, '#f472b6');
      px(3, 4, 10, 2, '#ef4444');
      px(3, 6, 10, 1, '#fde047');
      px(4, 7, 8, 1, '#38bdf8');
      px(3, 5, 2, 4, '#c084fc');
      px(11, 5, 2, 4, '#4ade80');
      break;
    }
    case 'airDash': {
      // Feather fountain pen
      px(10, 1, 4, 4, '#c084fc');
      px(8, 3, 4, 4, '#a78bfa');
      px(6, 6, 4, 4, '#e9d5ff');
      px(4, 9, 3, 3, '#4c1d95');
      px(2, 12, 3, 3, '#fde047');
      break;
    }
    case 'wallJump': {
      // Climbing glove
      px(4, 3, 8, 10, '#090914');
      px(5, 4, 6, 8, '#f97316');
      px(5, 4, 2, 3, '#fdba74');
      px(8, 4, 2, 3, '#fdba74');
      px(5, 10, 6, 2, '#1e293b');
      break;
    }
    case 'timeFocus': {
      // Vintage wristwatch
      px(6, 1, 4, 14, '#1e293b');
      px(3, 4, 10, 8, '#090914');
      px(4, 5, 8, 6, '#60a5fa');
      px(5, 6, 6, 4, '#f8fafc');
      px(8, 6, 1, 3, '#0f172a');
      px(8, 8, 2, 1, '#ef4444');
      break;
    }
    case 'soulStrike': {
      // Starlight keychain
      px(6, 1, 4, 3, '#cbd5e1');
      px(7, 4, 2, 10, '#eab308');
      px(3, 7, 10, 3, '#eab308');
      px(5, 6, 6, 5, '#fde047');
      px(7, 7, 2, 2, '#ffffff');
      break;
    }

    default: {
      // Generic glowing treasure jewel
      px(4, 4, 8, 8, '#090914');
      px(5, 5, 6, 6, '#38bdf8');
      px(6, 6, 4, 4, '#fde047');
      px(6, 6, 2, 2, '#ffffff');
      break;
    }
  }

  ctx.restore();
}

export function getItemArtDataUrl(itemId, size = 48) {
  const key = `${itemId || 'default'}|${size}`;
  if (itemUrlCache.has(key)) return itemUrlCache.get(key);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawItemIllustration(ctx, itemId, 0, 0, size, true);
  const url = c.toDataURL();
  itemUrlCache.set(key, url);
  return url;
}
