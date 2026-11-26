export const LEVELS = [
  {
    id: 'first-steps',
    name: 'FIRST STEPS',
    cn: '第一步',
    hint: '按住 → 加速，SPACE 起跳，↓ 滑铲穿过低矮通道。',
    par: 24,
    width: 72,
    height: 18,
    spawn: [3, 15],
    finish: [68, 15],
    solids: [
      [0, 16, 20, 2],
      [23, 16, 25, 2],
      [51, 16, 21, 2],
      [36, 11, 7, 4],
      [29, 15, 4, 1],
      [58, 15, 5, 1],
    ],
    spikes: [],
    shards: [
      [30, 13],
      [39, 15],
      [60, 13],
    ],
    platforms: [],
  },
  {
    id: 'wall-play',
    name: 'WALL PLAY',
    cn: '垂直之间',
    hint: '跳向墙壁，贴墙时再按跳跃即可蹬墙。左右交替，一路向上。',
    par: 22,
    width: 48,
    height: 22,
    spawn: [2, 19],
    finish: [11, 11],
    solids: [
      [0, 20, 26, 2],
      [3, 16, 5, 3],
      [18, 12, 2, 6],
      [24, 10, 2, 10],
      [8, 12, 10, 1],
    ],
    spikes: [],
    shards: [
      [5, 19],
      [21, 13],
      [15, 10],
    ],
    platforms: [],
  },
  {
    id: 'momentum',
    name: 'MOMENTUM',
    cn: '动量',
    hint: '滑铲会保留速度。滑出隧道后立刻起跳，别让节奏断掉。',
    par: 30,
    width: 80,
    height: 18,
    spawn: [3, 15],
    finish: [74, 15],
    solids: [
      [0, 16, 26, 2],
      [14, 11, 8, 4],
      [30, 16, 20, 2],
      [42, 11, 5, 4],
      [52, 14, 2, 1],
      [55, 16, 25, 2],
      [57, 14, 3, 1],
    ],
    spikes: [
      [36, 15, 'up'],
      [37, 15, 'up'],
      [38, 15, 'up'],
      [64, 15, 'up'],
      [65, 15, 'up'],
    ],
    shards: [
      [17, 15],
      [38, 12],
      [58, 12],
    ],
    platforms: [],
  },
  {
    id: 'sky-bridge',
    name: 'SKY BRIDGE',
    cn: '天桥',
    hint: '移动平台不会等你。看准节奏，落上去，再借力向前。',
    par: 36,
    width: 84,
    height: 20,
    spawn: [3, 15],
    finish: [76, 13],
    solids: [
      [0, 16, 17, 4],
      [28, 14, 4, 1],
      [32, 16, 20, 3],
      [58, 14, 26, 6],
    ],
    spikes: [
      [40, 15, 'up'],
      [41, 15, 'up'],
      [42, 15, 'up'],
      [68, 13, 'up'],
      [69, 13, 'up'],
    ],
    shards: [
      [20, 12],
      [43, 12],
      [66, 11],
    ],
    platforms: [
      { x: 17.5, y: 14.5, w: 4, h: 0.5, axis: 'x', dist: 3.5, speed: 0.85, phase: 0 },
      { x: 53, y: 11.5, w: 3, h: 0.5, axis: 'y', dist: 3.5, speed: 0.75, phase: 1.2 },
    ],
  },
  {
    id: 'the-climb',
    name: 'THE CLIMB',
    cn: '向上',
    hint: '四格宽的竖井，足够你来回借力。掉下来不会死，再来一次。',
    par: 38,
    width: 44,
    height: 26,
    spawn: [2, 21],
    finish: [8, 7],
    solids: [
      [0, 22, 26, 4],
      [4, 17, 5, 4],
      [13, 8, 2, 11],
      [19, 4, 2, 18],
      [4, 8, 11, 1],
    ],
    spikes: [],
    shards: [
      [6, 21],
      [16, 17],
      [17, 6],
    ],
    platforms: [],
  },
  {
    id: 'final-run',
    name: 'FINAL RUN',
    cn: '最后一程',
    hint: '所有动作连起来。终点线之前，别减速。',
    par: 42,
    width: 100,
    height: 22,
    spawn: [3, 17],
    finish: [92, 15],
    solids: [
      [0, 18, 20, 4],
      [8, 13, 6, 4],
      [24, 18, 20, 4],
      [45, 17, 2, 1],
      [48, 16, 26, 6],
      [54, 11, 6, 4],
      [78, 16, 22, 6],
    ],
    spikes: [
      [33, 17, 'up'],
      [34, 17, 'up'],
      [35, 17, 'up'],
      [67, 15, 'up'],
      [68, 15, 'up'],
      [84, 15, 'up'],
      [85, 15, 'up'],
    ],
    shards: [
      [10, 17],
      [36, 14],
      [86, 12],
    ],
    platforms: [
      { x: 74.5, y: 15.5, w: 3, h: 0.5, axis: 'x', dist: 2, speed: 1.1, phase: 0 },
    ],
  },
];

export const TOTAL_SHARDS = LEVELS.reduce((sum, level) => sum + level.shards.length, 0);

export function parseLevel(source) {
  const { width, height } = source;
  const grid = Array.from({ length: height }, () => new Array(width).fill(0));

  const solids = [];
  for (const [x, y, w, h] of source.solids) {
    solids.push({ x: x * 32, y: y * 32, w: w * 32, h: h * 32 });
    for (let ty = y; ty < y + h; ty += 1) {
      for (let tx = x; tx < x + w; tx += 1) {
        if (ty >= 0 && ty < height && tx >= 0 && tx < width) grid[ty][tx] = 1;
      }
    }
  }

  const spikes = source.spikes.map(([x, y, dir]) => {
    const px = x * 32;
    const py = y * 32;
    let rect;
    if (dir === 'up') rect = { x: px + 5, y: py + 11, w: 22, h: 21 };
    else if (dir === 'down') rect = { x: px + 5, y: py, w: 22, h: 21 };
    else if (dir === 'left') rect = { x: px, y: py + 5, w: 21, h: 22 };
    else rect = { x: px + 11, y: py + 5, w: 21, h: 22 };
    return { x: px, y: py, dir, rect };
  });

  const shards = source.shards.map(([x, y], index) => ({
    x: x * 32 + 16,
    y: y * 32 + 16,
    tileX: x,
    tileY: y,
    index,
    collected: false,
  }));

  const [fx, fy] = source.finish;
  const finish = {
    x: fx * 32,
    y: (fy - 3) * 32,
    w: 32,
    h: 4 * 32,
    poleX: fx * 32 + 10,
    baseY: (fy + 1) * 32,
    topY: (fy - 3) * 32,
  };

  const [sx, sy] = source.spawn;
  const spawn = {
    x: sx * 32 + 6,
    y: (sy + 1) * 32 - 38,
    feetY: (sy + 1) * 32,
  };

  const platforms = (source.platforms || []).map((p) => ({
    ...p,
    baseX: p.x * 32,
    baseY: p.y * 32,
    w: p.w * 32,
    h: p.h * 32,
    x: p.x * 32,
    y: p.y * 32,
    px: p.x * 32,
    py: p.y * 32,
  }));

  return {
    ...source,
    grid,
    solids,
    spikes,
    shards,
    finish,
    spawn,
    platforms,
    pixelWidth: width * 32,
    pixelHeight: height * 32,
  };
}
