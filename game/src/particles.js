// particles.js — hit sparks, dust, drifting ash and ember motes.
// Particles are pure visual feedback: a hit spark that lands, dust
// where a fighter lands, ash that never stops falling over the shrine.

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.ashTimer = 0;
  }

  spawn(p) {
    this.particles.push({
      x: p.x,
      y: p.y,
      vx: p.vx || 0,
      vy: p.vy || 0,
      life: p.life || 0.4,
      maxLife: p.life || 0.4,
      size: p.size || 3,
      color: p.color || '#ffd76a',
      gravity: p.gravity || 0,
      drag: p.drag || 0,
      shape: p.shape || 'circle',
      spin: p.spin || 0,
      angle: p.angle || 0,
    });
  }

  // A starburst of sparks where a blow connects.
  hitSpark(x, y, color, count, power) {
    for (let i = 0; i < (count || 14); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (140 + Math.random() * 320) * (power || 1);
      this.spawn({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.25 + Math.random() * 0.25,
        size: 2 + Math.random() * 3.5,
        color: Math.random() < 0.5 ? color : '#ffffff',
        gravity: 500,
        shape: Math.random() < 0.4 ? 'line' : 'circle',
        angle,
        spin: (Math.random() - 0.5) * 12,
      });
    }
    // One bright core flash so the hit reads at a glance.
    this.spawn({ x, y, life: 0.12, size: 16, color: '#ffffff', shape: 'flash' });
  }

  blockSpark(x, y) {
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const speed = 120 + Math.random() * 180;
      this.spawn({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.2 + Math.random() * 0.15,
        size: 2 + Math.random() * 2,
        color: '#9ef0ff',
        gravity: 300,
        shape: 'line',
        angle,
      });
    }
  }

  dust(x, y, count) {
    for (let i = 0; i < (count || 8); i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 40,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 120,
        vy: -20 - Math.random() * 50,
        life: 0.4 + Math.random() * 0.3,
        size: 3 + Math.random() * 4,
        color: '#8a6a58',
        gravity: -60,
        shape: 'circle',
      });
    }
  }

  emberTrail(x, y, color) {
    this.spawn({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 40,
      life: 0.35,
      size: 2 + Math.random() * 2.5,
      color,
      shape: 'circle',
    });
  }

  update(dt) {
    this.ashTimer -= dt;
    if (this.ashTimer <= 0) {
      this.ashTimer = 0.09;
      // Endless ash drifting down over the arena, two flakes at a time.
      for (let i = 0; i < 2; i++) {
        this.spawn({
          x: Math.random() * 1280,
          y: -8,
          vx: -12 - Math.random() * 22,
          vy: 34 + Math.random() * 42,
          life: 9,
          size: 1.5 + Math.random() * 2,
          color: Math.random() < 0.25 ? '#ffb347' : '#cfc4c9',
          shape: 'circle',
        });
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 1 - p.drag * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
    if (this.particles.length > 600) {
      this.particles.splice(0, this.particles.length - 600);
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.shape === 'line') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(p.angle) * p.size * 3, p.y - Math.sin(p.angle) * p.size * 3);
        ctx.stroke();
      } else if (p.shape === 'flash') {
        // A starburst core so a landed hit reads at a glance, even small.
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        for (let r = 0; r < 8; r++) {
          const a = (r / 8) * Math.PI * 2 + p.angle;
          const len = p.size * (1.6 + (r % 2) * 0.9) * alpha;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a) * p.size * 0.5, p.y + Math.sin(a) * p.size * 0.5);
          ctx.lineTo(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
