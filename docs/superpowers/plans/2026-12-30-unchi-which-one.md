# うんちどーれだ？ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 隙間を駆け抜けたうんちを当て、連続正解数の自己記録を目指す一人用 web ゲームを作る。

**Architecture:** 出題・通過・正誤は DOM に触れない `js/game.js` に置き、`node --test` で確かめる。隙間の場面は1枚の Canvas、メニュー・選択肢・結果は HTML。30種類の絵は1つの描画関数にまとめ、場面・選択肢・結果で使い回す。

**Tech Stack:** 素の JavaScript (ES Modules)、Canvas 2D、Web Audio、Node.js の `node:test`

**Spec:** `docs/superpowers/specs/2026-12-30-unchi-which-one-design.md`

## Global Constraints

- push・公開をしない。コミットはローカルのブランチ `feature/unchi-which-one` だけに行う
- 外部ライブラリ・外部通信なし。ビルドなし。パスはすべて相対
- 音声ファイルを使わず Web Audio で合成する
- 調整用の数値は `js/config.js` にまとめる
- うんちと小物の色は茶色〜クリーム色だけ
- 縦画面が基本。PC では中央に表示
- 画面の文言は日本語。タイトルは「うんちどーれだ？」
- 参考にする既存実装: `../unchi-chicken-game`（読むだけで変更しない）

## Review Focus

1. 選択肢を連打・2本指で同時に押す → 最初の1回だけ数える（Task 1）
2. 通過中に処理落ちする → 見えないまま終わらず、必ず4コマ以上映る（Task 1）
3. 保存データが壊れている、または保存が禁止されている → 記録なしの状態で普通に遊べる（Task 1）
4. 待ち時間・通過中にタブを切り替える → 連続数を保ったまま新しい問題になる（Task 4）
5. 小さいスマホ（320×568）や横向き（667×375）で hell を遊ぶ → 30択がスクロールなしで全部押せる（Task 4）

## ファイル構成

| ファイル | 役割 |
|---|---|
| `js/config.js` | 難易度、背景、時間などの数値 |
| `js/game.js` | 出題、通過の進み方、連続正解（DOM なし） |
| `js/storage.js` | 設定と記録の保存 |
| `js/poops.js` | 30種類の一覧と描画 |
| `js/backgrounds.js` | 4つの背景（奥と手前） |
| `js/scene.js` | 奥 → うんち → 手前 → カウントダウン文字の合成 |
| `js/audio.js` | BGM と効果音 |
| `js/main.js` | 画面遷移、入力、描画ループ |
| `index.html` / `css/style.css` / `assets/` | 画面とロゴ、README 用アイコン |
| `tools/serve.js` / `package.json` | 開発サーバーとテスト |

---

### Task 1: ゲームのルールと保存

**Files:** Create `package.json`, `js/config.js`, `js/game.js`, `js/storage.js`, `tests/game.test.js`, `tests/storage.test.js`

**Interfaces — Produces:**
- `config.js`
  - `DIFFICULTIES: { easy, normal, hard, super, hell }`、各値は `{ label, count, visible }`。`count` は 3/5/10/15/30、`visible` は 0.45/0.32/0.22/0.15/0.10（秒）
  - `BACKGROUNDS: { room: '部屋', building: 'ビル', train: '電車', hell: '地獄の門' }`、値は `{ label }`
  - `WAIT_MAX = 10`、`MAX_STEP = 1 / 5`（1コマで進む量の上限）、`GAP_RATIO = 0.6`（うんちの幅に対する隙間の幅）
  - `TIMING = { countStep: 0.8, startLabel: 0.6, afterPass: 0.35, feedback: 0.9, resultLock: 500 }`（`resultLock` だけミリ秒）
- `game.js`
  - `createQuestion(ids: string[], { count, visible }, random = Math.random): { choices: string[], answer: string, delay: number }`
  - `createPass(visible: number): { progress: number, done: boolean, advance(dt: number): void }`
  - `passOffset(progress, gapWidth, poopWidth): number` 隙間の中心からうんちの中心までの横のずれ
  - `createSession(store, difficulty): { streak: number, isRecord: boolean, over: boolean, ask(question): void, answer(id): boolean | null }`。受け付けない回答には `null`
- `storage.js`
  - `browserStorage()`、`createStore(backend)` → `{ settings: { background, muted }, best(difficulty): number, submit(difficulty, streak): boolean, updateSettings(patch) }`。保存キーは `unchi-which-one:v1`、初期値は `room` / `false`、記録なしは `0`

- [ ] **Step 1: 失敗するテストを書く**

`tests/game.test.js`:
```js
const ids = Array.from({ length: 30 }, (_, i) => `p${i}`);

test('各難易度で、重複なしの選択肢に正解が含まれ、10秒以内に通過し終える', () => {
  for (const d of Object.values(DIFFICULTIES)) for (let i = 0; i < 300; i++) {
    const q = createQuestion(ids, d);
    assert.equal(q.choices.length, d.count);
    assert.equal(new Set(q.choices).size, d.count);
    assert.ok(q.choices.includes(q.answer));
    assert.ok(q.delay >= 0 && q.delay + d.visible <= 10);
  }
});
test('待ち時間は乱数の端で 0秒 と 10秒ギリギリ になる', () => {
  assert.equal(createQuestion(ids, DIFFICULTIES.easy, () => 0).delay, 0);
  assert.ok(createQuestion(ids, DIFFICULTIES.easy, () => 0.9999).delay > 9.5);
});
test('出題は元の一覧を書き換えない', () => {
  const copy = [...ids]; createQuestion(ids, DIFFICULTIES.hell); assert.deepEqual(ids, copy);
});
test('60Hz の hell は5コマ以上映る', () => assert.ok(visibleFrames(0.1, 1 / 60) >= 5));
test('1コマが1秒かかる処理落ちでも4コマ映る', () => assert.equal(visibleFrames(0.1, 1), 4));
test('右から左へ、始めと終わりは隙間の外にいる', () => {
  assert.equal(passOffset(0, 60, 100), 80);
  assert.equal(passOffset(0.5, 60, 100), 0);
  assert.equal(passOffset(1, 60, 100), -80);
});
test('正解で連続数が増え、同じ問題への2回目の回答は無視する', () => {
  s.ask(q); assert.equal(s.answer(q.answer), true);
  assert.equal(s.answer(q.answer), null); assert.equal(s.streak, 1);
});
test('誤答で終了し、その後の回答を受け付けない', () => {
  s.ask(q); assert.equal(s.answer(wrong), false);
  assert.equal(s.over, true); assert.equal(s.answer(q.answer), null);
});
test('自己ベストを超えたときだけ新記録', () => {
  // 記録2から始める: 1・2問目の正解後は isRecord が false、3問目の正解後は true、store.best は 3
});
```
`visibleFrames(visible, dt)` はテスト内の補助関数。`advance(dt)` を `done` まで繰り返し、`0 < progress < 1` だった回数を返す。

`tests/storage.test.js`: 次の4件。
- 記録は難易度ごとに分かれ、作り直した store でも読める。同数や少ない値の `submit` は `false` で上書きしない
- 背景と音の設定を保存して読み直せる
- `'{壊れた'`、`'null'`、`{"records":{"easy":-1,"hard":"x","hell":1.5},"settings":{"background":"nope"}}` は、`best` が `0`、背景が `room` になる
- `getItem` / `setItem` が例外を投げる backend と `null` の backend でも、開いている間は記録が残る

- [ ] **Step 2:** `npm test` → モジュールがなく FAIL（`package.json` は `"type": "module"`、`test: node --test`、`start: node tools/serve.js`）
- [ ] **Step 3:** 3つのモジュールを実装する。並べ替えは Fisher–Yates。`advance` は `progress += Math.min(dt / visible, MAX_STEP)` を 1 で止める。`createSession` は開始時の `best` を覚え、正解のたびに `submit` する
- [ ] **Step 4:** `npm test` → すべて PASS
- [ ] **Step 5:** `git commit -m "feat: 出題と連続正解のルールを追加"`

---

### Task 2: うんち30種類

**Files:** Create `js/poops.js`, `tests/poops.test.js`

**Interfaces — Produces:**
- `POOPS: { id: string, label: string }[]`、`POOP_IDS: string[]`
- `COLORS`: 使ってよい色の一覧（茶色〜クリーム色）
- `drawPoop(ctx, id, { x, y, size }): void` 中心が `(x, y)`、一辺 `size` の正方形に収まる。`Path2D` は使わない

**30種類（id: 名前）**
- 形: `classic` ふつう / `tall` のっぽ / `flat` ぺちゃんこ / `mirror` 逆巻き / `stick` 一本 / `banana` バナナ / `pebbles` ころころ / `coil` とぐろ / `cream` ソフトクリーム / `melt` とけかけ
- 顔: `smile` にっこり / `angry` おこりんぼ / `cry` なきむし / `sleep` いねむり / `wink` ウインク / `surprise` びっくり / `tongue` べろだし / `cyclops` ひとつめ / `beard` ひげ / `teeth` でっぱ
- 飾り: `hat` ぼうし / `crown` おうかん / `ribbon` リボン / `horns` つの / `cat` ねこみみ / `wings` はね / `leaf` はっぱ / `glasses` めがね / `scarf` マフラー / `legs` てあし

- [ ] **Step 1: 失敗するテストを書く**。呼び出しを記録する偽の ctx を使う
  - 30種類あり、id と名前に重複がない
  - どの2種類も、描画の呼び出し列が同じにならない
  - 塗りと線に使った色がすべて `COLORS` に含まれ、体の色は全種類で同じ
  - `save` と `restore` の回数が一致する
  - 知らない id は `Error` を投げる
- [ ] **Step 2:** `node --test tests/poops.test.js` → FAIL
- [ ] **Step 3:** 100×100 の座標で描き、`size / 100` に拡大する。`COLORS` は `#8a5429`（体）、`#6f3f1c`（影）、`#a66d3b`（明）、`#3b2016`（線）、`#f6e6c4`（クリーム）、`#c79a63`（小物）
- [ ] **Step 4:** テスト PASS。さらに全30種類を 48px と 160px で並べた一時ページをスクラッチパッドに作り、スクリーンショットで確認する。はみ出しがなく、48px でもすべて見分けられること。似すぎたものは描き直す
- [ ] **Step 5:** `git commit -m "feat: 30種類のうんちを追加"`

---

### Task 3: 背景・場面・音

**Files:** Create `js/backgrounds.js`, `js/scene.js`, `js/audio.js`

**Interfaces:**
- Consumes: `drawPoop`、`passOffset`、`GAP_RATIO`、`BACKGROUNDS`
- Produces:
  - `drawBack(ctx, id, w, h, gap)`、`drawFront(ctx, id, w, h, gap)`。`gap` は `{ x, width }`（左端と幅）。手前は隙間以外をすべて不透明に覆う
  - `drawScene(ctx, w, h, { background, poop, progress, countText, countAge, reduced })`。`poop` が `null` なら描かない
  - `createAudio({ muted })` → `{ unlock, pause, resume, setMuted, count, start, pass, correct, wrong, record }`

- [ ] **Step 1:** 背景4種を描く。奥は明るい色にし、うんちの体色 `#8a5429` とのコントラスト比を 3 以上にする。地獄の門も、奥だけは明るい炎の色にする
- [ ] **Step 2:** 場面を合成する。うんちの大きさは `Math.min(w * 0.5, h * 0.36)`、隙間の幅はその `GAP_RATIO` 倍で画面中央、うんちの縦位置は `h * 0.55`。どの背景でも同じ値を使う
- [ ] **Step 3:** 音を作る。`unchi-chicken-game/js/audio.js` の合成の仕組みを踏襲し、旋律は新しく作る。`pass` は 0.25 秒の風切り音で、うんちの種類を引数に取らない。`correct` は上がる2音、`wrong` は下がる低い音
- [ ] **Step 4:** 一時ページで4背景を 390×844 と 1280×800 で表示し、`progress` 0 / 0.5 / 1 のスクリーンショットを確認する。0 と 1 ではうんちが見えず、0.5 では中央に見えること
- [ ] **Step 5:** `git commit -m "feat: 背景と音を追加"`

---

### Task 4: 画面とゲームの進行

**Files:** Create `index.html`, `css/style.css`, `js/main.js`, `tools/serve.js`, `assets/logo.svg`, `assets/icon-pc.svg`, `assets/icon-phone.svg`, `README.md`（書き換え）

**Interfaces — Consumes:** Task 1〜3 のすべて

- [ ] **Step 1:** ロゴとアイコンを用意する。ロゴは `/Users/kancho/Downloads/webゲームロゴ/kancho-logo-pop-line-black.svg` を複製し、塗りの `#1a1a1a` を `#7a4419` に変えて `metadata` を除く。アイコンと `tools/serve.js` は `unchi-chicken-game` から複製する
- [ ] **Step 2:** `index.html` と CSS を書く。画面は `title` / `settings` / `answer` / `result`。プレイ中は難易度と「連続 N」を上に出す。hell の選択肢は縦画面で 5列×6行、横画面で 10列×3行にし、画面の高さに合わせて縮める。選択肢のボタンには絵と `aria-label`（名前）を付ける
- [ ] **Step 3:** `main.js` で進行を作る。`menu → countdown → waiting → passing → answering → feedback → waiting …`、誤答なら `finished`
  - 2問目からは `countdown` を省き「Start!」だけ出す。待ち時間は Start! の瞬間から数える
  - 通過の `dt` は前のコマとの差。通過後 `afterPass` 秒おいて選択肢を出す
  - `waiting` / `passing` / `countdown` 中にタブが隠れたら、戻ったときに新しい問題を「Start!」から出す。`countdown` 中だった場合は 3 からやり直す
  - 結果のボタンは `resultLock` ミリ秒後に有効。結果には正解と自分の回答を名前付きで並べる
- [ ] **Step 4:** README を書く。遊び方、難易度の表、`npm start` / `npm start -- --lan` / `npm test`、`js/config.js` での調整方法。公開 URL はまだ載せない
- [ ] **Step 5: ブラウザで確認する**（Playwright、`npm start`）
  - 5つの難易度で、選択肢の数が 3 / 5 / 10 / 15 / 30。正解すると連続数が増え、誤答で結果画面になる
  - 320×568、390×844、667×375、1280×800 の hell で、30個のボタンがすべて画面内にあり、スクロールが発生しない
  - 同じ正解ボタンを同じ処理の中で2回 `click()` しても、連続数は1だけ増える
  - 連続数1の `waiting` 中に `visibilitychange` を起こして戻すと、連続数1のまま新しい問題が出る
  - 再読み込み後も自己ベスト・背景・音の設定が残る。コンソールのエラーが 0 件
- [ ] **Step 6:** `npm test` → すべて PASS。`git commit -m "feat: うんちどーれだ？を遊べるようにする"`
- [ ] **Step 7:** 依頼者に `npm start` での試遊を頼み、速さの感想をもとに `DIFFICULTIES` の `visible` を調整する。**push・公開はしない**
