import MiniMap from '../components/MiniMap';
import { LEVELS, TOTAL_SHARDS } from '../game/levels';
import { formatTime, pad2 } from '../lib/format';

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8.4 6.3 12 13 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 9V7a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function LevelsScreen({ progress, onBack, onSelect }) {
  const cleared = LEVELS.filter((level) => progress.best[level.id] != null).length;
  const shards = Object.values(progress.shards).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0,
  );

  return (
    <main className="levels-page">
      <button className="back-link" onClick={onBack}>
        <span>←</span> 返回首页
      </button>

      <div className="screen-head">
        <div>
          <div className="eyebrow">
            <span className="dot" />
            STAGE SELECT
          </div>
          <h2>选择关卡</h2>
          <p className="screen-sub">六个手工关卡，一条越来越快的路线。</p>
        </div>
        <div className="summary">
          <div>
            CLEARED <strong>{pad2(cleared)}</strong> / {pad2(LEVELS.length)}
          </div>
          <div>
            SHARDS <strong>{pad2(shards)}</strong> / {pad2(TOTAL_SHARDS)}
          </div>
          <div className="progress-line" aria-hidden="true">
            {LEVELS.map((level, index) => {
              const done = progress.best[level.id] != null;
              const current = !done && index === progress.unlocked - 1;
              return (
                <i
                  key={level.id}
                  className={done ? 'done' : current ? 'current' : ''}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="level-grid">
        {LEVELS.map((level, index) => {
          const best = progress.best[level.id] ?? null;
          const collected = (progress.shards[level.id] || []).length;
          const locked = index >= progress.unlocked;
          const state = locked ? 'LOCKED' : best != null ? 'CLEAR' : 'READY';

          return (
            <button
              key={level.id}
              className={`level-card ${locked ? 'locked' : ''} ${best != null ? 'complete' : ''}`}
              onClick={() => !locked && onSelect(index)}
              disabled={locked}
              aria-label={`${level.name} ${level.cn}${locked ? ' 未解锁' : ''}`}
            >
              <div className="level-card-top">
                <span className="level-index">{pad2(index + 1)}</span>
                <span className={`level-state ${state.toLowerCase()}`}>
                  {state === 'CLEAR' && <CheckIcon />}
                  {state === 'LOCKED' && <LockIcon />}
                  {state}
                </span>
              </div>

              <div className="level-thumb">
                <MiniMap level={level} dim={locked} />
              </div>

              <div className="level-card-body">
                <h3>{level.name}</h3>
                <p>{level.cn}</p>
                <div className="level-meta">
                  <span className="best">
                    <span className="meta-label">BEST</span>
                    {best != null ? formatTime(best) : '—:—.—'}
                  </span>
                  <span className="gems">
                    <span className="gem">◆</span>
                    {collected}/{level.shards.length}
                  </span>
                </div>
              </div>

              <div className="level-play" aria-hidden="true">
                <span>{locked ? 'LOCKED' : 'PLAY'}</span>
                <span className="arrow">→</span>
              </div>
            </button>
          );
        })}
      </div>

      <p className="levels-tip">
        <span className="dot" />
        完成一关即可解锁下一关 · 最佳成绩与碎片记录保存在本地
      </p>
    </main>
  );
}
