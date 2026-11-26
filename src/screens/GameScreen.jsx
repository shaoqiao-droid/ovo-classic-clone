import { useCallback, useEffect, useRef, useState } from 'react';
import { Game } from '../game/engine';
import { LEVELS } from '../game/levels';
import { formatDelta, formatTime, pad2 } from '../lib/format';

function IconPause() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <rect x="4" y="3" width="2.5" height="10" rx="1" fill="currentColor" />
      <rect x="9.5" y="3" width="2.5" height="10" rx="1" fill="currentColor" />
    </svg>
  );
}

function IconSound({ muted }) {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">
      <path d="M3 7h3l4-3v10l-4-3H3V7Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      {muted ? (
        <path d="m12 7 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      ) : (
        <path d="M12.5 6.2a3 3 0 0 1 0 5.6M14.4 4.4a5.6 5.6 0 0 1 0 9.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      )}
    </svg>
  );
}

function IconExpand() {
  return (
    <svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">
      <path d="M3 7V3h4M15 7V3h-4M3 11v4h4M15 11v4h-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconArrow({ dir = 'left' }) {
  const paths = {
    left: 'M15 5 8 12l7 7',
    right: 'M9 5l7 7-7 7',
    up: 'M5 15l7-7 7 7',
    down: 'M5 9l7 7 7-7',
  };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={paths[dir]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TouchControls({ touch, className = '' }) {
  return (
    <div className={`touch-controls ${className}`}>
      <div className="touch-cluster">
        <button className="touch-btn" {...touch('left')} aria-label="向左">
          <IconArrow dir="left" />
        </button>
        <button className="touch-btn" {...touch('right')} aria-label="向右">
          <IconArrow dir="right" />
        </button>
      </div>
      <div className="touch-cluster">
        <button className="touch-btn slide" {...touch('down')} aria-label="滑铲">
          <IconArrow dir="down" />
        </button>
        <button className="touch-btn jump" {...touch('jump')} aria-label="跳跃">
          <IconArrow dir="up" />
        </button>
      </div>
    </div>
  );
}

export default function GameScreen({
  levelIndex,
  progress,
  audio,
  muted,
  onToggleMute,
  onExit,
  onComplete,
  onNext,
  onLevels,
}) {
  const level = LEVELS[levelIndex];
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const gameRef = useRef(null);

  const [hud, setHud] = useState({
    time: 0,
    started: false,
    deaths: 0,
    shards: 0,
    totalShards: level.shards.length,
  });
  const [overlay, setOverlay] = useState(null);
  const [result, setResult] = useState(null);
  const [runId, setRunId] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const fullscreenSupported =
    typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;

  const best = progress.best[level.id] ?? null;

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const game = new Game(canvasRef.current, {
      levelIndex,
      audio,
      muted,
      onHud: setHud,
      onFinish: (payload) => {
        const enriched = onComplete(levelIndex, payload);
        if (enriched) {
          setResult(enriched);
          setOverlay('complete');
        }
      },
    });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelIndex, runId]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const restart = useCallback(() => {
    setOverlay(null);
    setResult(null);
    setHud({
      time: 0,
      started: false,
      deaths: 0,
      shards: 0,
      totalShards: level.shards.length,
    });
    setRunId((value) => value + 1);
  }, [level]);

  const pause = useCallback(() => {
    gameRef.current?.setPaused(true);
    setOverlay('pause');
  }, []);

  const resume = useCallback(() => {
    gameRef.current?.setPaused(false);
    setOverlay(null);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat) return;
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (event.code === 'Escape' || event.code === 'KeyP') {
        if (overlay === 'complete') return;
        event.preventDefault();
        if (overlay === 'pause') resume();
        else pause();
      } else if (event.code === 'KeyR') {
        event.preventDefault();
        restart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay, pause, resume, restart]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch {
      // fullscreen can be blocked by the browser; ignore
    }
  };

  const touch = (action) => ({
    onPointerDown: (event) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      gameRef.current?.press(action);
    },
    onPointerUp: (event) => {
      event.preventDefault();
      gameRef.current?.release(action);
    },
    onPointerCancel: () => gameRef.current?.release(action),
    onLostPointerCapture: () => gameRef.current?.release(action),
    onContextMenu: (event) => event.preventDefault(),
  });

  const timerLabel = hud.finished ? 'FINAL' : hud.started ? 'TIME' : 'READY';
  const nextLevel = LEVELS[levelIndex + 1] || null;

  return (
    <main className="game-page">
      <div className="game-topline">
        <button className="back-link" onClick={onExit}>
          <span>←</span> 退出关卡
        </button>
        <div className="game-topline-meta">
          <span>
            STAGE {pad2(levelIndex + 1)} / {pad2(LEVELS.length)}
          </span>
          <span className="divider">/</span>
          <span>{level.cn}</span>
        </div>
      </div>

      <div className="game-stage" ref={stageRef}>
        <div className="stage-frame">
          <canvas ref={canvasRef} />

          <div className="hud">
            <div className="hud-left">
              <button className="hud-icon" onClick={onExit} aria-label="返回关卡选择">
                <IconArrow dir="left" />
              </button>
              <div className="hud-level">
                <span>STAGE {pad2(levelIndex + 1)}</span>
                <strong>{level.name}</strong>
              </div>
            </div>

            <div className="hud-timer" aria-live="off">
              <span>{timerLabel}</span>
              <strong>{formatTime(hud.time)}</strong>
            </div>

            <div className="hud-right">
              <div className="hud-chip">
                <span className="gem">◆</span> {hud.shards}/{hud.totalShards}
              </div>
              <div className="hud-chip deaths">
                <span className="skull">✕</span> {hud.deaths}
              </div>
              {best != null && <div className="hud-chip best-chip">PB {formatTime(best)}</div>}
              <button className="hud-icon mute-btn" onClick={onToggleMute} aria-label={muted ? '打开声音' : '静音'}>
                <IconSound muted={muted} />
              </button>
              <button className="hud-icon pause-btn" onClick={pause} aria-label="暂停">
                <IconPause />
              </button>
              {fullscreenSupported && (
                <button className="hud-icon fullscreen-btn" onClick={toggleFullscreen} aria-label={fullscreen ? '退出全屏' : '全屏'}>
                  <IconExpand />
                </button>
              )}
            </div>
          </div>

          {!overlay && <TouchControls touch={touch} className="in-stage" />}

          {overlay === 'pause' && (
            <div className="game-overlay">
              <div className="result-card pause-card">
                <div className="result-top">
                  <div className="eyebrow">
                    <span className="dot" />
                    PAUSED
                  </div>
                  <span className="mono-mini">STAGE {pad2(levelIndex + 1)}</span>
                </div>
                <h2>{level.name}</h2>
                <p className="pause-time">{formatTime(hud.time)}</p>

                <div className="control-list">
                  <div className="control-row">
                    <span>移动</span>
                    <span>
                      <kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd>
                    </span>
                  </div>
                  <div className="control-row">
                    <span>跳跃 / 蹬墙</span>
                    <kbd>SPACE</kbd>
                  </div>
                  <div className="control-row">
                    <span>滑铲</span>
                    <kbd>↓</kbd>
                  </div>
                  <div className="control-row">
                    <span>重新开始</span>
                    <kbd>R</kbd>
                  </div>
                </div>

                <div className="result-actions">
                  <button className="btn btn-primary" onClick={resume} autoFocus>
                    继续 <span className="arrow">→</span>
                  </button>
                  <button className="btn btn-ghost" onClick={restart}>
                    重新开始
                  </button>
                  <button className="btn btn-ghost" onClick={onLevels}>
                    关卡选择
                  </button>
                </div>
              </div>
            </div>
          )}

          {overlay === 'complete' && result && (
            <div className="game-overlay complete">
              <div className="result-card">
                <div className="result-top">
                  <div className="eyebrow">
                    <span className="dot" />
                    {result.isFinal ? 'ALL CLEAR' : 'STAGE CLEAR'}
                  </div>
                  <span className="mono-mini">
                    {result.shards.length}/{level.shards.length} SHARDS
                  </span>
                </div>

                <h2>{level.name}</h2>
                <p className="result-cn">{level.cn}</p>

                <div className="result-time">{formatTime(result.time)}</div>

                {result.isRecord ? (
                  <div className="record-badge">
                    <span>★</span> NEW RECORD
                    {result.prevBest != null && (
                      <em>{formatDelta(result.time - result.prevBest)}</em>
                    )}
                  </div>
                ) : (
                  <div className="result-pb">
                    PB {formatTime(result.best)}
                    <span className="delta">{formatDelta(result.time - result.prevBest)}</span>
                  </div>
                )}

                <div className="result-grid">
                  <div>
                    <span>BEST</span>
                    <strong>{formatTime(result.best)}</strong>
                  </div>
                  <div>
                    <span>THIS RUN</span>
                    <strong>{formatTime(result.time)}</strong>
                  </div>
                  <div>
                    <span>DEATHS</span>
                    <strong>{pad2(result.deaths)}</strong>
                  </div>
                </div>

                <div className="result-actions">
                  <button
                    className="btn btn-primary"
                    onClick={result.isFinal ? onLevels : onNext}
                    autoFocus
                  >
                    {result.isFinal ? '全部通关 · 选关' : `下一关 · ${nextLevel ? nextLevel.name : ''}`}
                    <span className="arrow">→</span>
                  </button>
                  <button className="btn btn-ghost" onClick={restart}>
                    重跑 <kbd>R</kbd>
                  </button>
                  <button className="btn btn-ghost" onClick={onLevels}>
                    关卡选择
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {!overlay && <TouchControls touch={touch} className="below" />}

      <div className="game-under">
        <div className="hint">
          <span className="dot" />
          {level.hint}
        </div>
        <div className="game-keys">
          <span><kbd>←</kbd><kbd>→</kbd> 移动</span>
          <span><kbd>SPACE</kbd> 跳跃</span>
          <span><kbd>↓</kbd> 滑铲</span>
          <span><kbd>R</kbd> 重开</span>
        </div>
      </div>

      <div className="touch-hint">
        <span className="dot" />
        触屏控制已启用 · 左下移动，右下跳跃 / 滑铲
      </div>

      <div className="portrait-panel">
        <span className="rotate-glyph">↻</span>
        <div>
          <span className="eyebrow">LANDSCAPE MODE</span>
          <h3>横过来，视野大一倍</h3>
          <p>关卡按 16:9 设计。横屏时，操控键会浮在画面两侧。</p>
        </div>
      </div>
    </main>
  );
}
