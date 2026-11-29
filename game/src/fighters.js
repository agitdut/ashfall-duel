// fighters.js — one fighter: its body, its state machine and its moves.
// States: idle, walk, jump, attack (startup/active/recovery), block,
// hitstun, blockstun, ko. A fighter cannot act while its state timer
// runs; attacks read their timing from the move data in config.js.

import { ARENA, MOVES, FIGHTERS } from './config.js';

function moveStats(fighterDef, moveName) {
  const base = MOVES[moveName];
  const mod = (fighterDef.moveMods && fighterDef.moveMods[moveName]) || {};
  return {
    name: moveName,
    startup: Math.max(1, base.startup + (mod.startup || 0)),
    active: base.active,
    recovery: Math.max(1, base.recovery + (mod.recovery || 0)),
    reach: base.reach + (mod.reach || 0),
    height: base.height,
    damage: base.damage + (mod.damage || 0),
    knockback: base.knockback,
    hitstop: base.hitstop,
    blockstun: base.blockstun,
    meterGain: base.meterGain,
    whoosh: base.whoosh,
    projectile: base.projectile || false,
    projectileSpeed: base.projectileSpeed || 0,
    projectileDamage: base.projectileDamage || 0,
  };
}

export class Fighter {
  constructor(defId, x, facingRight) {
    this.def = FIGHTERS[defId];
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHasFired = false;
    this.onGround = true;
    this.walkFrame = 0;
    this.blocking = false;
    this.koPose = 0;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.def.height;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hitstun' ||
      this.state === 'blockstun' || this.state === 'ko';
  }

  get attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const stats = moveStats(this.def, this.move);
    const inActive = this.moveFrame >= stats.startup &&
      this.moveFrame < stats.startup + stats.active;
    if (!inActive) return null;
    const dir = this.facingRight ? 1 : -1;
    const front = this.x + dir * (this.width / 2);
    return {
      x: dir > 0 ? front : front - stats.reach,
      y: this.y - this.height - 10,
      w: stats.reach,
      h: stats.height,
      damage: stats.damage,
      knockback: stats.knockback,
      hitstop: stats.hitstop,
      blockstun: stats.blockstun,
      owner: this,
    };
  }

  get bodyBox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  get blockingNow() {
    return this.state === 'block' || (this.state === 'blockstun');
  }

  startAttack(moveName) {
    const stats = moveStats(this.def, moveName);
    if (moveName === 'special' && this.meter < ARENA.specialCost) return false;
    if (moveName === 'special') this.meter -= ARENA.specialCost;
    this.state = 'attack';
    this.stateFrame = 0;
    this.move = moveName;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.moveHasFired = false;
    this.moveStats = stats;
    return true;
  }

  takeHit(box, blocked) {
    if (this.state === 'ko') return 0;
    if (blocked) {
      this.health = Math.max(1, this.health - ARENA.chipDamage);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.blockstunFrames = box.blockstun;
      this.vx = (this.facingRight ? -1 : 1) * box.knockback * 0.35;
      return ARENA.chipDamage;
    }
    this.health = Math.max(0, this.health - box.damage);
    this.meter = Math.min(ARENA.maxMeter, this.meter + 6);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.koPose = 1;
      this.vx = (this.facingRight ? -1 : 1) * box.knockback * 0.8;
      this.vy = -260;
      this.onGround = false;
    } else {
      this.state = 'hitstun';
      this.stateFrame = 0;
      this.hitstunFrames = box.damage >= 10 ? 16 : 11;
      this.vx = (this.facingRight ? -1 : 1) * box.knockback;
    }
    return box.damage;
  }

  gainMeter(amount) {
    this.meter = Math.min(ARENA.maxMeter, this.meter + amount);
  }

  resetForRound(x, facingRight) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.koPose = 0;
    this.onGround = true;
  }

  // One fixed step (1/60s). Input is this frame's intent; the fighter
  // only obeys it when it is free to act.
  step(input, dt) {
    this.stateFrame += 1;
    if (this.state === 'ko') {
      this.applyPhysics(dt);
      return;
    }
    if (this.state === 'attack') {
      this.moveFrame += 1;
      const total = this.moveStats.startup + this.moveStats.active + this.moveStats.recovery;
      if (this.moveFrame >= total) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.move = null;
      }
      this.applyPhysics(dt, true);
      return;
    }
    if (this.state === 'hitstun') {
      if (this.stateFrame >= this.hitstunFrames) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyPhysics(dt);
      return;
    }
    if (this.state === 'blockstun') {
      if (this.stateFrame >= this.blockstunFrames) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyPhysics(dt);
      return;
    }

    // Free to act: walk, jump, block or start an attack.
    this.blocking = !!input.block && this.onGround;
    if (input.attack && this.onGround) {
      if (this.startAttack(input.attack)) return;
    }
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (input.jump && this.onGround) {
      this.vy = -ARENA.jumpSpeed;
      this.onGround = false;
      this.state = 'jump';
      this.stateFrame = 0;
    } else if (input.move !== 0) {
      this.state = this.onGround ? 'walk' : 'jump';
      this.walkFrame += 1;
      this.vx = input.move * ARENA.walkSpeed * this.def.speed;
    } else {
      this.state = this.onGround ? 'idle' : 'jump';
      this.vx = 0;
    }
    this.applyPhysics(dt);
  }

  applyPhysics(dt, attacking) {
    if (!this.onGround) this.vy += ARENA.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (!attacking) {
      // Friction on the ground so knockback slides to a stop.
      if (this.onGround) this.vx *= 0.86;
    } else {
      this.vx *= 0.94;
    }
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') {
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }
    if (this.x < ARENA.leftWall) this.x = ARENA.leftWall;
    if (this.x > ARENA.rightWall) this.x = ARENA.rightWall;
  }

  // Face the opponent whenever free to turn.
  face(opponentX) {
    if (this.state === 'ko') return;
    if (!this.busy) this.facingRight = opponentX > this.x;
  }
}
