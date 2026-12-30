// ゲームのルール。画面には触れない
import { MAX_STEP, WAIT_MAX } from './config.js';

export function createQuestion(ids, { count, visible }, random = Math.random) {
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
export function passOffset(progress, gapWidth, poopWidth) {
  return (0.5 - progress) * (gapWidth + poopWidth);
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
