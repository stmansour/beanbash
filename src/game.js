import * as THREE from 'three';
import { BeanVisual } from './bean.js';
import { BeanBody, PhysicsWorld } from './physics.js';
import { BotBrain, generateBotName, shuffleBotNames } from './ai.js';
import { BEAN_PALETTES, BEAN_PATTERNS, BEAN_HATS } from './palette.js';
import {
  SHOW_ROUNDS,
  buildSkyAndBackdrop,
  buildMenuStage,
  buildPodiumStage,
  buildLevel
} from './levels.js';
import { sound } from './audio.js';

export class TumbleGame {
  constructor(canvas, profile, callbacks) {
    this.canvas = canvas;
    this.profile = profile;
    this.cb = callbacks;

    this.state = 'title'; // title | menu | lobby | reveal | countdown | playing | results | podium
    this.paused = false;
    this.pauseSilent = false;
    this.animTime = 0;
    this.roundIndex = 0;
    this.roundDef = SHOW_ROUNDS[0];
    this.roundTimer = 0;
    this.phaseTimer = 0;
    this.countdownNum = 3;

    this.physics = new PhysicsWorld();
    this.beans = [];
    this.brains = [];
    this.playerBean = null;
    this.activeStage = null;
    this.particles = [];

    // Input & camera orbit
    this.keys = new Set();
    this.jumpQueued = false;
    this.diveQueued = false;
    this.camYaw = 0;
    this.camPitch = 0.38;
    this.dragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.spectateIdx = 0;
    this.menuBeanRot = 0;
    this.camLookTarget = new THREE.Vector3(0, 4.7, -1.5);
    this.playerMoved = false;

    this.initRenderer();
    this.initInput();

    // Player visual reused across menu / rounds / podium
    this.playerVisual = new BeanVisual({
      primary: this.profile.primary,
      secondary: this.profile.secondary,
      pattern: this.profile.pattern,
      hat: this.profile.hat,
      isPlayer: true
    });

    this.enterMenuStage();

    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xa8e0ff, 110, 260);

    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.2, 420);
    this.viewW = 0;
    this.viewH = 0;
    this.aspect = 16 / 9;
    this.resize();

    // Bright Toybox Studio Lighting
    const hemi = new THREE.HemisphereLight(0xdaf3ff, 0xffb3d9, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff8e8, 1.85);
    sun.position.set(28, 52, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 210;
    const d = 55;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    const rim = new THREE.DirectionalLight(0x9be7ff, 0.55);
    rim.position.set(-25, 18, -30);
    this.scene.add(rim);

    this.sky = buildSkyAndBackdrop(this.scene);

    // Dedicated container for active gameplay beans (guarantees zero orphaned meshes)
    this.beanGroup = new THREE.Group();
    this.scene.add(this.beanGroup);

    // Particle pool
    this.particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.08);
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(onResize);
      this.resizeObs.observe(document.documentElement);
    }
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    if (w === this.viewW && h === this.viewH) return;
    this.viewW = w;
    this.viewH = h;
    const aspect = w / h;
    this.aspect = aspect;

    // Preserve horizontal framing on narrower windows and vertical framing on wider ones
    const refAspect = 16 / 9;
    const baseFovRad = THREE.MathUtils.degToRad(50);
    let fovDeg = 50;
    if (aspect < refAspect) {
      const clamped = Math.max(0.65, aspect);
      fovDeg = THREE.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(baseFovRad / 2) * (refAspect / clamped))
      );
    }
    this.camera.fov = THREE.MathUtils.clamp(fovDeg, 48, 78);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }

  initInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space' && !e.repeat && !this.paused) this.jumpQueued = true;
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') && !e.repeat && !this.paused) this.diveQueued = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (this.state === 'playing' || this.state === 'countdown' || this.state === 'reveal') e.preventDefault();
      }
      if (e.code === 'KeyM') {
        const muted = sound.toggleMute();
        this.cb.onMuteChanged(muted);
      }
      if (e.code === 'Escape' && !e.repeat && (this.state === 'playing' || this.state === 'countdown')) {
        e.preventDefault();
        this.togglePause(e.ctrlKey);
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (this.state === 'menu') {
        this.menuBeanRot += dx * 0.012;
      } else if ((this.state === 'playing' || this.state === 'countdown') && !this.paused) {
        this.camYaw -= dx * 0.0065;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.14, 1.05);
      }
    });
  }

  clearStage() {
    if (this.activeStage?.group) {
      this.scene.remove(this.activeStage.group);
    }
    if (this.beanGroup) {
      while (this.beanGroup.children.length) {
        this.beanGroup.remove(this.beanGroup.children[0]);
      }
    }
    if (this.particleGroup) {
      while (this.particleGroup.children.length) {
        this.particleGroup.remove(this.particleGroup.children[0]);
      }
      this.particles.length = 0;
    }
    for (const b of this.beans) {
      this.scene.remove(b.visual.root);
    }
    this.qualifiedList = [];
    this.physics.clear();
    this.activeStage = null;
  }

  updatePlayerStyle(style) {
    Object.assign(this.profile, style);
    this.playerVisual.setStyle(this.profile);
  }

  setSkyTheme(theme = 'day') {
    const u = this.sky?.skyMat?.uniforms;
    if (!u) return;
    if (theme === 'night') {
      // Fluorescent electric cobalt-blue space backdrop (matches original Tile Trickery)
      u.topColor.value.setHex(0x12149c);
      u.midColor.value.setHex(0x1c26d4);
      u.botColor.value.setHex(0x2838ff);
      this.scene.fog.color.setHex(0x1b24cc);
      for (const c of this.sky.clouds) c.mesh.visible = false;
    } else {
      u.topColor.value.setHex(0x3a9bff);
      u.midColor.value.setHex(0x88d4ff);
      u.botColor.value.setHex(0xdcf5ff);
      this.scene.fog.color.setHex(0xa8e0ff);
      for (const c of this.sky.clouds) c.mesh.visible = true;
    }
  }

  enterMenuStage() {
    this.clearStage();
    this.setSkyTheme('day');
    this.playerVisual.setNameTag('YOU', false);
    this.beans.length = 0;
    this.brains.length = 0;
    this.paused = false;
    this.pauseSilent = false;
    sound.setPaused(false);
    this.activeStage = buildMenuStage(this.scene, this.playerVisual);
    if (this.state === 'title') {
      this.menuBeanRot = 0;
      this.camera.position.set(0, 9.4, 22.4);
      this.camLookTarget.set(0, 4.7, -1.5);
    } else {
      this.menuBeanRot = -0.22;
      this.camera.position.set(-2.8, 5.4, 13.8);
      this.camLookTarget.set(-2.1, 2.3, -0.6);
    }
    this.camera.lookAt(this.camLookTarget);
  }

  goToMenu() {
    const fromTitle = this.state === 'title' && this.activeStage;
    this.state = 'menu';
    if (fromTitle) {
      this.menuBeanRot = -0.22;
    } else {
      this.enterMenuStage();
    }
    sound.startMusic('menu');
    this.cb.onStateChange('menu');
  }

  togglePause(silent = false) {
    if (this.paused) {
      if (silent && !this.pauseSilent) {
        // Already paused with menu; Ctrl+Esc hides menu/blur while staying frozen
        this.pauseSilent = true;
        this.cb.onPauseChange(false);
        return;
      }
      this.paused = false;
      this.pauseSilent = false;
      this.jumpQueued = false;
      this.diveQueued = false;
      sound.setPaused(false);
      this.cb.onPauseChange(false);
    } else {
      this.paused = true;
      this.pauseSilent = !!silent;
      this.jumpQueued = false;
      this.diveQueued = false;
      sound.setPaused(true);
      this.cb.onPauseChange(!this.pauseSilent);
    }
  }

  // ---------- Start PLAY SOLO (You vs 59 Bots!) ----------
  startSoloShow(startRoundIndex = 0) {
    this.paused = false;
    this.pauseSilent = false;
    sound.setPaused(false);
    sound.ensure();
    sound.startShow();
    this.clearStage();
    this.winnerBean = null;
    this.roundIndex = startRoundIndex;
    this.createRoster60();
    if (startRoundIndex > 0) {
      const prevTarget = SHOW_ROUNDS[startRoundIndex - 1]?.qualifyCount || 12;
      for (let i = prevTarget; i < this.beans.length; i++) this.beans[i].eliminated = true;
    }
    this.state = 'lobby';
    this.phaseTimer = 1.35;
    const total = this.beans.filter((b) => !b.eliminated).length;
    this.lobbyTotal = total;
    this.cb.onStateChange('lobby', {
      count: 1,
      total,
      levelNum: this.roundIndex + 1,
      totalLevels: SHOW_ROUNDS.length,
      round: SHOW_ROUNDS[this.roundIndex]
    });
  }

  createRoster60() {
    this.beans.length = 0;
    this.brains.length = 0;
    shuffleBotNames();

    this.playerVisual.root.scale.set(1, 1, 1);
    if (this.playerVisual.playerMarker) this.playerVisual.playerMarker.visible = false;
    this.playerVisual.setNameTag('YOU', false);
    this.playerBean = new BeanBody(0, this.profile.name || 'You', this.playerVisual, true);
    this.playerBean.maxSpeed = 11.8; // Slight player responsiveness edge
    this.beans.push(this.playerBean);

    for (let i = 1; i < 60; i++) {
      const pal = BEAN_PALETTES[i % BEAN_PALETTES.length];
      const pat = BEAN_PATTERNS[i % BEAN_PATTERNS.length];
      const hat = i % 5 !== 0 ? BEAN_HATS[(i % (BEAN_HATS.length - 1)) + 1] : 'none';
      const botName = generateBotName(i);
      const vis = new BeanVisual({
        primary: pal.primary,
        secondary: pal.secondary,
        pattern: pat,
        hat,
        name: botName
      });
      const body = new BeanBody(i, botName, vis, false);
      this.beans.push(body);
      this.brains.push(new BotBrain(body));
    }
  }

  startRound(index) {
    this.clearStage();
    this.roundIndex = index;
    this.roundDef = SHOW_ROUNDS[index];
    this.setSkyTheme(this.roundDef.id === 'tile-trickery' ? 'night' : 'day');
    this.activeStage = buildLevel(this.scene, this.physics, this.roundDef);

    // Reset bot brain per-round state
    for (const br of this.brains) {
      br.wpIdx = 0;
      br.hexTarget = null;
      br.rethinkTimer = Math.random() * 0.3;
    }

    // Filter active contenders from previous round
    const active = this.beans.filter((b) => !b.eliminated);
    // Pick a clean random subset of bots (~22%, max 10) to show floating names so the screen stays uncluttered
    const activeBots = active.filter((b) => !b.isPlayer);
    const showCount = Math.min(10, Math.max(3, Math.round(activeBots.length * 0.22)));
    const shuffledBots = [...activeBots].sort(() => Math.random() - 0.5);
    const namedSet = new Set(shuffledBots.slice(0, showCount));

    const spawns = this.activeStage.spawns;
    active.forEach((b, i) => {
      const sp = spawns[i % spawns.length];
      b.reset(sp.x, sp.y, sp.z, sp.yaw);
      b.showNameTag = b.isPlayer || namedSet.has(b);
      b.visual.setNameTag(b.isPlayer ? 'YOU' : b.name, b.showNameTag);
      this.beanGroup.add(b.visual.root);
    });

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    this.jumpQueued = false;
    this.diveQueued = false;
    this.qualifiedList = [];
    this.roundTimer = this.roundDef.timeLimit;
    this.playerFinishTimer = 0;
    this.camYaw = 0;
    this.camPitch = 0.4;
    this.playerMoved = false;

    this.state = 'reveal';
    this.phaseTimer = 2.6;
    this.cb.onStateChange('reveal', {
      round: this.roundDef,
      remaining: active.length,
      levelNum: this.roundIndex + 1,
      totalLevels: SHOW_ROUNDS.length
    });
  }

  spawnBurst(x, y, z, count = 18, palette = [0xffcf26, 0xff4fa3, 0x16cef5, 0x35d46a, 0xffffff]) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: palette[i % palette.length] });
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 8;
      this.particleGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 5 + Math.random() * 9,
        vz: Math.sin(a) * spd,
        life: 0.7 + Math.random() * 0.7
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
    }
  }

  readPlayerInput(dt) {
    if (!this.playerBean || this.playerBean.eliminated || this.playerBean.qualified) return;

    if (this.keys.has('KeyQ')) this.camYaw += dt * 2.2;
    if (this.keys.has('KeyE')) this.camYaw -= dt * 2.2;

    let fwd = 0, right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    if (fwd !== 0 || right !== 0) {
      if (!this.playerMoved) {
        this.playerMoved = true;
        this.cb.onPlayerMoved();
      }
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      // Camera looks along (-sin, -cos)
      this.playerBean.input.x = -sin * fwd + cos * right;
      this.playerBean.input.z = -cos * fwd - sin * right;
    } else {
      this.playerBean.input.x = 0;
      this.playerBean.input.z = 0;
    }

    this.playerBean.input.jump = this.keys.has('Space') || this.jumpQueued;
    this.playerBean.input.dive = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyF') || this.diveQueued;
    this.jumpQueued = false;
    this.diveQueued = false;
  }

  handleQualify(b) {
    if (b.qualified || b.eliminated) return;
    b.qualified = true;
    b.finishTime = this.roundDef.timeLimit - this.roundTimer;
    this.qualifiedList.push(b);
    this.spawnBurst(b.pos.x, b.pos.y + 1.2, b.pos.z, b.isPlayer ? 36 : 10);
    this.cb.onFeed(`${b.name} Qualified!`, b.isPlayer);
    if (b.isPlayer) {
      sound.qualify();
      this.cb.onBanner('QUALIFIED!', 'qualify');
      this.playerFinishTimer = 1.4;
    }
  }

  handleFall(b) {
    if (this.roundDef.type === 'survival') {
      if (b.eliminated) return;
      b.eliminated = true;
      b.visual.root.visible = false;
      this.spawnBurst(b.pos.x, this.physics.killY + 1, b.pos.z, 12, [0xff2c92, 0xff7cc4, 0xffffff]);
      this.cb.onFeed(`${b.name} Eliminated!`, b.isPlayer);
      if (b.isPlayer) {
        sound.eliminated();
        this.cb.onBanner('ELIMINATED!', 'eliminated');
        this.playerFinishTimer = 1.4;
      }
    } else {
      // Respawn at last checkpoint for Race / Final
      b.pos.copy(b.checkpoint);
      b.vel.set(0, 0, 0);
      b.stunTimer = 0.25;
      if (b.isPlayer) sound.bonk();
    }
  }

  handleCrownGrab(b) {
    if (this.state !== 'playing') return;
    this.winnerBean = b;
    this.spawnBurst(b.pos.x, b.pos.y + 1.6, b.pos.z, 55);
    sound.victory();
    this.cb.onBanner(b.isPlayer ? 'CROWN WINNER!' : `${b.name} WINS!`, 'winner');
    this.finishShow(b.isPlayer);
  }

  finishRound() {
    const active = this.beans.filter((b) => !b.eliminated);
    if (this.roundDef.type === 'race') {
      const target = Math.min(this.roundDef.qualifyCount, active.length);
      const unfinished = active.filter((b) => !b.qualified).sort((a, b) => a.pos.z - b.pos.z);
      for (const b of unfinished) {
        if (this.qualifiedList.length < target) {
          b.qualified = true;
          this.qualifiedList.push(b);
        } else {
          b.eliminated = true;
        }
      }
    } else if (this.roundDef.type === 'survival') {
      const survivors = this.beans.filter((b) => !b.eliminated);
      const target = this.roundDef.qualifyCount;
      if (survivors.length > target) {
        const bots = survivors.filter((b) => !b.isPlayer).sort((a, b) => Math.hypot(a.pos.x, a.pos.z) - Math.hypot(b.pos.x, b.pos.z));
        const botSlots = Math.max(0, target - (this.playerBean.eliminated ? 0 : 1));
        for (let i = botSlots; i < bots.length; i++) bots[i].eliminated = true;
      }
      for (const b of this.beans) if (!b.eliminated) b.qualified = true;
    } else if (this.roundDef.type === 'final') {
      // Time ran out on final: closest to crown wins
      let best = active[0];
      let bestZ = Infinity;
      for (const b of active) {
        if (b.pos.z < bestZ) { bestZ = b.pos.z; best = b; }
      }
      this.winnerBean = best || this.playerBean;
      this.finishShow(this.winnerBean.isPlayer);
      return;
    }

    const playerAlive = !this.playerBean.eliminated;
    this.state = 'results';
    this.phaseTimer = playerAlive ? 3.8 : 999;
    this.cb.onStateChange('results', {
      round: this.roundDef,
      beans: this.beans,
      playerAlive,
      nextRound: SHOW_ROUNDS[this.roundIndex + 1] || null,
      levelNum: this.roundIndex + 1,
      totalLevels: SHOW_ROUNDS.length
    });
  }

  finishShow(playerWon) {
    this.state = 'podium';
    this.clearStage();
    this.setSkyTheme('day');
    const winnerVis = this.winnerBean?.visual || this.playerVisual;
    winnerVis.setNameTag(this.winnerBean?.isPlayer ? 'YOU' : (this.winnerBean?.name || ''), false);
    this.activeStage = buildPodiumStage(this.scene, winnerVis);
    this.camera.position.set(0, 3.3, 8.2);
    this.camera.lookAt(0, 2.2, 0);

    const coinsEarned = playerWon ? 250 : 60 + this.roundIndex * 45;
    const xpEarned = playerWon ? 120 : 35 + this.roundIndex * 30;
    this.profile.coins += coinsEarned;
    this.profile.xp += xpEarned;
    while (this.profile.xp >= 100) {
      this.profile.xp -= 100;
      this.profile.level += 1;
    }
    if (playerWon) this.profile.crowns += 1;
    this.cb.onProfileUpdated(this.profile);

    this.cb.onStateChange('podium', {
      playerWon,
      winnerName: this.winnerBean?.name || 'You',
      coinsEarned,
      xpEarned,
      crownsEarned: playerWon ? 1 : 0,
      round: this.roundDef,
      levelNum: this.roundIndex + 1,
      totalLevels: SHOW_ROUNDS.length
    });
  }

  getPlayerRank() {
    if (!this.playerBean) return 1;
    if (this.roundDef.type === 'survival') {
      const alive = this.beans.filter((b) => !b.eliminated).length;
      return alive;
    }
    let rank = 1;
    for (const b of this.beans) {
      if (b === this.playerBean || b.eliminated) continue;
      if (b.qualified && !this.playerBean.qualified) rank++;
      else if (!b.qualified && b.pos.z < this.playerBean.pos.z) rank++;
    }
    return rank;
  }

  updateCamera(dt) {
    const aspect = this.aspect || 16 / 9;

    if (this.state === 'title') {
      const t = performance.now() * 0.00045;
      const narrow = aspect < 1.15;
      const desiredPos = new THREE.Vector3(
        Math.sin(t) * 0.4,
        (narrow ? 10.2 : 9.4) + Math.cos(t * 1.1) * 0.14,
        narrow ? 25.5 : 22.4
      );
      const desiredLook = new THREE.Vector3(0, narrow ? 4.9 : 4.7, -1.5);
      const alpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(desiredPos, alpha);
      this.camLookTarget.lerp(desiredLook, alpha);
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    if (this.state === 'menu') {
      const t = performance.now() * 0.0005;
      const narrow = aspect < 1.05;
      const desiredPos = new THREE.Vector3(
        (narrow ? 0 : -2.8) + Math.sin(t) * 0.22,
        (narrow ? 5.8 : 5.4) + Math.cos(t * 1.2) * 0.08,
        narrow ? 15.6 : (aspect < 1.45 ? 14.6 : 13.8)
      );
      const desiredLook = new THREE.Vector3(
        narrow ? 0 : -2.1,
        narrow ? 1.8 : 2.3,
        -0.6
      );
      const alpha = Math.min(1, dt * 4.5);
      this.camera.position.lerp(desiredPos, alpha);
      this.camLookTarget.lerp(desiredLook, alpha);
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    if (this.state === 'podium') {
      const t = performance.now() * 0.0008;
      const pull = aspect < 1.2 ? 1.4 : 0;
      this.camera.position.x = Math.sin(t) * 2.2;
      this.camera.position.y = 3.3;
      this.camera.position.z = 7.8 + pull + Math.cos(t) * 0.6;
      this.camera.lookAt(0, 2.2, 0);
      return;
    }

    if (this.state === 'reveal' && this.activeStage?.flyover) {
      const f = this.activeStage.flyover;
      const p = 1 - Math.max(0, this.phaseTimer / 2.6);
      const ease = p * p * (3 - 2 * p);
      this.camera.position.set(
        THREE.MathUtils.lerp(f.from[0], f.to[0], ease),
        THREE.MathUtils.lerp(f.from[1], f.to[1], ease),
        THREE.MathUtils.lerp(f.from[2], f.to[2], ease)
      );
      this.camera.lookAt(f.look[0], f.look[1], f.look[2]);
      return;
    }

    // Keep camera on the player (even while celebrating after qualifying)
    let target = this.playerBean;
    if (!target || target.eliminated) {
      const alive = this.beans.filter((b) => !b.eliminated && !b.qualified);
      if (alive.length > 0) {
        target = alive[this.spectateIdx % alive.length];
      }
    }
    if (!target) return;

    const dist = aspect < 1.25 ? 11.6 : 10.5;
    const hDist = Math.cos(this.camPitch) * dist;
    const vDist = Math.sin(this.camPitch) * dist + 2.2;
    const desired = new THREE.Vector3(
      target.pos.x + Math.sin(this.camYaw) * hDist,
      target.pos.y + vDist,
      target.pos.z + Math.cos(this.camYaw) * hDist
    );
    this.camera.position.lerp(desired, Math.min(1, dt * 8.5));
    this.camera.lookAt(target.pos.x, target.pos.y + 1.35, target.pos.z);

    // Keep shadow frustum centered near camera target
    this.sun.position.set(target.pos.x + 26, target.pos.y + 48, target.pos.z + 20);
    this.sun.target.position.copy(target.pos);
    this.sun.target.updateMatrixWorld();
  }

  cycleSpectate() {
    this.spectateIdx++;
  }

  loop(now) {
    requestAnimationFrame(this.loop);
    if (this.canvas.clientWidth !== this.viewW || this.canvas.clientHeight !== this.viewH) {
      this.resize();
    }
    const dt = Math.min(0.04, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.paused && (this.state === 'playing' || this.state === 'countdown')) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Gentle cloud & balloon drift
    this.animTime += dt;
    for (const c of this.sky.clouds) {
      c.baseAngle += c.speed * dt;
      c.mesh.position.x = Math.cos(c.baseAngle) * c.dist;
      c.mesh.position.z = Math.sin(c.baseAngle) * c.dist - 40;
    }
    if (this.activeStage?.animItems) {
      const t = this.animTime;
      for (const a of this.activeStage.animItems) {
        a.mesh.position.y = a.baseY + Math.sin(t * a.speed + a.phase) * a.amp;
      }
    }

    if (this.state === 'menu' || this.state === 'title') {
      this.playerVisual.root.rotation.y += (this.menuBeanRot - this.playerVisual.root.rotation.y) * Math.min(1, dt * 10);
      this.playerVisual.update(dt, { menuIdle: true });
      if (this.activeStage?.bgBeans) {
        for (const bg of this.activeStage.bgBeans) bg.update(dt, { menuIdle: true });
      }
    } else if (this.state === 'podium') {
      const vis = this.winnerBean?.visual || this.playerVisual;
      vis.update(dt, { celebrate: true });
      if (Math.random() < 0.08) {
        this.spawnBurst((Math.random() - 0.5) * 6, 4.5, (Math.random() - 0.5) * 4, 4);
      }
    } else if (this.state === 'lobby') {
      this.phaseTimer -= dt;
      const total = this.lobbyTotal || 60;
      const pct = THREE.MathUtils.clamp(1 - this.phaseTimer / 1.35, 0, 1);
      const count = Math.min(total, Math.max(1, Math.floor(1 + pct * (total - 1))));
      this.cb.onLobbyProgress(count, total);
      if (this.phaseTimer <= 0) {
        this.startRound(this.roundIndex);
      }
    } else if (this.state === 'reveal') {
      if (this.roundDef.type !== 'survival') this.physics.updateWorld(dt);
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.state = 'countdown';
        this.phaseTimer = 3.0;
        this.countdownNum = 4;
        this.cb.onStateChange('countdown', {
          round: this.roundDef,
          levelNum: this.roundIndex + 1,
          totalLevels: SHOW_ROUNDS.length
        });
      }
    } else if (this.state === 'countdown' && !this.paused) {
      if (this.roundDef.type === 'survival') {
        // Survival rings: allow beans to move & jump freely during countdown while beams stay frozen!
        this.readPlayerInput(dt);
        this.physics.stepBeans(this.beans, dt, true, {
          hazardsActive: false,
          onJump: () => sound.jump(),
          onDive: () => sound.dive(),
          onFall: (b) => {
            b.pos.copy(b.checkpoint);
            b.vel.set(0, 0, 0);
          }
        });
      } else {
        this.physics.updateWorld(dt);
        this.physics.stepBeans(this.beans, dt, false);
      }
      for (const b of this.beans) if (!b.eliminated) b.syncVisual(dt);

      this.phaseTimer -= dt;
      const num = Math.ceil(this.phaseTimer);
      if (num < this.countdownNum && num >= 1) {
        this.countdownNum = num;
        sound.countdown(false);
        this.cb.onBanner(String(num), 'count');
      }
      if (this.phaseTimer <= 0) {
        this.state = 'playing';
        sound.countdown(true);
        sound.startMusic('race');
        this.cb.onBanner('GO!', 'count');
        this.cb.onStateChange('playing', { round: this.roundDef });
      }
    } else if (this.state === 'playing' && !this.paused) {
      this.roundTimer = Math.max(0, this.roundTimer - dt);
      this.physics.updateWorld(dt);
      this.readPlayerInput(dt);
      for (const br of this.brains) {
        br.update(dt, this.physics, this.roundDef.type);
      }

      this.physics.stepBeans(this.beans, dt, true, {
        onJump: () => sound.jump(),
        onDive: () => sound.dive(),
        onBounce: (b) => {
          sound.bouncePad();
          this.spawnBurst(b.pos.x, b.pos.y, b.pos.z, 10, [0x35d46a, 0xffcf26]);
        },
        onTileStep: () => sound.tilePop(),
        onBonk: (b, x, y, z) => {
          if (b.isPlayer) sound.bonk();
          this.spawnBurst(x, y, z, 6, [0xffcf26, 0xffffff]);
        },
        onQualify: (b) => this.handleQualify(b),
        onFall: (b) => this.handleFall(b),
        onCrownGrab: (b) => this.handleCrownGrab(b)
      });

      for (const b of this.beans) {
        if (!b.eliminated && !b.qualified) b.syncVisual(dt);
        else if (b.qualified) b.syncVisual(dt, { celebrate: true });
        if (b.showNameTag && b.visual.nameSprite) {
          const camDist = this.camera.position.distanceTo(b.pos);
          b.visual.nameSprite.visible = !b.eliminated && (b.isPlayer || camDist < 42);
        }
      }

      // Check round completion conditions
      const aliveCount = this.beans.filter((b) => !b.eliminated).length;
      const qualCount = this.qualifiedList.length;
      const target = Math.min(this.roundDef.qualifyCount, aliveCount);

      this.cb.onHudUpdate({
        type: this.roundDef.type,
        qualified: qualCount,
        target,
        alive: aliveCount,
        timer: Math.ceil(this.roundTimer),
        rank: this.getPlayerRank(),
        spectating: false,
        playerEliminated: this.playerBean.eliminated
      });

      if (this.playerFinishTimer > 0) {
        this.playerFinishTimer -= dt;
        if (this.playerFinishTimer <= 0) {
          this.finishRound();
        }
      } else if (this.roundDef.type === 'race' && (qualCount >= target || this.roundTimer <= 0)) {
        this.finishRound();
      } else if (this.roundDef.type === 'survival' && (aliveCount <= this.roundDef.qualifyCount || this.roundTimer <= 0)) {
        this.finishRound();
      } else if (this.roundDef.type === 'final' && this.roundTimer <= 0) {
        this.finishRound();
      }
    } else if (this.state === 'results') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0 && !this.playerBean.eliminated) {
        if (this.roundIndex + 1 < SHOW_ROUNDS.length) {
          this.startRound(this.roundIndex + 1);
        } else {
          this.finishShow(true);
        }
      }
    }

    this.updateParticles(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
