import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/storage.js';

function memory(initial = null) {
  let value = initial;
  return { getItem: () => value, setItem: (_, next) => { value = next; } };
}

test('記録は難易度ごとに保存され、同数や少ない値では上書きしない', () => {
  const backend = memory();
  const store = createStore(backend);
  assert.equal(store.best('easy'), 0);
  assert.equal(store.submit('easy', 5), true);
  assert.equal(store.submit('easy', 5), false);
  assert.equal(store.submit('easy', 3), false);
  assert.equal(createStore(backend).best('easy'), 5);
  assert.equal(createStore(backend).best('hell'), 0);
});

test('背景と音の設定を読み直せる', () => {
  const backend = memory();
  createStore(backend).updateSettings({ background: 'train', muted: true });
  assert.deepEqual(createStore(backend).settings, { background: 'train', muted: true });
});

test('壊れたデータは初期値に戻す', () => {
  const broken = '{"records":{"easy":-1,"hard":"x","hell":1.5},"settings":{"background":"nope"}}';
  for (const raw of ['{壊れた', 'null', '3', broken]) {
    const store = createStore(memory(raw));
    for (const id of ['easy', 'hard', 'hell']) assert.equal(store.best(id), 0);
    assert.deepEqual(store.settings, { background: 'room', muted: false });
  }
});

test('保存できない環境でも、開いている間は記録が残る', () => {
  const fail = () => { throw new Error('denied'); };
  for (const backend of [null, { getItem: fail, setItem: fail }]) {
    const store = createStore(backend);
    assert.equal(store.submit('easy', 2), true);
    assert.equal(store.best('easy'), 2);
  }
});
