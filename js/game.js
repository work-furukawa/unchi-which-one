// ゲームのルール。画面には触れない
import { MAX_STEP, WAIT_MAX } from './config.js';

export function createQuestion(ids, { count, visible, lifts }, random = Math.random) {
  const pool = [...ids];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const choices = pool.slice(0, count);
  return {
    choices,
    answer: choices[Math.floor(random() * count)],
    delay: random() * (WAIT_MAX - visible),
    lift: lifts[Math.floor(random() * lifts.length)],
  };
}

// progress は 0（右の外）から 1（左の外）まで進む
export function createPass(visible) {
  let progress = 0;
  return {
    get progress() { return progress; },
    get done() { return progress >= 1; },
    advance(dt) {
      progress = Math.min(1, progress + Math.min(dt / visible, MAX_STEP));
    },
  };
}

// 隙間の中心から、うんちの中心までの横のずれ
// ink は絵の左端と右端（0〜1）。細い絵でも、見えている時間を同じにする
export function passOffset(progress, gapWidth, poopWidth, [left, right] = [0, 1]) {
  const start = gapWidth / 2 + (0.5 - left) * poopWidth;
  const end = -gapWidth / 2 + (0.5 - right) * poopWidth;
  return start + (end - start) * progress;
}

// 間違えるまでの1プレイ
export function createSession(store, difficulty) {
  const previousBest = store.best(difficulty);
  let question = null;
  let streak = 0;
  let over = false;
  return {
    get streak() { return streak; },
    get isRecord() { return streak > previousBest; },
    get over() { return over; },
    ask(next) { question = next; },
    // 正誤を返す。すでに答えた問題への回答は null
    answer(id) {
      if (!question || over) return null;
      const correct = id === question.answer;
      question = null;
      if (correct) {
        streak++;
        store.submit(difficulty, streak);
      } else {
        over = true;
      }
      return correct;
    },
  };
}
