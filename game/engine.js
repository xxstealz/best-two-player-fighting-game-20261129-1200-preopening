// engine.js — fight simulation: movement, hitboxes, rounds, timer, hit-stop.
// Fixed 60 fps step. One file, one job: the rules of the fight, nothing drawn.

import { MOVE, makeFighter, resetFighter } from './fighters.js';

export const GRAVITY = 0.8;
export const FLOOR = 620;          // ground line (feet y)
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;      // seconds
export const ROUNDS_TO_WIN = 2;

export function makeMatch(p1Def, p2Def) {
  return {
    p1: makeFighter(p1Def, -1, 380, FLOOR),
    p2: makeFighter(p2Def, 1, 900, FLOOR),
    phase: 'title',        // title | intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    hitstop: 0,            // frozen frames after a hit lands
    shake: 0,              // screen shake magnitude
    koSlow: 0,             // slow-mo frames after a KO
    winner: null,
    roundWinner: null,
    banner: '',
    bannerSub: '',
    sparks: [],            // {x,y,vx,vy,life,color,size}
    embers: [],            // ambient stage embers
    wave: null,            // ember-wave projectile {x,y,vx,owner}
    cpu: false,            // P2 driven by AI
    log: [],               // last events for the HUD/tests
  };
}

export function startRound(m) {
  resetFighter(m.p1, 380, FLOOR);
  resetFighter(m.p2, 900, FLOOR);
  m.p1.facing = 1;
  m.p2.facing = -1;
  m.timer = ROUND_TIME;
  m.timerAcc = 0;
  m.hitstop = 0;
  m.shake = 0;
  m.koSlow = 0;
  m.roundWinner = null;
  m.wave = null;
  m.sparks = [];
  m.phase = 'intro';
  m.phaseT = 0;
  m.banner = `ROUND ${m.round}`;
  m.bannerSub = 'First to 2 rounds — FIGHT!';
}

export function startMatch(m, cpu) {
  m.cpu = !!cpu;
  m.p1.roundsWon = 0;
  m.p2.roundsWon = 0;
  m.round = 1;
  m.winner = null;
  startRound(m);
}

// --- attack helpers -------------------------------------------------------

function attackBox(f) {
  const mv = MOVE[f.attack];
  if (!mv || f.state !== 'attack') return null;
  if (f.attack === 'special') return null;   // the Ember Wave projectile is the hit — no melee box
  const t = f.stateT;
  if (t < mv.startup || t >= mv.startup + mv.active) return null;
  const reach = mv.range * (f.def.heavy ? 1.08 : 1);
  const front = f.x + f.facing * (f.def.width / 2);
  const x0 = f.facing > 0 ? front : front - reach;
  const yTop = f.y - f.def.height * (f.attack === 'sweep' ? 0.35 : 0.85);
  return { x: x0, y: yTop, w: reach, h: f.def.height * (f.attack === 'sweep' ? 0.35 : 0.85) };
}

function bodyBox(f) {
  return { x: f.x - f.def.width / 2, y: f.y - f.def.height, w: f.def.width, h: f.def.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnSparks(m, x, y, color, n, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.5 + Math.random()) * power;
    m.sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.5,
      life: 10 + Math.random() * 14,
      max: 24,
      color,
      size: 2 + Math.random() * 3.5,
    });
  }
}

// --- damage ---------------------------------------------------------------

function applyHit(m, atk, def, mv) {
  const dmg = Math.max(1, Math.round(mv.dmg * atk.def.dmgMul));
  const blocking = def.state === 'block' && def.facing === -atk.facing;
  if (blocking) {
    def.hp = Math.max(1, def.hp - 1);      // chip damage only, never kills
    def.blockstun = 8;
    def.meter = Math.min(100, def.meter + 4);
    spawnSparks(m, def.x - def.facing * def.def.width / 2, def.y - def.def.height * 0.6, '#9fd8ff', 8, 3);
    m.log.push('block');
    return 'block';
  }
  def.hp = Math.max(0, def.hp - dmg);
  def.meter = Math.min(100, def.meter + 8);
  atk.meter = Math.min(100, atk.meter + mv.meter);
  def.state = 'hit';
  def.stateT = 0;
  def.hitstun = mv.knockdown ? 34 : 10 + dmg;
  def.vx = atk.facing * mv.kb;
  def.flash = 4;
  m.hitstop = mv.hitstop;
  m.shake = Math.min(14, 4 + dmg);
  spawnSparks(m, def.x, def.y - def.def.height * 0.6, mv.wave ? '#ff9a3c' : '#ffd94a', 14, 6);
  if (mv.knockdown) spawnSparks(m, def.x, def.y - 10, '#c9c9c9', 10, 4);
  m.log.push(`hit:${mv.name}:${dmg}`);
  if (def.hp <= 0) endRound(m, atk);
  return 'hit';
}

// --- one fighter's step ---------------------------------------------------

function stepFighter(m, f, foe) {
  f.stateT++;
  if (f.flash > 0) f.flash--;
  if (f.blockstun > 0) f.blockstun--;
  if (f.hitstun > 0) f.hitstun--;

  // facing: always face the opponent while on the ground and free
  if (f.onGround && (f.state === 'idle' || f.state === 'walk' || f.state === 'block')) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'idle':
    case 'walk': {
      if (f.hitstun > 0) { f.state = 'hit'; f.stateT = 0; break; }
      if (f.wantAttack) { startAttack(m, f, f.wantAttack); break; }
      if (f.wantJump && f.onGround) {
        f.vy = f.def.jumpV;
        f.onGround = false;
        f.state = 'jump';
        f.stateT = 0;
        m.log.push('jump');
        break;
      }
      if (f.wantBlock) { f.state = 'block'; f.stateT = 0; f.vx = 0; break; }
      if (f.move !== 0) {
        f.state = 'walk';
        f.walkPhase += 0.25;
        f.vx = f.move * f.def.walkSpeed;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      break;
    }
    case 'block': {
      f.vx = 0;
      if (f.blockstun > 0) break;
      if (!f.wantBlock) { f.state = 'idle'; f.stateT = 0; }
      else if (f.wantAttack) startAttack(m, f, f.wantAttack);
      break;
    }
    case 'jump': {
      if (f.wantAttack && !f.attack) { f.attack = 'airKick'; f.attackHit = false; f.state = 'attack'; f.stateT = 0; break; }
      if (f.onGround) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
      break;
    }
    case 'attack': {
      const mv = MOVE[f.attack];
      const total = mv.startup + mv.active + mv.recovery;
      f.vx = 0;
      if (f.attack === 'airKick' && f.onGround) { f.state = 'idle'; f.stateT = 0; f.attack = null; break; }
      if (f.stateT >= total) { f.state = f.onGround ? 'idle' : 'jump'; f.stateT = 0; f.attack = null; }
      break;
    }
    case 'hit': {
      if (f.hitstun <= 0) {
        f.state = f.onGround ? 'idle' : 'jump';
        f.stateT = 0;
      }
      break;
    }
    case 'down':
    case 'ko':
    case 'win':
      f.vx = 0;
      break;
  }

  // physics
  if (!f.onGround) f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= FLOOR) { f.y = FLOOR; f.vy = 0; f.onGround = true; }
  if (f.x < ARENA_LEFT + f.def.width / 2) f.x = ARENA_LEFT + f.def.width / 2;
  if (f.x > ARENA_RIGHT - f.def.width / 2) f.x = ARENA_RIGHT - f.def.width / 2;

  // push apart when bodies overlap
  const overlap = (f.def.width / 2 + foe.def.width / 2) - Math.abs(f.x - foe.x);
  if (overlap > 0 && Math.abs(f.y - foe.y) < 100) {
    const dir = f.x < foe.x ? -1 : 1;
    f.x += dir * overlap / 2;
    foe.x -= dir * overlap / 2;
  }
}

function startAttack(m, f, key) {
  const mv = MOVE[key];
  if (!mv) return false;
  if (key === 'special') {
    if (f.meter < mv.cost) { m.log.push('special:nomater'); return false; }
    f.meter -= mv.cost;
  }
  f.state = 'attack';
  f.stateT = 0;
  f.attack = key;
  f.attackHit = false;
  if (key === 'special') {
    // the wave leaves a beat after the swing starts
    m.wave = { x: f.x + f.facing * 50, y: f.y - f.def.height * 0.55, vx: f.facing * 11, owner: f, life: 40 };
    spawnSparks(m, f.x + f.facing * 50, f.y - f.def.height * 0.55, '#ff9a3c', 10, 4);
  }
  m.log.push(`attack:${key}`);
  return true;
}

// --- simple CPU opponent --------------------------------------------------

function cpuThink(m, f, foe) {
  const dist = Math.abs(foe.x - f.x);
  const dir = foe.x > f.x ? 1 : -1;
  f.move = 0;
  f.wantBlock = false;
  f.wantJump = false;
  f.wantAttack = null;
  if (f.state === 'hit' || f.state === 'down' || f.state === 'ko') return;
  // react to an incoming attack: block sometimes
  if (foe.state === 'attack' && foe.stateT < MOVE[foe.attack].startup && dist < 160 && Math.random() < 0.35) {
    f.wantBlock = true;
    return;
  }
  if (dist > 120) {
    f.move = dir;
    if (Math.random() < 0.02) f.wantJump = true;
  } else if (dist > 80) {
    f.move = dir;
    if (Math.random() < 0.06) f.wantAttack = 'kick';
  } else {
    const r = Math.random();
    if (r < 0.35) f.wantAttack = 'jab';
    else if (r < 0.5) f.wantAttack = 'heavy';
    else if (r < 0.62) f.wantAttack = 'sweep';
    else if (r < 0.7 && f.meter >= 50) f.wantAttack = 'special';
    else if (r < 0.78) f.wantBlock = true;
    else f.move = -dir;
  }
}

// --- round / match flow ---------------------------------------------------

function endRound(m, roundWinner) {
  m.roundWinner = roundWinner;
  roundWinner.roundsWon++;
  const loser = roundWinner === m.p1 ? m.p2 : m.p1;
  loser.state = 'ko';
  loser.stateT = 0;
  loser.hp = 0;
  roundWinner.state = 'win';
  roundWinner.stateT = 0;
  m.phase = 'roundEnd';
  m.phaseT = 0;
  m.koSlow = 45;
  m.shake = 12;
  spawnSparks(m, loser.x, loser.y - 80, '#ffd94a', 30, 8);
  m.banner = 'K.O.!';
  m.bannerSub = `${roundWinner.def.name} takes Round ${m.round}`;
  m.log.push(`ko:${roundWinner.def.id}`);
  if (roundWinner.roundsWon >= ROUNDS_TO_WIN) {
    m.winner = roundWinner;
    m.phase = 'matchEnd';
    m.banner = `${roundWinner.def.name} WINS!`;
    m.bannerSub = 'Press R or click Rematch to fight again';
  }
}

function endRoundTimeout(m) {
  const w = m.p1.hp === m.p2.hp ? null : (m.p1.hp > m.p2.hp ? m.p1 : m.p2);
  if (!w) {
    m.banner = 'DRAW';
    m.bannerSub = 'Nobody takes this round';
    m.phase = 'roundEnd';
    m.phaseT = 0;
    m.log.push('draw');
    return;
  }
  endRound(m, w);
  m.banner = 'TIME UP';
  m.bannerSub = `${w.def.name} takes Round ${m.round} on health`;
}

// --- main step ------------------------------------------------------------

export function step(m, dt) {
  // ambient embers drift regardless of phase
  if (Math.random() < 0.3) {
    m.embers.push({ x: 60 + Math.random() * 1160, y: 700, vy: -(0.4 + Math.random() * 0.9), vx: (Math.random() - 0.5) * 0.4, life: 200 + Math.random() * 200, size: 1 + Math.random() * 2.5 });
  }
  m.embers = m.embers.filter((e) => (e.y += e.vy, e.x += e.vx, e.life-- > 0 && e.y > -10));
  for (const s of m.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life--; }
  m.sparks = m.sparks.filter((s) => s.life > 0);
  if (m.shake > 0) m.shake *= 0.88;
  if (m.koSlow > 0) m.koSlow--;

  switch (m.phase) {
    case 'title':
      return;
    case 'intro': {
      m.phaseT++;
      if (m.phaseT > 70) { m.phase = 'fight'; m.phaseT = 0; m.banner = 'FIGHT!'; }
      return;
    }
    case 'roundEnd': {
      m.phaseT++;
      if (m.phaseT > 150) {
        if (m.winner) { m.phase = 'matchEnd'; m.phaseT = 0; }
        else { m.round++; startRound(m); }
      }
      return;
    }
    case 'matchEnd':
      return;
    case 'fight':
      break;
  }

  // hit-stop freezes the fighters (but not particles)
  if (m.hitstop > 0) { m.hitstop--; return; }

  // timer
  m.timerAcc += dt;
  if (m.timerAcc >= 1) {
    m.timerAcc -= 1;
    m.timer--;
    if (m.timer <= 0) { endRoundTimeout(m); return; }
  }

  if (m.cpu) cpuThink(m, m.p2, m.p1);

  stepFighter(m, m.p1, m.p2);
  stepFighter(m, m.p2, m.p1);

  // melee hits
  for (const [atk, def] of [[m.p1, m.p2], [m.p2, m.p1]]) {
    if (atk.state !== 'attack' || atk.attackHit) continue;
    const box = attackBox(atk);
    if (!box) continue;
    if (boxesOverlap(box, bodyBox(def))) {
      atk.attackHit = true;
      applyHit(m, atk, def, MOVE[atk.attack]);
    }
  }

  // ember wave projectile
  if (m.wave) {
    const w = m.wave;
    w.x += w.vx;
    w.life--;
    const foe = w.owner === m.p1 ? m.p2 : m.p1;
    if (boxesOverlap({ x: w.x - 18, y: w.y - 18, w: 36, h: 36 }, bodyBox(foe))) {
      applyHit(m, w.owner, foe, MOVE.special);
      m.wave = null;
    } else if (w.life <= 0 || w.x < ARENA_LEFT || w.x > ARENA_RIGHT) {
      m.wave = null;
    }
  }
}
