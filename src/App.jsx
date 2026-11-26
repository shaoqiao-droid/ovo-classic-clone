import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioKit } from './game/audio';
import { LEVELS } from './game/levels';
import GameScreen from './screens/GameScreen';
import LevelsScreen from './screens/LevelsScreen';
import TitleScreen from './screens/TitleScreen';
import { GITHUB_URL, ORIGINAL_URL } from './config';

const STORAGE_KEY = 'ovo-classic-remake-v1';

const DEFAULT_PROGRESS = {
  best: {},
  shards: {},
  unlocked: 1,
  muted: false,
};

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      best: parsed && typeof parsed.best === 'object' ? parsed.best : {},
      shards: parsed && typeof parsed.shards === 'object' ? parsed.shards : {},
      unlocked: Math.max(1, Math.min(LEVELS.length, Number(parsed?.unlocked) || 1)),
      muted: !!parsed?.muted,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // storage can be unavailable in private mode
  }
}

function SoundGlyph({ muted }) {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
      <path d="M3 7h3l4-3v10l-4-3H3V7Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      {muted ? (
        <path d="m12 7 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      ) : (
        <path d="M12.5 6.2a3 3 0 0 1 0 5.6M14.4 4.4a5.6 5.6 0 0 1 0 9.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function App() {
  const [progress, setProgress] = useState(loadProgress);
  const progressRef = useRef(progress);
  const [screen, setScreen] = useState('title');
  const [levelIndex, setLevelIndex] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const audio = useMemo(() => new AudioKit(), []);

  useEffect(() => {
    progressRef.current = progress;
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    audio.setMuted(progress.muted);
  }, [audio, progress.muted]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, levelIndex]);

  const toggleMute = () => {
    audio.unlock();
    const next = { ...progress, muted: !progress.muted };
    setProgress(next);
    audio.setMuted(next.muted);
    if (!next.muted) audio.ui();
  };

  const startLevel = useCallback(
    (index) => {
      if (index < 0 || index >= LEVELS.length) return;
      if (index >= progressRef.current.unlocked) return;
      audio.unlock();
      audio.ui();
      setLevelIndex(index);
      setGameKey((value) => value + 1);
      setScreen('game');
    },
    [audio],
  );

  const handleComplete = useCallback((index, run) => {
    const level = LEVELS[index];
    const prev = progressRef.current;
    const prevBest = prev.best[level.id] ?? null;
    const isRecord = prevBest == null || run.time < prevBest;
    const merged = Array.from(
      new Set([...(prev.shards[level.id] || []), ...run.shards]),
    ).sort((a, b) => a - b);

    const next = {
      ...prev,
      best: { ...prev.best },
      shards: { ...prev.shards, [level.id]: merged },
      unlocked: Math.min(LEVELS.length, Math.max(prev.unlocked, index + 2)),
    };
    if (isRecord) next.best[level.id] = run.time;

    progressRef.current = next;
    setProgress(next);
    saveProgress(next);

    return {
      ...run,
      prevBest,
      best: next.best[level.id],
      totalCollected: merged.length,
      isRecord,
      isFinal: index === LEVELS.length - 1,
    };
  }, []);

  const isGame = screen === 'game';

  return (
    <div className={`app ${isGame ? 'app-game' : ''}`}>
      {!isGame && (
        <header className="site-header">
          <button className="brand" onClick={() => setScreen('title')} aria-label="回到首页">
            <span className="brand-mark" />
            <span className="brand-text">
              OVO<span>/</span>CLONE
            </span>
            <span className="brand-badge">v1.0</span>
          </button>

          <nav className="site-nav">
            <button
              className={`nav-btn ${screen === 'levels' ? 'active' : ''}`}
              onClick={() => setScreen('levels')}
            >
              关卡
            </button>
            <a className="nav-btn" href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub <span className="ext">↗</span>
            </a>
            <button
              className="icon-btn"
              onClick={toggleMute}
              aria-label={progress.muted ? '打开声音' : '静音'}
            >
              <SoundGlyph muted={progress.muted} />
            </button>
          </nav>
        </header>
      )}

      <div className={`screen ${isGame ? 'screen-game' : ''}`} key={`${screen}-${gameKey}`}>
        {screen === 'title' && (
          <TitleScreen
            progress={progress}
            onPlay={startLevel}
            onLevels={() => setScreen('levels')}
          />
        )}

        {screen === 'levels' && (
          <LevelsScreen
            progress={progress}
            onBack={() => setScreen('title')}
            onSelect={startLevel}
          />
        )}

        {screen === 'game' && (
          <GameScreen
            key={`game-${levelIndex}-${gameKey}`}
            levelIndex={levelIndex}
            progress={progress}
            audio={audio}
            muted={progress.muted}
            onToggleMute={toggleMute}
            onExit={() => setScreen('levels')}
            onComplete={handleComplete}
            onNext={() => startLevel(levelIndex + 1)}
            onLevels={() => setScreen('levels')}
          />
        )}
      </div>

      {screen === 'title' && (
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((group) => (
              <div className="ticker-group" key={group}>
                {['RUN', 'JUMP', 'SLIDE', 'WALL JUMP', 'SIX STAGES', 'NO CHECKPOINTS', 'JUST FLOW'].map(
                  (item) => (
                    <span className="ticker-item" key={`${group}-${item}`}>
                      {item}
                      <i>◆</i>
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!isGame && (
        <footer className="site-footer">
          <div className="footer-left">
            <span className="footer-mark">OvO</span>
            <p>
              Fan-made tribute to{' '}
              <a href={ORIGINAL_URL} target="_blank" rel="noreferrer">
                OvO Classic
              </a>{' '}
              by Dedra Games.
              <br />
              非官方复刻 · 未使用原作素材 · React + Canvas 2D
            </p>
          </div>
          <div className="footer-right">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              SOURCE ↗
            </a>
            <span>© 2026</span>
          </div>
        </footer>
      )}
    </div>
  );
}
