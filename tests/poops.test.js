import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, POOP_IDS, POOPS, drawPoop } from '../js/poops.js';

// 描画の呼び出しをすべて記録する偽の Canvas
function record(id) {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => { calls.push([name, ...args]); },
    set: (_, name, value) => { calls.push([`${name}=`, value]); return true; },
  });
  drawPoop(ctx, id, { x: 50, y: 50, size: 100 });
  return calls;
}
const colorsOf = (calls) => calls.filter(([name]) => name === 'fillStyle=' || name === 'strokeStyle=').map(([, color]) => color);

test('30種類あり、id と名前が重ならない', () => {
  assert.equal(POOPS.length, 30);
  assert.equal(new Set(POOP_IDS).size, 30);
  assert.equal(new Set(POOPS.map((p) => p.label)).size, 30);
});

test('どの2種類も絵が同じにならない', () => {
  assert.equal(new Set(POOP_IDS.map((id) => JSON.stringify(record(id)))).size, 30);
});

test('使う色は決めた茶系だけで、体の色は全種類で同じ', () => {
  for (const id of POOP_IDS) {
    const colors = colorsOf(record(id));
    for (const color of colors) assert.ok(COLORS.includes(color), `${id}: ${color}`);
    assert.ok(colors.includes('#8a5429'), id);
  }
});

test('Canvas の状態を元に戻す', () => {
  for (const id of POOP_IDS) {
    const names = record(id).map(([name]) => name);
    assert.equal(names.filter((n) => n === 'save').length, names.filter((n) => n === 'restore').length, id);
    assert.equal(names[0], 'save');
    assert.equal(names.at(-1), 'restore');
  }
});

test('知らない id はエラーにする', () => {
  assert.throws(() => record('nope'), /nope/);
});
