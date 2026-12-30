// 30種類のうんち。色で見分けられないよう、茶色〜クリーム色だけで描く
const BODY = '#8a5429';
const SHADE = '#6f3f1c';
const LIGHT = '#a66d3b';
const LINE = '#3b2016';
const CREAM = '#f6e6c4';
const PROP = '#c79a63';
export const COLORS = [BODY, SHADE, LIGHT, LINE, CREAM, PROP];

const TAU = Math.PI * 2;

// ---- 基本の道具（座標は 100×100） ----

function shape(c, color, path, width = 4) {
  c.beginPath();
  path();
  if (color) {
    c.fillStyle = color;
    c.fill();
  }
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = LINE;
    c.stroke();
  }
}

function stroke(c, color, width, path) {
  c.beginPath();
  path();
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

function polyline(c, points) {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
}

function polygon(c, points) {
  polyline(c, points);
  c.closePath();
}

const ball = (c, color, x, y, r, width = 4) => shape(c, color, () => c.arc(x, y, r, 0, TAU), width);
const dot = (c, x, y, r = 5) => ball(c, LINE, x, y, r, 0);

// 横長・縦長どちらでもよい、端の丸い棒
function pill(c, color, x, y, w, h, width = 4) {
  const r = Math.min(w, h) / 2;
  shape(c, color, () => {
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    c.lineTo(x + w, y + h - r);
    c.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    c.lineTo(x + r, y + h);
    c.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    c.lineTo(x, y + r);
    c.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    c.closePath();
  }, width);
}

const shine = (c, x, y, w) => stroke(c, LIGHT, 5, () => polyline(c, [[x, y], [x + w, y]]));

function placed(c, x, y, scale, draw) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  draw();
  c.restore();
}

// ---- 体と顔 ----

function swirl(c) {
  pill(c, BODY, 5, 64, 90, 31);
  shape(c, BODY, () => {
    c.moveTo(31, 50);
    c.bezierCurveTo(28, 32, 48, 28, 42, 5);
    c.bezierCurveTo(64, 10, 78, 30, 68, 50);
    c.closePath();
  });
  pill(c, BODY, 18, 38, 64, 31);
  shine(c, 20, 73, 10);
  shine(c, 32, 46, 9);
}

function plainFace(c, x = 50, y = 54, gap = 12, mouth = 19) {
  dot(c, x - gap, y);
  dot(c, x + gap, y);
  stroke(c, LINE, 4, () => c.arc(x, y + mouth, 8, 0.15 * Math.PI, 0.85 * Math.PI));
}

function wideEye(c, x, y, r = 11, pupil = 4.5) {
  ball(c, CREAM, x, y, r, 3.5);
  dot(c, x, y, pupil);
}

function classic(c) {
  swirl(c);
  plainFace(c);
}

// 頭に物を載せる。体を少し縮めて、上に場所を空ける
function wearing(c, draw) {
  placed(c, 10, 19, 0.8, () => classic(c));
  draw();
}

// ---- 30種類 ----

const ART = {
  // 形
  classic,
  tall(c) {
    pill(c, BODY, 20, 77, 60, 19);
    pill(c, BODY, 24, 60, 52, 20);
    shape(c, BODY, () => {
      c.moveTo(38, 28);
      c.bezierCurveTo(38, 14, 48, 14, 46, 3);
      c.bezierCurveTo(60, 8, 66, 16, 62, 28);
      c.closePath();
    });
    pill(c, BODY, 33, 23, 34, 20);
    pill(c, BODY, 28, 41, 44, 22);
    plainFace(c, 50, 49, 10, 2);
  },
  flat(c) {
    shape(c, BODY, () => {
      c.moveTo(38, 56);
      c.bezierCurveTo(40, 48, 50, 50, 48, 40);
      c.bezierCurveTo(60, 42, 66, 48, 62, 56);
      c.closePath();
    });
    pill(c, BODY, 16, 52, 68, 22);
    pill(c, BODY, 3, 68, 94, 27);
    shine(c, 16, 76, 10);
    plainFace(c, 50, 79, 16, 2);
  },
  mirror(c) {
    c.save();
    c.translate(100, 0);
    c.scale(-1, 1);
    swirl(c);
    c.restore();
    plainFace(c);
  },
  stick(c) {
    pill(c, BODY, 32, 4, 36, 92);
    shine(c, 42, 16, 6);
    stroke(c, SHADE, 4, () => {
      polyline(c, [[36, 72], [48, 75]]);
      polyline(c, [[64, 82], [54, 84]]);
    });
    plainFace(c, 50, 38, 9, 10);
  },
  banana(c) {
    shape(c, BODY, () => {
      c.moveTo(12, 22);
      c.bezierCurveTo(8, 72, 48, 104, 90, 78);
      c.bezierCurveTo(100, 70, 92, 58, 82, 62);
      c.bezierCurveTo(56, 70, 38, 52, 34, 18);
      c.bezierCurveTo(32, 4, 13, 6, 12, 22);
      c.closePath();
    });
    shine(c, 21, 22, 3);
    plainFace(c, 48, 65, 9, 5);
  },
  pebbles(c) {
    ball(c, BODY, 50, 26, 19);
    ball(c, BODY, 23, 70, 20);
    ball(c, BODY, 77, 70, 20);
    ball(c, BODY, 50, 64, 21);
    ball(c, BODY, 80, 32, 9);
    ball(c, BODY, 17, 34, 8);
    plainFace(c, 50, 60, 9, 7);
  },
  coil(c) {
    ball(c, BODY, 50, 50, 45);
    stroke(c, LINE, 4.5, () => {
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const angle = t * TAU * 2.4;
        const r = 4 + t * 40;
        const point = [50 + Math.cos(angle) * r, 50 + Math.sin(angle) * r];
        if (i) c.lineTo(...point);
        else c.moveTo(...point);
      }
    });
  },
  cream(c) {
    shape(c, PROP, () => polygon(c, [[25, 52], [75, 52], [52, 97], [48, 97]]));
    stroke(c, SHADE, 3, () => {
      polyline(c, [[36, 56], [58, 84]]);
      polyline(c, [[64, 56], [42, 84]]);
    });
    shape(c, BODY, () => {
      c.moveTo(36, 24);
      c.bezierCurveTo(40, 14, 52, 14, 46, 3);
      c.bezierCurveTo(62, 6, 70, 14, 64, 24);
      c.closePath();
    });
    pill(c, BODY, 28, 18, 44, 20);
    pill(c, BODY, 16, 34, 68, 24);
    plainFace(c, 50, 43, 14, 0);
  },
  melt(c) {
    shape(c, BODY, () => {
      c.moveTo(30, 40);
      c.bezierCurveTo(34, 18, 58, 14, 78, 30);
      c.bezierCurveTo(70, 32, 72, 44, 76, 56);
      c.bezierCurveTo(80, 70, 98, 70, 97, 84);
      c.bezierCurveTo(96, 96, 80, 86, 72, 92);
      c.bezierCurveTo(60, 100, 50, 86, 38, 92);
      c.bezierCurveTo(26, 98, 4, 98, 4, 84);
      c.bezierCurveTo(4, 70, 24, 72, 30, 40);
      c.closePath();
    });
    shape(c, BODY, () => c.ellipse(88, 48, 5, 8, 0, 0, TAU));
    shine(c, 42, 32, 9);
    stroke(c, LINE, 4.5, () => {
      polyline(c, [[36, 54], [46, 57]]);
      polyline(c, [[66, 54], [56, 57]]);
    });
    stroke(c, LINE, 4, () => c.arc(51, 78, 8, 1.15 * Math.PI, 1.85 * Math.PI));
  },

  // 顔
  smile(c) {
    swirl(c);
    stroke(c, LINE, 5, () => {
      polyline(c, [[29, 58], [36, 49], [43, 58]]);
      polyline(c, [[57, 58], [64, 49], [71, 58]]);
    });
    shape(c, CREAM, () => {
      c.arc(50, 67, 18, 0, Math.PI);
      c.closePath();
    });
  },
  angry(c) {
    swirl(c);
    stroke(c, LINE, 7, () => {
      polyline(c, [[25, 42], [44, 53]]);
      polyline(c, [[75, 42], [56, 53]]);
    });
    dot(c, 37, 59, 5.5);
    dot(c, 63, 59, 5.5);
    shape(c, CREAM, () => polygon(c, [[32, 74], [68, 74], [70, 86], [30, 86]]), 3.5);
    stroke(c, LINE, 3, () => {
      for (const x of [41, 50, 59]) polyline(c, [[x, 74], [x, 86]]);
    });
  },
  cry(c) {
    swirl(c);
    pill(c, CREAM, 27, 56, 13, 40, 3);
    pill(c, CREAM, 60, 56, 13, 40, 3);
    stroke(c, LINE, 5, () => {
      c.arc(33.5, 50, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      c.moveTo(74, 52);
      c.arc(66.5, 50, 8, 0.1 * Math.PI, 0.9 * Math.PI);
    });
    shape(c, LINE, () => c.ellipse(50, 78, 6, 8, 0, 0, TAU), 0);
  },
  sleep(c) {
    swirl(c);
    stroke(c, LINE, 5, () => {
      polyline(c, [[27, 56], [43, 56]]);
      polyline(c, [[57, 56], [73, 56]]);
    });
    ball(c, CREAM, 66, 76, 14, 3.5);
    stroke(c, LINE, 4, () => polyline(c, [[42, 74], [50, 72]]));
    // 寝息の Z
    stroke(c, LINE, 5, () => polyline(c, [[78, 8], [94, 8], [78, 26], [94, 26]]));
  },
  wink(c) {
    swirl(c);
    wideEye(c, 35, 54);
    stroke(c, LINE, 6, () => polyline(c, [[73, 46], [58, 54], [73, 62]]));
    stroke(c, LINE, 5, () => c.arc(54, 68, 13, 0.05 * Math.PI, 0.7 * Math.PI));
  },
  surprise(c) {
    swirl(c);
    wideEye(c, 33, 51, 14, 3.5);
    wideEye(c, 67, 51, 14, 3.5);
    shape(c, LINE, () => c.ellipse(50, 80, 9, 11, 0, 0, TAU), 0);
  },
  tongue(c) {
    swirl(c);
    dot(c, 36, 54, 5.5);
    dot(c, 64, 54, 5.5);
    pill(c, PROP, 38, 64, 24, 34);
    stroke(c, LINE, 3, () => polyline(c, [[50, 70], [50, 84]]));
    stroke(c, LINE, 5, () => polyline(c, [[28, 67], [72, 67]]));
  },
  cyclops(c) {
    swirl(c);
    wideEye(c, 50, 50, 20, 8);
    stroke(c, LINE, 5, () => c.arc(50, 74, 11, 0.15 * Math.PI, 0.85 * Math.PI));
  },
  beard(c) {
    swirl(c);
    dot(c, 37, 50, 5.5);
    dot(c, 63, 50, 5.5);
    shape(c, CREAM, () => {
      c.moveTo(50, 62);
      c.bezierCurveTo(36, 54, 24, 62, 20, 72);
      c.bezierCurveTo(26, 90, 40, 97, 50, 98);
      c.bezierCurveTo(60, 97, 74, 90, 80, 72);
      c.bezierCurveTo(76, 62, 64, 54, 50, 62);
      c.closePath();
    });
    stroke(c, LINE, 4, () => polyline(c, [[43, 74], [57, 74]]));
  },
  teeth(c) {
    swirl(c);
    dot(c, 36, 54, 5.5);
    dot(c, 64, 54, 5.5);
    shape(c, CREAM, () => polygon(c, [[37, 68], [50, 68], [50, 90], [38, 90]]), 3.5);
    shape(c, CREAM, () => polygon(c, [[50, 68], [63, 68], [62, 90], [50, 90]]), 3.5);
    stroke(c, LINE, 5, () => polyline(c, [[28, 65], [36, 69], [64, 69], [72, 65]]));
  },

  // 飾り
  hat: (c) => wearing(c, () => {
    shape(c, PROP, () => {
      c.moveTo(29, 32);
      c.bezierCurveTo(28, -6, 72, -6, 71, 32);
      c.closePath();
    });
    shape(c, LINE, () => polygon(c, [[30, 24], [70, 24], [71, 32], [29, 32]]), 0);
    pill(c, PROP, 12, 31, 76, 11);
  }),
  crown: (c) => wearing(c, () => {
    shape(c, CREAM, () => polygon(c, [[24, 42], [19, 9], [36, 24], [50, 3], [64, 24], [81, 9], [76, 42]]));
    ball(c, PROP, 50, 32, 5, 3);
  }),
  ribbon: (c) => wearing(c, () => {
    shape(c, CREAM, () => polygon(c, [[52, 24], [20, 6], [20, 42]]));
    shape(c, CREAM, () => polygon(c, [[52, 24], [84, 6], [84, 42]]));
    ball(c, PROP, 52, 24, 9);
  }),
  horns: (c) => wearing(c, () => {
    for (const side of [-1, 1]) {
      shape(c, CREAM, () => {
        c.moveTo(50 + side * 18, 52);
        c.bezierCurveTo(50 + side * 26, 36, 50 + side * 32, 26, 50 + side * 24, 6);
        c.bezierCurveTo(50 + side * 46, 18, 50 + side * 48, 42, 50 + side * 32, 58);
        c.closePath();
      });
    }
  }),
  cat: (c) => wearing(c, () => {
    for (const side of [-1, 1]) {
      shape(c, BODY, () => polygon(c, [[50 + side * 8, 47], [50 + side * 30, 14], [50 + side * 34, 54]]));
      shape(c, CREAM, () => polygon(c, [[50 + side * 17, 44], [50 + side * 27, 28], [50 + side * 29, 47]]), 0);
    }
    stroke(c, LINE, 3.5, () => {
      for (const side of [-1, 1]) {
        polyline(c, [[50 + side * 26, 72], [50 + side * 47, 67]]);
        polyline(c, [[50 + side * 26, 78], [50 + side * 47, 81]]);
      }
    });
  }),
  wings(c) {
    for (const side of [-1, 1]) {
      shape(c, CREAM, () => {
        c.moveTo(50 + side * 14, 62);
        c.bezierCurveTo(50 + side * 18, 24, 50 + side * 34, 12, 50 + side * 47, 14);
        c.bezierCurveTo(50 + side * 50, 28, 50 + side * 46, 34, 50 + side * 45, 38);
        c.bezierCurveTo(50 + side * 46, 48, 50 + side * 40, 52, 50 + side * 38, 54);
        c.bezierCurveTo(50 + side * 38, 64, 50 + side * 26, 72, 50 + side * 14, 72);
        c.closePath();
      });
    }
    placed(c, 20, 32, 0.6, () => classic(c));
  },
  leaf: (c) => wearing(c, () => {
    stroke(c, LINE, 5, () => polyline(c, [[46, 30], [50, 20]]));
    shape(c, PROP, () => {
      c.moveTo(48, 24);
      c.bezierCurveTo(50, 0, 76, 0, 95, 8);
      c.bezierCurveTo(88, 34, 62, 38, 48, 24);
      c.closePath();
    });
    stroke(c, LINE, 3, () => polyline(c, [[54, 23], [82, 13]]));
  }),
  glasses(c) {
    swirl(c);
    for (const x of [30, 70]) {
      ball(c, CREAM, x, 53, 17, 6);
      dot(c, x, 53);
    }
    stroke(c, LINE, 6, () => polyline(c, [[46, 51], [54, 51]]));
    stroke(c, LINE, 4, () => c.arc(50, 77, 8, 0.15 * Math.PI, 0.85 * Math.PI));
  },
  scarf(c) {
    swirl(c);
    dot(c, 38, 50);
    dot(c, 62, 50);
    shape(c, CREAM, () => polygon(c, [[62, 70], [82, 70], [86, 98], [66, 98]]));
    pill(c, CREAM, 12, 60, 76, 18);
    stroke(c, PROP, 6, () => {
      for (const x of [28, 44, 60]) polyline(c, [[x, 65], [x - 4, 73]]);
      polyline(c, [[70, 87], [79, 87]]);
    });
  },
  legs(c) {
    stroke(c, LINE, 7, () => {
      polyline(c, [[36, 70], [28, 86], [16, 86]]);
      polyline(c, [[62, 70], [72, 84], [70, 95], [60, 95]]);
      polyline(c, [[20, 52], [6, 42], [8, 26]]);
      polyline(c, [[80, 52], [94, 60], [94, 44]]);
    });
    placed(c, 14, 1, 0.72, () => classic(c));
  },
};

export const POOPS = [
  { id: 'classic', label: 'ふつう' },
  { id: 'tall', label: 'のっぽ' },
  { id: 'flat', label: 'ぺちゃんこ' },
  { id: 'mirror', label: '逆巻き' },
  { id: 'stick', label: '一本' },
  { id: 'banana', label: 'バナナ' },
  { id: 'pebbles', label: 'ころころ' },
  { id: 'coil', label: 'とぐろ' },
  { id: 'cream', label: 'ソフトクリーム' },
  { id: 'melt', label: 'とけかけ' },
  { id: 'smile', label: 'にっこり' },
  { id: 'angry', label: 'おこりんぼ' },
  { id: 'cry', label: 'なきむし' },
  { id: 'sleep', label: 'いねむり' },
  { id: 'wink', label: 'ウインク' },
  { id: 'surprise', label: 'びっくり' },
  { id: 'tongue', label: 'べろだし' },
  { id: 'cyclops', label: 'ひとつめ' },
  { id: 'beard', label: 'ひげ' },
  { id: 'teeth', label: 'でっぱ' },
  { id: 'hat', label: 'ぼうし' },
  { id: 'crown', label: 'おうかん' },
  { id: 'ribbon', label: 'リボン' },
  { id: 'horns', label: 'つの' },
  { id: 'cat', label: 'ねこみみ' },
  { id: 'wings', label: 'はね' },
  { id: 'leaf', label: 'はっぱ' },
  { id: 'glasses', label: 'めがね' },
  { id: 'scarf', label: 'マフラー' },
  { id: 'legs', label: 'てあし' },
];
export const POOP_IDS = POOPS.map((poop) => poop.id);
export const labelOf = (id) => POOPS.find((poop) => poop.id === id).label;

// 絵の左端と右端（全体の幅を 100 とする実測値）。書いていないものは [3, 97]
// 通過の始まりと終わりを絵の端に合わせるために使う。絵を変えたら測り直す
const INK = {
  tall: [18, 82],
  flat: [1, 99],
  stick: [30, 70],
  banana: [10, 97],
  pebbles: [1, 99],
  cream: [14, 86],
  melt: [2, 99],
  hat: [10, 90],
  crown: [12, 88],
  ribbon: [12, 88],
  horns: [6, 95],
  cat: [1, 99],
  wings: [0, 100],
  leaf: [12, 97],
  legs: [3, 98],
};
export const inkOf = (id) => (INK[id] ?? [3, 97]).map((x) => x / 100);

// 中心が (x, y)、一辺 size の正方形に収まるように描く
export function drawPoop(ctx, id, { x, y, size }) {
  if (!Object.hasOwn(ART, id)) throw new Error(`知らないうんち: ${id}`);
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ART[id](ctx);
  ctx.restore();
}
