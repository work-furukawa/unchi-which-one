// 調整用の数値はこのファイルにまとめる

// count: 選択肢の数 / visible: うんちが隙間に見えている時間(秒)。小さいほど速い
// lifts: 駆け抜ける高さの候補。0 が地面で、1 はうんち1つ分の高さ。問題ごとにどれかになる
export const DIFFICULTIES = {
  easy: { label: 'easy', count: 3, visible: 0.45, lifts: [0] },
  normal: { label: 'normal', count: 5, visible: 0.32, lifts: [0] },
  hard: { label: 'hard', count: 10, visible: 0.22, lifts: [0, 0.8] },
  super: { label: 'super', count: 15, visible: 0.15, lifts: [0, 0.4, 0.8] },
  hell: { label: 'hell', count: 30, visible: 0.06, lifts: [0, 0.4, 0.8] },
};

// 見た目だけの違い。難しさと記録には影響しない
export const BACKGROUNDS = {
  room: { label: '部屋' },
  building: { label: 'ビル' },
  train: { label: '電車' },
  hell: { label: '地獄の門' },
};

export const WAIT_MAX = 10; // Start! から通過し終えるまでの上限(秒)
// 1コマで進む量の上限。処理落ちしても必ず3コマは映る。visible を 0.06 より短くするなら、ここも上げる
export const MAX_STEP = 0.28;
export const GAP_RATIO = 0.6; // 隙間の幅（うんちの幅を 1 とする）

export const TIMING = {
  countStep: 0.8, // カウントダウン 1 つの長さ(秒)
  startLabel: 0.6, // Start! を残す長さ(秒)
  afterPass: 0.35, // 通過してから選択肢を出すまで(秒)
  feedback: 0.9, // 正解の表示から次の問題まで(秒)
  resultLock: 500, // 結果のボタンを押せるようにするまで(ミリ秒)
};
