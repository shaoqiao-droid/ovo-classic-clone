import { useMemo } from 'react';
import { parseLevel } from '../game/levels';

export default function MiniMap({ level, dim = false }) {
  const data = useMemo(() => {
    const parsed = parseLevel(level);
    const runs = [];
    for (let y = 0; y < parsed.height; y += 1) {
      let start = -1;
      for (let x = 0; x <= parsed.width; x += 1) {
        const solid = x < parsed.width && parsed.grid[y][x];
        if (solid && start < 0) start = x;
        if (!solid && start >= 0) {
          runs.push({ x: start, y, w: x - start });
          start = -1;
        }
      }
    }
    return { ...parsed, runs };
  }, [level]);

  const finishX = level.finish[0];
  const finishY = level.finish[1];

  return (
    <svg
      className="mini-map"
      viewBox={`0 0 ${data.width} ${data.height}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      data-dim={dim ? 'true' : 'false'}
    >
      {data.runs.map((run, i) => (
        <rect
          key={`s${i}`}
          x={run.x}
          y={run.y}
          width={run.w}
          height={1}
          className="mm-solid"
        />
      ))}
      {data.spikes.map((spike, i) => {
        const x = spike.x / 32;
        const y = spike.y / 32;
        let points = '';
        if (spike.dir === 'up') points = `${x + 0.15},${y + 1} ${x + 0.5},${y + 0.18} ${x + 0.85},${y + 1}`;
        else if (spike.dir === 'down') points = `${x + 0.15},${y} ${x + 0.5},${y + 0.82} ${x + 0.85},${y}`;
        else if (spike.dir === 'left') points = `${x + 1},${y + 0.15} ${x + 0.18},${y + 0.5} ${x + 1},${y + 0.85}`;
        else points = `${x},${y + 0.15} ${x + 0.82},${y + 0.5} ${x},${y + 0.85}`;
        return <polygon key={`k${i}`} points={points} className="mm-spike" />;
      })}
      {data.shards.map((shard) => (
        <circle key={`o${shard.index}`} cx={shard.tileX + 0.5} cy={shard.tileY + 0.5} r="0.2" className="mm-shard" />
      ))}
      <circle cx={level.spawn[0] + 0.5} cy={level.spawn[1] + 0.72} r="0.24" className="mm-spawn" />
      <line x1={finishX + 0.5} y1={finishY} x2={finishX + 0.5} y2={finishY - 2.4} className="mm-pole" />
      <path
        d={`M ${finishX + 0.5} ${finishY - 2.4} L ${finishX + 2.1} ${finishY - 2.05} L ${finishX + 0.5} ${finishY - 1.5} Z`}
        className="mm-flag"
      />
      {data.platforms.map((pl, i) => (
        <rect key={`p${i}`} x={pl.baseX / 32} y={pl.baseY / 32} width={pl.w / 32} height="0.35" rx="0.15" className="mm-moving" />
      ))}
    </svg>
  );
}
