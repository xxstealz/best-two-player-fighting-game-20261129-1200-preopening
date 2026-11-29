// render.js — everything drawn: the forge stage, the two fighters, HUD, sparks.
// One file, one job: turn match state into pixels. No game rules here.

import { FLOOR, ARENA_LEFT, ARENA_RIGHT } from './engine.js';
import { MOVE } from './fighters.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// --- stage ----------------------------------------------------------------

function drawStage(ctx, m, t) {
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b2340');
  sky.addColorStop(0.55, '#4a2b4d');
  sky.addColorStop(0.8, '#8a3b2e');
  sky.addColorStop(1, '#2a1a20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // forge glow on the left, moon on the right (kept clear of the HUD rows)
  const glow = ctx.createRadialGradient(150, 470, 20, 150, 470, 320);
  glow.addColorStop(0, 'rgba(255,140,50,0.55)');
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath();
  ctx.arc(1155, 168, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,233,200,0.25)';
  ctx.beginPath();
  ctx.arc(1155, 168, 58, 0, Math.PI * 2);
  ctx.fill();

  // far rooftops + chimney silhouettes
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(0, 430, 260, 190);
  ctx.fillRect(300, 460, 200, 160);
  ctx.fillRect(980, 450, 300, 170);
  ctx.fillRect(120, 380, 26, 60);
  ctx.fillRect(1040, 400, 26, 60);
  // chimney smoke
  ctx.fillStyle = 'rgba(200,190,210,0.16)';
  for (let i = 0; i < 3; i++) {
    const sx = 133 + Math.sin(t * 0.01 + i * 2) * 8;
    ctx.beginPath();
    ctx.arc(sx, 360 - i * 18, 12 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // furnace mouth with pulsing fire
  const pulse = 0.75 + Math.sin(t * 0.12) * 0.25;
  ctx.fillStyle = '#120d12';
  rr(ctx, 60, 500, 170, 120, 10);
  ctx.fill();
  const fire = ctx.createLinearGradient(0, 520, 0, 610);
  fire.addColorStop(0, `rgba(255,200,80,${0.9 * pulse})`);
  fire.addColorStop(0.5, `rgba(255,110,30,${0.85 * pulse})`);
  fire.addColorStop(1, 'rgba(180,40,10,0.9)');
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.moveTo(85, 610);
  ctx.quadraticCurveTo(110, 540 + Math.sin(t * 0.2) * 8, 145, 610);
  ctx.quadraticCurveTo(175, 545 - Math.sin(t * 0.17) * 8, 205, 610);
  ctx.closePath();
  ctx.fill();

  // anvil silhouette
  ctx.fillStyle = '#17121c';
  ctx.beginPath();
  ctx.moveTo(1030, 560);
  ctx.lineTo(1030, 540);
  ctx.lineTo(1080, 540);
  ctx.lineTo(1080, 555);
  ctx.lineTo(1105, 555);
  ctx.lineTo(1105, 565);
  ctx.lineTo(1075, 575);
  ctx.lineTo(1075, 620);
  ctx.lineTo(1045, 620);
  ctx.lineTo(1045, 575);
  ctx.lineTo(1030, 565);
  ctx.closePath();
  ctx.fill();

  // floor
  const floor = ctx.createLinearGradient(0, FLOOR, 0, H);
  floor.addColorStop(0, '#4b3a2e');
  floor.addColorStop(1, '#241a16');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, FLOOR, W, 4);
  // stone slabs
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR + 6);
    ctx.lineTo(x - 14, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 668);
  ctx.lineTo(W, 668);
  ctx.stroke();

  // arena bounds markers
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(ARENA_LEFT - 4, FLOOR - 26, 4, 26);
  ctx.fillRect(ARENA_RIGHT, FLOOR - 26, 4, 26);

  // ambient embers
  for (const e of m.embers) {
    ctx.fillStyle = `rgba(255,${140 + Math.floor(Math.random() * 60)},40,${Math.min(1, e.life / 120)})`;
    ctx.fillRect(e.x, e.y, e.size, e.size);
  }
}

// --- fighters ---------------------------------------------------------------

function drawFighter(ctx, f, t) {
  const d = f.def;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + (f.side > 0 ? 2 : 0)) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 2) * 5 : 0;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir, 1);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, d.width * 0.7, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#dddddd' : d.dark;

  if (f.state === 'ko' || f.state === 'down') {
    // lying flat
    ctx.fillStyle = body;
    rr(ctx, -d.width * 0.7, -26, d.width * 1.4, 24, 8);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(d.width * 0.62, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const crouch = f.state === 'attack' && f.attack === 'sweep' ? 18 : 0;
  const lean = f.state === 'attack' ? 10 : (f.state === 'hit' ? -8 : 0);
  const blockPose = f.state === 'block';

  // legs
  ctx.fillStyle = dark;
  const legSpread = blockPose ? 16 : 10;
  rr(ctx, -14 - legSpread + walkSwing, -52 + crouch, 12, 52 - crouch, 4);
  ctx.fill();
  rr(ctx, 2 + legSpread - walkSwing, -52 + crouch, 12, 52 - crouch, 4);
  ctx.fill();

  // torso (broad for Bram, slim for Sable)
  ctx.fillStyle = body;
  const tw = d.heavy ? 46 : 36;
  rr(ctx, -tw / 2 + lean * 0.3, -118 + crouch, tw, 68, 10);
  ctx.fill();
  // belt / sash
  ctx.fillStyle = d.accent;
  ctx.fillRect(-tw / 2 + lean * 0.3, -58 + crouch, tw, 6);
  // chest plate line
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-tw / 2 + lean * 0.3, -100 + crouch, tw, 4);

  // head
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath();
  ctx.arc(4 + lean * 0.4, -132 + crouch, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d.heavy) {
    // horned helm
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-8, -140 + crouch);
    ctx.lineTo(-26, -156 + crouch);
    ctx.lineTo(-6, -148 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -140 + crouch);
    ctx.lineTo(30, -154 + crouch);
    ctx.lineTo(18, -146 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = body;
    rr(ctx, -12, -148 + crouch, 32, 10, 4);
    ctx.fill();
  } else {
    // hood + scarf
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(2, -134 + crouch, 17, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-14, -122 + crouch, 34, 5);
    ctx.beginPath();
    ctx.moveTo(-14, -117 + crouch);
    ctx.lineTo(-26, -96 + crouch + Math.sin(t * 0.15) * 4);
    ctx.lineTo(-8, -114 + crouch);
    ctx.closePath();
    ctx.fill();
  }
  // eye
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(10 + lean * 0.3, -136 + crouch, 5, 3);

  // arms — pose by state
  const armY = -108 + crouch;
  if (blockPose) {
    // crossed forearms in front
    ctx.fillStyle = body;
    rr(ctx, 2, armY - 4, 34, 10, 5);
    ctx.fill();
    rr(ctx, 2, armY + 8, 34, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(30, armY - 8, 4, 26);
  } else if (f.state === 'attack' && f.attack) {
    const mv = MOVE[f.attack];
    const prog = Math.min(1, f.stateT / (mv.startup + mv.active));
    const ext = f.stateT < mv.startup ? prog * 0.4 : 1;
    const reach = mv.range * 0.85 * ext;
    const ay = f.attack === 'sweep' ? armY + 26 : armY;
    ctx.fillStyle = body;
    rr(ctx, 0, ay - 6, reach, 13, 6);
    ctx.fill();
    // fist
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(reach, ay, 9, 0, Math.PI * 2);
    ctx.fill();
    // back arm
    ctx.fillStyle = dark;
    rr(ctx, -18, armY + 2, 22, 10, 5);
    ctx.fill();
  } else if (f.state === 'hit') {
    // arms flung back
    ctx.fillStyle = body;
    rr(ctx, -30, armY - 6, 26, 10, 5);
    ctx.fill();
    rr(ctx, -28, armY + 8, 24, 10, 5);
    ctx.fill();
  } else {
    // guard: one arm forward, one back
    ctx.fillStyle = body;
    rr(ctx, 0, armY - 4, 24, 10, 5);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -20, armY + 6, 22, 10, 5);
    ctx.fill();
  }
  ctx.restore();

  // ember wave projectile is drawn by the caller (needs world coords)
}

// --- effects ----------------------------------------------------------------

function drawEffects(ctx, m) {
  for (const s of m.sparks) {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
    // cross sparkle
    ctx.fillRect(s.x - s.size * 2, s.y - 1, s.size * 4, 2);
    ctx.fillRect(s.x - 1, s.y - s.size * 2, 2, s.size * 4);
  }
  ctx.globalAlpha = 1;
  if (m.wave) {
    const w = m.wave;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(w.x, w.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(w.x, w.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- HUD --------------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 6);
  ctx.fillStyle = color;
  if (flip) rr(ctx, x + 3 + (w - 6 - fw), y + 3, fw, h - 6, 3);
  else rr(ctx, x + 3, y + 3, fw, h - 6, 3);
  ctx.fill();
}

function drawHUD(ctx, m) {
  // health bars
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(m.p1.def.name, 40, 34);
  ctx.textAlign = 'right';
  ctx.fillText(m.p2.def.name, 1240, 34);
  bar(ctx, 40, 44, 480, 22, m.p1.hp / m.p1.maxHp, m.p1.hp > 30 ? '#ffb347' : '#e2483d', false);
  bar(ctx, 760, 44, 480, 22, m.p2.hp / m.p2.maxHp, m.p2.hp > 30 ? '#2fb3a6' : '#e2483d', true);

  // timer
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(640, 56, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, m.timer)), 640, 66);

  // round pips
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < m.p1.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(560 - i * 26, 56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < m.p2.roundsWon ? '#2fb3a6' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(720 + i * 26, 56, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // meter bars
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('METER', 40, 92);
  bar(ctx, 40, 98, 220, 10, m.p1.meter / 100, '#ffd94a', false);
  ctx.textAlign = 'right';
  ctx.fillText('METER', 1240, 92);
  bar(ctx, 1020, 98, 220, 10, m.p2.meter / 100, '#ffd94a', true);

  // round label
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`ROUND ${m.round}  ·  FIRST TO 2`, 640, 108);

  // controls hint
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H heavy · C sweep · R special    |    P2: ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; heavy · , sweep · / special', 640, 700);
}

function drawBanner(ctx, m) {
  if (!m.banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  const scale = m.phase === 'intro' ? 1 + Math.max(0, (30 - m.phaseT)) * 0.01 : 1;
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(m.banner, 4, 6);
  ctx.fillStyle = m.banner === 'K.O.!' ? '#ff5040' : '#ffd94a';
  ctx.fillText(m.banner, 0, 0);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(m.bannerSub, 0, 44);
  ctx.restore();
}

function drawTitle(ctx, m, t) {
  drawStage(ctx, m, t);
  // dim the stage behind the title
  ctx.fillStyle = 'rgba(10,10,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('CINDERFALL', 640, 250);
  ctx.fillStyle = '#fff';
  ctx.fillText('DUEL', 640, 350);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('Two fighters. One forge. No mercy.', 640, 400);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('BRAM IRONHIDE  vs  SABLE QUICKSTEP', 640, 450);
  ctx.fillText('Best of 3 rounds — first to 2 wins', 640, 482);
  const blink = m.shot === 'title' || Math.sin(t * 0.08) > 0;
  if (blink) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('— or press 1 / 2 —', 640, 600);
  }
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('P1: A/D · W · S · F/G/H/C · R     P2: arrows · K/L/;/, · /', 640, 634);
  ctx.fillText('An original game — no assets borrowed, everything drawn in code.', 640, 662);
}

function drawMatchEnd(ctx, m) {
  ctx.fillStyle = 'rgba(10,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(m.banner, 640, 300);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(m.bannerSub, 640, 350);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`Rounds: ${m.p1.roundsWon} — ${m.p2.roundsWon}`, 640, 400);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Click REMATCH or press R to fight again', 640, 470);
}

// --- main render ------------------------------------------------------------

export function render(ctx, m, t) {
  ctx.save();
  if (m.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
  }
  if (m.phase === 'title') {
    drawTitle(ctx, m, t);
    ctx.restore();
    return;
  }
  drawStage(ctx, m, t);
  drawFighter(ctx, m.p1, t);
  drawFighter(ctx, m.p2, t);
  drawEffects(ctx, m);
  drawHUD(ctx, m);
  if (m.phase === 'intro' || m.phase === 'roundEnd') drawBanner(ctx, m);
  if (m.phase === 'matchEnd') drawMatchEnd(ctx, m);
  ctx.restore();
}
