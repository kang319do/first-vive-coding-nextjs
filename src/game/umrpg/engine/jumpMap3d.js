/**
 * UMRPG 리얼 3D 원근 점프맵 엔진 (3D Perspective Camera · 3D 돌출 발판 · 그림자 투영 · 이동/스프링 발판 · 3개 3D 코스!)
 */

import { drawPartyMemberSprite } from '../sprites/pixelArt';
import { getMonsterStage } from './saveManager';
import { soundEngine } from '../audio/soundEngine';

const FONT_8BIT = "'Galmuri11', 'DungGeunMo', monospace";

export const JUMP3D_COURSES = [
  {
    id: 'starlight_sky',
    name: '🌌 코스 1 · 별빛 하늘 3D 점프맵',
    skyTop: '#06081c',
    skyMid: '#171d48',
    skyBot: '#2e1065',
    gridCol: 'rgba(56, 189, 248, 0.22)',
    topCol: '#38bdf8',
    frontCol: '#0369a1',
    sideCol: '#0c4a6e',
    rewardGold: 180,
    rewardItem: 'star_cookie',
    platforms: [
      { id: 's1', x: 0, y: 0, z: 0, w: 200, h: 28, d: 200, kind: 'start' },
      { id: 'p2', x: 0, y: 24, z: 240, w: 150, h: 26, d: 150 },
      { id: 'p3', x: 145, y: 56, z: 460, w: 140, h: 26, d: 140 },
      { id: 'p4', x: 145, y: 92, z: 680, w: 140, h: 26, d: 140, kind: 'spring' },
      { id: 'p5', x: 0, y: 205, z: 920, w: 165, h: 26, d: 165, kind: 'checkpoint' },
      { id: 'p6', x: -135, y: 235, z: 1160, w: 135, h: 26, d: 135, moveAxis: 'x', moveRange: 95, moveSpeed: 1.5 },
      { id: 'p7', x: 40, y: 270, z: 1400, w: 140, h: 26, d: 140 },
      { id: 'p8', x: 160, y: 310, z: 1640, w: 135, h: 26, d: 135, kind: 'spring' },
      { id: 'goal', x: 0, y: 425, z: 1920, w: 220, h: 32, d: 220, kind: 'goal' },
    ],
    stars: [
      { id: 'st1', x: 0, y: 66, z: 240 },
      { id: 'st2', x: 145, y: 98, z: 460 },
      { id: 'st3', x: 0, y: 252, z: 920 },
      { id: 'st4', x: 40, y: 315, z: 1400 },
      { id: 'st5', x: 0, y: 472, z: 1860 },
    ],
  },
  {
    id: 'mirror_prism',
    name: '🪞 코스 2 · 거울 프리즘 3D 점프맵',
    skyTop: '#05151a',
    skyMid: '#0f2d3a',
    skyBot: '#3b0764',
    gridCol: 'rgba(52, 211, 153, 0.24)',
    topCol: '#34d399',
    frontCol: '#047857',
    sideCol: '#064e3b',
    rewardGold: 260,
    rewardItem: 'prism_candy',
    platforms: [
      { id: 's1', x: 0, y: 0, z: 0, w: 190, h: 28, d: 190, kind: 'start' },
      { id: 'm2', x: -130, y: 32, z: 235, w: 135, h: 26, d: 135 },
      { id: 'm3', x: 120, y: 68, z: 460, w: 135, h: 26, d: 135, moveAxis: 'x', moveRange: 85, moveSpeed: 1.8 },
      { id: 'm4', x: 0, y: 108, z: 700, w: 140, h: 26, d: 140, kind: 'spring' },
      { id: 'm5', x: 0, y: 230, z: 960, w: 170, h: 26, d: 170, kind: 'checkpoint' },
      { id: 'm6', x: 150, y: 266, z: 1200, w: 130, h: 26, d: 130, moveAxis: 'z', moveRange: 75, moveSpeed: 1.9 },
      { id: 'm7', x: -120, y: 306, z: 1460, w: 135, h: 26, d: 135 },
      { id: 'm8', x: 0, y: 345, z: 1700, w: 135, h: 26, d: 135, kind: 'spring' },
      { id: 'goal', x: 0, y: 470, z: 2000, w: 220, h: 32, d: 220, kind: 'goal' },
    ],
    stars: [
      { id: 'ms1', x: -130, y: 76, z: 235 },
      { id: 'ms2', x: 0, y: 155, z: 700 },
      { id: 'ms3', x: 0, y: 278, z: 960 },
      { id: 'ms4', x: -120, y: 354, z: 1460 },
      { id: 'ms5', x: 0, y: 520, z: 1940 },
    ],
  },
  {
    id: 'nebula_master',
    name: '⚡ 코스 3 · 차원 성운 3D 마스터',
    skyTop: '#140420',
    skyMid: '#3b0764',
    skyBot: '#701a75',
    gridCol: 'rgba(232, 121, 249, 0.25)',
    topCol: '#e879f9',
    frontCol: '#9333ea',
    sideCol: '#581c87',
    rewardGold: 360,
    rewardItem: 'mega_potion',
    platforms: [
      { id: 's1', x: 0, y: 0, z: 0, w: 190, h: 28, d: 190, kind: 'start' },
      { id: 'n2', x: 0, y: 36, z: 245, w: 125, h: 26, d: 125, moveAxis: 'x', moveRange: 105, moveSpeed: 2.0 },
      { id: 'n3', x: -155, y: 80, z: 495, w: 125, h: 26, d: 125, kind: 'spring' },
      { id: 'n4', x: 0, y: 205, z: 770, w: 155, h: 26, d: 155, kind: 'checkpoint' },
      { id: 'n5', x: 160, y: 245, z: 1030, w: 125, h: 26, d: 125, moveAxis: 'x', moveRange: 95, moveSpeed: 2.2 },
      { id: 'n6', x: -140, y: 290, z: 1290, w: 125, h: 26, d: 125, moveAxis: 'z', moveRange: 70, moveSpeed: 2.0 },
      { id: 'n7', x: 0, y: 335, z: 1560, w: 130, h: 26, d: 130, kind: 'spring' },
      { id: 'n8', x: 0, y: 465, z: 1840, w: 130, h: 26, d: 130, moveAxis: 'x', moveRange: 110, moveSpeed: 2.1 },
      { id: 'goal', x: 0, y: 505, z: 2140, w: 230, h: 34, d: 230, kind: 'goal' },
    ],
    stars: [
      { id: 'ns1', x: 0, y: 86, z: 245 },
      { id: 'ns2', x: -155, y: 145, z: 495 },
      { id: 'ns3', x: 0, y: 252, z: 770 },
      { id: 'ns4', x: 0, y: 385, z: 1560 },
      { id: 'ns5', x: 0, y: 556, z: 2080 },
    ],
  },
];

export function createJump3DState(courseIdx = 0) {
  const course = JUMP3D_COURSES[courseIdx % JUMP3D_COURSES.length] || JUMP3D_COURSES[0];
  return {
    courseIdx: courseIdx % JUMP3D_COURSES.length,
    course,
    time: 0,
    px: 0,
    py: 2,
    pz: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: 1,
    grounded: true,
    jumpsLeft: 2,
    dashTimer: 0,
    dashCd: 0,
    dashDx: 0,
    dashDz: 1,
    checkpoint: { x: 0, y: 4, z: 0 },
    checkpointHit: false,
    collectedStars: [],
    cleared: false,
    particles: [],
    camX: 0,
    camY: 165,
    camZ: -290,
  };
}

function getLivePlatPos(p, time) {
  const ox = p.moveAxis === 'x' ? Math.sin(time * (p.moveSpeed || 1.6)) * (p.moveRange || 80) : 0;
  const oz = p.moveAxis === 'z' ? Math.sin(time * (p.moveSpeed || 1.6)) * (p.moveRange || 70) : 0;
  return { ...p, cx: p.x + ox, cz: p.z + oz };
}

export function updateJump3D(state, keys, justPressed, dt, playerState, callbacks = {}) {
  state.time += dt;
  const plats = state.course.platforms.map((p) => getLivePlatPos(p, state.time));

  if (state.dashCd > 0) state.dashCd = Math.max(0, state.dashCd - dt);

  const activeChar = playerState?.activeChar || 'hero';
  const isGlitch = activeChar === 'glitch';
  const moveSpeed = (keys.sprint ? 340 : 245) * (isGlitch ? 1.2 : 1);
  const inX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const inZ = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  if (inX !== 0) state.facing = inX;

  // Air Dash (X / C)
  if (justPressed.dash && state.dashCd <= 0 && !state.cleared) {
    const len = Math.hypot(inX, inZ) || 1;
    state.dashDx = inX !== 0 || inZ !== 0 ? inX / len : 0;
    state.dashDz = inX !== 0 || inZ !== 0 ? inZ / len : 1;
    state.dashTimer = 0.17;
    state.dashCd = 0.65;
    state.vy = Math.max(state.vy, 90);
    soundEngine.sfx('dash');
  }

  if (state.dashTimer > 0) {
    state.dashTimer -= dt;
    state.vx = state.dashDx * 620;
    state.vz = state.dashDz * 620;
  } else {
    const len = Math.hypot(inX, inZ) || 1;
    state.vx = inX !== 0 ? (inX / len) * moveSpeed : 0;
    state.vz = inZ !== 0 ? (inZ / len) * moveSpeed : 0;
  }

  // Jump & Double Jump (Space / Enter)
  if ((justPressed.jump || justPressed.confirm) && state.jumpsLeft > 0 && !state.cleared) {
    const isSecond = !state.grounded;
    state.vy = isSecond ? 455 : 510;
    state.grounded = false;
    state.jumpsLeft -= 1;
    soundEngine.sfx(isSecond ? 'doubleJump' : 'jump');
  }

  const prevY = state.py;
  state.vy -= 1240 * dt;
  state.px += state.vx * dt;
  state.pz += state.vz * dt;
  state.py += state.vy * dt;

  // 3D Platform Landing & Spring/Checkpoint/Goal Detection!
  state.grounded = false;
  for (const p of plats) {
    const withinX = Math.abs(state.px - p.cx) <= p.w * 0.5 + 16;
    const withinZ = Math.abs(state.pz - p.cz) <= p.d * 0.5 + 16;
    if (withinX && withinZ && state.vy <= 0 && prevY >= p.y - 10 && state.py <= p.y + 6) {
      state.py = p.y;
      state.vy = 0;
      state.grounded = true;
      state.jumpsLeft = 2;

      if (p.kind === 'spring') {
        state.vy = 760;
        state.grounded = false;
        state.jumpsLeft = 1;
        soundEngine.sfx('doubleJump');
        for (let i = 0; i < 12; i++) {
          state.particles.push({
            x: state.px + (Math.random() - 0.5) * 40,
            y: state.py + 8,
            z: state.pz + (Math.random() - 0.5) * 40,
            vy: 80 + Math.random() * 140,
            life: 0.45,
            color: '#4ade80',
          });
        }
      } else if (p.kind === 'checkpoint' && !state.checkpointHit) {
        state.checkpointHit = true;
        state.checkpoint = { x: p.cx, y: p.y + 4, z: p.cz };
        soundEngine.sfx('relic');
        callbacks.onToast?.('🚩 3D 체크포인트 도달!! 떨어져도 여기서 다시 시작됩니다!');
      } else if (p.kind === 'goal' && !state.cleared) {
        state.cleared = true;
        soundEngine.sfx('victory');
        callbacks.onGoal?.(state.course);
      }
      break;
    }
  }

  // Collect rotating 3D Star Crystals!
  for (const st of state.course.stars || []) {
    if (state.collectedStars.includes(st.id)) continue;
    const dist = Math.hypot(state.px - st.x, state.py + 28 - st.y, state.pz - st.z);
    if (dist < 46) {
      state.collectedStars.push(st.id);
      soundEngine.sfx('chest');
      callbacks.onStar?.(st);
      for (let i = 0; i < 10; i++) {
        state.particles.push({
          x: st.x + (Math.random() - 0.5) * 32,
          y: st.y + (Math.random() - 0.5) * 32,
          z: st.z + (Math.random() - 0.5) * 32,
          vy: 60 + Math.random() * 120,
          life: 0.5,
          color: '#fde047',
        });
      }
    }
  }

  // Fall off respawn cleanly at checkpoint!
  if (state.py < -260) {
    state.px = state.checkpoint.x;
    state.py = state.checkpoint.y + 36;
    state.pz = state.checkpoint.z;
    state.vx = 0;
    state.vy = 0;
    state.vz = 0;
    state.jumpsLeft = 2;
    soundEngine.sfx('playerHurt');
    callbacks.onToast?.('💫 3D 점프맵 추락! 체크포인트에서 다시 도전!');
  }

  // Smooth trailing 3D camera!
  const targetCamX = state.px * 0.72;
  const targetCamY = Math.max(125, state.py + 155);
  const targetCamZ = state.pz - 305;
  state.camX += (targetCamX - state.camX) * Math.min(1, dt * 6.5);
  state.camY += (targetCamY - state.camY) * Math.min(1, dt * 5.2);
  state.camZ += (targetCamZ - state.camZ) * Math.min(1, dt * 7.0);

  state.particles = state.particles
    .map((pt) => ({ ...pt, y: pt.y + pt.vy * dt, life: pt.life - dt }))
    .filter((pt) => pt.life > 0);
}

function project3D(wx, wy, wz, cam, vw, vh) {
  const dz = wz - cam.z;
  if (dz <= 18) return null;
  const fov = Math.min(vw, vh) * 0.82;
  const scale = fov / dz;
  const sx = vw * 0.5 + (wx - cam.x) * scale;
  const sy = vh * 0.54 - (wy - cam.y) * scale;
  return { sx, sy, scale, dz };
}

function drawQuad3D(ctx, pts, fill, stroke = null) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function renderJump3DCanvas(ctx, state, playerState, vw, vh) {
  const c = state.course;
  const cam = { x: state.camX, y: state.camY, z: state.camZ };

  // 1) Rich 3D Deep Space / Skybox Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, vh);
  sky.addColorStop(0, c.skyTop);
  sky.addColorStop(0.55, c.skyMid);
  sky.addColorStop(1, c.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, vw, vh);

  // Twinkling background starfield
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 173 - cam.x * 0.08) % vw + vw) % vw;
    const sy = (i * 89) % Math.round(vh * 0.62);
    ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#e0f2fe';
    ctx.globalAlpha = 0.35 + Math.sin(state.time * 3 + i) * 0.25;
    ctx.fillRect(Math.round(sx), Math.round(sy), i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;

  // 2) Infinite Receding 3D Perspective Floor Grid below the floating platforms!
  const gridY = -210;
  ctx.strokeStyle = c.gridCol;
  ctx.lineWidth = 1.2;
  const baseZ = Math.floor(cam.z / 160) * 160;
  for (let gz = baseZ + 160; gz <= baseZ + 2600; gz += 160) {
    const pL = project3D(-1400, gridY, gz, cam, vw, vh);
    const pR = project3D(1400, gridY, gz, cam, vw, vh);
    if (pL && pR) {
      ctx.beginPath();
      ctx.moveTo(pL.sx, pL.sy);
      ctx.lineTo(pR.sx, pR.sy);
      ctx.stroke();
    }
  }
  for (let gx = -1200; gx <= 1200; gx += 200) {
    const pNear = project3D(gx, gridY, Math.max(cam.z + 40, baseZ + 160), cam, vw, vh);
    const pFar = project3D(gx, gridY, baseZ + 2600, cam, vw, vh);
    if (pNear && pFar) {
      ctx.beginPath();
      ctx.moveTo(pNear.sx, pNear.sy);
      ctx.lineTo(pFar.sx, pFar.sy);
      ctx.stroke();
    }
  }

  // 3) Collect all 3D Renderables & Depth-Sort Back-to-Front (Painter's Algorithm!)
  const plats = c.platforms.map((p) => getLivePlatPos(p, state.time));
  const items = [];
  for (const p of plats) {
    items.push({ type: 'platform', z: p.cz, data: p });
  }
  for (const st of c.stars || []) {
    if (!state.collectedStars.includes(st.id)) {
      items.push({ type: 'star', z: st.z, data: st });
    }
  }
  items.push({ type: 'player', z: state.pz });
  items.sort((a, b) => b.z - a.z);

  // Find platform directly under player for projected 3D drop shadow!
  let shadowY = null;
  for (const p of plats) {
    if (Math.abs(state.px - p.cx) <= p.w * 0.5 + 14 && Math.abs(state.pz - p.cz) <= p.d * 0.5 + 14 && p.y <= state.py + 4) {
      if (shadowY === null || p.y > shadowY) shadowY = p.y;
    }
  }

  for (const item of items) {
    if (item.type === 'platform') {
      const p = item.data;
      const hw = p.w / 2;
      const hd = p.d / 2;
      const topY = p.y;
      const botY = p.y - p.h;

      const tFL = project3D(p.cx - hw, topY, p.cz - hd, cam, vw, vh);
      const tFR = project3D(p.cx + hw, topY, p.cz - hd, cam, vw, vh);
      const tBR = project3D(p.cx + hw, topY, p.cz + hd, cam, vw, vh);
      const tBL = project3D(p.cx - hw, topY, p.cz + hd, cam, vw, vh);
      const bFL = project3D(p.cx - hw, botY, p.cz - hd, cam, vw, vh);
      const bFR = project3D(p.cx + hw, botY, p.cz - hd, cam, vw, vh);
      const bBR = project3D(p.cx + hw, botY, p.cz + hd, cam, vw, vh);
      const bBL = project3D(p.cx - hw, botY, p.cz + hd, cam, vw, vh);

      const topColor =
        p.kind === 'goal'
          ? '#fde047'
          : p.kind === 'spring'
          ? '#4ade80'
          : p.kind === 'checkpoint'
          ? '#c084fc'
          : p.kind === 'start'
          ? '#60a5fa'
          : c.topCol;
      const frontColor =
        p.kind === 'goal'
          ? '#ca8a04'
          : p.kind === 'spring'
          ? '#15803d'
          : p.kind === 'checkpoint'
          ? '#7e22ce'
          : c.frontCol;
      const sideColor =
        p.kind === 'goal'
          ? '#854d0e'
          : p.kind === 'spring'
          ? '#14532d'
          : p.kind === 'checkpoint'
          ? '#581c87'
          : c.sideCol;

      // Side face (whichever side faces the camera!)
      if (cam.x < p.cx - hw) {
        drawQuad3D(ctx, [tBL, tFL, bFL, bBL], sideColor, 'rgba(255,255,255,0.16)');
      } else if (cam.x > p.cx + hw) {
        drawQuad3D(ctx, [tFR, tBR, bBR, bFR], sideColor, 'rgba(255,255,255,0.16)');
      }
      // Front face
      drawQuad3D(ctx, [tFL, tFR, bFR, bFL], frontColor, 'rgba(255,255,255,0.22)');
      // Top sunlit face
      drawQuad3D(ctx, [tBL, tBR, tFR, tFL], topColor, '#ffffff');

      // Special 3D Markings on Spring / Checkpoint / Goal platforms!
      const centerP = project3D(p.cx, topY + 6, p.cz, cam, vw, vh);
      if (centerP && p.kind === 'spring') {
        ctx.fillStyle = '#052e16';
        ctx.font = `bold ${Math.max(10, Math.round(22 * centerP.scale))}px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText('▲ JUMP', centerP.sx, centerP.sy);
      } else if (centerP && p.kind === 'checkpoint') {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(10, Math.round(18 * centerP.scale))}px ${FONT_8BIT}`;
        ctx.textAlign = 'center';
        ctx.fillText('🚩 SAVE', centerP.sx, centerP.sy);
      } else if (centerP && p.kind === 'goal') {
        const portalTop = project3D(p.cx, topY + 68, p.cz, cam, vw, vh);
        if (portalTop) {
          const rad = Math.max(12, 48 * portalTop.scale);
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = Math.max(2, 5 * portalTop.scale);
          ctx.beginPath();
          ctx.arc(portalTop.sx, portalTop.sy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(254, 240, 138, ${0.32 + Math.sin(state.time * 6) * 0.14})`;
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.max(11, Math.round(20 * portalTop.scale))}px ${FONT_8BIT}`;
          ctx.textAlign = 'center';
          ctx.fillText('🏆 GOAL!', portalTop.sx, portalTop.sy - rad - 8);
          ctx.restore();
        }
      }

      // Draw Player's Projected 3D Drop Shadow directly on top of the platform below!
      if (shadowY !== null && Math.abs(p.y - shadowY) < 1 && Math.abs(state.px - p.cx) <= hw + 14 && Math.abs(state.pz - p.cz) <= hd + 14) {
        const sp = project3D(state.px, shadowY + 1, state.pz, cam, vw, vh);
        if (sp) {
          const heightDiff = Math.max(0, state.py - shadowY);
          const sScale = Math.max(0.35, 1 - heightDiff / 240);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.beginPath();
          ctx.ellipse(sp.sx, sp.sy, Math.max(4, 24 * sp.scale * sScale), Math.max(2, 10 * sp.scale * sScale), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (item.type === 'star') {
      const st = item.data;
      const bob = Math.sin(state.time * 4.5 + st.z) * 10;
      const sp = project3D(st.x, st.y + bob, st.z, cam, vw, vh);
      if (sp) {
        const r = Math.max(6, 20 * sp.scale);
        ctx.save();
        ctx.translate(sp.sx, sp.sy);
        ctx.rotate(state.time * 2.8);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (item.type === 'player') {
      const pp = project3D(state.px, state.py, state.pz, cam, vw, vh);
      if (pp) {
        const charScale = Math.max(1.4, Math.min(5.2, 3.6 * pp.scale));
        const sprSize = 16 * charScale;
        const moving = Math.hypot(state.vx, state.vz) > 20;
        const pose = !state.grounded
          ? 'jump'
          : state.cleared
          ? 'cheer'
          : moving
          ? ['walk1', 'walk2', 'walk3', 'walk2'][Math.floor(state.time * 12) % 4]
          : 'idle';
        drawPartyMemberSprite(
          ctx,
          playerState?.activeChar || 'hero',
          pp.sx - sprSize / 2,
          pp.sy - sprSize,
          charScale,
          state.facing < 0,
          {
            pose,
            time: state.time,
            speedRatio: Math.min(1, Math.hypot(state.vx, state.vz) / 340),
            expr: state.cleared ? 'happy' : 'determined',
            monsterStage: getMonsterStage(playerState),
          }
        );
      }
    }
  }

  // 4) 3D Sparkle Particles
  for (const pt of state.particles) {
    const pp = project3D(pt.x, pt.y, pt.z, cam, vw, vh);
    if (!pp) continue;
    const sz = Math.max(2, Math.round(7 * pp.scale));
    ctx.fillStyle = pt.color || '#fde047';
    ctx.globalAlpha = Math.max(0, pt.life * 2);
    ctx.fillRect(Math.round(pp.sx - sz / 2), Math.round(pp.sy - sz / 2), sz, sz);
  }
  ctx.globalAlpha = 1;

  // 5) Crisp 3D Depth Progress Bar at bottom of canvas
  const goalZ = c.platforms[c.platforms.length - 1]?.z || 1900;
  const pct = Math.max(0, Math.min(1, state.pz / goalZ));
  const barW = Math.min(460, vw - 80);
  const bx = Math.round((vw - barW) / 2);
  const by = vh - 34;
  ctx.fillStyle = 'rgba(5, 8, 22, 0.85)';
  ctx.fillRect(bx - 6, by - 22, barW + 12, 38);
  ctx.strokeStyle = c.topCol;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 6, by - 22, barW + 12, 38);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(bx, by, barW, 10);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(bx, by, Math.round(barW * pct), 10);
  ctx.fillStyle = '#f8fafc';
  ctx.font = `11px ${FONT_8BIT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`🧊 ${c.name}  ·  ⭐ ${state.collectedStars.length}/${c.stars.length}`, bx, by - 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  ctx.fillText(`진행도 ${Math.round(pct * 100)}%`, bx + barW, by - 6);
}
