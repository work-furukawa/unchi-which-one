// 背景。drawBack は隙間の奥、drawFront は隙間以外を覆う手前の景色
// gap: { x: 左端, width: 幅, ground: うんちの足元の高さ, size: うんちの大きさ }

const INK = '#2f1c14';

function rect(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function outlined(c, color, x, y, w, h, line = 4) {
  rect(c, color, x, y, w, h);
  c.lineWidth = line;
  c.strokeStyle = INK;
  c.strokeRect(x, y, w, h);
}

function poly(c, color, points, line = 4) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (!line) return;
  c.lineWidth = line;
  c.strokeStyle = INK;
  c.stroke();
}

function circle(c, color, x, y, r, line = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  if (!line) return;
  c.lineWidth = line;
  c.strokeStyle = INK;
  c.stroke();
}

const edges = (gap) => [gap.x, gap.x + gap.width];

// 左右それぞれの壁の範囲で描く
function bothSides(c, w, h, gap, draw) {
  const [left, right] = edges(gap);
  for (const [x, width, side] of [[0, left, -1], [right, w - right, 1]]) {
    c.save();
    c.beginPath();
    c.rect(x, 0, width, h);
    c.clip();
    draw(x, width, side);
    c.restore();
  }
}

// ---- 部屋 ----

const room = {
  back(c, w, h, { ground }) {
    rect(c, '#fff3cf', 0, 0, w, ground);
    rect(c, '#ffe39a', 0, ground - 10, w, 10);
    rect(c, '#f2d6a2', 0, ground, w, h - ground);
  },
  front(c, w, h, gap) {
    const { ground, size } = gap;
    const [left, right] = edges(gap);
    const top = ground - size * 1.6;
    // 壁は、出入り口の上と左右に分けて塗る
    const wall = (x, y, width, height) => {
      c.save();
      c.beginPath();
      c.rect(x, y, width, height);
      c.clip();
      rect(c, '#8fd0c4', x, y, width, height);
      for (let sx = -10; sx < w; sx += 44) rect(c, '#a5ddd2', sx, y, 20, height);
      c.restore();
    };
    wall(0, 0, left, ground);
    wall(right, 0, w - right, ground);
    wall(left - 1, 0, gap.width + 2, top);
    for (const [x, width] of [[0, left], [right, w - right]]) outlined(c, '#fffaf0', x - 4, ground - 18, width + 4, 18, 3);

    // 床
    rect(c, '#d79a5b', 0, ground, w, h - ground);
    c.strokeStyle = '#b97d42';
    c.lineWidth = 3;
    c.beginPath();
    for (let y = ground + 26, i = 0; y < h; y += 30, i++) {
      c.moveTo(0, y);
      c.lineTo(w, y);
      for (let x = (i % 2) * 60 + 20; x < w; x += 120) {
        c.moveTo(x, y);
        c.lineTo(x, y + 30);
      }
    }
    c.stroke();
    const rug = Math.min(w * 0.34, h - ground); // 横向きの画面で出入り口にかからないようにする
    c.save();
    c.translate(w / 2, ground + (h - ground) * 0.55);
    c.scale(1, 0.35);
    circle(c, '#f2766b', 0, 0, rug, 5);
    circle(c, '#ffd9a8', 0, 0, rug * 0.7);
    c.restore();

    // 枠と、手前に開いたドア
    const frame = 12;
    outlined(c, '#fffaf0', left - frame, top - frame, gap.width + frame * 2, frame);
    outlined(c, '#fffaf0', left - frame, top - frame, frame, ground - top + frame);
    outlined(c, '#fffaf0', right, top - frame, frame, ground - top + frame);
    const reach = Math.min(size * 0.5, w - right - frame - 14);
    const hinge = right + frame;
    poly(c, '#e8a04c', [[hinge, top], [hinge + reach, top - 22], [hinge + reach, ground + 30], [hinge, ground]]);
    poly(c, '#f4bb72', [
      [hinge + reach * 0.2, top + size * 0.2], [hinge + reach * 0.8, top + size * 0.14],
      [hinge + reach * 0.8, top + size * 0.68], [hinge + reach * 0.2, top + size * 0.66],
    ], 3);
    circle(c, '#ffe27a', hinge + reach * 0.84, ground - size * 0.62, 7, 3);

    // 額縁
    const picture = Math.min(left * 0.5, size * 0.5);
    const px = (left - frame - picture) / 2;
    outlined(c, '#c77c3a', px, top + size * 0.2, picture, picture, 4);
    outlined(c, '#cfeeff', px + 8, top + size * 0.2 + 8, picture - 16, picture - 16, 3);
    circle(c, '#ffd23f', px + picture * 0.62, top + size * 0.2 + picture * 0.38, picture * 0.12);
  },
};

// ---- ビル ----

const building = {
  back(c, w, h, { ground }) {
    rect(c, '#bfe9ff', 0, 0, w, ground);
    for (const [x, y] of [[0.42, 0.14], [0.56, 0.3]]) {
      circle(c, '#ffffff', w * x, h * y, 20);
      circle(c, '#ffffff', w * x + 22, h * y + 5, 15);
    }
    rect(c, '#d9dde2', 0, ground, w, h - ground);
  },
  front(c, w, h, gap) {
    bothSides(c, w, h, gap, (x, width, side) => {
      rect(c, side < 0 ? '#e58a5f' : '#7f9fc9', x, 0, width, h);
      const columns = Math.max(2, Math.round(width / 62));
      const step = width / columns;
      for (let row = 0; row * 70 < gap.ground - 60; row++) {
        for (let i = 0; i < columns; i++) {
          const lit = (row * 3 + i * 5 + (side < 0 ? 0 : 1)) % 4 === 0;
          outlined(c, lit ? '#fff0a6' : side < 0 ? '#6f4a4f' : '#d8efff', x + step * i + step * 0.22, 20 + row * 70, step * 0.56, 42, 3);
        }
      }
      // 歩道
      rect(c, '#b9bec7', x, gap.ground + 8, width, h);
      const [left, right] = edges(gap);
      rect(c, INK, side < 0 ? left - 5 : right, 0, 5, gap.ground + 10);
    });
    const street = gap.ground + 8;
    rect(c, '#b9bec7', 0, street, w, 34);
    rect(c, INK, 0, street - 2, w, 4);
    rect(c, '#565b66', 0, street + 34, w, h);
    rect(c, INK, 0, street + 32, w, 4);
    for (let x = 16; x < w; x += 84) rect(c, '#fff6dd', x, street + 34 + (h - street - 34) * 0.48, 48, 9);
  },
};

// ---- 電車 ----

const train = {
  back(c, w, h, { ground }) {
    rect(c, '#c9efff', 0, 0, w, ground);
    c.beginPath();
    c.ellipse(w / 2, ground, w * 0.4, h * 0.14, 0, Math.PI, 0);
    c.fillStyle = '#bfe58c';
    c.fill();
    rect(c, '#d9ee9f', 0, ground - 14, w, h);
  },
  front(c, w, h, gap) {
    const { ground, size } = gap;
    const roof = ground - size * 1.75;
    const floor = ground + 14;
    bothSides(c, w, h, gap, (x, width, side) => {
      rect(c, '#c9efff', x, 0, width, roof + 10);
      outlined(c, '#8b96a3', x - 10, roof - 16, width + 20, 24);
      rect(c, '#f4f6f8', x, roof, width, floor - roof);
      rect(c, '#58b368', x, roof + size * 0.98, width, size * 0.2);
      rect(c, '#ffd23f', x, roof + size * 1.18, width, size * 0.07);
      outlined(c, '#7fb9d8', side < 0 ? x - 10 : x + width * 0.3, roof + size * 0.3, width * 0.7 + 10, size * 0.55);
      const inner = side < 0 ? x + width : x;
      rect(c, '#ffffff', (side < 0 ? x : x + width * 0.42), roof + size * 0.38, width * 0.09, size * 0.38);
      // 車両の端の柱
      outlined(c, '#cfd6dd', side < 0 ? inner - 18 : inner, roof, 18, floor - roof);
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.strokeRect(x - 10, roof, width + 20, floor - roof);
    });
    // 線路と車輪
    rect(c, '#b8a58c', 0, floor, w, h - floor);
    for (let i = 0; i * 37 < w; i++) {
      for (let y = floor + 78, row = 0; y < h; y += 26, row++) {
        circle(c, (i + row) % 2 ? '#a08c72' : '#cbbba4', i * 37 + (row % 2) * 18, y, 7);
      }
    }
    outlined(c, '#59606b', -10, floor, w + 20, 22);
    const [left, right] = edges(gap);
    outlined(c, '#8b96a3', left - 14, floor + 2, gap.width + 28, 14);
    for (const x of [left - 62, left - 124, right + 62, right + 124]) circle(c, '#3f454f', x, floor + 34, 24, 4);
    for (const x of [left - 62, left - 124, right + 62, right + 124]) circle(c, '#aab3bf', x, floor + 34, 9);
    outlined(c, '#7a818c', -10, floor + 58, w + 20, 10);
  },
};

// ---- 地獄の門 ----

function skull(c, x, y, r) {
  outlined(c, '#e9dcc6', x - r * 0.55, y + r * 0.4, r * 1.1, r * 0.75, 3);
  circle(c, '#e9dcc6', x, y, r, 3);
  rect(c, '#e9dcc6', x - r * 0.5, y + r * 0.35, r, r * 0.35);
  for (const side of [-1, 1]) circle(c, '#a3202a', x + side * r * 0.4, y + r * 0.05, r * 0.26);
  poly(c, INK, [[x, y + r * 0.35], [x - r * 0.13, y + r * 0.6], [x + r * 0.13, y + r * 0.6]], 0);
}

const hell = {
  back(c, w, h, { ground }) {
    rect(c, '#ffcf66', 0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const x = w * 0.32 + i * w * 0.045;
      const tall = h * (0.16 + ((i * 7) % 5) * 0.035);
      poly(c, i % 2 ? '#ffe69a' : '#ffdc80', [[x - 26, ground + 10], [x, ground - tall], [x + 26, ground + 10]], 0);
    }
    rect(c, '#ffe69a', 0, ground, w, h - ground);
  },
  front(c, w, h, gap) {
    const { ground, size } = gap;
    const [left, right] = edges(gap);
    const base = ground + 16;
    const door = Math.min(size * 0.72, left * 0.68);
    bothSides(c, w, h, gap, (x, width, side) => {
      // 岩壁
      rect(c, '#54212b', x, 0, width, h);
      for (let row = 0; row * 46 < base; row++) {
        for (let i = -1; i * 74 < w; i++) outlined(c, (row + i) % 3 ? '#5f2832' : '#6d303a', i * 74 + (row % 2) * 37, row * 46, 74, 46, 3);
      }
      // 扉
      const dx = side < 0 ? left - door : right;
      outlined(c, '#3a2430', dx, -10, door, base + 10, 5);
      for (let i = 1; i < 3; i++) rect(c, '#4b303e', dx + (door / 3) * i - 3, 0, 6, base);
      for (const y of [base - size * 1.45, base - size * 0.24]) {
        outlined(c, '#8d6a4a', dx, y, door, 20, 4);
        for (let i = 0; i < 4; i++) circle(c, '#d6b184', dx + door * (0.14 + i * 0.24), y + 10, 4);
      }
      skull(c, dx + door / 2, base - size * 0.85, Math.min(door * 0.26, 30));
      // 隙間からもれる光
      rect(c, '#ff8a3c', side < 0 ? left - 5 : right, 0, 5, base);
    });
    rect(c, '#40161f', 0, base, w, h - base);
    rect(c, INK, 0, base - 2, w, 5);
    for (let i = 0; i * 70 < w; i++) {
      const y = base + 40 + ((i * 53) % 90);
      c.beginPath();
      c.moveTo(i * 70, y);
      c.lineTo(i * 70 + 22, y + 12);
      c.lineTo(i * 70 + 44, y - 2);
      c.strokeStyle = '#ff7a32';
      c.lineWidth = 4;
      c.stroke();
    }
  },
};

const ART = { room, building, train, hell };

export const drawBack = (c, id, w, h, gap) => ART[id].back(c, w, h, gap);
export const drawFront = (c, id, w, h, gap) => ART[id].front(c, w, h, gap);
