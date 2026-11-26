import HeroScene from '../components/HeroScene';
import { LEVELS, TOTAL_SHARDS } from '../game/levels';
import { formatTime, pad2 } from '../lib/format';

export default function TitleScreen({ progress, onPlay, onLevels }) {
  const bests = LEVELS.map((level) => progress.best[level.id]).filter(Boolean);
  const cleared = bests.length;
  const totalBest = bests.reduce((sum, time) => sum + time, 0);
  const shards = Object.values(progress.shards).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0,
  );

  const firstUncleared = LEVELS.findIndex(
    (level, index) => index < progress.unlocked && progress.best[level.id] == null,
  );
  const continueIndex =
    firstUncleared >= 0 ? firstUncleared : Math.min(progress.unlocked - 1, LEVELS.length - 1);

  return (
    <main className="hero">
      <section className="hero-copy">
        <div className="eyebrow">
          <span className="dot" />
          FAN-MADE TRIBUTE
          <span className="slash">/</span>
          DEDRA GAMES
        </div>

        <div className="title-wrap">
          <h1 className="logo" aria-label="OvO Classic">
            <span>Ov</span>
            <span className="logo-ring">O</span>
          </h1>
          <div className="logo-tag">
            <span className="tag">CLASSIC</span>
            <span className="cn">极速复刻版</span>
          </div>
        </div>

        <p className="lede">
          极简火柴人，一条不断逼近极限的路线。
          <strong>跑、跳、滑铲、蹬墙跳</strong>，把每一次落地都变成下一次加速。
        </p>

        <div className="hero-actions">
          <button className="btn btn-primary" onClick={() => onPlay(continueIndex)}>
            {progress.unlocked > 1 ? `继续 · STAGE ${pad2(continueIndex + 1)}` : '开始跑'}
            <span className="arrow">→</span>
          </button>
          <button className="btn btn-ghost" onClick={onLevels}>
            选择关卡
            <span className="arrow small">↗</span>
          </button>
        </div>

        <div className="hero-stats">
          <div className="stat">
            <span className="stat-label">CLEARED</span>
            <span className="stat-value">
              {pad2(cleared)}<em>/{pad2(LEVELS.length)}</em>
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">BEST TOTAL</span>
            <span className="stat-value">{bests.length ? formatTime(totalBest) : '—:—.—'}</span>
          </div>
          <div className="stat">
            <span className="stat-label">SHARDS</span>
            <span className="stat-value">
              {pad2(shards)}<em>/{pad2(TOTAL_SHARDS)}</em>
            </span>
          </div>
        </div>

        <p className="hero-note">
          成绩保存在本机 · 无登录 · 无广告 · 键盘与触屏均可
        </p>
      </section>

      <section className="hero-art">
        <HeroScene />
        <div className="scene-caption">
          <span>
            <i className="live-dot" />
            REACT + CANVAS 2D
          </span>
          <span>6 STAGES / 60 FPS</span>
        </div>
      </section>
    </main>
  );
}
