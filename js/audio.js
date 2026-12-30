// 音はすべて Web Audio で合成する

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

const STEP = 60 / 112 / 2; // 8分音符の長さ(秒)
// 4小節のループ。null は休符
const MELODY = [
  67, null, 64, null, 67, 69, 67, null,
  65, null, 62, null, 65, 67, 65, null,
  64, null, 67, null, 72, null, 71, 69,
  67, 65, 64, 62, 60, null, null, null,
];
const BASS = [48, 52, 55, 52, 50, 53, 57, 53, 45, 48, 52, 48, 43, 47, 48, 43]; // 4分音符
const VOLUME = 0.8;
const LATE = 200; // 再生許可を待ってから鳴らしてよい遅れ(ミリ秒)

export function createAudio({ muted = false } = {}) {
  let ctx = null;
  let master;
  let bgm;
  let noise;
  let isMuted = muted;
  let step = 0;
  let nextTime = 0;
  let resuming = null;

  function init() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = isMuted ? 0 : VOLUME;
    master.connect(ctx.destination);
    bgm = ctx.createGain();
    bgm.gain.value = 0.3;
    bgm.connect(master);

    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    nextTime = ctx.currentTime + 0.1;
    setInterval(schedule, 50);
    return true;
  }

  function tone({ type = 'square', from, to = from, at = ctx.currentTime, length, volume, out = master }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  // 風切り音
  function whoosh(length) {
    const at = ctx.currentTime;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(900, at);
    filter.frequency.exponentialRampToValueAtTime(3600, at + length * 0.4);
    filter.frequency.exponentialRampToValueAtTime(500, at + length);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(1.4, at + length * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + length);
  }

  function schedule() {
    if (ctx.state !== 'running') return;
    // 長く止まっていた分をまとめて鳴らさない
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.2) {
      const note = MELODY[step % MELODY.length];
      if (note) tone({ from: midi(note), at: nextTime, length: STEP * 0.8, volume: 0.15, out: bgm });
      if (step % 2 === 0) {
        const bass = BASS[(step / 2) % BASS.length];
        tone({ type: 'triangle', from: midi(bass), at: nextTime, length: STEP * 1.5, volume: 0.45, out: bgm });
      }
      step++;
      nextTime += STEP;
    }
  }

  function resume() {
    if (!ctx || ctx.state === 'running') return;
    resuming = ctx.resume().catch(() => {});
  }

  // Safari では、最初のタップの直後はまだ鳴らせない。少しだけ待って鳴らす
  const play = (sound) => () => {
    if (ctx?.state === 'running') return sound();
    const asked = Date.now();
    resuming?.then(() => {
      if (ctx.state === 'running' && Date.now() - asked < LATE) sound();
    });
  };
  const notes = (list, delay, gap, volume) => list.forEach((n, i) => {
    tone({ from: midi(n), at: ctx.currentTime + delay + i * gap, length: 0.24, volume });
  });

  return {
    // ブラウザの制限で、音はユーザー操作の中から始める必要がある
    unlock() {
      if (!ctx && !init()) return;
      resume();
    },
    pause() {
      if (ctx?.state === 'running') ctx.suspend().catch(() => {});
    },
    resume,
    setMuted(value) {
      isMuted = value;
      if (ctx) master.gain.setTargetAtTime(value ? 0 : VOLUME, ctx.currentTime, 0.02);
    },
    count: play(() => tone({ from: 523, length: 0.18, volume: 0.3 })),
    start: play(() => {
      tone({ from: 1047, length: 0.5, volume: 0.3 });
      tone({ from: 1319, length: 0.5, volume: 0.2 });
    }),
    pass: play(() => whoosh(0.25)),
    correct: play(() => notes([79, 84], 0, 0.11, 0.3)),
    wrong: play(() => {
      tone({ type: 'sawtooth', from: 196, to: 150, length: 0.25, volume: 0.28 });
      tone({ type: 'sawtooth', from: 147, to: 70, at: ctx.currentTime + 0.24, length: 0.5, volume: 0.3 });
    }),
    record: play(() => notes([72, 76, 79, 84], 0.8, 0.1, 0.25)),
  };
}
