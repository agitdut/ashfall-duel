// config.js — every number that tunes Ashfall Duel lives here.
// Two original fighters duel in a ruined volcanic shrine at dusk:
// Kira, the ember fencer (fast, short reach) against Sable, the ash
// warden (slow, long spear reach). Nothing here copies any existing game.

export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 620,
  leftWall: 70,
  rightWall: 1210,
  roundTime: 60,
  roundsToWin: 2,
  gravity: 2600,
  walkSpeed: 340,
  jumpSpeed: 980,
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
  chipDamage: 2,
};

// A move is data, not code: startup frames, active frames, recovery
// frames, reach, damage, knockback and how long the hit freezes both
// fighters (hitstop). Frames run at 60 per second.
export const MOVES = {
  jab: {
    name: 'jab',
    startup: 5,
    active: 4,
    recovery: 9,
    reach: 92,
    height: 64,
    damage: 6,
    knockback: 170,
    hitstop: 4,
    blockstun: 10,
    meterGain: 8,
    whoosh: 620,
  },
  sweep: {
    name: 'sweep',
    startup: 11,
    active: 5,
    recovery: 18,
    reach: 132,
    height: 48,
    damage: 11,
    knockback: 380,
    hitstop: 7,
    blockstun: 16,
    meterGain: 12,
    whoosh: 420,
  },
  special: {
    name: 'special',
    startup: 14,
    active: 3,
    recovery: 22,
    reach: 78,
    height: 60,
    damage: 9,
    knockback: 260,
    hitstop: 6,
    blockstun: 14,
    meterGain: 0,
    whoosh: 500,
    projectile: true,
    projectileSpeed: 620,
    projectileDamage: 10,
  },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fencer',
    color: '#ff5a2a',
    dark: '#b3270e',
    accent: '#ffc23d',
    cloth: '#ff8a4d',
    height: 178,
    width: 62,
    speed: 1.12,
    // Kira is quick: her jab starts a frame sooner and recovers faster.
    moveMods: { jab: { startup: -1, recovery: -2 }, sweep: { startup: -1 } },
    taunt: 'The ash remembers every spark.',
  },
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'Ash Warden',
    color: '#2fb3c9',
    dark: '#0f5f73',
    accent: '#9ef0ff',
    cloth: '#3d6f8a',
    height: 196,
    width: 78,
    speed: 0.92,
    // Sable is slow but his spear reaches further and hits harder.
    moveMods: { jab: { reach: 26, damage: 2 }, sweep: { reach: 34, damage: 2 } },
    taunt: 'Stone outlasts flame.',
  },
};

// Keyboard layout: two players share one keyboard. P1 on the left hand
// (WASD + F/G/H), P2 on the right (arrows + comma/period/slash).
export const KEYMAP = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    sweep: 'KeyG',
    special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'Comma',
    sweep: 'Period',
    special: 'Slash',
  },
};

export const STAGE = {
  skyTop: '#1c1030',
  skyMid: '#4a1f33',
  skyLow: '#8a3a24',
  sunColor: '#ffb347',
  mountainFar: '#3a2140',
  mountainNear: '#2a1630',
  shrineStone: '#4d3a4a',
  shrineDark: '#33232f',
  pillar: '#5c4657',
  floorTop: '#6b4a3d',
  floor: '#4a2f28',
  floorLine: '#7d5a48',
  lava: '#ff6a1f',
  lavaGlow: '#ffb347',
};
