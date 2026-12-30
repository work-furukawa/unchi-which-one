import { BACKGROUNDS, DIFFICULTIES } from './config.js';

const KEY = 'unchi-which-one:v1';

export function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // 保存を禁止している環境
  }
}

// 保存に失敗しても、開いている間はメモリ上の値で遊べる
export function createStore(backend) {
  let saved = {};
  try {
    saved = JSON.parse(backend?.getItem(KEY) ?? null) ?? {};
  } catch {
    // 壊れたデータや読み込み禁止。初期値で始める
  }

  const settings = {
    background: Object.hasOwn(BACKGROUNDS, saved.settings?.background ?? '') ? saved.settings.background : 'room',
    muted: saved.settings?.muted === true,
  };
  const records = {};
  for (const id of Object.keys(DIFFICULTIES)) {
    const value = saved.records?.[id];
    if (Number.isInteger(value) && value > 0) records[id] = value;
  }

  function persist() {
    try {
      backend?.setItem(KEY, JSON.stringify({ settings, records }));
    } catch {
      // 容量不足や保存禁止。遊べることを優先する
    }
  }

  const best = (difficulty) => records[difficulty] ?? 0;
  return {
    settings,
    best,
    updateSettings(patch) {
      Object.assign(settings, patch);
      persist();
    },
    // 更新したら true
    submit(difficulty, streak) {
      if (streak <= best(difficulty)) return false;
      records[difficulty] = streak;
      persist();
      return true;
    },
  };
}
