import { TumbleGame } from './game.js';
import { GameUI } from './ui.js';

const STORAGE_KEY = 'tumblebeans_profile_v1';

function loadProfile() {
  const defaults = {
    name: 'You',
    level: 2,
    xp: 45,
    coins: 455,
    crowns: 0,
    primary: '#7a3ef5',
    secondary: '#ffcf26',
    pattern: 'stripes',
    hat: 'none'
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return saved ? { ...defaults, ...saved } : defaults;
  } catch {
    return defaults;
  }
}

function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const uiRoot = document.getElementById('ui');
  const splash = document.getElementById('boot-splash');

  const profile = loadProfile();
  let game = null;

  const ui = new GameUI(uiRoot, profile, {
    onEnterMenu: () => game.goToMenu(),
    onPlaySolo: (startRound = 0) => game.startSoloShow(startRound),
    onBackToMenu: () => game.goToMenu(),
    onPauseToggle: () => game.togglePause(),
    onCycleSpectate: () => game.cycleSpectate(),
    onStyleChange: (style) => {
      game.updatePlayerStyle(style);
      saveProfile(profile);
    }
  });

  game = new TumbleGame(canvas, profile, {
    onStateChange: (state, payload = {}) => {
      if (state === 'menu') ui.showMenu();
      else if (state === 'lobby') ui.showLobby(payload);
      else if (state === 'reveal') ui.showRoundReveal(payload);
      else if (state === 'countdown') ui.showHUD(payload);
      else if (state === 'playing') { /* HUD already mounted */ }
      else if (state === 'results') ui.showResults(payload);
      else if (state === 'podium') ui.showPodium(payload);
    },
    onLobbyProgress: (count, total) => ui.updateLobby(count, total),
    onHudUpdate: (data) => ui.updateHUD(data),
    onFeed: (msg, isYou) => ui.pushFeed(msg, isYou),
    onBanner: (text, variant) => ui.showBanner(text, variant),
    onPauseChange: (paused) => ui.showPause(paused),
    onMuteChanged: (muted) => ui.updateMuteIcon(muted),
    onPlayerMoved: () => ui.fadeControlHints(),
    onProfileUpdated: (p) => saveProfile(p)
  });

  // Hide boot splash and show vibrant Title Screen
  if (splash) {
    splash.classList.add('fade-out');
    setTimeout(() => splash.remove(), 260);
  }
  ui.showTitle();
}

boot();
