import { GAP_RATIO } from './config.js';
import { passOffset } from './game.js';
import { drawPoop, inkOf } from './poops.js';
import { drawBack, drawFront } from './backgrounds.js';

// どの背景でも、うんちと隙間の大きさは同じ
export function sceneLayout(w, h) {
  const size = Math.min(w * 0.5, h * 0.36);
  const width = size * GAP_RATIO;
  const y = h * 0.62; // 地面を走るときの、うんちの中心
  const ground = y + size / 2;
  // Start! は、直後に通過するうんちを隠さないよう足元より下に出す
  return { size, y, gap: { x: (w - width) / 2, width, ground, size }, startY: (ground + h) / 2 };
}

function drawCount(c, w, h, startY, text, age, reduced) {
  const isStart = text === 'Start!';
  const pop = reduced ? 1 : 1 + 0.5 * Math.max(0, 1 - age / 0.15);
  c.save();
  c.translate(w / 2, isStart ? startY : h * 0.5);
  c.scale(pop, pop);
  c.font = `900 ${isStart ? Math.min(w * 0.17, h * 0.13) : Math.min(w * 0.42, h * 0.4)}px "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 14;
  c.strokeStyle = '#4a2511';
  c.fillStyle = '#ffd23f';
  c.strokeText(text, 0, 0);
  c.fillText(text, 0, 0);
  c.restore();
}

export function drawScene(c, w, h, { background, poop = null, progress = 0, lift = 0, countText = '', countAge = 0, reduced = false }) {
  const { size, y, gap, startY } = sceneLayout(w, h);
  c.save();
  c.beginPath();
  c.rect(gap.x - 6, 0, gap.width + 12, h);
  c.clip();
  drawBack(c, background, w, h, gap);
  if (poop) drawPoop(c, poop, { x: w / 2 + passOffset(progress, gap.width, size, inkOf(poop)), y: y - lift * size, size });
  c.restore();
  drawFront(c, background, w, h, gap);
  if (countText) drawCount(c, w, h, startY, countText, countAge, reduced);
}
