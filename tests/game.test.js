import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES } from '../js/config.js';
import { createPass, createQuestion, createSession, passOffset } from '../js/game.js';
import { createStore } from '../js/storage.js';

const ids = Array.from({ length: 30 }, (_, i) => `p${i}`);
const q = { choices: ['a', 'b', 'c'], answer: 'b', delay: 0 };

// 隙間に映ったコマ数を数える
function visibleFrames(visible, dt) {
  const pass = createPass(visible);
  let frames = 0;
  while (!pass.done) {
    pass.advance(dt);
    if (pass.progress > 0 && pass.progress < 1) frames++;
  }
  return frames;
}

test('難易度ごとの選択肢の数', () => {
  assert.deepEqual(Object.values(DIFFICULTIES).map((d) => d.count), [3, 5, 10, 15, 30]);
});

test('各難易度で、重複なしの選択肢に正解が含まれ、10秒以内に通過し終える', () => {
  for (const d of Object.values(DIFFICULTIES)) {
    for (let i = 0; i < 300; i++) {
      const question = createQuestion(ids, d);
      assert.equal(question.choices.length, d.count);
      assert.equal(new Set(question.choices).size, d.count);
      assert.ok(question.choices.includes(question.answer));
      assert.ok(question.delay >= 0 && question.delay + d.visible <= 10);
    }
  }
});

test('正解は選択肢のどの位置にも現れる', () => {
  const places = new Set();
  for (let i = 0; i < 500; i++) {
    const question = createQuestion(ids, DIFFICULTIES.easy);
    places.add(question.choices.indexOf(question.answer));
  }
  assert.deepEqual([...places].sort(), [0, 1, 2]);
});

test('待ち時間は乱数の端で 0秒 と 10秒ギリギリ になる', () => {
  assert.equal(createQuestion(ids, DIFFICULTIES.easy, () => 0).delay, 0);
  assert.ok(createQuestion(ids, DIFFICULTIES.easy, () => 0.9999).delay > 9.5);
});

test('出題は元の一覧を書き換えない', () => {
  const copy = [...ids];
  createQuestion(ids, DIFFICULTIES.hell);
  assert.deepEqual(ids, copy);
});

test('hell は 60Hz でも 120Hz でも設定どおりの速さで、3コマ以上映る', () => {
  const { visible } = DIFFICULTIES.hell;
  assert.equal(visible, 0.06);
  for (const hz of [60, 120]) {
    const frames = visibleFrames(visible, 1 / hz);
    assert.ok(frames >= 3);
    assert.ok(frames / hz <= visible, `${hz}Hz: ${frames}コマ`);
  }
});

test('1コマが1秒かかる処理落ちでも3コマ映る', () => {
  assert.equal(visibleFrames(DIFFICULTIES.hell.visible, 1), 3);
});

test('右から左へ動き、始めと終わりは隙間の外にいる', () => {
  assert.equal(passOffset(0, 60, 100), 80);
  assert.equal(passOffset(0.5, 60, 100), 0);
  assert.equal(passOffset(1, 60, 100), -80);
});

test('正解で連続数が増え、同じ問題への2回目の回答は無視する', () => {
  const session = createSession(createStore(null), 'easy');
  session.ask(q);
  assert.equal(session.answer('b'), true);
  assert.equal(session.answer('b'), null);
  assert.equal(session.streak, 1);
});

test('誤答で終了し、その後の回答を受け付けない', () => {
  const session = createSession(createStore(null), 'easy');
  session.ask(q);
  assert.equal(session.answer('a'), false);
  assert.equal(session.over, true);
  assert.equal(session.answer('b'), null);
  assert.equal(session.streak, 0);
});

test('自己ベストを超えたときだけ新記録', () => {
  const store = createStore(null);
  store.submit('easy', 2);
  const session = createSession(store, 'easy');
  const flags = [1, 2, 3].map(() => {
    session.ask(q);
    session.answer('b');
    return session.isRecord;
  });
  assert.deepEqual(flags, [false, false, true]);
  assert.equal(store.best('easy'), 3);
});

test('高さは easy・normal が1つ、hard が2つ、super・hell が3つで、すべて出る', () => {
  const expected = { easy: 1, normal: 1, hard: 2, super: 3, hell: 3 };
  for (const [id, count] of Object.entries(expected)) {
    const { lifts } = DIFFICULTIES[id];
    assert.equal(lifts.length, count, id);
    const seen = new Set();
    for (let i = 0; i < 500; i++) seen.add(createQuestion(ids, DIFFICULTIES[id]).lift);
    assert.deepEqual([...seen].sort(), lifts, id);
  }
});
