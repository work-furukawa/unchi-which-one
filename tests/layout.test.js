import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitGrid } from '../js/layout.js';

test('どの個数・画面でも、選択肢が範囲に収まる', () => {
  for (const count of [3, 5, 10, 15, 30]) {
    for (const [w, h] of [[296, 470], [366, 740], [640, 310], [470, 700]]) {
      const { columns, size } = fitGrid(count, w, h, 6);
      const rows = Math.ceil(count / columns);
      assert.ok(columns * size + (columns - 1) * 6 <= w, `${count} ${w}x${h}`);
      assert.ok(rows * size + (rows - 1) * 6 <= h, `${count} ${w}x${h}`);
    }
  }
});

test('小さいスマホの30択でも、指で押せる大きさ(44px以上)がある', () => {
  assert.ok(fitGrid(30, 296, 470, 6).size >= 44);
  assert.ok(fitGrid(30, 640, 310, 6).size >= 44);
});

test('数が少なくても大きくなりすぎない', () => {
  assert.equal(fitGrid(3, 2000, 2000, 6).size, 170);
});
