// combat.js — what happens when fists meet: hit resolution, blocking,
// projectiles, hitstop, screen shake, and the round and match flow.
// The referee: rounds end on KO or timeout, the match ends at two
// round wins, and the winner is whoever took the last round.

import { ARENA } from './config.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Projectile {
  constructor(x, y, dir, owner, color, damage) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.color = color;
    this.damage = damage;
    this.speed = 620;
    this.radius = 20;
    this.alive = true;
    this.age = 0;
  }

  step(dt) {
    this.age += dt;
    this.x += this.dir * this.speed * dt;
    if (this.x < 20 || this.x > ARENA.width - 20 || this.age > 3) this.alive = false;
  }

  get box() {
    return { x: this.x - this.radius, y: this.y - this.radius, w: this.radius * 2, h: this.radius * 2 };
  }
}

export class Combat {
  constructor(particles, sounds) {
    this.particles = particles;
    this.sounds = sounds;
    this.projectiles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
  }

  reset() {
    this.projectiles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
  }

  // Fire a special projectile when the attack reaches its active frames.
  maybeFireProjectile(fighter) {
    if (!fighter.moveStats || !fighter.moveStats.projectile) return;
    if (fighter.moveHasFired) return;
    if (fighter.moveFrame < fighter.moveStats.startup) return;
    fighter.moveHasFired = true;
    const dir = fighter.facingRight ? 1 : -1;
    this.projectiles.push(new Projectile(
      fighter.x + dir * (fighter.width / 2 + 24),
      fighter.y - fighter.height * 0.62,
      dir,
      fighter,
      fighter.def.color,
      fighter.moveStats.projectileDamage,
    ));
    this.sounds.special();
  }

  // Resolve one attack box against one defender. Returns the damage
  // dealt, or 0 when it missed or already connected this swing.
  resolveAttack(attacker, defender) {
    const box = attacker.attackBox;
    if (!box || attacker.moveHasHit) return 0;
    const body = defender.bodyBox;
    if (!boxesOverlap(box, body)) return 0;
    attacker.moveHasHit = true;
    const blocked = defender.blockingNow &&
      ((defender.facingRight && attacker.x > defender.x) ||
       (!defender.facingRight && attacker.x < defender.x));
    const dealt = defender.takeHit(box, blocked);
    const hitX = defender.x + (defender.facingRight ? -1 : 1) * defender.width * 0.4;
    const hitY = defender.y - defender.height * 0.62;
    if (blocked) {
      this.particles.blockSpark(hitX, hitY);
      this.sounds.block();
      this.hitstop = 3;
    } else {
      this.particles.hitSpark(hitX, hitY, attacker.def.accent, box.damage >= 10 ? 22 : 14, box.damage >= 10 ? 1.4 : 1);
      this.sounds.hit(box.damage >= 10);
      this.hitstop = box.hitstop;
      this.shake = box.damage >= 10 ? 9 : 5;
      attacker.gainMeter(box.meterGain);
    }
    return dealt;
  }

  resolveProjectiles(defenderA, defenderB) {
    const defenders = [defenderA, defenderB];
    for (const proj of this.projectiles) {
      if (!proj.alive) continue;
      for (const defender of defenders) {
        if (defender === proj.owner || defender.state === 'ko') continue;
        if (!boxesOverlap(proj.box, defender.bodyBox)) continue;
        proj.alive = false;
        const blocked = defender.blockingNow &&
          ((defender.facingRight && proj.owner.x > defender.x) ||
           (!defender.facingRight && proj.owner.x < defender.x));
        const fakeBox = {
          damage: proj.damage, knockback: 240, hitstop: 6, blockstun: 14,
        };
        defender.takeHit(fakeBox, blocked);
        if (blocked) {
          this.particles.blockSpark(proj.x, proj.y);
          this.sounds.block();
        } else {
          this.particles.hitSpark(proj.x, proj.y, proj.color, 16, 1.2);
          this.sounds.hit(false);
          this.hitstop = 6;
          this.shake = 6;
          proj.owner.gainMeter(6);
        }
        break;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  // Keep the fighters from walking through each other.
  separate(a, b) {
    const minGap = (a.width + b.width) / 2 + 6;
    const gap = b.x - a.x;
    if (Math.abs(gap) >= minGap) return;
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(ARENA.leftWall, a.x - push * dir);
    b.x = Math.min(ARENA.rightWall, b.x + push * dir);
  }

  // The round's end: KO, timeout, or a double KO. Returns the winning
  // fighter, 'draw' for a double KO or timeout draw, or null while the
  // round is still running.
  roundWinner(a, b, timeLeft) {
    const aDead = a.health <= 0;
    const bDead = b.health <= 0;
    if (aDead && bDead) return 'draw';
    if (aDead) return b;
    if (bDead) return a;
    if (timeLeft <= 0) {
      if (a.health === b.health) return 'draw';
      return a.health > b.health ? a : b;
    }
    return null;
  }
}
