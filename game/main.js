// main.js — game loop, screens, menu clicks and ?shot= scene setups.
// One file, one job: wire input + engine + render together.

import { FIGHTERS } from './fighters.js';
import { makeMatch, startMatch, startRound, step } from './engine.js';
import { makeInput, attachInput, pollFighter, endPoll, P1_KEYS, P2_KEYS } from './input.js';
import { render } from './render.js';
import { makeAudio, sfx, playEvent } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');   // title | fight | hit | ko — screenshot scenes

const m = makeMatch(FIGHTERS.bram, FIGHTERS.sable);
const input = makeInput();
const audio = makeAudio();
attachInput(input, canvas);

let t = 0;
let shotSteps = 0;
let lastLogLen = 0;

// --- menu buttons (mouse) ---------------------------------------------------

function menuButtons() {
  return [
    { label: '2 PLAYERS', x: 440, y: 520, w: 180, h: 56, cpu: false },
    { label: 'VS CPU', x: 660, y: 520, w: 180, h: 56, cpu: true },
  ];
}

function drawButtons() {
  for (const b of menuButtons()) {
    const hover = input.mouse.x >= b.x && input.mouse.x <= b.x + b.w && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#ffb347' : '#2a2a3a';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hover ? '#1a1a1a' : '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 36);
  }
  if (m.phase === 'matchEnd') {
    const b = { x: 540, y: 500, w: 200, h: 56 };
    const hover = input.mouse.x >= b.x && input.mouse.x <= b.x + b.w && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#ffb347' : '#2a2a3a';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hover ? '#1a1a1a' : '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('REMATCH', b.x + b.w / 2, b.y + 36);
    if (input.mouse.clicked && hover) {
      sfx.select(audio);
      startMatch(m, m.cpu);
    }
  }
}

// --- ?shot= deterministic scenes for screenshots ---------------------------

function applyShot() {
  m.shot = shot || null;
  if (!shot) return;
  if (shot === 'title') {
    m.phase = 'title';
    return;
  }
  startMatch(m, false);
  m.phase = 'fight';
  m.phaseT = 0;
  m.banner = '';
  if (shot === 'fight') {
    m.p1.x = 520; m.p2.x = 760;
    m.p1.hp = 100; m.p2.hp = 82;
    m.p1.meter = 40; m.p2.meter = 25;
    m.timer = 47;
    m.p2.state = 'attack'; m.p2.attack = 'jab'; m.p2.stateT = 5; m.p2.facing = -1;
    m.p1.state = 'block'; m.p1.stateT = 3;
  } else if (shot === 'hit') {
    m.p1.x = 560; m.p2.x = 700;
    m.p1.hp = 100; m.p2.hp = 64;
    m.p1.meter = 70; m.p2.meter = 55;
    m.timer = 33;
    m.p1.state = 'attack'; m.p1.attack = 'heavy'; m.p1.stateT = 13; m.p1.facing = 1;
    m.p2.state = 'hit'; m.p2.stateT = 2; m.p2.hitstun = 14; m.p2.flash = 4;
    m.shake = 10;
    // hit sparks frozen mid-burst
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      m.sparks.push({ x: 690, y: 500, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 18, max: 24, color: '#ffd94a', size: 3 });
    }
  } else if (shot === 'ko') {
    m.p1.x = 560; m.p2.x = 760;
    m.p1.hp = 38; m.p2.hp = 0;
    m.p1.meter = 100; m.p2.meter = 30;
    m.p1.roundsWon = 1; m.p2.roundsWon = 0;
    m.timer = 21;
    m.p2.state = 'ko'; m.p2.stateT = 10;
    m.p1.state = 'win'; m.p1.stateT = 10;
    m.phase = 'roundEnd';
    m.phaseT = 10;
    m.banner = 'K.O.!';
    m.bannerSub = 'BRAM IRONHIDE takes Round 1';
  }
}

// --- main loop --------------------------------------------------------------

function frame() {
  t++;
  // In ?shot= mode the scene is staged: freeze the simulation after a couple
  // of steps so the pose, sparks and banner hold exactly as staged instead of
  // decaying to idle before the screenshot is taken.
  const frozen = !!shot && shotSteps >= 2;
  const dt = 1;   // (kept for clarity: one step per animation frame)

  // title screen input
  if (m.phase === 'title') {
    if (input.pressed.has('Digit1') || input.pressed.has('Numpad1')) { sfx.select(audio); startMatch(m, false); }
    else if (input.pressed.has('Digit2') || input.pressed.has('Numpad2')) { sfx.select(audio); startMatch(m, true); }
    else if (input.mouse.clicked) {
      for (const b of menuButtons()) {
        if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
          sfx.select(audio);
          startMatch(m, b.cpu);
        }
      }
    }
    render(ctx, m, t);
    drawButtons();
    endPoll(input);
    requestAnimationFrame(frame);
    return;
  }

  // rematch from the match-end screen
  if (m.phase === 'matchEnd') {
    if (input.pressed.has('KeyR')) { sfx.select(audio); startMatch(m, m.cpu); }
    render(ctx, m, t);
    drawButtons();
    endPoll(input);
    requestAnimationFrame(frame);
    return;
  }

  // fight input
  if (m.phase === 'fight' && !frozen) {
    pollFighter(input, P1_KEYS, m.p1);
    if (!m.cpu) pollFighter(input, P2_KEYS, m.p2);
    if (input.pressed.has('KeyM')) audio.muted = !audio.muted;
  }

  const before = m.log.length;
  if (!frozen) {
    step(m, 1 / 60);   // fixed 60 fps step: dt is seconds, so the round timer counts real seconds
    shotSteps++;
  }
  // sounds for new events
  for (let i = before; i < m.log.length; i++) playEvent(audio, m.log[i]);
  if (m.log.length > 40) m.log.splice(0, m.log.length - 40);
  if (m.phase === 'intro' && m.phaseT === 1) sfx.bell(audio);
  if (m.phase === 'fight' && m.banner === 'FIGHT!' && m.phaseT === 0) sfx.bell(audio);
  if (m.phase === 'matchEnd' && !m._fanfare) { m._fanfare = true; sfx.fanfare(audio); }

  render(ctx, m, t);
  endPoll(input);
  requestAnimationFrame(frame);
}

// expose a tiny test hook: window.__match for the play-test driver
window.__match = m;
window.__shot = shot || null;

applyShot();
requestAnimationFrame(frame);
