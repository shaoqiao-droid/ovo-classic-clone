import { LEVELS, parseLevel } from './levels';

const TILE = 32;
const VIEW_W = 960;
const VIEW_H = 540;
const STEP = 1 / 120;

const GRAVITY = 2350;
const MAX_FALL = 1000;
const RUN_MAX = 310;
const ACCEL_GROUND = 2400;
const ACCEL_AIR = 1650;
const FRICTION_GROUND = 2700;
const FRICTION_AIR = 300;
const JUMP_V = 690;
const WALL_JUMP_VX = 390;
const WALL_JUMP_VY = 660;
const COYOTE = 0.09;
const JUMP_BUFFER = 0.12;
const SLIDE_HEIGHT = 18;
const STAND_HEIGHT = 38;
const SLIDE_BOOST = 462;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, target, delta) => {
  if (v < target) return Math.min(v + delta, target);
  return Math.max(v - delta, target);
};
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const rand = (a, b) => a + Math.random() * (b - a);
const mod = (n, m) => ((n % m) + m) % m;

const COLORS = {
  cream: '#eef4ff',
  lime: '#c9ff4a',
  cyan: '#5ff2d0',
  coral: '#ff6b6b',
  ink: '#0a0e14',
};

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = options;
    this.levelIndex = options.levelIndex || 0;
    this.level = parseLevel(LEVELS[this.levelIndex]);
    this.audio = options.audio;
    this.muted = !!options.muted;

    this.input = { left: false, right: false, jump: false, down: false };
    this.jumpBuffer = 0;
    this.downEdge = false;
    this.clock = 0;
    this.renderTime = 0;
    this.acc = 0;
    this.lastTime = performance.now();
    this.hudClock = 0;
    this.particles = [];
    this.trail = [];
    this.trailClock = 0;
    this.shake = 0;
    this.flash = 0;
    this.paused = false;
    this.destroyed = false;

    this.stars = Array.from({ length: 80 }, () => ({
      x: Math.random() * 1200,
      y: Math.random() * 700,
      r: rand(0.5, 1.7),
      a: rand(0.12, 0.6),
      tw: rand(0.6, 2.4),
      p: rand(0, Math.PI * 2),
    }));

    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundLoop = this.loop.bind(this);
    this.boundResize = this.resize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(this.boundResize);
      this.resizeObserver.observe(canvas);
    }

    this.resize();
    this.reset(true);
    if (import.meta.env.DEV) window.__ovoGame = this;
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  reset(initial = false) {
    const { level } = this;
    this.time = 0;
    this.started = false;
    this.finished = false;
    this.paused = false;
    this.deaths = 0;
    this.invuln = 0;
    this.safeTimer = 0;
    this.safeX = level.spawn.x;
    this.safeY = level.spawn.y - (STAND_HEIGHT - 38);
    this.shardCount = 0;
    level.shards.forEach((s) => {
      s.collected = false;
    });
    this.input = { left: false, right: false, jump: false, down: false };
    this.jumpBuffer = 0;
    this.downEdge = false;
    this.particles = [];
    this.trail = [];
    this.clock = 0;
    this.hudClock = 0;

    this.player = {
      x: level.spawn.x,
      y: level.spawn.y,
      w: 20,
      h: STAND_HEIGHT,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      wasGround: false,
      sliding: false,
      coyote: 0,
      lock: 0,
      wallLeft: false,
      wallRight: false,
      wallSlide: 0,
      riding: null,
      anim: 0,
      landT: 0,
      jumpT: 0,
    };

    this.camX = this.cameraTargetX();
    this.camY = this.cameraTargetY();
    this.emitHud(true);

    if (!initial) {
      this.lastTime = performance.now();
      this.acc = 0;
    }
  }

  restart() {
    this.reset(false);
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.renderScale = w / VIEW_W;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    this.cameraPadX = coarse || rect.width < 700 ? 170 : 0;
  }

  onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;

    let action = null;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') action = 'left';
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') action = 'right';
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') action = 'down';
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') action = 'jump';

    if (!action) return;
    e.preventDefault();
    this.press(action);
  }

  onKeyUp(e) {
    let action = null;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') action = 'left';
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') action = 'right';
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') action = 'down';
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') action = 'jump';
    if (!action) return;
    this.release(action);
  }

  press(action) {
    if (this.finished) return;
    if (this.paused) return;
    this.ensureStarted();
    if (action === 'left') this.input.left = true;
    else if (action === 'right') this.input.right = true;
    else if (action === 'down') {
      if (!this.input.down) this.downEdge = true;
      this.input.down = true;
    } else if (action === 'jump') {
      if (!this.input.jump) {
        this.input.jump = true;
        this.jumpBuffer = JUMP_BUFFER;
        if (this.audio) this.audio.unlock();
      }
    }
  }

  release(action) {
    if (action === 'left') this.input.left = false;
    else if (action === 'right') this.input.right = false;
    else if (action === 'down') this.input.down = false;
    else if (action === 'jump') {
      this.input.jump = false;
      const p = this.player;
      if (!p.onGround && p.vy < -230) p.vy *= 0.54;
    }
  }

  ensureStarted() {
    if (!this.started) {
      this.started = true;
      if (this.audio) this.audio.unlock();
      this.emitHud(true);
    }
  }

  setPaused(paused) {
    this.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
      this.acc = 0;
    }
  }

  loop(now) {
    if (this.destroyed) return;
    const raw = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const frame = Math.min(raw, 0.06);
    this.renderTime += frame * (this.paused ? 0 : 1);

    if (!this.paused) {
      this.acc += frame;
      let steps = 0;
      while (this.acc >= STEP && steps < 8) {
        this.update(STEP);
        this.acc -= STEP;
        steps += 1;
      }
      if (steps === 8) this.acc = 0;
    }

    this.render();
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  update(dt) {
    this.clock += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.2);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3.4);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.player.landT > 0) this.player.landT = Math.max(0, this.player.landT - dt);

    this.updateParticles(dt);

    if (this.finished) return;
    if (this.paused) return;

    if (this.started) this.time += dt;

    this.updatePlatforms();
    this.updatePlayer(dt);
    this.updateCamera(dt);
    this.updateTrail(dt);

    this.hudClock += dt;
    if (this.hudClock >= 0.06) {
      this.hudClock = 0;
      this.emitHud(true);
    }
  }

  updatePlatforms() {
    const { platforms } = this.level;
    const p = this.player;

    for (const pl of platforms) {
      pl.px = pl.x;
      pl.py = pl.y;
      const t = this.clock * pl.speed + pl.phase;
      if (pl.axis === 'x') pl.x = pl.baseX + Math.sin(t) * pl.dist * 32;
      else pl.y = pl.baseY + Math.sin(t) * pl.dist * 32;
    }

    let rider = null;
    for (const pl of platforms) {
      const feetOnIt =
        p.vy >= -1 &&
        Math.abs(p.y + p.h - pl.py) <= 6 &&
        p.x + p.w > pl.px + 0.5 &&
        p.x < pl.px + pl.w - 0.5;
      if (feetOnIt) {
        rider = pl;
        break;
      }
    }

    if (rider) {
      p.x += rider.x - rider.px;
      p.y = rider.y - p.h;
      p.onGround = true;
      p.riding = rider;
    } else {
      p.riding = null;
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (dir) p.facing = dir;

    if (p.lock > 0) p.lock = Math.max(0, p.lock - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (p.onGround) p.coyote = COYOTE;
    else p.coyote = Math.max(0, p.coyote - dt);

    // --- slide state -------------------------------------------------------
    if (this.downEdge) this.downEdge = false;
    if (this.input.down && p.onGround && !p.sliding) {
      this.startSlide();
    }

    if (p.sliding) {
      if (!this.input.down) {
        if (this.canStand()) this.standUp();
      }
      if (!p.onGround) {
        if (this.canStand()) this.standUp();
      }
    }

    // --- horizontal --------------------------------------------------------
    if (p.lock <= 0) {
      if (p.sliding) {
        if (dir) p.vx = approach(p.vx, dir * 340, 720 * dt);
        else p.vx = approach(p.vx, 0, 185 * dt);
      } else if (dir) {
        const accel = p.onGround ? ACCEL_GROUND : ACCEL_AIR;
        p.vx = approach(p.vx, dir * RUN_MAX, accel * dt);
      } else {
        const fric = p.onGround ? FRICTION_GROUND : FRICTION_AIR;
        p.vx = approach(p.vx, 0, fric * dt);
      }
    }

    // --- jumps -------------------------------------------------------------
    if (this.jumpBuffer > 0) {
      let wall = 0;
      if (dir < 0 && p.wallLeft) wall = -1;
      else if (dir > 0 && p.wallRight) wall = 1;
      else if (p.wallLeft) wall = -1;
      else if (p.wallRight) wall = 1;

      if (p.onGround || p.coyote > 0) {
        this.doJump();
      } else if (wall !== 0) {
        this.doWallJump(wall);
      }
    }

    // --- wall slide --------------------------------------------------------
    if (!p.onGround && p.vy > 0 && p.lock <= 0) {
      const pressedIntoWall = (p.wallLeft && dir < 0) || (p.wallRight && dir > 0);
      if (pressedIntoWall && Math.abs(p.vx) > 15) {
        p.vy = Math.min(p.vy, 175);
        p.wallSlide = 1;
        if (Math.random() < 0.25) {
          this.spawnDust(p.wallLeft ? p.x : p.x + p.w, p.y + p.h * 0.5, -p.facing * 20, -40, 2);
        }
      } else {
        p.wallSlide = 0;
      }
    } else {
      p.wallSlide = 0;
    }

    // --- gravity -----------------------------------------------------------
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

    const prevVy = p.vy;
    p.wasGround = p.onGround;
    p.onGround = false;

    this.moveX(dt);
    this.moveY(dt, prevVy);

    if (p.onGround && !p.wasGround) {
      p.landT = 0.14;
      if (prevVy > 420) {
        this.shake = Math.max(this.shake, Math.min(0.55, prevVy / 1600));
        if (this.audio) this.audio.land();
        for (let i = 0; i < 7; i += 1) {
          this.spawnDust(p.x + p.w / 2 + rand(-8, 8), p.y + p.h, rand(-55, 55), rand(-90, -20), rand(2, 4));
        }
      }
    }

    // --- walls -------------------------------------------------------------
    p.wallLeft = this.solidInRect(p.x - 3, p.y + 4, 3, Math.max(8, p.h - 8));
    p.wallRight = this.solidInRect(p.x + p.w, p.y + 4, 3, Math.max(8, p.h - 8));

    // --- animation ---------------------------------------------------------
    const speed = Math.abs(p.vx);
    p.anim += speed * dt * 0.085 + (p.onGround ? 0 : dt * 2.6);
    if (speed > 330 && Math.random() < 0.28) {
      this.spawnDust(p.x + p.w / 2, p.y + p.h * 0.65, -p.vx * 0.12, rand(-10, 10), rand(1, 2.5));
    }

    // --- world checks ------------------------------------------------------
    if (this.checkHazards()) return;
    this.collectShards();

    if (
      p.x + p.w > this.level.finish.x - 4 &&
      p.x < this.level.finish.x + this.level.finish.w &&
      p.y + p.h > this.level.finish.y + 70 &&
      p.y < this.level.finish.baseY
    ) {
      this.win();
      return;
    }

    if (p.y > this.level.pixelHeight + 190) {
      this.die();
      return;
    }

    if (p.onGround && !p.sliding && !p.riding && this.invuln <= 0) {
      this.safeTimer += dt;
      if (this.safeTimer > 0.1) {
        this.safeX = p.x;
        this.safeY = p.y;
      }
    } else {
      this.safeTimer = 0;
    }
  }

  startSlide() {
    const p = this.player;
    const sign = p.vx !== 0 ? Math.sign(p.vx) : p.facing;
    p.sliding = true;
    p.h = SLIDE_HEIGHT;
    p.y += STAND_HEIGHT - SLIDE_HEIGHT;
    const speed = Math.abs(p.vx);
    if (speed > 50) p.vx = sign * Math.max(speed, SLIDE_BOOST);
    else p.vx = sign * Math.min(SLIDE_BOOST, 180);
    if (this.audio) this.audio.slide();
    for (let i = 0; i < 8; i += 1) {
      this.spawnDust(p.x + p.w / 2 - sign * 8, p.y + p.h, -sign * rand(30, 110), rand(-55, -8), rand(2, 4));
    }
  }

  canStand() {
    const p = this.player;
    const test = { x: p.x, y: p.y - (STAND_HEIGHT - SLIDE_HEIGHT), w: p.w, h: STAND_HEIGHT };
    return !this.overlapAny(test);
  }

  standUp() {
    const p = this.player;
    if (!this.canStand()) return false;
    p.sliding = false;
    p.y -= STAND_HEIGHT - SLIDE_HEIGHT;
    p.h = STAND_HEIGHT;
    return true;
  }

  doJump() {
    const p = this.player;
    if (p.sliding) this.standUp();
    p.vy = -JUMP_V;
    p.onGround = false;
    p.coyote = 0;
    p.riding = null;
    p.jumpBuffer = 0;
    this.jumpBuffer = 0;
    p.jumpT = 0.16;
    if (this.audio) this.audio.jump();
    for (let i = 0; i < 5; i += 1) {
      this.spawnDust(p.x + p.w / 2 + rand(-6, 6), p.y + p.h, rand(-45, 45), rand(-25, 5), rand(1.5, 3));
    }
  }

  doWallJump(wall) {
    const p = this.player;
    p.vx = -wall * WALL_JUMP_VX;
    p.vy = -WALL_JUMP_VY;
    p.facing = -wall;
    p.lock = 0.14;
    p.onGround = false;
    p.coyote = 0;
    p.riding = null;
    this.jumpBuffer = 0;
    p.jumpT = 0.2;
    if (this.audio) this.audio.wall();
    const wx = wall < 0 ? p.x : p.x + p.w;
    for (let i = 0; i < 10; i += 1) {
      this.spawnDust(wx, p.y + rand(4, p.h - 4), -wall * rand(20, 100), rand(-70, 70), rand(1.5, 3.5));
    }
    this.shake = Math.max(this.shake, 0.16);
  }

  moveX(dt) {
    const p = this.player;
    p.x += p.vx * dt;
    if (p.vx === 0) return;
    const hits = this.overlapSolids(p.x, p.y + 2, p.w, Math.max(6, p.h - 4));
    for (const s of hits) {
      if (p.vx > 0) p.x = s.x - p.w - 0.001;
      else p.x = s.x + s.w + 0.001;
      p.vx = 0;
      break;
    }
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    }
    if (p.x + p.w > this.level.pixelWidth) {
      p.x = this.level.pixelWidth - p.w;
      p.vx = 0;
    }
  }

  moveY(dt, prevVy) {
    const p = this.player;
    p.y += p.vy * dt;
    const hits = this.overlapSolids(p.x + 1, p.y, Math.max(4, p.w - 2), p.h);
    if (!hits.length) return;

    if (p.vy >= 0) {
      let ground = null;
      for (const s of hits) {
        if (!ground || s.y < ground.y) ground = s;
      }
      if (ground) {
        p.y = ground.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.riding = ground.plat || null;
        if (prevVy > 760) this.shake = Math.max(this.shake, 0.25);
      }
    } else {
      let ceiling = null;
      for (const s of hits) {
        if (!ceiling || s.y + s.h > ceiling.y + ceiling.h) ceiling = s;
      }
      if (ceiling) {
        p.y = ceiling.y + ceiling.h;
        p.vy = 0;
      }
    }
  }

  overlapSolids(x, y, w, h) {
    const out = [];
    const x0 = Math.max(0, Math.floor(x / TILE));
    const x1 = Math.min(this.level.width - 1, Math.floor((x + w) / TILE));
    const y0 = Math.max(0, Math.floor(y / TILE));
    const y1 = Math.min(this.level.height - 1, Math.floor((y + h) / TILE));
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        if (!this.level.grid[ty][tx]) continue;
        const sx = tx * TILE;
        const sy = ty * TILE;
        if (x < sx + TILE && x + w > sx && y < sy + TILE && y + h > sy) {
          out.push({ x: sx, y: sy, w: TILE, h: TILE });
        }
      }
    }
    for (const pl of this.level.platforms) {
      if (x < pl.x + pl.w && x + w > pl.x && y < pl.y + pl.h && y + h > pl.y) {
        out.push({ x: pl.x, y: pl.y, w: pl.w, h: pl.h, plat: pl });
      }
    }
    return out;
  }

  overlapAny(rect) {
    return this.overlapSolids(rect.x, rect.y, rect.w, rect.h).length > 0;
  }

  solidInRect(x, y, w, h) {
    return this.overlapSolids(x, y, w, h).length > 0;
  }

  checkHazards() {
    if (this.invuln > 0) return false;
    const p = this.player;
    const box = { x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 6 };
    for (const spike of this.level.spikes) {
      const r = spike.rect;
      if (box.x < r.x + r.w && box.x + box.w > r.x && box.y < r.y + r.h && box.y + box.h > r.y) {
        this.die();
        return true;
      }
    }
    return false;
  }

  die() {
    if (this.finished) return;
    this.deaths += 1;
    this.flash = 1;
    this.shake = 0.9;
    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    for (let i = 0; i < 26; i += 1) {
      const ang = rand(0, Math.PI * 2);
      const sp = rand(40, 340);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 60,
        life: rand(0.3, 0.8),
        maxLife: 0.8,
        size: rand(1.5, 4),
        color: i % 3 === 0 ? COLORS.cream : COLORS.coral,
        gravity: 900,
        drag: 0.96,
        rot: rand(0, 6),
        vr: rand(-9, 9),
      });
    }
    if (this.audio) this.audio.death();

    p.x = this.safeX;
    p.y = this.safeY;
    p.vx = 0;
    p.vy = 0;
    p.h = STAND_HEIGHT;
    p.sliding = false;
    p.onGround = false;
    p.riding = null;
    p.wallLeft = false;
    p.wallRight = false;
    p.landT = 0;
    this.invuln = 0.7;
    this.jumpBuffer = 0;
    this.trail = [];
    this.camX = this.cameraTargetX();
    this.camY = this.cameraTargetY();
    this.emitHud(true);
  }

  collectShards() {
    const p = this.player;
    const box = { x: p.x - 4, y: p.y - 4, w: p.w + 8, h: p.h + 8 };
    for (const s of this.level.shards) {
      if (s.collected) continue;
      if (box.x < s.x + 13 && box.x + box.w > s.x - 13 && box.y < s.y + 13 && box.y + box.h > s.y - 13) {
        s.collected = true;
        this.shardCount += 1;
        if (this.audio) this.audio.shard();
        for (let i = 0; i < 16; i += 1) {
          const ang = rand(0, Math.PI * 2);
          const sp = rand(30, 190);
          this.particles.push({
            x: s.x,
            y: s.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: rand(0.35, 0.8),
            maxLife: 0.8,
            size: rand(1.5, 3.5),
            color: i % 3 === 0 ? '#ffffff' : COLORS.lime,
            gravity: 260,
            drag: 0.94,
            rot: 0,
            vr: 0,
          });
        }
        this.emitHud(true);
      }
    }
  }

  win() {
    if (this.finished) return;
    this.finished = true;
    this.time = Math.max(0, this.time);
    const p = this.player;
    p.vx = 0;
    p.vy = 0;
    this.shake = 0.35;
    if (this.audio) this.audio.finish();

    const cx = this.level.finish.poleX + 12;
    const cy = this.level.finish.baseY - 80;
    const colors = [COLORS.lime, COLORS.cyan, COLORS.cream, '#ffd166', '#a78bfa'];
    for (let i = 0; i < 90; i += 1) {
      this.particles.push({
        x: cx + rand(-24, 24),
        y: cy + rand(-26, 26),
        vx: rand(-250, 250),
        vy: rand(-430, -120),
        life: rand(0.8, 1.9),
        maxLife: 1.9,
        size: rand(2, 5),
        color: colors[i % colors.length],
        gravity: 620,
        drag: 0.985,
        rot: rand(0, 6),
        vr: rand(-12, 12),
        flutter: true,
      });
    }

    if (this.options.onFinish) {
      this.options.onFinish({
        levelIndex: this.levelIndex,
        time: this.time,
        shards: this.level.shards.filter((s) => s.collected).map((s) => s.index),
        deaths: this.deaths,
      });
    }
    this.emitHud(true);
  }

  cameraTargetX() {
    const p = this.player || { x: this.level.spawn.x, w: 20, vx: 0 };
    const look = clamp(p.vx * 0.24, -75, 75);
    const half = VIEW_W / 2;
    if (this.level.pixelWidth <= VIEW_W) return -(VIEW_W - this.level.pixelWidth) / 2;
    const pad = this.cameraPadX || 0;
    return clamp(p.x + p.w / 2 + look - half, -pad, this.level.pixelWidth - VIEW_W);
  }

  cameraTargetY() {
    const p = this.player || { y: this.level.spawn.y, h: 38 };
    const half = VIEW_H / 2;
    if (this.level.pixelHeight <= VIEW_H) return -(VIEW_H - this.level.pixelHeight) / 2;
    return clamp(p.y + p.h / 2 - half + 18, 0, this.level.pixelHeight - VIEW_H);
  }

  updateCamera(dt) {
    this.camX = damp(this.camX, this.cameraTargetX(), 7, dt);
    this.camY = damp(this.camY, this.cameraTargetY(), 5.5, dt);
    this.camX = clamp(this.camX, -(this.cameraPadX || 0), Math.max(0, this.level.pixelWidth - VIEW_W));
    this.camY = clamp(this.camY, 0, Math.max(0, this.level.pixelHeight - VIEW_H));
  }

  updateTrail(dt) {
    const p = this.player;
    this.trailClock += dt;
    if (this.trailClock > 0.022) {
      this.trailClock = 0;
      if (Math.abs(p.vx) > 250 || p.sliding) {
        this.trail.push({
          cx: p.x + p.w / 2,
          feet: p.y + p.h,
          facing: p.facing,
          vx: p.vx,
          vy: p.vy,
          h: p.h,
          onGround: p.onGround,
          sliding: p.sliding,
          wallLeft: p.wallLeft,
          wallRight: p.wallRight,
          anim: p.anim,
          life: 0.14,
        });
        if (this.trail.length > 7) this.trail.shift();
      }
    }
    for (const t of this.trail) t.life -= dt;
    this.trail = this.trail.filter((t) => t.life > 0);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += (p.gravity || 0) * dt;
      if (p.flutter) p.vx += Math.sin(p.life * 14 + p.x * 0.05) * 60 * dt;
      p.vx *= p.drag || 1;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
  }

  spawnDust(x, y, vx, vy, size) {
    this.particles.push({
      x,
      y,
      vx,
      vy,
      life: rand(0.18, 0.5),
      maxLife: 0.5,
      size,
      color: Math.random() < 0.25 ? COLORS.lime : '#7f92ad',
      gravity: -30,
      drag: 0.94,
      rot: 0,
      vr: 0,
    });
  }

  emitHud() {
    if (!this.options.onHud) return;
    this.options.onHud({
      time: this.time,
      started: this.started,
      deaths: this.deaths,
      shards: this.shardCount,
      totalShards: this.level.shards.length,
      finished: this.finished,
    });
  }

  // =========================================================================
  // rendering
  // =========================================================================

  render() {
    const ctx = this.ctx;
    const s = this.renderScale || 1;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    this.drawBackground(ctx);

    const shake = this.shake * this.shake;
    const sx = rand(-1, 1) * 16 * shake;
    const sy = rand(-1, 1) * 12 * shake;

    ctx.save();
    ctx.translate(-this.camX + sx, -this.camY + sy);

    this.drawPlatformTracks(ctx);
    this.drawTiles(ctx);
    this.drawSpikes(ctx);
    this.drawFinish(ctx);
    this.drawShards(ctx);
    this.drawPlatforms(ctx);
    this.drawTrail(ctx);
    this.drawPlayer(ctx);
    this.drawParticles(ctx);

    ctx.restore();

    this.drawVignette(ctx);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 80, 80, ${this.flash * 0.22})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    if (!this.started) this.drawReady(ctx);
  }

  drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#070b12');
    g.addColorStop(0.55, '#081019');
    g.addColorStop(1, '#060a10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const glowA = ctx.createRadialGradient(700, 90, 0, 700, 90, 480);
    glowA.addColorStop(0, 'rgba(95, 242, 208, 0.10)');
    glowA.addColorStop(0.5, 'rgba(95, 242, 208, 0.03)');
    glowA.addColorStop(1, 'rgba(95, 242, 208, 0)');
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const glowB = ctx.createRadialGradient(120, 440, 0, 120, 440, 420);
    glowB.addColorStop(0, 'rgba(201, 255, 74, 0.06)');
    glowB.addColorStop(1, 'rgba(201, 255, 74, 0)');
    ctx.fillStyle = glowB;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // soft diagonal light
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const bx = 170 + i * 330 - mod(this.camX * 0.06, 990);
      const beam = ctx.createLinearGradient(bx, 0, bx + 240, VIEW_H);
      beam.addColorStop(0, 'rgba(95, 242, 208, 0.035)');
      beam.addColorStop(0.55, 'rgba(95, 242, 208, 0.012)');
      beam.addColorStop(1, 'rgba(95, 242, 208, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - 50, 0);
      ctx.lineTo(bx + 40, 0);
      ctx.lineTo(bx + 260, VIEW_H);
      ctx.lineTo(bx + 170, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // distant architecture
    const skyShift = mod(this.camX * 0.22, 210);
    const heights = [150, 220, 110, 260, 175, 130, 235, 165, 95, 205];
    ctx.save();
    for (let i = 0; i < 10; i += 1) {
      const w = 82 + ((i * 37 + this.levelIndex * 13) % 64);
      const x = i * 210 - skyShift - 120;
      const h = heights[(i + this.levelIndex) % heights.length];
      const y = VIEW_H - h;
      ctx.fillStyle = 'rgba(8, 14, 22, 0.55)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(150, 190, 225, 0.045)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h);
      for (let wy = y + 18; wy < VIEW_H - 14; wy += 26) {
        ctx.fillStyle = 'rgba(95, 242, 208, 0.035)';
        ctx.fillRect(x + 12, wy, 2, 6);
      }
    }
    ctx.restore();

    // giant stage numeral
    ctx.save();
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = '#dfe9ff';
    ctx.font = '700 210px "Space Grotesk Variable", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(
      String(this.levelIndex + 1).padStart(2, '0'),
      50 - this.camX * 0.08,
      96 - this.camY * 0.04,
    );
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(160, 190, 220, 0.05)';
    ctx.lineWidth = 1;
    const gap = 64;
    const ox = -mod(this.camX * 0.16, gap);
    const oy = -mod(this.camY * 0.12, gap);
    ctx.beginPath();
    for (let x = ox; x < VIEW_W + gap; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW_H);
    }
    for (let y = oy; y < VIEW_H + gap; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
    }
    ctx.stroke();
    ctx.restore();

    for (const star of this.stars) {
      const x = mod(star.x - this.camX * 0.1, VIEW_W + 40) - 20;
      const y = mod(star.y - this.camY * 0.07, VIEW_H + 40) - 20;
      const tw = 0.55 + Math.sin(this.renderTime * star.tw + star.p) * 0.45;
      ctx.globalAlpha = star.a * tw;
      ctx.fillStyle = '#9fb4cf';
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // drifting motes
    for (let i = 0; i < 18; i += 1) {
      const mx = mod(i * 173 + this.renderTime * 9 - this.camX * 0.28, VIEW_W + 120) - 60;
      const my = mod(i * 97 + this.renderTime * 4.5 - this.camY * 0.18, VIEW_H + 120) - 60;
      const alpha = 0.05 + Math.sin(this.renderTime * 1.6 + i) * 0.035;
      ctx.globalAlpha = Math.max(0.02, alpha);
      ctx.fillStyle = i % 5 === 0 ? COLORS.lime : i % 7 === 0 ? COLORS.cyan : '#9fb4cf';
      ctx.beginPath();
      ctx.arc(mx, my, 1 + (i % 3) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // faint spotlight around the runner
    if (this.player) {
      const px = this.player.x + this.player.w / 2 - this.camX;
      const py = this.player.y + this.player.h / 2 - this.camY;
      const spot = ctx.createRadialGradient(px, py, 20, px, py, 280);
      spot.addColorStop(0, 'rgba(201, 255, 74, 0.045)');
      spot.addColorStop(0.6, 'rgba(201, 255, 74, 0.014)');
      spot.addColorStop(1, 'rgba(201, 255, 74, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.save();
    ctx.translate(-mod(this.camX * 0.05, 1600) + 300, -this.camY * 0.04 + 100);
    ctx.strokeStyle = 'rgba(150, 180, 220, 0.035)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      const size = 340 + i * 90;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
    }
    ctx.restore();
  }

  drawTiles(ctx) {
    const { grid, width, height } = this.level;
    const x0 = Math.max(0, Math.floor(this.camX / TILE) - 1);
    const x1 = Math.min(width - 1, Math.ceil((this.camX + VIEW_W) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(this.camY / TILE) - 1);
    const y1 = Math.min(height - 1, Math.ceil((this.camY + VIEW_H) / TILE) + 1);

    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        if (!grid[ty][tx]) continue;
        const x = tx * TILE;
        const y = ty * TILE;
        const above = ty > 0 ? grid[ty - 1][tx] : 0;
        const below = ty < height - 1 ? grid[ty + 1][tx] : 0;
        const left = tx > 0 ? grid[ty][tx - 1] : 0;
        const right = tx < width - 1 ? grid[ty][tx + 1] : 0;

        const shade = (tx * 7 + ty * 13) % 3;
        ctx.fillStyle = ['#0f1824', '#101a27', '#0e1722'][shade];
        ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);

        if (!above) {
          ctx.fillStyle = '#26384b';
          ctx.fillRect(x, y, TILE, 2);
          ctx.fillStyle = 'rgba(201, 255, 74, 0.16)';
          ctx.fillRect(x, y + 2, TILE, 1);
        }
        if (!below) {
          ctx.fillStyle = '#1b2b3b';
          ctx.fillRect(x, y + TILE - 2, TILE, 2);
          ctx.fillStyle = 'rgba(95, 242, 208, 0.1)';
          ctx.fillRect(x, y + TILE - 1, TILE, 1);
        }
        if (!left) {
          ctx.fillStyle = 'rgba(180, 210, 240, 0.1)';
          ctx.fillRect(x, y, 2, TILE);
        }
        if (!right) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
          ctx.fillRect(x + TILE - 2, y, 2, TILE);
        }
      }
    }
  }

  drawSpikes(ctx) {
    const pulse = 0.72 + Math.sin(this.renderTime * 3.2) * 0.12;
    for (const sp of this.level.spikes) {
      const { x, y, dir } = sp;
      if (x < this.camX - 80 || x > this.camX + VIEW_W + 80) continue;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 92, 92, 0.55)';
      ctx.shadowBlur = 12;
      const grad = ctx.createLinearGradient(x, y, x, y + TILE);
      grad.addColorStop(0, '#ff8a72');
      grad.addColorStop(0.45, '#ff5c5c');
      grad.addColorStop(1, '#a72542');
      ctx.fillStyle = grad;

      ctx.beginPath();
      if (dir === 'up') {
        ctx.moveTo(x + 2, y + TILE);
        ctx.lineTo(x + TILE / 2, y + 4);
        ctx.lineTo(x + TILE - 2, y + TILE);
      } else if (dir === 'down') {
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + TILE / 2, y + TILE - 4);
        ctx.lineTo(x + TILE - 2, y);
      } else if (dir === 'left') {
        ctx.moveTo(x + TILE, y + 2);
        ctx.lineTo(x + 4, y + TILE / 2);
        ctx.lineTo(x + TILE, y + TILE - 2);
      } else {
        ctx.moveTo(x, y + 2);
        ctx.lineTo(x + TILE - 4, y + TILE / 2);
        ctx.lineTo(x, y + TILE - 2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(255, 235, 225, ${0.35 * pulse})`;
      ctx.beginPath();
      if (dir === 'up') ctx.arc(x + TILE / 2, y + 9, 1.6, 0, Math.PI * 2);
      else if (dir === 'down') ctx.arc(x + TILE / 2, y + TILE - 9, 1.6, 0, Math.PI * 2);
      else if (dir === 'left') ctx.arc(x + 9, y + TILE / 2, 1.6, 0, Math.PI * 2);
      else ctx.arc(x + TILE - 9, y + TILE / 2, 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFinish(ctx) {
    const f = this.level.finish;
    if (f.x < this.camX - 200 || f.x > this.camX + VIEW_W + 200) return;
    const t = this.renderTime;
    const poleTop = f.baseY - 128;
    const wave = Math.sin(t * 2.6) * 3;

    const light = ctx.createLinearGradient(0, poleTop, 0, f.baseY);
    light.addColorStop(0, 'rgba(95, 242, 208, 0)');
    light.addColorStop(0.7, 'rgba(95, 242, 208, 0.06)');
    light.addColorStop(1, 'rgba(95, 242, 208, 0.13)');
    ctx.fillStyle = light;
    ctx.fillRect(f.poleX - 26, poleTop, 78, f.baseY - poleTop);

    ctx.save();
    ctx.shadowColor = 'rgba(95, 242, 208, 0.5)';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#d9fff7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(f.poleX, f.baseY);
    ctx.lineTo(f.poleX, poleTop);
    ctx.stroke();

    const flagGrad = ctx.createLinearGradient(f.poleX, poleTop, f.poleX + 48, poleTop + 32);
    flagGrad.addColorStop(0, '#7dffdd');
    flagGrad.addColorStop(1, '#1fb79c');
    ctx.fillStyle = flagGrad;
    ctx.beginPath();
    ctx.moveTo(f.poleX + 2, poleTop + 2);
    ctx.quadraticCurveTo(f.poleX + 24, poleTop + 2 + wave, f.poleX + 48, poleTop + 7 + wave);
    ctx.lineTo(f.poleX + 40, poleTop + 32 + wave);
    ctx.quadraticCurveTo(f.poleX + 20, poleTop + 28 - wave, f.poleX + 2, poleTop + 30);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(95, 242, 208, 0.9)';
    ctx.beginPath();
    ctx.ellipse(f.poleX, f.baseY, 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 9px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = 'rgba(217, 255, 247, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('FINISH', f.poleX + 4, f.baseY + 22);
    ctx.restore();
  }

  drawShards(ctx) {
    for (const s of this.level.shards) {
      if (s.collected) continue;
      if (s.x < this.camX - 60 || s.x > this.camX + VIEW_W + 60) continue;
      const t = this.renderTime;
      const bob = Math.sin(t * 2.2 + s.index * 1.7) * 4;
      const pulse = 0.7 + Math.sin(t * 3 + s.index) * 0.3;

      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(t * 1.3 + s.index);
      ctx.shadowColor = 'rgba(201, 255, 74, 0.8)';
      ctx.shadowBlur = 18;
      const grad = ctx.createLinearGradient(0, -10, 0, 10);
      grad.addColorStop(0, '#efffbb');
      grad.addColorStop(0.5, COLORS.lime);
      grad.addColorStop(1, '#8fd11f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(3.4, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-3.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = `rgba(201, 255, 74, ${0.16 * pulse})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y + bob, 15 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawPlatformTracks(ctx) {
    for (const pl of this.level.platforms) {
      ctx.save();
      ctx.strokeStyle = 'rgba(95, 242, 208, 0.12)';
      ctx.setLineDash([3, 7]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (pl.axis === 'x') {
        ctx.moveTo(pl.baseX - pl.dist * 32 + pl.w / 2, pl.baseY + 8);
        ctx.lineTo(pl.baseX + pl.dist * 32 + pl.w / 2, pl.baseY + 8);
      } else {
        ctx.moveTo(pl.baseX + pl.w / 2, pl.baseY - pl.dist * 32 + 8);
        ctx.lineTo(pl.baseX + pl.w / 2, pl.baseY + pl.dist * 32 + 8);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawPlatforms(ctx) {
    for (const pl of this.level.platforms) {
      const h = Math.max(12, pl.h);
      ctx.save();
      const grad = ctx.createLinearGradient(0, pl.y, 0, pl.y + h);
      grad.addColorStop(0, '#1b3040');
      grad.addColorStop(1, '#0d1a25');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(pl.x, pl.y, pl.w, h, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(95, 242, 208, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pl.x + 4, pl.y + 1);
      ctx.lineTo(pl.x + pl.w - 4, pl.y + 1);
      ctx.stroke();

      ctx.shadowColor = 'rgba(95, 242, 208, 0.55)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(95, 242, 208, 0.45)';
      ctx.beginPath();
      ctx.ellipse(pl.x + pl.w / 2, pl.y + h + 5, pl.w * 0.26, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawTrail(ctx) {
    for (let i = 0; i < this.trail.length; i += 1) {
      const t = this.trail[i];
      const a = (t.life / 0.14) * 0.13 * (i / this.trail.length);
      ctx.save();
      ctx.globalAlpha = a;
      this.drawRunner(ctx, t, true);
      ctx.restore();
    }
  }

  drawPlayer(ctx) {
    const p = this.player;
    if (this.invuln > 0 && Math.floor(this.renderTime * 18) % 2 === 0) return;
    if (p.onGround) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h + 1, 11, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.drawRunner(ctx, p, false);
  }

  drawRunner(ctx, p, ghost) {
    const cx = p.cx !== undefined ? p.cx : p.x + p.w / 2;
    const feet = p.feet !== undefined ? p.feet : p.y + p.h;
    const facing = p.facing || 1;
    const speed = Math.abs(p.vx || 0);
    const sliding = p.sliding;
    const onGround = p.onGround;
    const t = p.anim || 0;
    const clockT = this.renderTime;

    ctx.save();
    ctx.translate(cx, feet);
    ctx.scale(facing, 1);

    if (p.landT > 0 && !ghost) {
      const k = p.landT / 0.14;
      ctx.scale(1 + k * 0.16, 1 - k * 0.16);
    }

    const cream = ghost ? 'rgba(201, 255, 74, 0.85)' : COLORS.cream;
    const accent = ghost ? 'rgba(201, 255, 74, 0.5)' : COLORS.lime;
    ctx.strokeStyle = cream;
    ctx.fillStyle = cream;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!ghost) {
      ctx.shadowColor = 'rgba(201, 255, 74, 0.28)';
      ctx.shadowBlur = 10;
    }

    const neckX = clamp((p.vx || 0) * 0.008 * facing, -2.5, 2.5);
    const neckY = -28;
    const hipY = -15;

    if (sliding) {
      // horizontal slide pose
      const lean = clamp((p.vx || 0) * 0.006, -1.4, 1.4);
      const headX = 10 + lean;
      const headY = -12;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(3, -8);
      ctx.lineTo(11, -12);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(3, -8);
      ctx.lineTo(-13, -2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(11, -12);
      ctx.arc(headX, headY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1119';
      ctx.beginPath();
      ctx.arc(headX + 2.2, headY - 0.4, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(6, -10);
      ctx.quadraticCurveTo(-4, -14 + Math.sin(clockT * 12) * 2, -14, -11 + Math.sin(clockT * 9) * 3);
      ctx.quadraticCurveTo(-22, -7 + Math.sin(clockT * 8) * 2, -27, -9);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // head + torso
    const headY = neckY - 6.5;
    ctx.beginPath();
    ctx.arc(neckX * 1.3, headY, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1119';
    ctx.beginPath();
    ctx.arc(neckX * 1.3 + 2.4, headY - 0.3, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cream;

    ctx.beginPath();
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(0, hipY);
    ctx.stroke();

    let armA;
    let armB;
    let legA;
    let legB;

    if (!onGround) {
      const rising = (p.vy || 0) < 0;
      if (rising) {
        armA = { elbow: [7, -22], hand: [11, -28] };
        armB = { elbow: [-6, -22], hand: [-10, -26] };
        legA = { knee: [7, -9], foot: [10, -3] };
        legB = { knee: [-6, -11], foot: [-10, -6] };
      } else {
        armA = { elbow: [8, -19], hand: [12, -16] };
        armB = { elbow: [-7, -20], hand: [-11, -18] };
        legA = { knee: [5, -8], foot: [8, -1] };
        legB = { knee: [-6, -10], foot: [-8, -5] };
      }
    } else if (speed > 25) {
      const a = Math.sin(t);
      const b = Math.cos(t * 0.5);
      armA = { elbow: [a * 5, -21], hand: [a * 8.5, -14] };
      armB = { elbow: [-a * 5, -21], hand: [-a * 8.5, -14] };
      legA = { knee: [a * 6.5, -7.5 + Math.abs(a) * 1.5], foot: [a * 10.5, Math.max(0, -a) * 3] };
      legB = { knee: [-a * 6.5, -7.5 + Math.abs(a) * 1.5], foot: [-a * 10.5, Math.max(0, a) * 3] };
      if (b < 0) {
        armA.hand[1] -= 1;
      }
    } else {
      const idle = Math.sin(clockT * 2.2) * 1.4;
      armA = { elbow: [3.5, -21], hand: [4.5, -14 + idle] };
      armB = { elbow: [-3.5, -21], hand: [-4.5, -14 - idle] };
      legA = { knee: [3, -8], foot: [4, 0] };
      legB = { knee: [-3, -8], foot: [-4, 0] };
    }

    const drawLimb = (startX, startY, mid, end) => {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(mid[0], mid[1]);
      ctx.lineTo(end[0], end[1]);
      ctx.stroke();
    };

    ctx.lineWidth = 2.2;
    drawLimb(-1, -26, armB.elbow, armB.hand);
    drawLimb(-0.5, -15, legB.knee, legB.foot);
    drawLimb(1, -26, armA.elbow, armA.hand);
    drawLimb(0.5, -15, legA.knee, legA.foot);

    // scarf
    const scarfWave = Math.sin(clockT * 11) * 2.1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(neckX - 1, -27.5);
    ctx.quadraticCurveTo(-7, -30 + scarfWave, -14, -27 - scarfWave * 0.6);
    ctx.quadraticCurveTo(-20, -24 + scarfWave * 0.8, -25, -25 + scarfWave);
    ctx.stroke();

    // little heel accent
    ctx.fillStyle = 'rgba(201, 255, 74, 0.9)';
    ctx.beginPath();
    ctx.arc(legA.foot[0] - 1, legA.foot[1] - 1, 1.1, 0, Math.PI * 2);
    ctx.fill();

    if (p.wallSlide) {
      ctx.strokeStyle = 'rgba(201, 255, 74, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-9, -22);
      ctx.lineTo(-9, -8);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.flutter) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        ctx.restore();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawVignette(ctx) {
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 180, VIEW_W / 2, VIEW_H / 2, 620);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const top = ctx.createLinearGradient(0, 0, 0, 80);
    top.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    top.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, VIEW_W, 80);
  }

  drawReady(ctx) {
    const pulse = 0.55 + Math.sin(this.renderTime * 3) * 0.25;
    const label = '移动即开始计时 · MOVE TO START';
    const rect = this.canvas.getBoundingClientRect();
    const cssScale = Math.max(0.18, rect.width / VIEW_W);
    const fontSize = clamp(11 / cssScale, 10, 26);
    const height = fontSize * 2.1;
    ctx.save();
    ctx.font = `600 ${fontSize}px "JetBrains Mono Variable", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(label).width + fontSize * 1.6;
    const y = VIEW_H - height - 9;
    ctx.fillStyle = 'rgba(5, 9, 14, 0.62)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - width / 2, y, width, height, height / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = `rgba(238, 244, 255, ${pulse})`;
    ctx.fillText(label, VIEW_W / 2, y + height / 2 + 0.5);
    ctx.restore();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    if (this.resizeObserver) this.resizeObserver.disconnect();
  }
}
