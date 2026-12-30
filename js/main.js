import { BACKGROUNDS, DIFFICULTIES, TIMING } from './config.js';
import { createPass, createQuestion, createSession } from './game.js';
import { browserStorage, createStore } from './storage.js';
import { createAudio } from './audio.js';
import { drawScene } from './scene.js';
import { POOP_IDS, drawPoop, labelOf } from './poops.js';
import { fitGrid } from './layout.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');
const store = createStore(browserStorage());
const { settings } = store;
const audio = createAudio({ muted: settings.muted });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// phase: menu → countdown → waiting → passing → passed → answering → feedback → waiting …
//        間違えたら finished
let phase = 'menu';
let phaseAt = 0; // 今の phase の開始時刻(ms)
let difficulty = 'easy';
let session = null;
let question = null;
let pass = null;
let counted = -1;
let lastFrame = 0;
let lockTimer = 0;
let interrupted = false;
let size = { w: 0, h: 0 };

function enter(next, at = performance.now()) {
  phase = next;
  phaseAt = at;
}

// ---- 画面 ----

function show(id) {
  for (const name of ['title', 'settings', 'answer', 'result']) $(name).hidden = name !== id;
}

function openTitle() {
  clearTimeout(lockTimer);
  enter('menu');
  $('hud').hidden = true;
  for (const button of $('difficulties').children) {
    const best = store.best(button.dataset.id);
    button.querySelector('.best').textContent = best ? `最高 ${best}連続` : '記録なし';
  }
  show('title');
}

function updateHud() {
  $('hud-difficulty').textContent = DIFFICULTIES[difficulty].label;
  $('hud-streak').textContent = `連続 ${session.streak}`;
  $('hud').hidden = false;
}

function startCountdown() {
  counted = -1;
  enter('countdown');
  updateHud();
  show(null);
}

function startGame(id) {
  difficulty = id;
  session = createSession(store, id);
  startCountdown();
}

// Start! を出して、次の問題を始める
function startQuestion(at) {
  question = createQuestion(POOP_IDS, DIFFICULTIES[difficulty]);
  session.ask(question);
  pass = createPass(DIFFICULTIES[difficulty].visible);
  enter('waiting', at);
  updateHud();
  show(null);
  audio.start();
}

function paintPoop(target, id) {
  const c = target.getContext('2d');
  c.clearRect(0, 0, target.width, target.height);
  drawPoop(c, id, { x: target.width / 2, y: target.height / 2, size: target.width });
}

function showChoices() {
  enter('answering');
  $('answer-title').textContent = 'どーれだ？';
  $('choices').replaceChildren(...question.choices.map((id) => {
    const button = makeButton('<canvas></canvas>', () => choose(id, button));
    button.setAttribute('aria-label', labelOf(id));
    button.dataset.id = id;
    return button;
  }));
  show('answer');
  fitChoices();
  $('answer-title').focus({ preventScroll: true });
}

function fitChoices() {
  if ($('answer').hidden) return;
  const box = $('choices');
  const { columns, size: cell } = fitGrid(box.children.length, box.clientWidth, box.clientHeight, 6);
  box.style.gridTemplateColumns = `repeat(${columns}, ${cell}px)`;
  box.style.gridAutoRows = `${cell}px`;
  for (const button of box.children) {
    const art = button.firstChild;
    art.width = art.height = Math.round(cell * Math.min(2, devicePixelRatio || 1));
    paintPoop(art, button.dataset.id);
  }
}

function choose(id, button) {
  const correct = session.answer(id);
  if (correct === null) return;
  if (!correct) return showResult(id);
  audio.correct();
  updateHud();
  button.classList.add('correct');
  for (const other of $('choices').children) other.disabled = true;
  $('answer-title').textContent = `せいかい！ ${session.streak}連続`;
  enter('feedback');
}

function showResult(chosen) {
  enter('finished');
  $('hud').hidden = true;
  audio.wrong();
  if (session.isRecord) audio.record();
  $('result-badge').textContent = session.isRecord ? '新記録！' : 'ざんねん！';
  $('result-streak').textContent = `${session.streak}連続正解`;
  const best = store.best(difficulty);
  $('result-best').textContent = `${DIFFICULTIES[difficulty].label}の自己ベスト ${best ? `${best}連続` : 'なし'}`;
  for (const [side, id] of [['right', question.answer], ['wrong', chosen]]) {
    paintPoop($(`${side}-poop`), id);
    $(`${side}-name`).textContent = labelOf(id);
  }

  // 選択肢の連打で、結果のボタンを押してしまわないようにする
  const buttons = [$('retry'), $('to-title')];
  for (const button of buttons) button.disabled = true;
  show('result');
  lockTimer = setTimeout(() => {
    for (const button of buttons) button.disabled = false;
    $('retry').focus({ preventScroll: true });
  }, TIMING.resultLock);
}

// ---- 入力 ----

function makeButton(html, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = html;
  button.addEventListener('click', onClick);
  return button;
}

for (const type of ['pointerup', 'click', 'keydown']) addEventListener(type, () => audio.unlock());

// 見ていない間に通過しないよう、戻ったら新しい問題にする（連続数はそのまま）
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audio.pause();
    interrupted = ['countdown', 'waiting', 'passing'].includes(phase);
    return;
  }
  audio.resume();
  if (!interrupted) return;
  interrupted = false;
  if (phase === 'countdown') startCountdown();
  else startQuestion();
});

for (const [id, { label, count }] of Object.entries(DIFFICULTIES)) {
  const button = makeButton(`<strong>${label}</strong><small>${count}択</small><span class="best"></span>`, () => {
    audio.unlock();
    startGame(id);
  });
  button.dataset.id = id;
  $('difficulties').append(button);
}

for (const [id, { label }] of Object.entries(BACKGROUNDS)) {
  const button = makeButton(`<canvas width="300" height="300"></canvas>${label}`, () => {
    store.updateSettings({ background: id });
    refreshBackgrounds();
  });
  button.dataset.id = id;
  const c = button.firstChild.getContext('2d');
  c.scale(0.75, 0.75);
  drawScene(c, 400, 400, { background: id, poop: 'classic', progress: 0.5 });
  $('backgrounds').append(button);
}

function refreshBackgrounds() {
  for (const button of $('backgrounds').children) {
    button.setAttribute('aria-pressed', String(button.dataset.id === settings.background));
  }
}

const soundButtons = document.querySelectorAll('.toggle-sound');
function refreshSound() {
  for (const button of soundButtons) button.textContent = settings.muted ? '音：オフ' : '音：オン';
}

for (const button of soundButtons) {
  button.addEventListener('click', () => {
    store.updateSettings({ muted: !settings.muted });
    audio.setMuted(settings.muted);
    refreshSound();
  });
}
$('quit').addEventListener('click', openTitle);
$('open-settings').addEventListener('click', () => show('settings'));
$('close-settings').addEventListener('click', openTitle);
$('retry').addEventListener('click', () => startGame(difficulty));
$('to-title').addEventListener('click', openTitle);

// ---- 描画 ----

function resize() {
  const ratio = Math.min(2, devicePixelRatio || 1);
  size = { w: canvas.clientWidth, h: canvas.clientHeight };
  canvas.width = Math.round(size.w * ratio);
  canvas.height = Math.round(size.h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  fitChoices();
}
new ResizeObserver(resize).observe(canvas);
resize();

function update(now, dt, view) {
  const elapsed = Math.max(0, (now - phaseAt) / 1000);

  if (phase === 'countdown') {
    const index = Math.floor(elapsed / TIMING.countStep);
    if (index >= 3) return startQuestion(now);
    if (index !== counted) audio.count();
    counted = index;
    view.countText = String(3 - index);
    view.countAge = elapsed - index * TIMING.countStep;
  } else if (phase === 'waiting') {
    if (elapsed < TIMING.startLabel) {
      view.countText = 'Start!';
      view.countAge = elapsed;
    }
    if (elapsed >= question.delay) {
      audio.pass();
      enter('passing', now);
    }
  } else if (phase === 'passing') {
    pass.advance(dt);
    view.poop = question.answer;
    view.progress = pass.progress;
    view.lift = question.lift;
    if (pass.done) enter('passed', now);
  } else if (phase === 'passed') {
    if (elapsed >= TIMING.afterPass) showChoices();
  } else if (phase === 'feedback') {
    if (elapsed >= TIMING.feedback) startQuestion(now);
  }
}

function frame(now) {
  const dt = Math.max(0, (now - lastFrame) / 1000);
  lastFrame = now;
  const view = { background: settings.background, reduced: reducedMotion.matches };
  update(now, dt, view);
  drawScene(ctx, size.w, size.h, view);
  requestAnimationFrame(frame);
}

refreshBackgrounds();
refreshSound();
openTitle();
requestAnimationFrame(frame);
