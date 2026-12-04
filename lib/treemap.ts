export type TreemapRect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type AreaItem<T> = { data: T; area: number };

function worstRatio(areas: number[], totalArea: number, side: number): number {
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  const sideSquared = side * side;
  const totalSquared = totalArea * totalArea;
  return Math.max(
    (sideSquared * max) / totalSquared,
    totalSquared / (sideSquared * min),
  );
}

/**
 * Squarified treemap layout in normalized coordinates. Values must be
 * positive; the result keeps the input order inside each returned rect.
 */
export function squarify<T>(
  items: Array<{ data: T; value: number }>,
  width = 100,
  height = 100,
): Array<{ data: T; rect: TreemapRect }> {
  const visible = items.filter((item) => item.value > 0);
  if (!visible.length) return [];
  const total = visible.reduce((sum, item) => sum + item.value, 0);
  const scale = (width * height) / total;
  const remaining: AreaItem<T>[] = [...visible]
    .sort((a, b) => b.value - a.value)
    .map((item) => ({ data: item.data, area: item.value * scale }));
  const out: Array<{ data: T; rect: TreemapRect }> = [];
  let free: TreemapRect = { x: 0, y: 0, w: width, h: height };

  while (remaining.length > 0) {
    const shortSide = Math.min(free.w, free.h);
    if (!Number.isFinite(shortSide) || shortSide <= 0) break;
    const row: AreaItem<T>[] = [];
    let rowArea = 0;
    let best = Number.POSITIVE_INFINITY;

    while (remaining.length > 0) {
      const candidate = remaining[0];
      const nextArea = rowArea + candidate.area;
      const ratio = worstRatio(
        [...row.map((item) => item.area), candidate.area],
        nextArea,
        shortSide,
      );
      if (ratio > best) break;
      row.push(candidate);
      rowArea = nextArea;
      best = ratio;
      remaining.shift();
    }

    if (!row.length) break;
    const thickness = rowArea / shortSide;

    if (free.w >= free.h) {
      let offset = 0;
      for (const item of row) {
        const itemHeight = item.area / thickness;
        out.push({
          data: item.data,
          rect: {
            x: free.x,
            y: free.y + offset,
            w: Math.max(0, thickness),
            h: Math.max(0, itemHeight),
          },
        });
        offset += itemHeight;
      }
      free = {
        x: free.x + thickness,
        y: free.y,
        w: Math.max(0, free.w - thickness),
        h: free.h,
      };
    } else {
      let offset = 0;
      for (const item of row) {
        const itemWidth = item.area / thickness;
        out.push({
          data: item.data,
          rect: {
            x: free.x + offset,
            y: free.y,
            w: Math.max(0, itemWidth),
            h: Math.max(0, thickness),
          },
        });
        offset += itemWidth;
      }
      free = {
        x: free.x,
        y: free.y + thickness,
        w: free.w,
        h: Math.max(0, free.h - thickness),
      };
    }
  }

  return out;
}
