import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES } from '../js/config.js';
import { sceneLayout } from '../js/scene.js';

test('一番高いうんちも、上のバーと文字に隠れない', () => {
  const highest = Math.max(...Object.values(DIFFICULTIES).flatMap((d) => d.lifts));
  for (const [w, h] of [[320, 568], [390, 844], [667, 375], [496, 800]]) {
    const { size, y, gap, startY } = sceneLayout(w, h);
    assert.ok(y - highest * size - size / 2 >= 50, `${w}x${h}`); // バーの下端は 50px
    assert.ok(startY > gap.ground, `${w}x${h}`);
  }
});
