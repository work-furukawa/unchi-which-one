import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../js/audio.js';

// 再生許可が少し遅れて下りるブラウザ(Safari)の代わり
function fakeBrowser(t) {
  const state = { started: 0, allow: null };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ gain: param(), frequency: param(), connect: (next) => next, stop() {}, start() { state.started++; } });
  globalThis.AudioContext = class {
    state = 'suspended';
    currentTime = 0;
    sampleRate = 100;
    destination = {};
    createGain = node;
    createOscillator = node;
    createBuffer() { return { getChannelData: () => [] }; }
    resume() {
      return new Promise((resolve) => { state.allow = () => { this.state = 'running'; resolve(); }; });
    }
  };
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  t.after(() => { delete globalThis.AudioContext; });
  return state;
}
const settle = () => new Promise((resolve) => { setImmediate(resolve); });

test('再生許可が少し遅れても、最初のカウントの音が鳴る', async (t) => {
  const browser = fakeBrowser(t);
  const audio = createAudio();
  audio.unlock();
  audio.count();
  assert.equal(browser.started, 0);
  browser.allow();
  await settle();
  assert.equal(browser.started, 1);
});

test('許可が遅すぎたときは、ずれた音を鳴らさない', async (t) => {
  const browser = fakeBrowser(t);
  const audio = createAudio();
  audio.unlock();
  audio.count();
  t.mock.timers.setTime(1000);
  browser.allow();
  await settle();
  assert.equal(browser.started, 0);
});
