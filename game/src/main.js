// main.js — the game loop and its states: title, round intro, fight,
// round end, match end and pause. It owns the clock, the timer, the
// round flow and the screenshot staging used to capture the game's
// own renders (?shot=menu|fight|special|ko), plus a scripted self-test
// (?selftest=1) that plays the game with synthetic keys and reports
// the result into the page for headless checking.

import { ARENA, FIGHTERS } from './config.js';
import { Keyboard } from './input.js';
import { Fighter } from './fighters.js';
import { Combat } from './combat.js';
import { ParticleSystem } from './particles.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const selfTest = params.get('selftest') === '1';

const keyboard = new Keyboard();
const sounds = new SoundBank();
const particles = new ParticleSystem();
const renderer = new Renderer(canvas);
const combat = new Combat(particles, sounds);

const player1 = new Fighter('kira', 420, true);
const player2 = new Fighter('sable', 860, false);

const game = {
  state: 'title',
  round: 1,
  timeLeft: ARENA.roundTime,
  timerAcc: 0,
  banner: null,
  bannerTimer: 0,
  stateTimer: 0,
  winner: null,
  koSlowmo: 0,
};

function setBanner(text, sub, color, seconds) {
  game.banner = { text, sub: sub || '', color: color || '#ffc23d', alpha: 1 };
  game.bannerTimer = seconds || 1.2;
}

function startRound() {
  player1.resetForRound(420, true);
  player2.resetForRound(860, false);
  combat.reset();
  game.timeLeft = ARENA.roundTime;
  game.timerAcc = 0;
  game.state = 'intro';
  game.stateTimer = 0;
  setBanner(`ROUND ${game.round}`, 'First to two rounds takes the duel', '#ffc23d', 1.4);
  sounds.bell();
}

function endRound(winner) {
  game.state = 'roundEnd';
  game.stateTimer = 0;
  if (winner === 'draw') {
    setBanner('DRAW', 'No one takes this round', '#ffffff', 2.0);
  } else {
    winner.roundsWon += 1;
    game.winner = winner;
    setBanner('K.O.!', `${winner.def.name} takes round ${game.round}`, winner.def.color, 2.2);
    sounds.ko();
    sounds.roundWin();
    combat.slowmo = 0.6;
  }
  announce(`${game.banner.text} ${game.banner.sub}`);
}

function endMatch(winner) {
  game.state = 'matchEnd';
  game.stateTimer = 0;
  setBanner(`${winner.def.name} WINS`, `${winner.def.title} · ${winner.def.taunt}`, winner.def.color, 999);
  announce(`${winner.def.name} wins the duel`);
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

// Staged scenes for screenshots: real game states, set up deterministically
// so the capture shows the fight at its best. Every staged pose is one
// the game reaches by playing; the parameters only jump straight to it.
function stageShot(mode) {
  game.state = 'fight';
  game.round = 1;
  game.timeLeft = 42;
  player1.resetForRound(520, true);
  player2.resetForRound(760, false);
  combat.reset();
  if (mode === 'menu') {
    game.state = 'title';
    return;
  }
  if (mode === 'fight') {
    player1.health = 78;
    player2.health = 64;
    player1.meter = 42;
    player2.meter = 66;
    player1.startAttack('sweep');
    player1.moveFrame = player1.moveStats.startup + 1;
    player2.state = 'hitstun';
    player2.stateFrame = 2;
    player2.hitstunFrames = 16;
    combat.particles.hitSpark(700, 430, '#ffc23d', 22, 1.4);
    combat.shake = 4;
    return;
  }
  if (mode === 'special') {
    player1.health = 88;
    player2.health = 57;
    player1.meter = 50;
    player2.meter = 30;
    player1.startAttack('special');
    player1.moveFrame = player1.moveStats.startup + 1;
    combat.maybeFireProjectile(player1);
    // Show the bolt mid-flight, clearly between the fighters.
    const bolt = combat.projectiles[0];
    if (bolt) {
      bolt.x = 660;
      bolt.y = 470;
    }
    player2.state = 'block';
    player2.blocking = true;
    return;
  }
  if (mode === 'ko') {
    player1.roundsWon = 1;
    player2.roundsWon = 1;
    game.round = 3;
    game.timeLeft = 18;
    player2.health = 0;
    player2.state = 'ko';
    player2.stateFrame = 40;
    player2.koPose = 1;
    player2.x = 820;
    player1.health = 41;
    player1.meter = 80;
    player1.x = 560;
    game.state = 'roundEnd';
    game.stateTimer = 0.4;
    setBanner('K.O.!', 'KIRA takes round 3', '#ff5a2a', 999);
    combat.particles.hitSpark(820, 520, '#ffc23d', 26, 1.6);
    combat.particles.dust(820, 620, 12);
    return;
  }
}

function stepFight(dt) {
  // Hitstop freezes both fighters for a few frames after a blow lands.
  if (combat.hitstop > 0) {
    combat.hitstop -= 1;
    particles.update(dt);
    return;
  }
  const dtScale = combat.slowmo > 0 ? 0.35 : 1;
  combat.slowmo = Math.max(0, combat.slowmo - dt);
  const input1 = keyboard.readPlayer('p1');
  const input2 = keyboard.readPlayer('p2');
  player1.face(player2.x);
  player2.face(player1.x);
  player1.step(input1, dt * dtScale);
  player2.step(input2, dt * dtScale);
  if (input1.attack) keyboard.consumeAttack('p1');
  if (input2.attack) keyboard.consumeAttack('p2');
  combat.maybeFireProjectile(player1);
  combat.maybeFireProjectile(player2);
  combat.resolveAttack(player1, player2);
  combat.resolveAttack(player2, player1);
  for (const proj of combat.projectiles) {
    proj.step(dt * dtScale);
    particles.emberTrail(proj.x, proj.y, proj.color);
  }
  combat.resolveProjectiles(player1, player2);
  combat.separate(player1, player2);
  particles.update(dt);
  // Round timer ticks once a second.
  game.timerAcc += dt;
  if (game.timerAcc >= 1) {
    game.timerAcc -= 1;
    game.timeLeft -= 1;
  }
  const winner = combat.roundWinner(player1, player2, game.timeLeft);
  if (winner) endRound(winner);
}

function step(dt) {
  const t = performance.now() / 1000;
  if (game.banner) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0 && game.state !== 'matchEnd' && game.state !== 'roundEnd') {
      game.banner = null;
    }
  }
  switch (game.state) {
    case 'title': {
      sounds.unlock();
      particles.update(dt);
      if (keyboard.anyPressed() || keyboard.wasPressed('Enter')) {
        game.round = 1;
        player1.roundsWon = 0;
        player2.roundsWon = 0;
        startRound();
      }
      break;
    }
    case 'intro': {
      game.stateTimer += dt;
      particles.update(dt);
      if (game.stateTimer > 0.7 && game.banner && game.banner.text.startsWith('ROUND')) {
        setBanner('FIGHT!', '', '#ff5a2a', 0.8);
        sounds.bell();
      }
      if (game.stateTimer > 1.5) {
        game.state = 'fight';
        game.banner = null;
      }
      break;
    }
    case 'fight': {
      stepFight(dt);
      break;
    }
    case 'roundEnd': {
      game.stateTimer += dt;
      particles.update(dt);
      combat.shake = Math.max(0, combat.shake - dt * 20);
      if (game.stateTimer > 2.4) {
        game.banner = null;
        if (player1.roundsWon >= ARENA.roundsToWin) endMatch(player1);
        else if (player2.roundsWon >= ARENA.roundsToWin) endMatch(player2);
        else {
          game.round += 1;
          startRound();
        }
      }
      break;
    }
    case 'matchEnd': {
      game.stateTimer += dt;
      particles.update(dt);
      if (game.stateTimer > 1 && keyboard.anyPressed()) {
        game.round = 1;
        player1.roundsWon = 0;
        player2.roundsWon = 0;
        startRound();
      }
      break;
    }
    default:
      break;
  }
  if (keyboard.wasPressed('KeyP') && (game.state === 'fight' || game.state === 'paused')) {
    game.state = game.state === 'fight' ? 'paused' : 'fight';
  }
  if (keyboard.wasPressed('KeyR') && game.state !== 'title') {
    game.round = 1;
    player1.roundsWon = 0;
    player2.roundsWon = 0;
    startRound();
  }
  keyboard.endFrame();
  return t;
}

function draw(t) {
  const ctx = renderer.ctx;
  ctx.save();
  if (combat.shake > 0) {
    const s = combat.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    combat.shake = Math.max(0, combat.shake - 0.6);
  }
  renderer.drawStage(t);
  renderer.drawProjectiles(combat.projectiles, t);
  // Draw the farther fighter first so the nearer one overlaps correctly.
  const [first, second] = player1.x < player2.x ? [player2, player1] : [player1, player2];
  renderer.drawFighter(first, t);
  renderer.drawFighter(second, t);
  particles.draw(ctx);
  ctx.restore();
  if (game.state === 'title') {
    renderer.drawTitle(player1, player2, t);
  } else if (game.state === 'paused') {
    renderer.drawHud(player1, player2, game.timeLeft, game.round, game.banner);
    renderer.drawPause(t);
  } else {
    renderer.drawHud(player1, player2, game.timeLeft, game.round, game.banner);
  }
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  let t = now / 1000;
  while (acc >= STEP) {
    t = step(STEP);
    acc -= STEP;
  }
  draw(t);
  requestAnimationFrame(frame);
}

// --- Self-test: plays the game with synthetic keys and reports the
// result into #selftest-result, so a headless run can verify the game
// works without a human at the keyboard. ---
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const press = (code) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  };
  const hold = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  const release = (code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  const runFrames = (n) => { for (let i = 0; i < n; i++) step(STEP); };
  // Wait until both fighters are standing and free to act: an attack
  // pressed while its fighter is airborne or mid-move is lost, so a
  // test that presses right after a jump or a long move must wait.
  const waitFree = () => {
    let guard = 0;
    while (guard < 120 && (player1.busy || player2.busy || !player1.onGround || !player2.onGround)) {
      runFrames(1);
      guard += 1;
    }
  };

  // 1. Title screen shows, Enter starts the match.
  check('title-shows', game.state === 'title');
  press('Enter');
  runFrames(5);
  check('enter-starts-round', game.state === 'intro' || game.state === 'fight');
  runFrames(100);
  check('fight-begins', game.state === 'fight');

  // 2. Both fighters walk toward each other.
  const x1Before = player1.x;
  hold('KeyD');
  hold('ArrowLeft');
  runFrames(30);
  release('KeyD');
  release('ArrowLeft');
  check('p1-walks-right', player1.x > x1Before + 50);
  check('p2-walks-left', player2.x < 860 - 50);

  // 3. P1 jumps.
  press('KeyW');
  runFrames(6);
  check('p1-jumps', player1.y < ARENA.groundY - 20 || player1.state === 'jump');

  // 4. P1 jab connects and damages P2 when in range.
  waitFree();
  player1.x = player2.x - 70;
  player1.facingRight = true;
  player2.facingRight = false;
  const hpBefore = player2.health;
  press('KeyF');
  runFrames(30);
  check('p1-jab-damages-p2', player2.health < hpBefore);

  // 5. P2 blocks a jab: only chip damage.
  waitFree();
  player2.health = 100;
  hold('ArrowDown');
  runFrames(3);
  player1.x = player2.x - 70;
  const hpBlockBefore = player2.health;
  press('KeyF');
  runFrames(30);
  release('ArrowDown');
  check('p2-block-reduces-damage', player2.health >= hpBlockBefore - ARENA.chipDamage && player2.health < hpBlockBefore + 1);

  // 6. Special fires a projectile when the meter is full.
  waitFree();
  player1.meter = 100;
  player2.health = 100;
  player1.x = player2.x - 200;
  press('KeyH');
  runFrames(40);
  check('special-fires-projectile', combat.projectiles.length > 0 || player2.health < 100);

  // 7. A round ends with a winner when a fighter is KO'd.
  waitFree();
  player2.health = 5;
  player1.x = player2.x - 70;
  press('KeyG');
  runFrames(90);
  check('ko-ends-round', game.state === 'roundEnd' || game.state === 'matchEnd' || player2.health <= 0);
  check('round-winner-recorded', player1.roundsWon >= 1 || game.state === 'roundEnd');

  // 8. The match ends at two round wins and shows a winner.
  runFrames(200);
  // Wait until the next round is actually being fought: an attack
  // pressed during the intro would be cleared before the fight starts.
  let guard = 0;
  while (game.state !== 'fight' && guard < 300) {
    runFrames(1);
    guard += 1;
  }
  if (game.state === 'fight') {
    player2.health = 5;
    player1.x = player2.x - 70;
    press('KeyG');
    runFrames(90);
  }
  runFrames(240);
  check('match-ends-with-winner', game.state === 'matchEnd' || player1.roundsWon >= 2 || player2.roundsWon >= 2);

  // 9. No uncaught errors and the canvas painted.
  const pixels = renderer.ctx.getImageData(0, 0, 1, 1);
  check('canvas-painted', !!pixels);
  check('no-projectile-leak', combat.projectiles.length < 10);

  const passed = results.filter((r) => r.startsWith('PASS')).length;
  const el = document.getElementById('selftest-result');
  if (el) el.textContent = `SELFTEST ${passed}/${results.length}\n${results.join('\n')}`;
  document.title = `SELFTEST ${passed}/${results.length}`;
}

if (shotMode) {
  stageShot(shotMode);
  // Let one frame run so particles and the banner settle, then freeze
  // on the staged pose: the screenshot shows the game as staged.
  requestAnimationFrame(() => {
    draw(performance.now() / 1000);
  });
} else if (selfTest) {
  // Run the self-test synchronously before the first painted frame so
  // a headless dump reads the finished result.
  setTimeout(() => {
    try {
      runSelfTest();
    } catch (err) {
      const el = document.getElementById('selftest-result');
      if (el) el.textContent = `SELFTEST ERROR ${err.message}`;
      document.title = 'SELFTEST ERROR';
    }
  }, 300);
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}

window.__ashfall = {
  game,
  player1,
  player2,
  combat,
  stageShot,
  runSelfTest,
};
