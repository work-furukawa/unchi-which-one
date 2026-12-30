const MAX_SIZE = 170; // 選択肢1つの大きさの上限(px)

// 正方形の選択肢が一番大きく収まる列数を選ぶ
export function fitGrid(count, width, height, gap) {
  let best = { columns: 1, size: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const size = Math.floor(Math.min(
      (width - gap * (columns - 1)) / columns,
      (height - gap * (rows - 1)) / rows,
      MAX_SIZE,
    ));
    if (size > best.size) best = { columns, size };
  }
  return best;
}
