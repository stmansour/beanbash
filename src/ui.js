import { BEAN_PALETTES, BEAN_PATTERNS, BEAN_HATS } from './palette.js';
import { SHOW_ROUNDS } from './levels.js';
import { sound } from './audio.js';

function el(tag, cls, html = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html) node.innerHTML = html;
  return node;
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export class GameUI {
  constructor(root, profile, actions) {
    this.root = root;
    this.profile = profile;
    this.actions = actions;
    this.muted = false;
    this.hudRefs = null;
    this.bannerTimer = null;
    this.modalNode = null;
    this.pauseNode = null;

    this.bannerNode = el('div', 'big-banner');
    this.bannerNode.style.display = 'none';
    document.body.appendChild(this.bannerNode);
  }

  bindSound(btn) {
    btn.addEventListener('pointerenter', () => sound.hover());
    btn.addEventListener('click', () => sound.click());
  }

  clear() {
    this.root.innerHTML = '';
    this.hudRefs = null;
    this.modalNode = null;
    this.pauseNode = null;
  }

  showBanner(text, variant = 'count') {
    clearTimeout(this.bannerTimer);
    this.bannerNode.textContent = text;
    this.bannerNode.className = `big-banner ${variant}`;
    this.bannerNode.style.display = 'block';
    // Retrigger animation
    void this.bannerNode.offsetWidth;
    const dur = variant === 'count' ? 850 : 1850;
    this.bannerTimer = setTimeout(() => {
      this.bannerNode.style.display = 'none';
    }, dur);
  }

  renderTopBar() {
    const bar = el('div', 'top-bar');

    const prof = el('div', 'pill pill-profile', `
      <div class="avatar-dot" style="background: repeating-linear-gradient(180deg, ${this.profile.primary} 0 22%, ${this.profile.secondary} 22% 44%)"></div>
      <div class="profile-meta">
        <div class="profile-name">${this.profile.name}</div>
        <div class="xp-track"><div class="xp-fill" style="width:${Math.min(100, this.profile.xp)}%"></div></div>
      </div>
      <div class="lvl-badge">${this.profile.level}</div>
    `);

    const coins = el('div', 'pill', `<span class="coin-icon">$</span><span>${this.profile.coins}</span>`);
    const crowns = el('div', 'pill', `<span class="crown-icon">♛</span><span>${this.profile.crowns}</span>`);

    const muteBtn = el('button', 'icon-btn', `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`);
    muteBtn.title = 'Toggle Sound (M)';
    muteBtn.addEventListener('click', () => {
      this.muted = sound.toggleMute();
      muteBtn.innerHTML = `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`;
    });

    bar.append(prof, coins, crowns, muteBtn);
    this.muteBtn = muteBtn;
    return bar;
  }

  updateMuteIcon(muted) {
    this.muted = muted;
    if (this.muteBtn) {
      this.muteBtn.innerHTML = `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`;
    }
  }

  // ---------- TITLE SCREEN (Live 3D Arena Backdrop) ----------
  showTitle() {
    this.clear();
    const starSvg = (fill) => `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <polygon points="32,4 40,22 60,24 45,38 49,58 32,48 15,58 19,38 4,24 24,22"
          fill="${fill}" stroke="#2b1b5a" stroke-width="6" stroke-linejoin="round"/>
      </svg>
    `;

    const screen = el('div', 'title-screen', `
      <div class="title-mute-wrap"></div>
      <div class="title-logo-wrap">
        <div class="title-star star-yellow">${starSvg('#ffd43b')}</div>
        <div class="title-star star-pink">${starSvg('#ff4fa3')}</div>
        <div class="title-star star-cyan">${starSvg('#19d4f7')}</div>
        <div class="title-slot"><div class="title-word title-word-top">BEAN</div></div>
        <div class="title-slot"><div class="title-word title-word-bot">DASH</div></div>
      </div>
      <div class="title-footer">
        <div class="title-press-pill">PRESS ANY KEY</div>
        <div class="title-tagline">A 3D party game for 60 wobbly beans</div>
      </div>
    `);

    const muteBtn = el('button', 'icon-btn', `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`);
    muteBtn.title = 'Toggle Sound (M)';
    muteBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    muteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.muted = sound.toggleMute();
      this.updateMuteIcon(this.muted);
    });
    screen.querySelector('.title-mute-wrap').appendChild(muteBtn);
    this.muteBtn = muteBtn;

    this.root.appendChild(screen);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      window.removeEventListener('keydown', onKeyDown);
      screen.removeEventListener('pointerdown', dismiss);
      sound.ensure();
      sound.click();
      screen.classList.add('fade-out');
      setTimeout(() => this.actions.onEnterMenu(), 180);
    };

    const modifierKeys = new Set([
      'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
      'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'
    ]);
    const onKeyDown = (e) => {
      if (e.code === 'KeyM' || modifierKeys.has(e.code)) return;
      dismiss();
    };

    window.addEventListener('keydown', onKeyDown);
    screen.addEventListener('pointerdown', dismiss);
  }

  // ---------- MAIN MENU (Matching Screenshot) ----------
  showMenu() {
    this.clear();
    const wrap = el('div', 'menu-screen');
    wrap.appendChild(this.renderTopBar());

    const panel = el('div', 'menu-panel');

    const onlineBtn = el('button', 'tb-btn tb-btn-hero', `
      <span class="btn-icon">👥</span>
      <span class="btn-text">
        <span class="btn-label">PLAY ONLINE!</span>
        <span class="btn-sub">JOIN A SHOW WITH REAL PLAYERS</span>
      </span>
    `);
    this.bindSound(onlineBtn);
    onlineBtn.addEventListener('click', () => {
      this.openInfoModal('PLAY ONLINE', 'Online matchmaking is coming in a future update! Click <b>PLAY SOLO</b> to jump straight into a 60-bean tournament against 59 lively AI bots.');
    });

    const grid = el('div', 'menu-grid');

    const makeBtn = (cls, icon, label, sub = '', extra = '') => {
      const b = el('button', `tb-btn ${cls}`, `
        <span class="btn-icon">${icon}</span>
        <span class="btn-text">
          <span class="btn-label">${label}</span>
          ${sub ? `<span class="btn-sub">${sub}</span>` : ''}
        </span>
        ${extra}
      `);
      this.bindSound(b);
      return b;
    };

    const soloBtn = makeBtn('tb-btn-solo', '▶', 'PLAY SOLO', 'YOU AGAINST 59 BOTS');
    soloBtn.addEventListener('click', () => this.actions.onPlaySolo(0));

    const friendsBtn = makeBtn('tb-btn-cyan', '💙', 'WITH FRIENDS', 'INVITE BY LINK');
    friendsBtn.addEventListener('click', () => {
      this.openInfoModal('WITH FRIENDS', 'Private party lobbies are planned for multiplayer! For now, challenge 59 bots in <b>PLAY SOLO</b> or practice any course via <b>LEVEL SELECT</b>.');
    });

    const levelBtn = makeBtn('tb-btn-cyan', '⚑', 'LEVEL SELECT');
    levelBtn.addEventListener('click', () => this.openLevelSelect());

    const customBtn = makeBtn('tb-btn-purple', '🎭', 'CUSTOMISE');
    customBtn.addEventListener('click', () => this.openCustomise());

    const seasonBtn = makeBtn('tb-btn-green', '★', 'SEASON', '', '<span class="badge-new">NEW!</span>');
    seasonBtn.addEventListener('click', () => {
      this.openInfoModal('SEASON 1 · Bean Dash', `You are Level <b>${this.profile.level}</b> (${this.profile.xp}/100 XP). Play Solo shows to earn XP, Coins, and Golden Crowns!`);
    });

    const profileBtn = makeBtn('tb-btn-orange', '🪪', 'PROFILE');
    profileBtn.addEventListener('click', () => {
      this.openInfoModal('YOUR PROFILE', `Player: <b>${this.profile.name}</b><br>Level: <b>${this.profile.level}</b><br>Coins: <b>${this.profile.coins}</b><br>Crowns Won: <b>${this.profile.crowns}</b>`);
    });

    const settingsBtn = makeBtn('tb-btn-cream', '⚙', 'SETTINGS');
    settingsBtn.addEventListener('click', () => this.openSettings());

    const howToBtn = makeBtn('tb-btn-blue', '❓', 'HOW TO PLAY');
    howToBtn.addEventListener('click', () => this.openHowToPlay());

    const aboutBtn = makeBtn('tb-btn-cream', 'ℹ', 'ABOUT');
    aboutBtn.addEventListener('click', () => {
      this.openInfoModal('ABOUT Bean Dash', 'A 3D Three.js party obstacle course game built for snappy 60-bean, 11-level Solo Shows culminating in the Crown Climb Final!');
    });

    grid.append(soloBtn, friendsBtn, levelBtn, customBtn, seasonBtn, profileBtn, settingsBtn, howToBtn, aboutBtn);
    panel.append(onlineBtn, grid);
    wrap.appendChild(panel);

    const hint = el('div', 'menu-stage-hint', 'Click and drag horizontally to spin your Bean');
    wrap.appendChild(hint);

    this.root.appendChild(wrap);
  }

  closeModal() {
    if (this.modalNode) {
      this.modalNode.remove();
      this.modalNode = null;
    }
  }

  openModal(title, bodyBuilder) {
    this.closeModal();
    const bd = el('div', 'modal-backdrop');
    const card = el('div', 'modal-card');
    const head = el('div', 'modal-head', `<div class="modal-title">${title}</div>`);
    const closeBtn = el('button', 'icon-btn', '✕');
    this.bindSound(closeBtn);
    closeBtn.addEventListener('click', () => this.closeModal());
    head.appendChild(closeBtn);
    card.appendChild(head);

    bodyBuilder(card);
    bd.appendChild(card);
    bd.addEventListener('click', (e) => { if (e.target === bd) this.closeModal(); });
    this.root.appendChild(bd);
    this.modalNode = bd;
  }

  openInfoModal(title, html) {
    this.openModal(title, (card) => {
      const p = el('p', '', html);
      p.style.fontSize = '0.95em';
      p.style.lineHeight = '1.5';
      card.appendChild(p);
    });
  }

  openHowToPlay() {
    this.openModal('HOW TO PLAY', (card) => {
      card.insertAdjacentHTML('beforeend', `
        <div style="display:flex;flex-direction:column;gap:0.65em;font-size:0.92em;line-height:1.45;">
          <div><b>WASD / Arrow Keys</b> — Run & steer your bean</div>
          <div><b>SPACE</b> — Jump (includes snappy coyote-time & jump buffering)</div>
          <div><b>SHIFT or F</b> — Mid-air Dive lunge for extra distance</div>
          <div><b>Mouse Drag or Q / E</b> — Rotate the camera</div>
          <div><b>ESC</b> — Pause menu · <b>Ctrl+ESC</b> — Freeze frame · <b>M</b> — Toggle audio</div>
          <hr style="border:none;border-top:2px dashed #d6ccf2;margin:0.3em 0;">
          <div><b>PLAY SOLO SHOW:</b> Compete against 59 AI bots across <b>11 distinct rounds</b> (races, Tile Trickery, survival rings, and the Crown Climb finale) to win the Golden Crown!</div>
        </div>
      `);
    });
  }

  openSettings() {
    this.openModal('SETTINGS', (card) => {
      const row = el('div', 'btn-row');
      const soundBtn = el('button', 'tb-btn tb-btn-purple', `
        <span class="btn-icon">${this.muted ? '🔇' : '🔊'}</span>
        <span class="btn-label">${this.muted ? 'UNMUTE AUDIO' : 'MUTE AUDIO'}</span>
      `);
      this.bindSound(soundBtn);
      soundBtn.addEventListener('click', () => {
        const m = sound.toggleMute();
        this.updateMuteIcon(m);
        soundBtn.innerHTML = `<span class="btn-icon">${m ? '🔇' : '🔊'}</span><span class="btn-label">${m ? 'UNMUTE AUDIO' : 'MUTE AUDIO'}</span>`;
      });
      row.appendChild(soundBtn);
      card.appendChild(row);
    });
  }

  openLevelSelect() {
    this.openModal('LEVEL SELECT (11 COURSES)', (card) => {
      const list = el('div', '', '');
      list.style.display = 'grid';
      list.style.gridTemplateColumns = 'repeat(auto-fit, minmax(14em, 1fr))';
      list.style.gap = '0.55em';
      const palette = ['tb-btn-cyan', 'tb-btn-purple', 'tb-btn-gold', 'tb-btn-green', 'tb-btn-orange', 'tb-btn-blue'];
      SHOW_ROUNDS.forEach((r, idx) => {
        const icon = r.type === 'final' ? '♛' : r.type === 'survival' ? '🌀' : '🏁';
        const cls = r.type === 'final' ? 'tb-btn-gold' : palette[idx % palette.length];
        const btn = el('button', `tb-btn ${cls}`, `
          <span class="btn-icon">${icon}</span>
          <span class="btn-text">
            <span class="btn-label">LEVEL ${idx + 1}: ${r.name}</span>
            <span class="btn-sub">LEVEL ${idx + 1} / ${SHOW_ROUNDS.length} · ${r.type.toUpperCase()}</span>
          </span>
        `);
        this.bindSound(btn);
        btn.addEventListener('click', () => {
          this.closeModal();
          this.actions.onPlaySolo(idx);
        });
        list.appendChild(btn);
      });
      card.appendChild(list);
    });
  }

  openCustomise() {
    this.openModal('CUSTOMISE YOUR BEAN', (card) => {
      // Colors
      card.appendChild(el('div', 'section-lbl', 'COLOUR PALETTE'));
      const swRow = el('div', 'swatch-row');
      BEAN_PALETTES.forEach((pal) => {
        const sw = el('button', 'swatch');
        sw.title = pal.name;
        sw.style.background = `linear-gradient(135deg, ${pal.primary} 50%, ${pal.secondary} 50%)`;
        if (this.profile.primary === pal.primary) sw.classList.add('active');
        this.bindSound(sw);
        sw.addEventListener('click', () => {
          swRow.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
          sw.classList.add('active');
          this.actions.onStyleChange({ primary: pal.primary, secondary: pal.secondary });
        });
        swRow.appendChild(sw);
      });
      card.appendChild(swRow);

      // Patterns
      card.appendChild(el('div', 'section-lbl', 'PATTERN'));
      const patRow = el('div', 'chip-row');
      BEAN_PATTERNS.forEach((pat) => {
        const ch = el('button', `chip ${this.profile.pattern === pat ? 'active' : ''}`, pat.toUpperCase());
        this.bindSound(ch);
        ch.addEventListener('click', () => {
          patRow.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
          ch.classList.add('active');
          this.actions.onStyleChange({ pattern: pat });
        });
        patRow.appendChild(ch);
      });
      card.appendChild(patRow);

      // Hats
      card.appendChild(el('div', 'section-lbl', 'HAT'));
      const hatRow = el('div', 'chip-row');
      BEAN_HATS.forEach((hat) => {
        const ch = el('button', `chip ${this.profile.hat === hat ? 'active' : ''}`, hat.toUpperCase());
        this.bindSound(ch);
        ch.addEventListener('click', () => {
          hatRow.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
          ch.classList.add('active');
          this.actions.onStyleChange({ hat });
        });
        hatRow.appendChild(ch);
      });
      card.appendChild(hatRow);
    });
  }

  // ---------- LOBBY MATCHMAKING ----------
  showLobby({ count, total, levelNum = 1, totalLevels = SHOW_ROUNDS.length, round = SHOW_ROUNDS[0] }) {
    this.clear();
    this.currentLevelLabel = `LEVEL ${levelNum} / ${totalLevels} · ${round.name}`;
    const screen = el('div', 'lobby-screen', `
      <div class="round-tag" style="font-size:1.1em;">${this.currentLevelLabel}</div>
      <div class="splash-sub">POPULATING SOLO SHOW...</div>
      <div class="lobby-count"><span id="lb-num">${count}</span> / ${total}</div>
      <div class="lobby-bar"><div class="lobby-bar-fill" id="lb-fill" style="width:${(count / total) * 100}%"></div></div>
      <div class="splash-beans"><i></i><i></i><i></i></div>
    `);
    this.root.appendChild(screen);
  }

  updateLobby(count, total) {
    const num = document.getElementById('lb-num');
    const fill = document.getElementById('lb-fill');
    if (num) num.textContent = count;
    if (fill) fill.style.width = `${(count / total) * 100}%`;
  }

  // ---------- ROUND REVEAL CARD ----------
  showRoundReveal({ round, remaining, levelNum = 1, totalLevels = SHOW_ROUNDS.length }) {
    this.clear();
    this.currentLevelLabel = `LEVEL ${levelNum} / ${totalLevels} · ${round.name}`;
    const ov = el('div', 'round-card-overlay', `
      <div class="round-card">
        <div class="round-tag">LEVEL ${levelNum} OF ${totalLevels} · ${round.type.toUpperCase()} · ${remaining} BEANS</div>
        <div class="round-name">${round.name}</div>
        <div class="round-desc">${round.desc}</div>
        <div class="round-goal">${round.goalText}</div>
      </div>
    `);
    this.root.appendChild(ov);
  }

  // ---------- IN-GAME HUD ----------
  showHUD({ round, levelNum = 1, totalLevels = SHOW_ROUNDS.length }) {
    this.clear();
    this.currentLevelLabel = `LEVEL ${levelNum} / ${totalLevels} · ${round.name}`;
    const hud = el('div', 'hud-layer');

    const tl = el('div', 'hud-top-left');
    const levelCard = el('div', 'hud-card', `
      <div>
        <div class="hud-label">LEVEL ${levelNum} / ${totalLevels}</div>
        <div class="hud-val" style="font-size:1.1em;">${round.name}</div>
      </div>
    `);
    const statCard = el('div', 'hud-card', `
      <div>
        <div class="hud-label" id="hud-mode-lbl">${round.type === 'survival' ? 'REMAINING' : round.type === 'final' ? 'FINALISTS' : 'QUALIFIED'}</div>
        <div class="hud-val" id="hud-stat-val">0 / ${round.qualifyCount}</div>
      </div>
    `);
    tl.append(levelCard, statCard);

    const tc = el('div', 'hud-top-center', `<div class="hud-timer" id="hud-timer">${round.timeLimit}s</div>`);

    const tr = el('div', 'hud-top-right');
    const rankCard = el('div', 'hud-card', `
      <div>
        <div class="hud-label">PLACE</div>
        <div class="hud-val" id="hud-rank">1st</div>
      </div>
    `);
    const pauseBtn = el('button', 'icon-btn', '⏸<span class="key-cap">ESC</span>');
    this.bindSound(pauseBtn);
    pauseBtn.addEventListener('click', () => this.actions.onPauseToggle());

    const muteBtn = el('button', 'icon-btn', `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`);
    muteBtn.addEventListener('click', () => {
      this.muted = sound.toggleMute();
      muteBtn.innerHTML = `${this.muted ? '🔇' : '🔊'}<span class="key-cap">M</span>`;
    });
    this.muteBtn = muteBtn;

    tr.append(rankCard, pauseBtn, muteBtn);

    const feed = el('div', 'hud-feed');

    const controls = el('div', 'hud-controls', `
      <span><kbd>WASD</kbd> Move</span>
      <span><kbd>SPACE</kbd> Jump</span>
      <span><kbd>SHIFT</kbd> Dive</span>
      <span><kbd>Drag</kbd> Camera</span>
    `);

    const specBar = el('div', 'spectate-bar');
    specBar.style.display = 'none';
    const specTxt = el('span', '', 'SPECTATING');
    const nextBtn = el('button', 'chip active', 'NEXT BEAN ▸');
    this.bindSound(nextBtn);
    nextBtn.addEventListener('click', () => this.actions.onCycleSpectate());
    const leaveBtn = el('button', 'chip', 'LEAVE SHOW');
    this.bindSound(leaveBtn);
    leaveBtn.addEventListener('click', () => this.actions.onBackToMenu());
    specBar.append(specTxt, nextBtn, leaveBtn);

    hud.append(tl, tc, tr, feed, controls, specBar);
    this.root.appendChild(hud);

    this.hudRefs = {
      statVal: statCard.querySelector('#hud-stat-val'),
      timer: tc.querySelector('#hud-timer'),
      rank: rankCard.querySelector('#hud-rank'),
      feed,
      controls,
      specBar,
      specTxt
    };
  }

  fadeControlHints() {
    if (this.hudRefs?.controls) {
      setTimeout(() => {
        if (this.hudRefs?.controls) this.hudRefs.controls.style.opacity = '0.28';
      }, 3500);
    }
  }

  updateHUD(data) {
    if (!this.hudRefs) return;
    if (data.type === 'survival') {
      this.hudRefs.statVal.textContent = `${data.alive} → ${data.target}`;
    } else if (data.type === 'final') {
      this.hudRefs.statVal.textContent = `${data.alive} LEFT`;
    } else {
      this.hudRefs.statVal.textContent = `${data.qualified} / ${data.target}`;
    }
    this.hudRefs.timer.textContent = `${data.timer}s`;
    this.hudRefs.rank.textContent = data.type === 'survival' ? `#${data.alive}` : ordinal(data.rank);

    if (data.spectating) {
      this.hudRefs.specBar.style.display = 'flex';
      this.hudRefs.specTxt.textContent = data.playerEliminated ? 'ELIMINATED · SPECTATING' : 'QUALIFIED! SPECTATING';
    } else {
      this.hudRefs.specBar.style.display = 'none';
    }
  }

  pushFeed(msg, isYou = false) {
    if (!this.hudRefs?.feed) return;
    const item = el('div', `feed-item ${isYou ? 'you' : ''}`, msg);
    this.hudRefs.feed.appendChild(item);
    while (this.hudRefs.feed.children.length > 5) {
      this.hudRefs.feed.removeChild(this.hudRefs.feed.firstChild);
    }
    setTimeout(() => item.remove(), 3500);
  }

  showPause(paused) {
    if (!paused) {
      if (this.pauseNode) { this.pauseNode.remove(); this.pauseNode = null; }
      return;
    }
    if (this.pauseNode) return;
    const bd = el('div', 'modal-backdrop');
    const card = el('div', 'modal-card');
    card.style.textAlign = 'center';
    card.innerHTML = `<div class="modal-title" style="margin-bottom:0.25em;">PAUSED</div><div class="section-lbl" style="margin-bottom:0.9em;opacity:0.8;">${this.currentLevelLabel || ''}</div>`;

    const resumeBtn = el('button', 'tb-btn tb-btn-green', `<span class="btn-icon">▶</span><span class="btn-label">RESUME</span>`);
    const restartBtn = el('button', 'tb-btn tb-btn-purple', `<span class="btn-icon">↻</span><span class="btn-label">RESTART SOLO SHOW</span>`);
    const menuBtn = el('button', 'tb-btn tb-btn-orange', `<span class="btn-icon">🏠</span><span class="btn-label">MAIN MENU</span>`);
    [resumeBtn, restartBtn, menuBtn].forEach((b) => {
      b.style.marginBottom = '0.55em';
      b.style.justifyContent = 'center';
      this.bindSound(b);
    });

    resumeBtn.addEventListener('click', () => this.actions.onPauseToggle());
    restartBtn.addEventListener('click', () => this.actions.onPlaySolo(0));
    menuBtn.addEventListener('click', () => this.actions.onBackToMenu());

    card.append(resumeBtn, restartBtn, menuBtn);
    bd.appendChild(card);
    this.root.appendChild(bd);
    this.pauseNode = bd;
  }

  // ---------- QUALIFICATION BOARD ----------
  showResults({ round, beans, playerAlive, nextRound, levelNum = 1, totalLevels = SHOW_ROUNDS.length }) {
    this.clear();
    const aliveCount = beans.filter((b) => !b.eliminated).length;
    const screen = el('div', 'results-screen', `
      <div class="round-tag">LEVEL ${levelNum} / ${totalLevels} · ${round.name}</div>
      <div class="results-title">${playerAlive ? 'YOU QUALIFIED!' : 'ELIMINATED!'}</div>
      <div class="results-sub">${aliveCount} BEANS REMAIN${playerAlive && nextRound ? ` · NEXT UP: LEVEL ${levelNum + 1} / ${totalLevels} (${nextRound.name})` : ''}</div>
    `);

    const board = el('div', 'bean-board');
    const pips = [];
    beans.forEach((b) => {
      const pip = el('div', `board-pip ${b.isPlayer ? 'is-you' : ''}`);
      pip.style.background = b.visual.primary;
      board.appendChild(pip);
      pips.push({ pip, eliminated: b.eliminated });
    });
    screen.appendChild(board);

    // Animate eliminated beans dropping off the board!
    setTimeout(() => {
      pips.forEach((p, idx) => {
        if (p.eliminated) {
          setTimeout(() => p.pip.classList.add('dropped'), (idx % 12) * 45);
        }
      });
    }, 350);

    if (!playerAlive) {
      const row = el('div', 'btn-row');
      const again = el('button', 'tb-btn tb-btn-solo', `<span class="btn-icon">▶</span><span class="btn-label">PLAY AGAIN</span>`);
      const menu = el('button', 'tb-btn tb-btn-cyan', `<span class="btn-icon">🏠</span><span class="btn-label">MAIN MENU</span>`);
      this.bindSound(again);
      this.bindSound(menu);
      again.addEventListener('click', () => this.actions.onPlaySolo(0));
      menu.addEventListener('click', () => this.actions.onBackToMenu());
      row.append(again, menu);
      screen.appendChild(row);
    }

    this.root.appendChild(screen);
  }

  // ---------- VICTORY PODIUM & REWARDS ----------
  showPodium({ playerWon, winnerName, coinsEarned, xpEarned, crownsEarned, round = SHOW_ROUNDS[SHOW_ROUNDS.length - 1], levelNum = SHOW_ROUNDS.length, totalLevels = SHOW_ROUNDS.length }) {
    this.clear();
    const wrap = el('div', 'menu-screen');
    wrap.appendChild(this.renderTopBar());

    const banner = el('div', '', `
      <div style="position:fixed;top:1.2em;left:50%;transform:translateX(-50%);text-align:center;">
        <div class="round-tag" style="margin-bottom:0.35em;">LEVEL ${levelNum} / ${totalLevels} · ${round.name}</div>
        <div class="results-title">${playerWon ? 'SHOW WINNER!' : `${winnerName} WINS!`}</div>
        <div class="results-sub" style="color:#fff;text-shadow:0 2px 0 #2b1b5a;">${playerWon ? 'YOU CLAIMED THE GOLDEN CROWN!' : 'SO CLOSE — GIVE IT ANOTHER RUN!'}</div>
      </div>
    `);

    const bottom = el('div', '', '');
    bottom.style.cssText = 'position:fixed;bottom:1.5em;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:0.7em;pointer-events:auto;';

    const rewards = el('div', 'reward-row', `
      <div class="reward-box"><div class="reward-num">+${coinsEarned}</div><div class="section-lbl">COINS</div></div>
      <div class="reward-box"><div class="reward-num">+${xpEarned}</div><div class="section-lbl">XP</div></div>
      ${crownsEarned ? `<div class="reward-box" style="background:#ffe77a;"><div class="reward-num">+${crownsEarned} ♛</div><div class="section-lbl">CROWN</div></div>` : ''}
    `);

    const row = el('div', 'btn-row');
    const again = el('button', 'tb-btn tb-btn-solo', `<span class="btn-icon">▶</span><span class="btn-label">PLAY SOLO AGAIN</span>`);
    const menu = el('button', 'tb-btn tb-btn-cyan', `<span class="btn-icon">🏠</span><span class="btn-label">MAIN MENU</span>`);
    this.bindSound(again);
    this.bindSound(menu);
    again.addEventListener('click', () => this.actions.onPlaySolo(0));
    menu.addEventListener('click', () => this.actions.onBackToMenu());
    row.append(again, menu);

    bottom.append(rewards, row);
    wrap.append(banner, bottom);
    this.root.appendChild(wrap);
  }
}
