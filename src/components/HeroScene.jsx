function Key({ children, className = '' }) {
  return <span className={`scene-key ${className}`}>{children}</span>;
}

export default function HeroScene() {
  return (
    <div className="scene" aria-label="OvO Classic 复刻版游戏画面预览">
      <div className="scene-top">
        <span className="scene-live">
          <i />
          PREVIEW
        </span>
        <span>STAGE 01 / FIRST STEPS</span>
      </div>

      <svg className="scene-svg" viewBox="0 0 640 420" role="img" aria-label="火柴人跑酷关卡预览">
        <defs>
          <linearGradient id="sceneBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a121c" />
            <stop offset="0.6" stopColor="#071019" />
            <stop offset="1" stopColor="#050a10" />
          </linearGradient>
          <linearGradient id="flagGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8bffe4" />
            <stop offset="1" stopColor="#1cae94" />
          </linearGradient>
          <linearGradient id="shardGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2ffc0" />
            <stop offset="0.55" stopColor="#c9ff4a" />
            <stop offset="1" stopColor="#83c41b" />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#12202e" />
            <stop offset="1" stopColor="#0b131d" />
          </linearGradient>
          <pattern id="sceneGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="rgba(160,190,220,0.06)" strokeWidth="1" />
          </pattern>
          <radialGradient id="glowCyan" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#5ff2d0" stopOpacity="0.22" />
            <stop offset="1" stopColor="#5ff2d0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="glowLime" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#c9ff4a" stopOpacity="0.16" />
            <stop offset="1" stopColor="#c9ff4a" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="640" height="420" fill="url(#sceneBg)" />
        <rect width="640" height="420" fill="url(#sceneGrid)" />
        <ellipse cx="520" cy="80" rx="260" ry="190" fill="url(#glowCyan)" />
        <ellipse cx="90" cy="390" rx="230" ry="170" fill="url(#glowLime)" />

        <text x="18" y="196" className="hero-ghost">01</text>

        <g className="hero-orbit" fill="none" stroke="rgba(160,190,220,0.07)">
          <circle cx="560" cy="120" r="78" />
          <circle cx="560" cy="120" r="112" />
          <circle cx="560" cy="120" r="146" />
        </g>

        <g stroke="rgba(201,255,74,0.18)" strokeWidth="1" strokeDasharray="4 9">
          <path d="M 120 330 C 170 280 230 240 300 252" fill="none" />
        </g>

        {/* far structures */}
        <g fill="none" stroke="rgba(150,180,220,0.05)">
          <rect x="40" y="210" width="90" height="140" />
          <rect x="470" y="170" width="130" height="180" />
        </g>

        {/* floors */}
        <g>
          <rect x="0" y="340" width="300" height="80" fill="url(#floorGrad)" />
          <rect x="0" y="340" width="300" height="3" fill="#2d4258" />
          <rect x="0" y="343" width="300" height="1" fill="rgba(201,255,74,0.2)" />
          <rect x="372" y="340" width="268" height="80" fill="url(#floorGrad)" />
          <rect x="372" y="340" width="268" height="3" fill="#2d4258" />
          <rect x="372" y="343" width="268" height="1" fill="rgba(201,255,74,0.2)" />
        </g>

        {/* platforms */}
        <g>
          <rect x="110" y="268" width="132" height="12" rx="3" fill="#13202d" stroke="#2a3d51" />
          <rect x="112" y="268" width="128" height="2" fill="rgba(201,255,74,0.55)" />
          <rect x="430" y="300" width="92" height="12" rx="3" fill="#13202d" stroke="#2a3d51" />
          <rect x="432" y="300" width="88" height="2" fill="rgba(201,255,74,0.55)" />
        </g>

        {/* moving platform */}
        <g>
          <line x1="372" y1="308" x2="470" y2="308" stroke="rgba(95,242,208,0.18)" strokeDasharray="3 7" />
          <rect x="386" y="294" width="56" height="12" rx="5" fill="#102430" stroke="#5ff2d0" strokeOpacity="0.75" />
          <ellipse cx="414" cy="312" rx="17" ry="3" fill="#5ff2d0" opacity="0.4" />
        </g>

        {/* spikes */}
        <g className="hero-spikes">
          {[306, 330, 354].map((x) => (
            <g key={x}>
              <polygon points={`${x + 1},372 ${x + 11},347 ${x + 21},372`} fill="#ff5c5c" />
              <polygon points={`${x + 6},372 ${x + 11},357 ${x + 16},372`} fill="#ffb0a0" opacity="0.8" />
            </g>
          ))}
        </g>

        {/* finish */}
        <g>
          <rect x="547" y="220" width="2.5" height="120" fill="#d9fff7" />
          <ellipse cx="548" cy="340" rx="16" ry="4" fill="#5ff2d0" opacity="0.8" />
          <path
            className="hero-flag"
            d="M 549 221 Q 572 218 593 228 L 586 252 Q 567 244 549 251 Z"
            fill="url(#flagGrad)"
            filter="url(#softGlow)"
          />
        </g>

        {/* shards */}
        <g className="hero-shard" style={{ animationDelay: '-0.4s' }}>
          <g transform="translate(160 218)">
            <path d="M0 -10 L8 0 L0 10 L-8 0 Z" fill="url(#shardGrad)" filter="url(#softGlow)" />
            <path d="M0 -5 L3.5 0 L0 5 L-3.5 0 Z" fill="#ffffff" opacity="0.85" />
          </g>
        </g>
        <g className="hero-shard" style={{ animationDelay: '-1.6s' }}>
          <g transform="translate(318 300)">
            <path d="M0 -10 L8 0 L0 10 L-8 0 Z" fill="url(#shardGrad)" filter="url(#softGlow)" />
            <path d="M0 -5 L3.5 0 L0 5 L-3.5 0 Z" fill="#ffffff" opacity="0.85" />
          </g>
        </g>
        <g className="hero-shard" style={{ animationDelay: '-2.3s' }}>
          <g transform="translate(455 242)">
            <path d="M0 -10 L8 0 L0 10 L-8 0 Z" fill="url(#shardGrad)" filter="url(#softGlow)" />
            <path d="M0 -5 L3.5 0 L0 5 L-3.5 0 Z" fill="#ffffff" opacity="0.85" />
          </g>
        </g>

        {/* speed lines */}
        <g stroke="#c9ff4a" strokeOpacity="0.25" strokeWidth="1.5" strokeLinecap="round">
          <line x1="128" y1="300" x2="164" y2="300" />
          <line x1="140" y1="312" x2="168" y2="312" />
          <line x1="134" y1="324" x2="158" y2="324" />
        </g>

        {/* runner */}
        <ellipse cx="208" cy="341" rx="15" ry="3" fill="#000" opacity="0.35" />
        <g transform="translate(208 340)">
          <g className="hero-runner">
            <circle cx="0" cy="-34" r="6" fill="#eef4ff" />
            <circle cx="2.6" cy="-34.4" r="1.4" fill="#0b1119" />
            <path
              d="M0 -28 L0 -15 M0 -24 L-8 -18 M0 -24 L8 -29 M0 -15 L-9 -2 M0 -15 L9 -2"
              stroke="#eef4ff"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M-2 -26 Q-12 -29 -20 -25 Q-28 -21 -35 -23"
              stroke="#c9ff4a"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="8.4" cy="-2.6" r="1.5" fill="#c9ff4a" />
          </g>
        </g>
      </svg>

      <div className="scene-hud">
        <div className="scene-timer">
          <span>TIME</span>
          <strong>0:12.86</strong>
        </div>
        <div className="scene-shardcount">
          <span className="gem">◆</span> 2 / 3
        </div>
      </div>

      <div className="scene-footer">
        <div>
          <Key className="arrow-key">←</Key>
          <Key className="arrow-key">→</Key>
          <span>移动</span>
        </div>
        <div>
          <Key>SPACE</Key>
          <span>跳跃</span>
        </div>
        <div>
          <Key className="arrow-key">↓</Key>
          <span>滑铲</span>
        </div>
      </div>
    </div>
  );
}
