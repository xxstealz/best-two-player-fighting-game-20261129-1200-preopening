// fighters.js — the two original fighters and their move data.
// "CINDERFALL DUEL": Bram Ironhide, a heavy forge brawler, vs Sable Quickstep,
// a quick ember striker. Same move set, different stats, so the match-up is
// a real choice: Bram hits harder and reaches further, Sable moves faster
// and recovers sooner. All numbers are frames at 60 fps.

export const MOVE = {
  jab:     { startup: 4,  active: 3, recovery: 8,  range: 74,  dmg: 4,  kb: 2.5, hitstop: 3, meter: 6,  name: 'Jab' },
  kick:    { startup: 7,  active: 4, recovery: 12, range: 98,  dmg: 7,  kb: 4,   hitstop: 4, meter: 9,  name: 'Kick' },
  heavy:   { startup: 12, active: 5, recovery: 18, range: 112, dmg: 12, kb: 7,  hitstop: 6, meter: 14, name: 'Heavy' },
  sweep:   { startup: 9,  active: 4, recovery: 16, range: 92,  dmg: 6,  kb: 5,  hitstop: 5, meter: 10, knockdown: true, name: 'Sweep' },
  airKick: { startup: 0,  active: 99, recovery: 0, range: 78,  dmg: 8,  kb: 5,  hitstop: 5, meter: 10, name: 'Air Kick' },
  special: { startup: 10, active: 6, recovery: 20, range: 260, dmg: 16, kb: 9,  hitstop: 8, meter: 0, cost: 50, wave: true, name: 'Ember Wave' },
};

export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM IRONHIDE',
    title: 'The Forge Brawler',
    color: '#e2483d',      // ember red armour
    dark: '#7a1f1a',
    accent: '#ffb347',
    skin: '#d9a066',
    width: 66,
    height: 152,
    walkSpeed: 3.1,
    jumpV: -13.5,
    dmgMul: 1.25,
    hp: 100,
    heavy: true,           // broad silhouette, horned helm
    bio: 'A smith who settles arguments the way he settles steel: up close, and once.',
  },
  sable: {
    id: 'sable',
    name: 'SABLE QUICKSTEP',
    title: 'The Ember Striker',
    color: '#2fb3a6',      // teal
    dark: '#0f5b55',
    accent: '#ffe066',
    skin: '#e8b98a',
    width: 52,
    height: 138,
    walkSpeed: 4.7,
    jumpV: -15,
    dmgMul: 0.9,
    hp: 100,
    heavy: false,          // slim silhouette, hooded scarf
    bio: 'A courier who learned that the fastest way through a fight is straight through it.',
  },
};

// A fresh fighter state for a round. `side` is -1 (left, faces right) or 1.
export function makeFighter(def, side, x, groundY) {
  return {
    def,
    side,
    x,
    y: groundY,           // feet position
    vx: 0,
    vy: 0,
    facing: -side,        // left fighter faces right (+1)
    hp: def.hp,
    maxHp: def.hp,
    meter: 0,
    state: 'idle',        // idle | walk | jump | attack | block | hit | down | ko | win
    stateT: 0,
    attack: null,         // current move key
    attackHit: false,
    roundsWon: 0,
    onGround: true,
    blockstun: 0,
    hitstun: 0,
    koSlow: 0,
    // per-frame input latch, filled by input.js / AI
    move: 0,               // -1, 0, +1
    wantJump: false,
    wantBlock: false,
    wantAttack: null,
    // animation helpers
    walkPhase: 0,
    flash: 0,              // white flash frames after a hit
  };
}

export function resetFighter(f, x, groundY) {
  f.x = x;
  f.y = groundY;
  f.vx = 0;
  f.vy = 0;
  f.hp = f.maxHp;
  f.meter = 0;
  f.state = 'idle';
  f.stateT = 0;
  f.attack = null;
  f.attackHit = false;
  f.onGround = true;
  f.blockstun = 0;
  f.hitstun = 0;
  f.flash = 0;
}
