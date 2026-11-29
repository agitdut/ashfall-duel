// input.js — keyboard state for two players on one keyboard.
// Tracks which keys are held and which were pressed since the last
// frame, so an attack fires once per press and a held key never
// repeats the move. Also queues a short input buffer so a move pressed
// a few frames early still comes out when the fighter recovers.

import { KEYMAP } from './config.js';

const BUFFER_FRAMES = 8;

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.buffer = { p1: [], p2: [] };
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      // Arrow keys and space scroll the page; the game owns them.
      if (event.code.startsWith('Arrow') || event.code === 'Space') {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  isHeld(code) {
    return this.held.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Called once per frame after the game has read the inputs.
  endFrame() {
    this.pressed.clear();
  }

  // Read one player's intent for this frame: movement, block, and any
  // attack pressed (buffered so an early press is not lost).
  readPlayer(playerId) {
    const keys = KEYMAP[playerId];
    const move = (this.isHeld(keys.left) ? -1 : 0) + (this.isHeld(keys.right) ? 1 : 0);
    const jump = this.wasPressed(keys.jump);
    const block = this.isHeld(keys.block);
    const buf = this.buffer[playerId];
    for (const action of ['jab', 'sweep', 'special']) {
      if (this.wasPressed(keys[action])) buf.push({ action, age: 0 });
    }
    for (const entry of buf) entry.age += 1;
    while (buf.length > 0 && buf[0].age > BUFFER_FRAMES) buf.shift();
    const attack = buf.length > 0 ? buf[0].action : null;
    return { move, jump, block, attack };
  }

  consumeAttack(playerId) {
    this.buffer[playerId].shift();
  }

  // Any key at all, for "press any key" screens.
  anyPressed() {
    return this.pressed.size > 0;
  }
}
