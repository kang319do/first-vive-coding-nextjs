/**
 * Enemy-Specific Attack Artwork Renderer for UMRPG
 * Every one of the 24 enemies & bosses has its own distinct, lively animated
 * projectile artwork, themed laser beam style, and stage casting aura!
 *
 * Preserves Undertale color-rule readability:
 * - kind === 'heal'   : emerald healing heart/sparkle orb
 * - kind === 'blue'   : electric cyan-blue tint (stop to pass)
 * - kind === 'orange' : blazing orange-gold tint (move to pass)
 * - kind === 'uturn'  : white reversal ring
 * - kind === 'bomb'   : flashing gold/white detonation warning ring
 */

const ENEMY_THEME_META = {
  clock: { primary: '#f59e0b', accent: '#fef08a', dark: '#78350f', laser: '#f59e0b', laserCore: '#fef9c3', style: 'gear' },
  toaster: { primary: '#ea580c', accent: '#fde68a', dark: '#7c2d12', laser: '#f97316', laserCore: '#fef08a', style: 'flame' },
  vacuum_boss: { primary: '#94a3b8', accent: '#e879f9', dark: '#334155', laser: '#a855f7', laserCore: '#f1f5f9', style: 'wind' },
  washer_boss: { primary: '#38bdf8', accent: '#e0f2fe', dark: '#0369a1', laser: '#0ea5e9', laserCore: '#e0f2fe', style: 'water' },
  bench: { primary: '#b45309', accent: '#fb923c', dark: '#451a03', laser: '#d97706', laserCore: '#fde68a', style: 'wood' },
  vending_boss: { primary: '#ef4444', accent: '#38bdf8', dark: '#7f1d1d', laser: '#ef4444', laserCore: '#bae6fd', style: 'soda' },
  clockknight_boss: { primary: '#eab308', accent: '#fef9c3', dark: '#713f12', laser: '#eab308', laserCore: '#ffffff', style: 'gear' },
  lantern: { primary: '#fb923c', accent: '#7dd3fc', dark: '#7c2d12', laser: '#f97316', laserCore: '#e0f2fe', style: 'flame' },
  tent_boss: { primary: '#94a3b8', accent: '#ef4444', dark: '#1e293b', laser: '#e2e8f0', laserCore: '#fca5a5', style: 'steel' },
  pylon_boss: { primary: '#38bdf8', accent: '#fde047', dark: '#0c4a6e', laser: '#38bdf8', laserCore: '#fef08a', style: 'lightning' },
  mirror_boss: { primary: '#67e8f9', accent: '#f8fafc', dark: '#155e75', laser: '#22d3ee', laserCore: '#ffffff', style: 'prism' },
  villain_ch4: { primary: '#a855f7', accent: '#f43f5e', dark: '#3b0764', laser: '#9333ea', laserCore: '#fda4af', style: 'arcane' },
  dummy: { primary: '#d97706', accent: '#ef4444', dark: '#78350f', laser: '#f59e0b', laserCore: '#fef08a', style: 'wood' },
  dumbbell: { primary: '#64748b', accent: '#e2e8f0', dark: '#0f172a', laser: '#94a3b8', laserCore: '#f8fafc', style: 'steel' },
  punchbag_boss: { primary: '#dc2626', accent: '#fde047', dark: '#7f1d1d', laser: '#ef4444', laserCore: '#fef08a', style: 'flame' },
  shadow_self_boss: { primary: '#9333ea', accent: '#f43f5e', dark: '#1e1b4b', laser: '#7e22ce', laserCore: '#fb7185', style: 'arcane' },
  mirror_monster_self: { primary: '#9333ea', accent: '#f43f5e', dark: '#1e1b4b', laser: '#7e22ce', laserCore: '#fb7185', style: 'arcane' },
  lab_syringe: { primary: '#c026d3', accent: '#e0f2fe', dark: '#4a044e', laser: '#d946ef', laserCore: '#f5d0fe', style: 'lab' },
  lab_capsule: { primary: '#22c55e', accent: '#bef264', dark: '#14532d', laser: '#22c55e', laserCore: '#ecfccb', style: 'bio' },
  lab_drone_boss: { primary: '#ef4444', accent: '#38bdf8', dark: '#1e293b', laser: '#f43f5e', laserCore: '#bae6fd', style: 'cyber' },
  lab_core_boss: { primary: '#a855f7', accent: '#38bdf8', dark: '#2e1065', laser: '#c026d3', laserCore: '#bae6fd', style: 'lab' },
  villain_ch8_normal: { primary: '#c026d3', accent: '#fde047', dark: '#2e1065', laser: '#a855f7', laserCore: '#fef08a', style: 'arcane' },
  mana_boss_pacifist: { primary: '#facc15', accent: '#7dd3fc', dark: '#854d0e', laser: '#facc15', laserCore: '#ffffff', style: 'celestial' },
  mom_boss_genocide: { primary: '#e11d48', accent: '#38bdf8', dark: '#1c0a16', laser: '#be123c', laserCore: '#fda4af', style: 'arcane' },
  ryuna_monster_boss: { primary: '#e11d48', accent: '#c084fc', dark: '#3b0764', laser: '#e11d48', laserCore: '#f5d0fe', style: 'arcane' },
  hb_ch1_roomba: { primary: '#facc15', accent: '#fef9c3', dark: '#713f12', laser: '#eab308', laserCore: '#ffffff', style: 'gear' },
  hb_ch2_jester: { primary: '#a855f7', accent: '#fde047', dark: '#3b0764', laser: '#c026d3', laserCore: '#fef08a', style: 'arcane' },
  hb_ch3_yeti: { primary: '#38bdf8', accent: '#e0f2fe', dark: '#0c4a6e', laser: '#0ea5e9', laserCore: '#ffffff', style: 'prism' },
  hb_ch4_puppet: { primary: '#f472b6', accent: '#fde047', dark: '#500724', laser: '#ec4899', laserCore: '#fef08a', style: 'cyber' },
  hb_ch5_grandmaster: { primary: '#f97316', accent: '#fde047', dark: '#7c2d12', laser: '#ea580c', laserCore: '#fef9c3', style: 'flame' },
  hb_ch6_glitch: { primary: '#22c55e', accent: '#e879f9', dark: '#052e16', laser: '#22c55e', laserCore: '#f0abfc', style: 'lab' },
  hb_ch7_mirror_queen: { primary: '#67e8f9', accent: '#f472b6', dark: '#164e63', laser: '#22d3ee', laserCore: '#fbcfe8', style: 'prism' },
  hb_ch8_developer: { primary: '#facc15', accent: '#38bdf8', dark: '#422006', laser: '#facc15', laserCore: '#e0f2fe', style: 'celestial' },
};

export function getEnemyTheme(enemyId) {
  return ENEMY_THEME_META[enemyId] || {
    primary: '#f87171',
    accent: '#fef08a',
    dark: '#7f1d1d',
    laser: '#ef4444',
    laserCore: '#fef08a',
    style: 'arcane',
  };
}

function getVelAngle(h, time, fallbackSpin = 0) {
  const vx = h.vx || 0;
  const vy = h.vy || 0;
  if (vx * vx + vy * vy > 4) return Math.atan2(vy, vx);
  return fallbackSpin * time;
}

function resolveRuleColors(h, basePrimary, baseAccent, baseDark) {
  if (h.kind === 'blue') {
    return { primary: '#38bdf8', accent: '#e0f2fe', dark: '#0369a1', isRuleTint: true };
  }
  if (h.kind === 'orange') {
    return { primary: '#fb923c', accent: '#fef08a', dark: '#9a3412', isRuleTint: true };
  }
  return { primary: basePrimary, accent: baseAccent, dark: baseDark, isRuleTint: false };
}

function drawGear(ctx, r, teeth, fill, stroke, holeColor) {
  ctx.beginPath();
  const outer = r * 1.15;
  const inner = r * 0.78;
  for (let i = 0; i < teeth * 2; i++) {
    const ang = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? outer : inner;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = holeColor;
  ctx.fill();
}

/**
 * Draw each of the 24 enemies' signature bullet/hazard artwork!
 */
export function drawEnemyAttackHazard(ctx, h, enemyId, enemySprite, time) {
  const r = Math.max(5, h.r || 9);
  const seed = Math.abs(Math.round((h.x || 0) * 0.17 + (h.y || 0) * 0.31 + (h.vx || 0) * 0.07));
  const theme = getEnemyTheme(enemyId);

  ctx.save();
  if (h.kind === 'mirage') ctx.globalAlpha = 0.4;
  ctx.translate(h.x, h.y);

  // 1. Universal Heal Orb (Sparkling emerald heart!)
  if (h.kind === 'heal') {
    const pulse = 1 + Math.sin(time * 10) * 0.1;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.75);
    ctx.bezierCurveTo(-r * 1.1, r * 0.1, -r * 0.95, -r * 0.95, 0, -r * 0.32);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.1, r * 0.1, 0, r * 0.75);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.35, -r * 0.35, 3, 3);
    ctx.restore();
    return;
  }

  // 1.5 Universal Omega Soul Counter-Strike Orb (Touch to fire a Soul Beam at Omega Villain!)
  if (h.kind === 'soul_strike') {
    const pulse = 1 + Math.sin(time * 14) * 0.14;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(time * 4.5);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r * 1.35 : r * 0.55;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    return;
  }

  const c = resolveRuleColors(h, theme.primary, theme.accent, theme.dark);

  // 2. Enemy-Specific Hand-Crafted Attack Graphics (All 24 Enemies!)
  switch (enemyId) {
    case 'clock': {
      // Spinning golden clock gear + ticking hands!
      ctx.rotate(time * 3.8 + seed);
      drawGear(ctx, r, 8, c.primary, c.accent, c.dark);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.72);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.5, 0);
      ctx.stroke();
      break;
    }

    case 'toaster': {
      // Crispy toasted bread slice with butter pat & sizzling flame edge!
      const tilt = Math.sin(time * 7 + seed) * 0.22;
      ctx.rotate(tilt);
      // Outer flame halo
      ctx.fillStyle = c.isRuleTint ? c.primary : 'rgba(251, 146, 60, 0.45)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      // Crust (rounded loaf top)
      ctx.fillStyle = c.isRuleTint ? c.dark : '#92400e';
      ctx.beginPath();
      ctx.arc(0, -r * 0.28, r * 0.88, Math.PI, 0);
      ctx.lineTo(r * 0.78, r * 0.85);
      ctx.lineTo(-r * 0.78, r * 0.85);
      ctx.closePath();
      ctx.fill();
      // Inner golden bread crumb
      ctx.fillStyle = c.isRuleTint ? c.accent : '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -r * 0.24, r * 0.65, Math.PI, 0);
      ctx.lineTo(r * 0.56, r * 0.64);
      ctx.lineTo(-r * 0.56, r * 0.64);
      ctx.closePath();
      ctx.fill();
      // Melting butter square + grill stripes
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-r * 0.24, -r * 0.16, r * 0.48, r * 0.42);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-r * 0.45, r * 0.34, r * 0.9, 2);
      break;
    }

    case 'vacuum_boss': {
      // Whirling dust-bunny tornado spiral + sucked lint specks!
      ctx.rotate(time * 6.5 + seed);
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      // Fluffy dust bumps
      ctx.fillStyle = c.primary;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      // Swirling suction wind arcs
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 1.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, Math.PI, Math.PI * 1.9);
      ctx.stroke();
      break;
    }

    case 'washer_boss': {
      // Iridescent translucent soap bubble with spinning water vortex & crescent highlight!
      const wobble = 1 + Math.sin(time * 9 + seed) * 0.08;
      ctx.scale(wobble, 2 - wobble);
      ctx.fillStyle = c.isRuleTint ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
      ctx.fill();
      // Spinning swirl inside bubble
      ctx.save();
      ctx.rotate(time * 5 + seed);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 1.2);
      ctx.stroke();
      ctx.restore();
      // Iridescent rim
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
      ctx.stroke();
      // Specular crescent shine
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-r * 0.38, -r * 0.38, r * 0.3, r * 0.16, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.arc(r * 0.42, r * 0.42, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bench': {
      // Spinning wooden park bench plank with bolts OR fluttering autumn leaf!
      ctx.rotate(time * 5.2 + seed);
      if (h.shape === 'ring' || h.shape === 'bubble') {
        // Swirling autumn park leaf!
        ctx.fillStyle = c.isRuleTint ? c.primary : '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.25);
        ctx.quadraticCurveTo(r * 1.15, -r * 0.2, 0, r * 1.1);
        ctx.quadraticCurveTo(-r * 1.15, -r * 0.2, 0, -r * 1.25);
        ctx.fill();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.9);
        ctx.lineTo(0, r * 1.15);
        ctx.stroke();
      } else {
        // Wooden bench slat with iron rivets!
        ctx.fillStyle = c.primary;
        ctx.fillRect(-r * 1.3, -r * 0.52, r * 2.6, r * 1.04);
        ctx.strokeStyle = c.dark;
        ctx.lineWidth = 2;
        ctx.strokeRect(-r * 1.3, -r * 0.52, r * 2.6, r * 1.04);
        ctx.fillStyle = c.accent;
        ctx.fillRect(-r * 1.1, -r * 0.15, r * 2.2, 2);
        // Iron bolts
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-r * 0.95, -2, 4, 4);
        ctx.fillRect(r * 0.65, -2, 4, 4);
      }
      break;
    }

    case 'vending_boss': {
      // Spinning colorful pixel soda can with silver lid, stripe & fizz!
      ctx.rotate(time * 6 + seed);
      const canCols = ['#ef4444', '#0ea5e9', '#22c55e', '#f59e0b'];
      const bodyCol = c.isRuleTint ? c.primary : canCols[seed % canCols.length];
      // Can body
      ctx.fillStyle = bodyCol;
      ctx.fillRect(-r * 0.68, -r * 0.92, r * 1.36, r * 1.84);
      // Silver top & bottom rims
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-r * 0.62, -r * 1.08, r * 1.24, r * 0.26);
      ctx.fillRect(-r * 0.62, r * 0.84, r * 1.24, r * 0.22);
      // White label band + fizz emblem
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.68, -r * 0.22, r * 1.36, r * 0.44);
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-r * 0.68, -r * 0.92, r * 1.36, r * 1.84);
      break;
    }

    case 'clockknight_boss': {
      // Ornate golden clock-hand sword blade pointing along velocity!
      const ang = getVelAngle(h, time, 4);
      ctx.rotate(ang);
      // Sword blade
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(r * 1.55, 0);
      ctx.lineTo(r * 0.15, -r * 0.46);
      ctx.lineTo(-r * 0.55, -r * 0.28);
      ctx.lineTo(-r * 0.55, r * 0.28);
      ctx.lineTo(r * 0.15, r * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Center fuller line
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, 0);
      ctx.lineTo(r * 1.15, 0);
      ctx.stroke();
      // Miniature gear crossguard & pommel
      ctx.fillStyle = c.primary;
      ctx.fillRect(-r * 0.72, -r * 0.78, r * 0.28, r * 1.56);
      ctx.beginPath();
      ctx.arc(-r * 0.98, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lantern': {
      // Flickering ghostly lantern wisp flame!
      const sway = Math.sin(time * 14 + seed) * r * 0.18;
      // Outer flame halo
      ctx.fillStyle = c.isRuleTint ? 'rgba(56, 189, 248, 0.35)' : 'rgba(251, 146, 60, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      // Teardrop wisp flame
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.moveTo(sway, -r * 1.4);
      ctx.bezierCurveTo(r * 1.1, -r * 0.3, r * 0.95, r * 0.95, 0, r * 1.0);
      ctx.bezierCurveTo(-r * 0.95, r * 0.95, -r * 1.1, -r * 0.3, sway, -r * 1.4);
      ctx.fill();
      // Spectral inner core
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(sway * 0.6, -r * 0.65);
      ctx.bezierCurveTo(r * 0.5, 0, r * 0.45, r * 0.6, 0, r * 0.65);
      ctx.bezierCurveTo(-r * 0.45, r * 0.6, -r * 0.5, 0, sway * 0.6, -r * 0.65);
      ctx.fill();
      break;
    }

    case 'tent_boss': {
      // Sharp flying steel tent stake/peg with red guy-rope ring!
      const ang = getVelAngle(h, time, 5);
      ctx.rotate(ang);
      // Steel stake shaft & point
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.moveTo(r * 1.55, 0);
      ctx.lineTo(r * 0.6, -r * 0.36);
      ctx.lineTo(-r * 0.95, -r * 0.32);
      ctx.lineTo(-r * 0.95, r * 0.32);
      ctx.lineTo(r * 0.6, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Hooked top head + red guy-rope tie
      ctx.fillStyle = c.dark;
      ctx.fillRect(-r * 1.15, -r * 0.65, r * 0.35, r * 1.3);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-r * 0.75, 0, r * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'pylon_boss': {
      // Crackling high-voltage plasma orb + jagged lightning bolts!
      // Glowing electric aura
      ctx.fillStyle = c.isRuleTint ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      // Jagged lightning bolt symbol
      ctx.fillStyle = c.accent;
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 1.25);
      ctx.lineTo(-r * 0.68, r * 0.08);
      ctx.lineTo(-r * 0.05, r * 0.08);
      ctx.lineTo(-r * 0.3, r * 1.25);
      ctx.lineTo(r * 0.68, -r * 0.12);
      ctx.lineTo(r * 0.06, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Animated crackling sparks
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      const jitter = Math.sin(time * 28 + seed) * 0.6;
      ctx.rotate(jitter);
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, -r * 0.35);
      ctx.lineTo(-r * 0.72, -r * 0.65);
      ctx.moveTo(r * 1.15, r * 0.35);
      ctx.lineTo(r * 0.72, r * 0.68);
      ctx.stroke();
      break;
    }

    case 'mirror_boss': {
      // Razor-sharp faceted mirror glass shard with diagonal specular gleam!
      const ang = getVelAngle(h, time, 3.5);
      ctx.rotate(ang);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.moveTo(r * 1.48, 0);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(-r * 1.18, 0);
      ctx.lineTo(0, r * 0.78);
      ctx.closePath();
      ctx.fill();
      // Bright upper facet
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(r * 1.48, 0);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(-r * 0.25, 0);
      ctx.closePath();
      ctx.fill();
      // Mirror outline & glint
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.48, 0);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(-r * 1.18, 0);
      ctx.lineTo(0, r * 0.78);
      ctx.closePath();
      ctx.stroke();
      break;
    }

    case 'villain_ch4': {
      // Arcane dark-violet rune star with rotating crimson-gold ring!
      ctx.rotate(time * 4.5 + seed);
      // Outer runic ring
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // 4-point dark magic star
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 1.18 : r * 0.42;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      // Glowing void core
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dummy': {
      // Spinning wooden archery bullseye target disc!
      ctx.rotate(time * 5 + seed);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'dumbbell': {
      // Rotating heavy iron dumbbell!
      ctx.rotate(time * 5.8 + seed);
      // Center grip bar
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-r * 0.9, -r * 0.2, r * 1.8, r * 0.4);
      // Left & right iron plates
      ctx.fillStyle = c.primary;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-r * 1.25, -r * 0.78, r * 0.56, r * 1.56);
      ctx.strokeRect(-r * 1.25, -r * 0.78, r * 0.56, r * 1.56);
      ctx.fillRect(r * 0.69, -r * 0.78, r * 0.56, r * 1.56);
      ctx.strokeRect(r * 0.69, -r * 0.78, r * 0.56, r * 1.56);
      break;
    }

    case 'punchbag_boss': {
      // Flying fiery red boxing glove fist oriented along velocity!
      const ang = getVelAngle(h, time, 0);
      ctx.rotate(ang);
      // Fiery speed aura
      ctx.fillStyle = c.isRuleTint ? 'rgba(56, 189, 248, 0.32)' : 'rgba(253, 224, 71, 0.35)';
      ctx.beginPath();
      ctx.arc(r * 0.1, 0, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      // Main boxing glove dome
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(r * 0.18, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      // Thumb bulge
      ctx.beginPath();
      ctx.arc(-r * 0.1, -r * 0.68, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // White taped wrist cuff
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-r * 1.15, -r * 0.56, r * 0.58, r * 1.12);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-r * 0.96, -r * 0.2, r * 0.22, r * 0.4);
      break;
    }

    case 'shadow_self_boss':
    case 'mirror_monster_self': {
      // Menacing crimson monster slit-eye OR dark violet claw crescent!
      if (h.shape === 'ring' || h.shape === 'diamond') {
        const ang = getVelAngle(h, time, 4);
        ctx.rotate(ang);
        // Triple purple-crimson monster claw slash!
        ctx.strokeStyle = c.primary;
        ctx.lineWidth = 3;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.arc(-r * 0.3, k * r * 0.42, r * 0.95, -0.75, 0.75);
          ctx.stroke();
        }
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-r * 0.2, 0, r * 0.95, -0.7, 0.7);
        ctx.stroke();
      } else {
        // Glowing monster eye orb!
        ctx.fillStyle = c.dark;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.primary;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Crimson iris + black vertical slit pupil
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.72, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-r * 0.12, -r * 0.46, r * 0.24, r * 0.92);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-r * 0.35, -r * 0.22, 3, 3);
      }
      break;
    }

    case 'lab_syringe': {
      // Flying glass syringe filled with glowing neon-purple mana serum!
      const ang = getVelAngle(h, time, 2);
      ctx.rotate(ang);
      // Sharp silver needle
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, 0);
      ctx.lineTo(r * 1.65, 0);
      ctx.stroke();
      // Glass barrel
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.fillRect(-r * 0.78, -r * 0.42, r * 1.45, r * 0.84);
      // Glowing purple serum inside
      ctx.fillStyle = c.primary;
      ctx.fillRect(-r * 0.66, -r * 0.3, r * 1.08, r * 0.6);
      // Barrel outline + ticks
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-r * 0.78, -r * 0.42, r * 1.45, r * 0.84);
      // Plunger handle
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-r * 1.28, -r * 0.14, r * 0.5, r * 0.28);
      ctx.fillRect(-r * 1.38, -r * 0.48, r * 0.18, r * 0.96);
      break;
    }

    case 'lab_capsule': {
      // Wobbly toxic-lime bio-slime cell with pulsing dark nucleus!
      const sx = 1 + Math.sin(time * 10 + seed) * 0.14;
      const sy = 1 - Math.sin(time * 10 + seed) * 0.14;
      ctx.scale(sx, sy);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Floating dark nucleus + bright cytoplasm bubbles
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.arc(Math.cos(time * 4 + seed) * r * 0.2, Math.sin(time * 4 + seed) * r * 0.2, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecfccb';
      ctx.beginPath();
      ctx.arc(-r * 0.42, -r * 0.38, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.45, r * 0.25, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lab_drone_boss': {
      // Sleek cyber plasma missile with warhead, fins & jet thruster!
      const ang = getVelAngle(h, time, 0);
      ctx.rotate(ang);
      // Flickering jet thruster flame
      ctx.fillStyle = Math.floor(time * 24) % 2 === 0 ? '#38bdf8' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.34);
      ctx.lineTo(-r * 1.65 - (Math.sin(time * 32) * 3), 0);
      ctx.lineTo(-r * 0.85, r * 0.34);
      ctx.closePath();
      ctx.fill();
      // Stabilizer fins
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.32);
      ctx.lineTo(-r * 0.95, -r * 0.88);
      ctx.lineTo(-r * 0.95, -r * 0.32);
      ctx.moveTo(-r * 0.45, r * 0.32);
      ctx.lineTo(-r * 0.95, r * 0.88);
      ctx.lineTo(-r * 0.95, r * 0.32);
      ctx.fill();
      // White fuselage + crimson warhead nose
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-r * 0.85, -r * 0.38, r * 1.35, r * 0.76);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.moveTo(r * 1.35, 0);
      ctx.lineTo(r * 0.5, -r * 0.42);
      ctx.lineTo(r * 0.5, r * 0.42);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'lab_core_boss': {
      // Overloaded purple atomic reactor core with 2 intersecting orbital rings!
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      // Two tilted spinning orbital electron rings!
      for (let ring = 0; ring < 2; ring++) {
        ctx.save();
        ctx.rotate(time * (ring === 0 ? 4.2 : -3.6) + ring * (Math.PI / 2));
        ctx.strokeStyle = ring === 0 ? c.accent : '#f0abfc';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.25, r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'villain_ch8_normal': {
      // Grotesque Omega Flowey-style Nightmare Projectiles (Bloodshot Eye / Spiked Vine / Chomping Teeth / CRT Glitch Star)!
      const oKind = h.omegaKind || (seed % 3 === 0 ? 'eye' : seed % 3 === 1 ? 'vine' : 'glitch');
      if (oKind === 'eye') {
        // Staring bloodshot biomechanical eyeball!
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Bloodshot veins
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.2;
        for (let v = 0; v < 4; v++) {
          const va = v * (Math.PI / 2) + 0.4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(va) * r * 0.95, Math.sin(va) * r * 0.95);
          ctx.lineTo(Math.cos(va) * r * 0.55, Math.sin(va) * r * 0.55);
          ctx.stroke();
        }
        // Dilated twitching pupil
        const px = Math.cos(time * 7 + seed) * r * 0.18;
        const py = Math.sin(time * 6 + seed) * r * 0.18;
        ctx.fillStyle = '#090612';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (oKind === 'vine') {
        // Jagged thorny vine-claw thorn!
        ctx.rotate(getVelAngle(h, time, 4));
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.moveTo(r * 1.45, 0);
        ctx.lineTo(-r * 0.4, -r * 0.85);
        ctx.lineTo(-r * 0.95, -r * 0.3);
        ctx.lineTo(-r * 0.95, r * 0.3);
        ctx.lineTo(-r * 0.4, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(r * 0.15, 0, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (oKind === 'teeth') {
        // Chomping jagged white-crimson fang!
        ctx.rotate(getVelAngle(h, time, 0));
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(r * 1.35, 0);
        ctx.lineTo(-r * 0.85, -r * 0.85);
        ctx.lineTo(-r * 0.5, 0);
        ctx.lineTo(-r * 0.85, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Flickering CRT static glitch star!
        ctx.rotate(time * 6.5 + seed);
        ctx.fillStyle = Math.floor(time * 16 + seed) % 2 === 0 ? '#22c55e' : '#e879f9';
        ctx.fillRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
      }
      break;
    }

    case 'mana_boss_pacifist': {
      // Asriel Dreemurr Cosmic Rainbow Star Blazing / Chaos Saber!
      const hue = (time * 240 + seed * 37) % 360;
      const rainbowFill = c.isRuleTint ? c.primary : `hsl(${hue}, 96%, 64%)`;
      const rainbowStroke = c.isRuleTint ? c.accent : `hsl(${(hue + 55) % 360}, 100%, 84%)`;

      if (h.asrielKind === 'saber') {
        // Sweeping Chaos Saber prismatic blade!
        ctx.rotate(getVelAngle(h, time, 0));
        ctx.fillStyle = `hsla(${hue}, 95%, 64%, 0.32)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 2.1, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rainbowFill;
        ctx.beginPath();
        ctx.moveTo(r * 2.15, 0);
        ctx.lineTo(0, -r * 0.52);
        ctx.lineTo(-r * 1.85, 0);
        ctx.lineTo(0, r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // 5-Point Rainbow Star Blazing cosmic star!
        ctx.rotate(time * 4.8 + seed);
        ctx.fillStyle = `hsla(${hue}, 95%, 62%, 0.28)`;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rainbowFill;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const rad = i % 2 === 0 ? r * 1.42 : r * 0.56;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rainbowStroke;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mom_boss_genocide': {
      // Monstrous Genocide Mom: Jagged dark-crimson nightmare fang-teardrop & shattered bleeding heart!
      const ang = getVelAngle(h, time, 0);
      ctx.rotate(ang + Math.PI / 2);
      // Dark nightmare aura
      ctx.fillStyle = c.isRuleTint ? 'rgba(56, 189, 248, 0.28)' : 'rgba(190, 18, 60, 0.36)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
      ctx.fill();
      // Jagged obsidian-rimmed crimson nightmare tear-fang
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.48);
      ctx.lineTo(r * 0.92, -r * 0.15);
      ctx.lineTo(r * 0.68, r * 0.98);
      ctx.lineTo(0, r * 0.65);
      ctx.lineTo(-r * 0.68, r * 0.98);
      ctx.lineTo(-r * 0.92, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Glowing slit crimson eye / shattered heart core inside!
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.fillRect(-r * 0.12, -r * 0.22, r * 0.24, r * 0.6);
      break;
    }

    case 'ryuna_monster_boss': {
      // Awakened Half-Monster Ryuna: Jagged Crimson-Violet Crystal Horn & Shattered Nebula Star!
      ctx.rotate(time * 5.6 + seed);
      // Outer crimson-purple crescent mana wing aura
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, -Math.PI * 0.75, Math.PI * 0.75);
      ctx.stroke();
      // Jagged 5-point crimson-violet shattered crystal star
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.32 : r * 0.45;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Glowing magenta-gold monster eye core
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hb_ch1_roomba': {
      // Spinning golden turbo disc blade!
      ctx.rotate(time * 8 + seed);
      drawGear(ctx, r * 1.05, 6, c.primary, '#ffffff', c.dark);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hb_ch2_jester': {
      // Spinning neon joker playing card!
      ctx.rotate(time * 6 + seed);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-r * 0.72, -r * 1.02, r * 1.44, r * 2.04);
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.72, -r * 1.02, r * 1.44, r * 2.04);
      ctx.fillStyle = seed % 2 === 0 ? '#a855f7' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.42, 0);
      ctx.lineTo(0, r * 0.55);
      ctx.lineTo(-r * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'hb_ch3_yeti': {
      // 6-point crystalline snowflake ice shard!
      ctx.rotate(time * 3.5 + seed);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 1.25, 0);
        ctx.lineTo(r * 1.25, 0);
        ctx.stroke();
      }
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hb_ch4_puppet': {
      // Neon pink-gold puppet heart/pipis star!
      ctx.rotate(time * 5 + seed);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.48, -r * 0.25, r * 0.36, r * 0.36);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(r * 0.12, -r * 0.25, r * 0.36, r * 0.36);
      break;
    }

    case 'hb_ch5_grandmaster': {
      // Blazing golden martial ki wave sphere!
      const p = 1 + Math.sin(time * 14 + seed) * 0.12;
      ctx.scale(p, p);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hb_ch6_glitch': {
      // Glitching neon-green & magenta broken data pixel blocks!
      const jx = Math.sin(time * 30 + seed) * 2.5;
      ctx.fillStyle = c.primary;
      ctx.fillRect(-r + jx, -r * 0.85, r * 1.6, r * 0.9);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-r * 0.6 - jx, 0, r * 1.5, r * 0.85);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -2, 4, 4);
      break;
    }

    case 'hb_ch7_mirror_queen': {
      // Iridescent 8-pointed rainbow prism crown shard!
      ctx.rotate(time * 4.5 + seed);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 1.35 : r * 0.52;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hb_ch8_developer': {
      // Creator's golden-rainbow cosmic pixel star!
      ctx.rotate(time * 4 + seed);
      const cols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'];
      ctx.fillStyle = cols[Math.floor(time * 6 + seed) % cols.length];
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.38 : r * 0.55;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    default: {
      // Fallback stylish prism star
      ctx.rotate(time * 4 + seed);
      ctx.fillStyle = c.primary;
      ctx.fillRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6);
      break;
    }
  }

  ctx.restore();

  // 3. Special Gameplay Status Rings (always crystal clear on top!)
  if (h.kind === 'uturn' && !h.flipped) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(h.x, h.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (h.kind === 'bomb') {
    ctx.save();
    ctx.strokeStyle = Math.floor(time * 16) % 2 === 0 ? '#ffffff' : '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(h.x, h.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Enemy-themed laser telegraph & fired beam renderer!
 */
export function drawEnemyThemedLaser(ctx, l, bx, by, bw, bh, enemyId, time) {
  const theme = getEnemyTheme(enemyId);
  ctx.save();
  if (!l.fired) {
    ctx.strokeStyle = Math.floor(l.timer * 18) % 2 === 0 ? theme.accent : theme.laser;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    if (l.axis === 'h') {
      ctx.moveTo(bx, l.pos);
      ctx.lineTo(bx + bw, l.pos);
    } else {
      ctx.moveTo(l.pos, by);
      ctx.lineTo(l.pos, by + bh);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Fired beam with enemy-themed color & inner core!
  ctx.fillStyle = theme.laser;
  ctx.globalAlpha = 0.82;
  if (l.axis === 'h') {
    ctx.fillRect(bx, l.pos - l.thickness / 2, bw, l.thickness);
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.laserCore;
    ctx.fillRect(bx, l.pos - Math.max(3, l.thickness * 0.24), bw, Math.max(6, l.thickness * 0.48));
    if (theme.style === 'lightning') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = bx; x <= bx + bw; x += 22) {
        const yOff = Math.sin(x * 0.14 + time * 42) * (l.thickness * 0.38);
        if (x === bx) ctx.moveTo(x, l.pos + yOff);
        else ctx.lineTo(x, l.pos + yOff);
      }
      ctx.stroke();
    }
  } else {
    ctx.fillRect(l.pos - l.thickness / 2, by, l.thickness, bh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.laserCore;
    ctx.fillRect(l.pos - Math.max(3, l.thickness * 0.24), by, Math.max(6, l.thickness * 0.48), bh);
    if (theme.style === 'lightning') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let y = by; y <= by + bh; y += 22) {
        const xOff = Math.sin(y * 0.14 + time * 42) * (l.thickness * 0.38);
        if (y === by) ctx.moveTo(l.pos + xOff, y);
        else ctx.lineTo(l.pos + xOff, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Enemy-specific animated attack casting aura rendered behind the enemy on stage during dodge phase!
 */
export function drawEnemyCastingAura(ctx, cx, cy, radius, enemyId, time) {
  const theme = getEnemyTheme(enemyId);
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 1 + Math.sin(time * 7) * 0.08;

  if (theme.style === 'gear') {
    ctx.rotate(time * 1.4);
    ctx.globalAlpha = 0.26;
    drawGear(ctx, radius * 0.92, 10, theme.primary, theme.accent, 'rgba(0,0,0,0)');
  } else if (theme.style === 'lightning') {
    ctx.strokeStyle = theme.primary;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 2.4;
      const r1 = radius * 0.65;
      const r2 = radius * (1.05 + Math.sin(time * 24 + i * 2) * 0.14);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a + 0.15) * ((r1 + r2) * 0.5), Math.sin(a + 0.15) * ((r1 + r2) * 0.5));
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
  } else if (theme.style === 'water' || theme.style === 'bio') {
    for (let i = 0; i < 7; i++) {
      const a = time * 1.9 + (i * Math.PI * 2) / 7;
      const rr = radius * (0.85 + Math.sin(time * 4 + i) * 0.12);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 6 + (i % 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme.style === 'arcane' || theme.style === 'lab' || theme.style === 'celestial') {
    ctx.rotate(time * 1.2);
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.98 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = theme.accent;
    const s = radius * 0.68 * pulse;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-s, -s, s * 2, s * 2);
  } else if (theme.style === 'prism') {
    ctx.rotate(-time * 1.6);
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 1.05);
      ctx.lineTo(radius * 0.25, -radius * 0.55);
      ctx.lineTo(-radius * 0.25, -radius * 0.55);
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    // Flame / Wind / Soda / Steel / Wood / Tear pulsing radial ring
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.rotate(time * 2.2);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.92 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}
