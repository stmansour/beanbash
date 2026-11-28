import * as THREE from 'three';

export const COLORS = {
  ink: 0x2b1b5a,
  pink: 0xff4fa3,
  hotPink: 0xff2b8c,
  magenta: 0xe62987,
  purple: 0x7a42f5,
  deepPurple: 0x5c2be2,
  cyan: 0x16cef5,
  aqua: 0x00b8e6,
  gold: 0xffcf26,
  yellow: 0xffe042,
  orange: 0xff832b,
  green: 0x35d46a,
  lime: 0x72e64b,
  coral: 0xff5b5b,
  white: 0xffffff,
  cream: 0xfde8dc,
  skyTop: 0x3f9eff,
  skyHorizon: 0xb7ebff
};

export const BEAN_PALETTES = [
  { name: 'Royal Stripes', primary: '#7a3ef5', secondary: '#ffcf26' },
  { name: 'Bubblegum', primary: '#ff4fa3', secondary: '#ffffff' },
  { name: 'Aqua Pop', primary: '#16cef5', secondary: '#ffcf26' },
  { name: 'Pirate Red', primary: '#e84142', secondary: '#ffffff' },
  { name: 'Mint Berry', primary: '#2fd67b', secondary: '#6c42f5' },
  { name: 'Tangerine', primary: '#ff8229', secondary: '#fff3a1' },
  { name: 'Cobalt Gold', primary: '#2d74ff', secondary: '#ffd43b' },
  { name: 'Cotton Candy', primary: '#ff79c6', secondary: '#5ee7ff' }
];

export const BEAN_PATTERNS = ['stripes', 'dots', 'gradient', 'solid', 'stars'];
export const BEAN_HATS = ['none', 'crown', 'pirate', 'wizard', 'cowboy', 'earmuffs', 'chef', 'viking', 'party', 'propeller', 'sprout'];

const textureCache = new Map();

export function makeBeanTexture(primary, secondary, pattern = 'stripes') {
  const key = `${primary}|${secondary}|${pattern}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  if (pattern === 'stripes') {
    ctx.fillStyle = secondary;
    const count = 7;
    const h = 512 / (count * 2);
    for (let i = 0; i < count; i++) {
      ctx.fillRect(0, i * h * 2 + h * 0.55, 512, h * 0.92);
    }
  } else if (pattern === 'dots') {
    ctx.fillStyle = secondary;
    for (let y = 32; y < 512; y += 64) {
      const offset = ((y / 64) % 2) * 32;
      for (let x = offset; x < 512 + 32; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, primary);
    g.addColorStop(0.55, primary);
    g.addColorStop(1, secondary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  } else if (pattern === 'stars') {
    ctx.fillStyle = secondary;
    for (let y = 44; y < 480; y += 84) {
      const off = ((Math.floor(y / 84)) % 2) * 44;
      for (let x = 28 + off; x < 512; x += 88) {
        drawStar(ctx, x, y, 5, 19, 9);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    ctx.lineTo(cx + Math.cos(rot) * r, cy + Math.sin(rot) * r);
    rot += step;
  }
  ctx.closePath();
}

export function makeStripeTexture(c1, c2, stripes = 12, vertical = false) {
  const key = `stripe|${c1}|${c2}|${stripes}|${vertical}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const step = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    if (vertical) ctx.fillRect(i * step, 0, step + 1, 512);
    else ctx.fillRect(0, i * step, 512, step + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function makeCheckerTexture(c1 = '#ffffff', c2 = '#2b1b5a', cells = 8) {
  const key = `check|${c1}|${c2}|${cells}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const s = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function makeChevronTexture(bg = '#16cef5', arrow = '#ffe042') {
  const key = `chev|${bg}|${arrow}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = arrow;
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 55; y <= 215; y += 128) {
    ctx.beginPath();
    ctx.moveTo(42, y + 36);
    ctx.lineTo(128, y - 24);
    ctx.lineTo(214, y + 36);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function makeRadialFloorTexture(c1 = '#ff63b1', c2 = '#f0439b', rays = 16, rings = []) {
  const key = `radial|${c1}|${c2}|${rays}|${JSON.stringify(rings)}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256, cy = 256, r = 370;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = ((i + 1) / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fill();
  }
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.rFrac * 256, 0, Math.PI * 2);
    ctx.lineWidth = ring.width;
    ctx.strokeStyle = ring.color;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function makeFloorSignTexture(text, bg = '#081fa8', fg = '#4ce3ff') {
  const key = `sign|${text}|${bg}|${fg}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.font = '900 54px "Lilita One", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#07145c';
  ctx.strokeText(text, 256, 66);
  ctx.fillStyle = fg;
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

export function makeNeonSlimeTexture() {
  const key = 'neon-slime-v1';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5a1e9e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 42; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const r = 34 + (i % 5) * 24;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 92, 224, 0.72)' : 'rgba(130, 88, 255, 0.58)');
    g.addColorStop(1, 'rgba(90, 30, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  textureCache.set(key, tex);
  return tex;
}

export function glossyMat(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.28,
    metalness: opts.metalness ?? 0.02,
    clearcoat: opts.clearcoat ?? 0.55,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.2,
    map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1
  });
}
