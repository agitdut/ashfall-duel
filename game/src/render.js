// render.js — everything the player sees: the shrine stage, the two
// fighters drawn as original vector sprites, the HUD (health, timer,
// meter, round embers) and the round banners. No images are loaded;
// every pixel is drawn from code, so the game needs no assets.

import { ARENA, STAGE } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  clear() {
    this.ctx.clearRect(0, 0, ARENA.width, ARENA.height);
  }

  drawStage(t) {
    const ctx = this.ctx;
    this.time = t;
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ARENA.width, ARENA.groundY + 4);
    // Low sun, half hidden behind the far ridge.
    ctx.fillStyle = STAGE.sunColor;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(640, 470, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(640, 470, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Mountain ridges.
    ctx.fillStyle = STAGE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(180, 330);
    ctx.lineTo(360, 440);
    ctx.lineTo(560, 320);
    ctx.lineTo(760, 450);
    ctx.lineTo(960, 340);
    ctx.lineTo(1140, 440);
    ctx.lineTo(1280, 380);
    ctx.lineTo(1280, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = STAGE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(240, 430);
    ctx.lineTo(480, 510);
    ctx.lineTo(720, 420);
    ctx.lineTo(980, 510);
    ctx.lineTo(1280, 440);
    ctx.lineTo(1280, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    // Broken shrine pillars framing the arena.
    this.drawPillar(96, 300, 150);
    this.drawPillar(1184, 300, 150);
    this.drawPillar(210, 380, 90);
    this.drawPillar(1070, 380, 90);
    // Stone floor with glowing lava cracks.
    ctx.fillStyle = STAGE.floor;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
    ctx.fillStyle = STAGE.floorTop;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, 8);
    ctx.strokeStyle = STAGE.floorLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ARENA.groundY + 8);
    ctx.lineTo(ARENA.width, ARENA.groundY + 8);
    ctx.stroke();
    const cracks = [
      [300, 648, 420, 690], [560, 640, 700, 700], [880, 652, 1000, 688], [120, 660, 220, 700],
    ];
    ctx.strokeStyle = STAGE.lava;
    ctx.lineWidth = 3;
    ctx.shadowColor = STAGE.lavaGlow;
    ctx.shadowBlur = 10 + Math.sin(t * 2) * 4;
    for (const [x1, y1, x2, y2] of cracks) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo((x1 + x2) / 2 + 18, (y1 + y2) / 2 - 6);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  drawPillar(x, topY, height) {
    const ctx = this.ctx;
    ctx.fillStyle = STAGE.pillar;
    ctx.fillRect(x - 22, topY, 44, height);
    ctx.fillStyle = STAGE.shrineDark;
    ctx.fillRect(x - 30, topY - 14, 60, 16);
    ctx.fillRect(x - 30, topY + height - 8, 60, 10);
    ctx.fillStyle = STAGE.shrineStone;
    ctx.fillRect(x - 16, topY + 18, 32, height - 36);
    // A crack down the pillar, and a small ember brazier on top.
    ctx.strokeStyle = STAGE.shrineDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, topY + 20);
    ctx.lineTo(x + 4, topY + 60);
    ctx.lineTo(x - 2, topY + 110);
    ctx.stroke();
    ctx.fillStyle = STAGE.lava;
    ctx.beginPath();
    ctx.arc(x, topY - 20, 7 + Math.sin(this.time * 3 + x) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // One fighter, posed by its state. dir is +1 facing right, -1 left.
  drawFighter(f, t) {
    const ctx = this.ctx;
    const d = f.def;
    const dir = f.facingRight ? 1 : -1;
    const h = f.height;
    const w = f.width;
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.state === 'ko') {
      // Lying flat on the ground, weapon dropped beside the body.
      ctx.rotate(dir * Math.PI / 2 * 0.94);
      ctx.translate(0, -h * 0.28);
      this.drawBody(f, d, h, w, 'ko', 0, t);
      ctx.restore();
      return;
    }
    // Bob while idle, lean while walking, crouch while blocking.
    let bob = 0;
    let lean = 0;
    let crouch = 0;
    if (f.state === 'idle') bob = Math.sin(t * 2.4 + f.x) * 2;
    if (f.state === 'walk') {
      bob = Math.abs(Math.sin(f.walkFrame * 0.35)) * 3;
      lean = dir * 0.08;
    }
    if (f.state === 'block' || f.state === 'blockstun') crouch = 8;
    if (f.state === 'hitstun') lean = -dir * 0.22;
    if (f.state === 'jump') lean = dir * 0.1;
    ctx.translate(0, -bob + crouch);
    ctx.rotate(lean);
    // Attack poses: wind up, lunge forward, recover.
    let lunge = 0;
    let armSwing = 0;
    if (f.state === 'attack' && f.moveStats) {
      const s = f.moveStats;
      const frame = f.moveFrame;
      if (frame < s.startup) {
        lunge = -10 * (frame / s.startup);
        armSwing = -0.5 * (frame / s.startup);
      } else if (frame < s.startup + s.active) {
        lunge = 26;
        armSwing = 1.15;
      } else {
        const rec = (frame - s.startup - s.active) / s.recovery;
        lunge = 26 * (1 - rec);
        armSwing = 1.15 * (1 - rec);
      }
    }
    ctx.translate(dir * lunge, 0);
    this.drawBody(f, d, h, w, f.state, armSwing, t);
    ctx.restore();
  }

  drawBody(f, d, h, w, state, armSwing, t) {
    const ctx = this.ctx;
    const dir = f.facingRight ? 1 : -1;
    const flash = state === 'hitstun' && (f.stateFrame % 4 < 2);
    const main = flash ? '#ffffff' : d.color;
    const dark = flash ? '#dddddd' : d.dark;
    const legSwing = state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 12 : 0;
    const air = state === 'jump' ? 14 : 0;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.62, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs: front leg forward, back leg trailing.
    ctx.strokeStyle = dark;
    ctx.lineCap = 'round';
    ctx.lineWidth = w * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.52);
    ctx.lineTo(dir * 14 + legSwing, -air);
    ctx.moveTo(0, -h * 0.52);
    ctx.lineTo(-dir * 16 - legSwing, -air);
    ctx.stroke();
    // Torso: a broad sash over a tunic, distinct per fighter.
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.52);
    ctx.lineTo(w * 0.42, -h * 0.52);
    ctx.lineTo(w * 0.36, -h * 0.86);
    ctx.lineTo(-w * 0.36, -h * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.cloth;
    ctx.fillRect(-w * 0.42, -h * 0.62, w * 0.84, h * 0.07);
    // Belt and sash knot.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-w * 0.3, -h * 0.56, w * 0.6, h * 0.045);
    // Head with a headband (Kira) or a horned helm (Sable).
    const headY = -h * 0.93;
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(dir * 4, headY, h * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(dir * 2, headY - h * 0.02, h * 0.085, Math.PI, Math.PI * 2);
    ctx.fill();
    if (f.def.id === 'kira') {
      // Flowing ember scarf.
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-dir * 4, headY + 4);
      ctx.quadraticCurveTo(-dir * 44, headY + 8 + Math.sin(t * 5) * 6, -dir * 62, headY + 22 + Math.sin(t * 5 + 1) * 8);
      ctx.stroke();
      ctx.fillStyle = d.accent;
      ctx.fillRect(dir * 2 - 12, headY - h * 0.045, 24, 5);
    } else {
      // Wide pauldrons and a horned helm.
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.arc(-dir * w * 0.34, -h * 0.84, w * 0.24, 0, Math.PI * 2);
      ctx.arc(dir * w * 0.34, -h * 0.84, w * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8e0d0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-dir * 8, headY - h * 0.06);
      ctx.quadraticCurveTo(-dir * 26, headY - h * 0.16, -dir * 20, headY - h * 0.2);
      ctx.moveTo(dir * 8, headY - h * 0.06);
      ctx.quadraticCurveTo(dir * 26, headY - h * 0.16, dir * 20, headY - h * 0.2);
      ctx.stroke();
    }
    // Eyes face the opponent.
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(dir * 10, headY - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Arms and weapon, posed by the attack swing.
    const shoulderY = -h * 0.8;
    const armLen = h * 0.34;
    const reach = (f.moveStats && state === 'attack')
      ? f.moveStats.reach * 0.85
      : armLen;
    const armAngle = -0.5 + armSwing;
    const handX = dir * (Math.cos(armAngle) * reach);
    const handY = shoulderY + Math.sin(armAngle) * reach * 0.5 - 6;
    ctx.strokeStyle = main;
    ctx.lineWidth = w * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    // Rear arm guards while blocking.
    if (state === 'block' || state === 'blockstun') {
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-dir * 6, shoulderY + 6);
      ctx.lineTo(dir * (w * 0.5), shoulderY - 10);
      ctx.stroke();
      ctx.fillStyle = 'rgba(158,240,255,0.35)';
      ctx.beginPath();
      ctx.arc(dir * (w * 0.55), shoulderY - 8, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawWeapon(f, d, handX, handY, dir, state, armSwing);
  }

  drawWeapon(f, d, handX, handY, dir, state, armSwing) {
    const ctx = this.ctx;
    const attacking = state === 'attack';
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(dir * (-0.6 + armSwing * 0.9));
    if (f.def.id === 'kira') {
      // Ember blade: a curved sword that glows when it swings.
      ctx.strokeStyle = attacking ? '#ffe9a8' : '#d8d3c8';
      ctx.lineWidth = 5;
      ctx.shadowColor = d.accent;
      ctx.shadowBlur = attacking ? 14 : 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 34, -8, dir * 62, -26);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(-dir * 6, -4, 12, 8);
    } else {
      // Ash spear: long haft, wide crescent head.
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-dir * 20, 10);
      ctx.lineTo(dir * 66, -18);
      ctx.stroke();
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(dir * 66, -18);
      ctx.lineTo(dir * 92, -34);
      ctx.lineTo(dir * 84, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dir * 66, -18);
      ctx.lineTo(dir * 58, 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawProjectiles(projectiles, t) {
    const ctx = this.ctx;
    for (const p of projectiles) {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 14);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, p.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHud(a, b, timeLeft, round, banner) {
    const ctx = this.ctx;
    // Health bars, mirrored, with names and round embers.
    this.drawHealthBar(40, 28, 520, 26, a, false);
    this.drawHealthBar(720, 28, 520, 26, b, true);
    // Timer in the middle.
    ctx.fillStyle = '#1c1030';
    ctx.beginPath();
    ctx.arc(640, 46, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc23d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(timeLeft)), 640, 48);
    // Round embers under each name, clear of the health bar text.
    this.drawRoundPips(40, 92, a.roundsWon, '#ff5a2a');
    this.drawRoundPips(1240, 92, b.roundsWon, '#2fb3c9', true);
    // Meter bars at the bottom corners.
    this.drawMeterBar(40, 690, 300, a, false);
    this.drawMeterBar(940, 690, 300, b, true);
    // Center banner (ROUND 1, FIGHT!, K.O., winner).
    if (banner && banner.text) {
      const alpha = banner.alpha !== undefined ? banner.alpha : 1;
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 92px sans-serif';
      ctx.shadowColor = banner.color || '#ff5a2a';
      ctx.shadowBlur = 30;
      ctx.fillStyle = banner.color || '#ff5a2a';
      ctx.fillText(banner.text, 640, 300);
      ctx.shadowBlur = 0;
      if (banner.sub) {
        ctx.font = 'bold 30px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(banner.sub, 640, 372);
      }
      ctx.globalAlpha = 1;
    }
    // Round label under the timer.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${round}`, 640, 96);
  }

  drawHealthBar(x, y, w, h, f, rightAligned) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, h);
    const frac = Math.max(0, f.health / ARENA.maxHealth);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (rightAligned) {
      grad.addColorStop(0, '#ffb347');
      grad.addColorStop(1, f.def.color);
    } else {
      grad.addColorStop(0, f.def.color);
      grad.addColorStop(1, '#ffb347');
    }
    ctx.fillStyle = grad;
    const barW = w * frac;
    ctx.fillRect(rightAligned ? x + w - barW : x, y, barW, h);
    // Low health flashes white at the end of the bar.
    if (frac > 0 && frac < 0.25 && Math.floor(this.time * 6) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(rightAligned ? x + w - barW : x, y, barW, h);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = rightAligned ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${f.def.name}  ·  ${f.def.title}`, rightAligned ? x + w : x, y + h + 24);
  }

  drawRoundPips(x, y, won, color, rightAligned) {
    const ctx = this.ctx;
    for (let i = 0; i < ARENA.roundsToWin; i++) {
      const px = rightAligned ? x - i * 26 : x + i * 26;
      ctx.beginPath();
      ctx.arc(px, y, 9, 0, Math.PI * 2);
      if (i < won) {
        ctx.fillStyle = color;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - 2, y - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  drawMeterBar(x, y, w, f, rightAligned) {
    const ctx = this.ctx;
    const frac = f.meter / ARENA.maxMeter;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, 14);
    ctx.fillStyle = '#12202a';
    ctx.fillRect(x, y, w, 8);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, f.def.accent);
    grad.addColorStop(1, f.def.color);
    ctx.fillStyle = grad;
    const barW = w * frac;
    ctx.fillRect(rightAligned ? x + w - barW : x, y, barW, 8);
    ctx.fillStyle = frac >= 0.5 ? f.def.accent : 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = rightAligned ? 'right' : 'left';
    const label = frac >= 0.5 ? 'SPECIAL READY' : 'METER';
    ctx.fillText(label, rightAligned ? x + w : x, y - 6);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = rightAligned ? 'left' : 'right';
    ctx.fillText(f.def.name, rightAligned ? x - 8 : x + w + 8, y + 8);
  }

  drawTitle(a, b, t) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,6,20,0.55)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc23d';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('TWO PLAYERS  ·  ONE KEYBOARD  ·  BEST OF THREE', 640, 150);
    ctx.font = 'bold 110px sans-serif';
    ctx.shadowColor = '#ff5a2a';
    ctx.shadowBlur = 40;
    ctx.fillStyle = '#ff5a2a';
    ctx.fillText('ASHFALL', 640, 260);
    ctx.fillStyle = '#2fb3c9';
    ctx.shadowColor = '#2fb3c9';
    ctx.fillText('DUEL', 640, 370);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('A ruined shrine. Two fighters. The ash keeps score.', 640, 420);
    // Fighter cards.
    this.drawFighterCard(340, 470, a, 'P1', ['A/D move', 'W jump', 'S block', 'F jab · G sweep · H special']);
    this.drawFighterCard(940, 470, b, 'P2', ['←/→ move', '↑ jump', '↓ block', ', jab · . sweep · / special']);
    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ffc23d';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('PRESS ENTER TO FIGHT', 640, 660);
    }
  }

  drawFighterCard(cx, cy, f, tag, lines) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(cx - 170, cy - 40, 340, 150);
    ctx.strokeStyle = f.def.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 170, cy - 40, 340, 150);
    ctx.fillStyle = f.def.color;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${tag} — ${f.def.name}`, cx - 150, cy - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.fillText(f.def.title, cx - 150, cy + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '15px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, cx - 150, cy + 42 + i * 20));
    ctx.fillStyle = f.def.accent;
    ctx.font = 'italic 14px sans-serif';
    ctx.fillText(`"${f.def.taunt}"`, cx - 150, cy + 42 + lines.length * 20 + 4);
  }

  drawPause(t) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,6,20,0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to resume · R to restart the match', 640, 390);
  }
}
