import * as THREE from 'three';
import {
  COLORS,
  glossyMat,
  makeStripeTexture,
  makeCheckerTexture,
  makeChevronTexture,
  makeRadialFloorTexture,
  makeFloorSignTexture,
  makeNeonSlimeTexture
} from './palette.js';
import { BeanVisual } from './bean.js';

export const SHOW_ROUNDS = [
  {
    id: 'dizzy-dash',
    name: 'DIZZY DASH',
    tag: 'ROUND 1 · RACE',
    type: 'race',
    desc: 'Dodge sweepers, ride turntables, and cross the finish arch!',
    goalText: 'QUALIFY: TOP 52',
    qualifyCount: 52,
    timeLimit: 75
  },
  {
    id: 'bumper-bounce',
    name: 'BUMPER BOUNCE',
    tag: 'ROUND 2 · RACE',
    type: 'race',
    desc: 'Weave through pinball bumpers and leap the bounce pads!',
    goalText: 'QUALIFY: TOP 45',
    qualifyCount: 45,
    timeLimit: 70
  },
  {
    id: 'sweeper-ring',
    name: 'SWEEPER RING',
    tag: 'ROUND 3 · SURVIVAL',
    type: 'survival',
    desc: 'Jump the low green bar, walk under the high pink beam, and stay on the ring!',
    goalText: 'SURVIVE: 38 REMAIN',
    qualifyCount: 38,
    timeLimit: 40
  },
  {
    id: 'sky-steppers',
    name: 'SKY STEPPERS',
    tag: 'ROUND 4 · RACE',
    type: 'race',
    desc: 'Hop across sliding sky islands and launch over the canyon!',
    goalText: 'QUALIFY: TOP 32',
    qualifyCount: 32,
    timeLimit: 75
  },
  {
    id: 'tile-trickery',
    name: 'TILE TRICKERY',
    tag: 'ROUND 5 · PUZZLE RACE',
    type: 'race',
    desc: 'Find the hidden safe path across the floating tiles — watch for shivering traps!',
    goalText: 'QUALIFY: TOP 26',
    qualifyCount: 26,
    timeLimit: 75
  },
  {
    id: 'turbo-runway',
    name: 'TURBO RUNWAY',
    tag: 'ROUND 6 · RACE',
    type: 'race',
    desc: 'Ride the high-speed boost lanes and dodge reverse conveyor traps!',
    goalText: 'QUALIFY: TOP 21',
    qualifyCount: 21,
    timeLimit: 70
  },
  {
    id: 'hammer-alley',
    name: 'HAMMER ALLEY',
    tag: 'ROUND 7 · RACE',
    type: 'race',
    desc: 'Time your sprints past synchronized giant swinging hammers!',
    goalText: 'QUALIFY: TOP 16',
    qualifyCount: 16,
    timeLimit: 75
  },
  {
    id: 'slime-climb',
    name: 'SLIME CLIMB',
    tag: 'ROUND 8 · RACE',
    type: 'race',
    desc: 'Scale the steep obstacle mountain to reach the summit arch!',
    goalText: 'QUALIFY: TOP 12',
    qualifyCount: 12,
    timeLimit: 80
  },
  {
    id: 'turbo-ring',
    name: 'TURBO RING',
    tag: 'ROUND 9 · SURVIVAL',
    type: 'survival',
    desc: 'Double low jump bars + a high pink beam on a tighter ring!',
    goalText: 'SURVIVE: 8 REMAIN',
    qualifyCount: 8,
    timeLimit: 40
  },
  {
    id: 'pinball-gauntlet',
    name: 'PINBALL GAUNTLET',
    tag: 'ROUND 10 · SEMI-FINAL',
    type: 'race',
    desc: 'Turntables, moving bridges, sweepers, and hammers — all in one!',
    goalText: 'QUALIFY: TOP 4',
    qualifyCount: 4,
    timeLimit: 75
  },
  {
    id: 'crown-climb',
    name: 'CROWN CLIMB',
    tag: 'ROUND 11 · FINAL',
    type: 'final',
    desc: 'Final 4 showdown! Race to the summit and grab the Golden Crown!',
    goalText: 'WINNER TAKES THE CROWN!',
    qualifyCount: 1,
    timeLimit: 75
  }
];

// ---------- Sunny Sky Dome, Puffy 3D Clouds & Floating Balloons ----------
export function buildSkyAndBackdrop(scene) {
  const skyGroup = new THREE.Group();

  // Smooth gradient sky dome shader
  const skyGeo = new THREE.SphereGeometry(260, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3a9bff) },
      midColor: { value: new THREE.Color(0x88d4ff) },
      botColor: { value: new THREE.Color(0xdcf5ff) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(botColor, midColor, smoothstep(-0.15, 0.18, h));
        col = mix(col, topColor, smoothstep(0.15, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  skyGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // Big puffy toybox 3D clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0
  });
  const puffGeo = new THREE.SphereGeometry(1, 16, 12);
  const clouds = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group();
    const angle = (i / 20) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 85 + (i % 4) * 28;
    const y = 14 + (i % 5) * 10;
    const count = 4 + (i % 3);
    for (let j = 0; j < count; j++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const s = 4.5 + ((i + j * 3) % 4) * 1.9;
      m.scale.set(s * 1.2, s * 0.85, s);
      m.position.set((j - count / 2) * 4.2, Math.sin(j * 1.4) * 1.6, (j % 2) * 2.2);
      cg.add(m);
    }
    cg.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist - 40);
    skyGroup.add(cg);
    clouds.push({ mesh: cg, speed: 0.012 + (i % 3) * 0.005, baseAngle: angle, dist, y });
  }

  scene.add(skyGroup);
  return { skyGroup, clouds, skyMat };
}

function makeBalloon(color, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.95 * scale, 20, 16),
    glossyMat(color, { roughness: 0.16, clearcoat: 0.9 })
  );
  body.scale.set(1, 1.16, 1);
  body.castShadow = true;
  const knot = new THREE.Mesh(
    new THREE.ConeGeometry(0.14 * scale, 0.22 * scale, 8),
    glossyMat(color, { roughness: 0.3 })
  );
  knot.position.y = -1.14 * scale;
  const str = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 3.2 * scale, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  str.position.y = -2.7 * scale;
  g.add(body, knot, str);
  return g;
}

function makeStarMesh(outerR, innerR, height, mat) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

function makeBuntingLine(p1, p2, flagCount = 7) {
  const g = new THREE.Group();
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const mid = v1.clone().add(v2).multiplyScalar(0.5);
  mid.y -= 0.55;

  const curve = new THREE.CatmullRomCurve3([v1, mid, v2]);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.024, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  g.add(cord);

  const flagPalette = [0xff4fa3, 0xffcf26, 0x16cef5, 0x7a42f5, 0x35d46a, 0xff832b];
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.26, 0);
  flagShape.lineTo(0.26, 0);
  flagShape.lineTo(0, -0.54);
  flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);

  const spanAngle = Math.atan2(v2.z - v1.z, v2.x - v1.x);
  for (let i = 0; i < flagCount; i++) {
    const u = (i + 1) / (flagCount + 1);
    const pt = curve.getPoint(u);
    const mat = new THREE.MeshStandardMaterial({
      color: flagPalette[i % flagPalette.length],
      roughness: 0.45,
      side: THREE.DoubleSide
    });
    const flag = new THREE.Mesh(flagGeo, mat);
    flag.position.copy(pt);
    flag.rotation.y = -spanAngle;
    g.add(flag);
  }
  return g;
}

function makeHotAirBalloon() {
  const g = new THREE.Group();
  const envTex = makeStripeTexture('#fff8eb', '#e8d8c0', 12, true);
  const env = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 14),
    new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.65 })
  );
  env.scale.set(1, 1.22, 1);
  g.add(env);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.24, 0.35, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4e3c8, roughness: 0.7 })
  );
  neck.position.y = -1.1;
  g.add(neck);

  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.3, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 })
  );
  basket.position.y = -1.68;
  g.add(basket);

  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xc2b29b });
  const ropeGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.55, 5);
  for (const [rx, rz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.position.set(rx, -1.4, rz);
    g.add(rope);
  }
  return g;
}

// ---------- Menu Island Stage (Matches Original Title & Menu Arena) ----------
export function buildMenuStage(scene, playerVisual) {
  const group = new THREE.Group();
  const animItems = [];

  // Pink radial sunburst floor with pale inner & outer rings + sunny yellow rim
  const floorTex = makeRadialFloorTexture('#ff78bf', '#f24fa0', 24, [
    { rFrac: 0.42, width: 10, color: '#ffe8f5' },
    { rFrac: 0.93, width: 8, color: '#ffe8f5' }
  ]);
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 1.2, 56),
    glossyMat(0xffffff, { map: floorTex, roughness: 0.35, clearcoat: 0.3 })
  );
  floor.position.set(0, -0.6, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const yellowRim = new THREE.Mesh(
    new THREE.TorusGeometry(14.55, 0.72, 16, 64),
    glossyMat(COLORS.gold, { roughness: 0.25, clearcoat: 0.6 })
  );
  yellowRim.rotation.x = Math.PI / 2;
  yellowRim.position.set(0, 0.05, 0);
  group.add(yellowRim);

  // Centered 3-tier hero podium (yellow -> cream -> purple -> golden star)
  const goldStep = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 4.35, 0.42, 44),
    glossyMat(COLORS.gold, { roughness: 0.26, clearcoat: 0.55 })
  );
  goldStep.position.set(0, 0.21, 0);
  goldStep.castShadow = true;
  goldStep.receiveShadow = true;
  group.add(goldStep);

  const whiteStep = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.44, 44),
    glossyMat(0xf6f3ec, { roughness: 0.35, clearcoat: 0.3 })
  );
  whiteStep.position.set(0, 0.62, 0);
  whiteStep.castShadow = true;
  whiteStep.receiveShadow = true;
  group.add(whiteStep);

  const podium = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.4, 0.54, 44),
    glossyMat(0x6f32f5, { roughness: 0.25, clearcoat: 0.6 })
  );
  podium.position.set(0, 1.06, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const goldMat = glossyMat(COLORS.gold, { roughness: 0.24, clearcoat: 0.7 });
  const star = makeStarMesh(1.15, 0.5, 0.08, goldMat);
  star.position.set(0, 1.33, 0);
  star.receiveShadow = true;
  group.add(star);

  // Giant cyan-and-white striped inflatable arch + orange pedestals + star topper
  const archTex = makeStripeTexture('#17c8eb', '#f7f4ec', 26, true);
  archTex.repeat.set(1, 1);
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(6.4, 1.05, 22, 64, Math.PI),
    glossyMat(0xffffff, { map: archTex, roughness: 0.26, clearcoat: 0.62 })
  );
  arch.position.set(0, 0.25, -4.2);
  arch.castShadow = true;
  group.add(arch);

  const archBaseMat = glossyMat(0xff7b1c, { roughness: 0.26, clearcoat: 0.55 });
  for (const bx of [-6.4, 6.4]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, 0.72, 24), archBaseMat);
    base.position.set(bx, 0.36, -4.2);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);
  }

  const topStar = makeStarMesh(0.92, 0.42, 0.34, goldMat);
  topStar.rotation.x = Math.PI / 2;
  topStar.position.set(0, 8.0, -4.03);
  topStar.castShadow = true;
  group.add(topStar);

  // Giant glossy decorative rings (green left, orange right)
  const greenRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.62, 18, 40),
    glossyMat(0x1cb82e, { roughness: 0.24, clearcoat: 0.62 })
  );
  greenRing.position.set(-8.5, 2.45, -3.5);
  greenRing.rotation.y = 0.35;
  greenRing.castShadow = true;
  group.add(greenRing);

  const orangeRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.62, 18, 40),
    glossyMat(0xf27418, { roughness: 0.24, clearcoat: 0.62 })
  );
  orangeRing.position.set(8.6, 2.4, -2.8);
  orangeRing.rotation.y = -0.38;
  orangeRing.castShadow = true;
  group.add(orangeRing);

  // 4 purple-and-white striped pennant poles + ball toppers + bunting garlands
  const poleTex = makeStripeTexture('#6b32f0', '#f7f4ec', 14, false);
  const poleMat = glossyMat(0xffffff, { map: poleTex, roughness: 0.28, clearcoat: 0.5 });
  const poles = [
    { x: -10.2, z: 0.8, h: 5.2, top: 0xffcf26 },
    { x: -6.0, z: -1.6, h: 5.4, top: 0x7034f5 },
    { x: 6.3, z: -1.5, h: 5.4, top: 0xff7b1c },
    { x: 10.2, z: 0.9, h: 5.2, top: 0xffcf26 }
  ];
  for (const p of poles) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, p.h, 16), poleMat);
    shaft.position.set(p.x, p.h / 2, p.z);
    shaft.castShadow = true;
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 18, 14),
      glossyMat(p.top, { roughness: 0.22, clearcoat: 0.65 })
    );
    ball.position.set(p.x, p.h + 0.35, p.z);
    ball.castShadow = true;
    group.add(shaft, ball);
  }
  group.add(makeBuntingLine([-10.2, 4.65, 0.8], [-6.0, 4.85, -1.6], 7));
  group.add(makeBuntingLine([6.3, 4.85, -1.5], [10.2, 4.65, 0.9], 7));

  // Festive glossy balloon clusters (left rim, right rim, and behind the arch)
  const balloonSpecs = [
    // Left rim cluster
    { x: -14.8, y: 3.2, z: 2.6, col: 0xe61c72, s: 0.92 },
    { x: -13.3, y: 5.4, z: 0.8, col: 0x16cef5, s: 0.98 },
    { x: -11.4, y: 7.4, z: -1.2, col: 0x169c2a, s: 1.02 },
    // Right rim cluster
    { x: 12.6, y: 3.2, z: 2.6, col: 0x6b2cf5, s: 0.96 },
    { x: 14.4, y: 5.3, z: 0.7, col: 0xe86417, s: 0.98 },
    { x: 12.8, y: 7.5, z: -1.2, col: 0xffcf26, s: 1.04 },
    // Rear cluster behind arch
    { x: -4.2, y: 6.2, z: -8.4, col: 0x6b2cf5, s: 0.85 },
    { x: -1.5, y: 4.5, z: -9.6, col: 0xffb81c, s: 0.8 },
    { x: 1.6, y: 6.6, z: -10.4, col: 0xe86417, s: 0.84 },
    { x: 4.2, y: 4.8, z: -8.6, col: 0xe61c72, s: 0.85 },
    { x: 6.2, y: 7.4, z: -7.6, col: 0x16cef5, s: 0.9 },
    { x: 7.8, y: 5.2, z: -9.4, col: 0x169c2a, s: 0.82 }
  ];
  balloonSpecs.forEach((b, i) => {
    const bm = makeBalloon(b.col, b.s);
    bm.position.set(b.x, b.y, b.z);
    group.add(bm);
    animItems.push({ mesh: bm, baseY: b.y, phase: i * 1.1, amp: 0.24, speed: 1.4 });
  });

  // Distant whimsical sky props (hot-air balloon + soft pastel floaters)
  const hab = makeHotAirBalloon();
  hab.position.set(-15.5, 9.6, -20);
  group.add(hab);
  animItems.push({ mesh: hab, baseY: 9.6, phase: 0.4, amp: 0.35, speed: 0.7 });

  const pastelSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x7ed6f7, roughness: 0.55 })
  );
  pastelSphere.position.set(3.6, 3.4, -14.5);
  group.add(pastelSphere);

  const pastelCap = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 1.1, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xf2a7a7, roughness: 0.6 })
  );
  pastelCap.position.set(-5.6, 7.8, -15.5);
  pastelCap.rotation.z = -0.8;
  group.add(pastelCap);

  // Hero player bean centered on the 3-tier star podium
  playerVisual.root.position.set(0, 1.4, 0);
  playerVisual.root.rotation.set(0, 0, 0);
  playerVisual.root.scale.set(1.12, 1.12, 1.12);
  if (playerVisual.playerMarker) playerVisual.playerMarker.visible = false;
  group.add(playerVisual.root);

  // 6 lively background friend beans distributed across the arena
  const bgSpecs = [
    { primary: '#7a3ef5', secondary: '#ffffff', pattern: 'solid', hat: 'none', x: -8.4, z: 4.2, rotY: 0.35, s: 1.05 },
    { primary: '#f0328c', secondary: '#ffffff', pattern: 'solid', hat: 'none', x: -6.8, z: 1.1, rotY: 0.25, s: 1.05 },
    { primary: '#ffcf26', secondary: '#ffffff', pattern: 'stripes', hat: 'none', x: -3.2, z: -1.6, rotY: 0.18, s: 1.05 },
    { primary: '#66d62b', secondary: '#ffffff', pattern: 'solid', hat: 'none', x: 4.5, z: -1.1, rotY: -0.25, s: 1.05 },
    { primary: '#ff9c24', secondary: '#16cef5', pattern: 'stars', hat: 'none', x: 7.8, z: 1.4, rotY: -0.35, s: 1.05 },
    { primary: '#1b9fd9', secondary: '#2255c9', pattern: 'stripes', hat: 'cowboy', x: 8.6, z: 4.0, rotY: -0.45, s: 1.08 }
  ];
  const bgBeans = bgSpecs.map((spec, i) => {
    const bean = new BeanVisual({
      primary: spec.primary,
      secondary: spec.secondary,
      pattern: spec.pattern,
      hat: spec.hat
    });
    bean.animPhase = i * 1.15;
    bean.root.position.set(spec.x, 0, spec.z);
    bean.root.rotation.y = spec.rotY;
    bean.root.scale.set(spec.s, spec.s, spec.s);
    group.add(bean.root);
    return bean;
  });

  scene.add(group);
  return { group, animItems, bgBeans };
}

// ---------- Victory Podium Stage ----------
export function buildPodiumStage(scene, winnerVisual) {
  const group = new THREE.Group();
  const floorTex = makeRadialFloorTexture('#7c4dff', '#5e2fe0', 16);
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14, 1, 48),
    glossyMat(0xffffff, { map: floorTex, roughness: 0.35 })
  );
  floor.position.y = -0.5;
  floor.receiveShadow = true;
  group.add(floor);

  const podium = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.1, 1.4, 40),
    glossyMat(COLORS.gold, { roughness: 0.22, metalness: 0.35, clearcoat: 0.7 })
  );
  podium.position.y = 0.7;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const archTex = makeStripeTexture('#ff4fa3', '#ffffff', 20, true);
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(7.2, 1.0, 18, 56, Math.PI),
    glossyMat(0xffffff, { map: archTex, roughness: 0.25, clearcoat: 0.6 })
  );
  arch.position.set(0, 0, -3.5);
  group.add(arch);

  winnerVisual.root.position.set(0, 1.4, 0);
  winnerVisual.root.rotation.set(0, 0, 0);
  winnerVisual.root.scale.set(1.4, 1.4, 1.4);
  if (winnerVisual.rig) {
    winnerVisual.rig.position.set(0, 0, 0);
    winnerVisual.rig.rotation.set(0, 0, 0);
  }
  winnerVisual.root.visible = true;
  if (winnerVisual.playerMarker) winnerVisual.playerMarker.visible = false;
  group.add(winnerVisual.root);

  scene.add(group);
  return { group, animItems: [], bgBeans: [] };
}

// ---------- Helper Builders for Obstacle Courses ----------
function addDeck(group, physics, { x, y, z, w, h = 1.2, d, color = COLORS.pink, trim = COLORS.yellow, mat = null, slopeZ = 0, conveyor = null, move = null }) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (slopeZ) {
    // Tilt vertices linearly along Z for uphill ramps
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vz = pos.getZ(i);
      const t = (vz + d / 2) / d; // 0 at -d/2 (front/far), 1 at +d/2 (back/near)
      pos.setY(i, pos.getY(i) + (1 - t) * slopeZ);
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, mat || glossyMat(color, { roughness: 0.34, clearcoat: 0.35 }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (trim && !slopeZ && !move) {
    const railMat = glossyMat(trim, { roughness: 0.26, clearcoat: 0.5 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, d), railMat);
    railL.position.set(x - w / 2 - 0.12, y + h / 2 + 0.15, z);
    const railR = railL.clone();
    railR.position.x = x + w / 2 + 0.12;
    group.add(railL, railR);
  }

  physics.colliders.push({
    type: 'box',
    x, y, z,
    baseX: x, baseY: y, baseZ: z,
    hx: w / 2, hy: h / 2, hz: d / 2,
    slopeZ,
    conveyor,
    move,
    mesh
  });
  return mesh;
}

function addTurntable(group, physics, { x, y, z, r, spin = 1.1, c1 = '#16cef5', c2 = '#ffe042' }) {
  const tex = makeRadialFloorTexture(c1, c2, 12);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 1.0, 36),
    glossyMat(0xffffff, { map: tex, roughness: 0.3, clearcoat: 0.45 })
  );
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  group.add(mesh);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.3, 0.6, 20),
    glossyMat(COLORS.pink, { roughness: 0.22, clearcoat: 0.7 })
  );
  hub.position.y = 0.7;
  mesh.add(hub);

  physics.colliders.push({
    type: 'cylinder',
    x, y, z,
    r, hy: 0.5,
    spin,
    angle: 0,
    mesh
  });
}

function addAngledBridge(group, physics, { x1, z1, x2, z2, y = 0, w = 4.2, h = 0.9, color = COLORS.orange, trim = COLORS.white }) {
  // Mitered-end parallelogram: near & far edges stay strictly parallel to Z so corners NEVER poke into platforms or discs!
  const hw = w / 2;
  const shape = new THREE.Shape();
  // Note: ExtrudeGeometry rotated by -PI/2 around X maps shape (x, y) -> world (x, z = -y)
  shape.moveTo(x1 - hw, -z1);
  shape.lineTo(x1 + hw, -z1);
  shape.lineTo(x2 + hw, -z2);
  shape.lineTo(x2 - hw, -z2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(geo, glossyMat(color, { roughness: 0.28, clearcoat: 0.5 }));
  body.position.y = y - h / 2 + 0.05;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (trim) {
    const railMat = glossyMat(trim, { roughness: 0.22, clearcoat: 0.65 });
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    for (const side of [-1, 1]) {
      const rx = (x1 + x2) / 2 + side * (hw - 0.14);
      const rz = (z1 + z2) / 2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, len), railMat);
      rail.position.set(rx, y + h / 2 + 0.14, rz);
      rail.rotation.y = rotY;
      group.add(rail);
    }
  }

  physics.colliders.push({
    type: 'parallelogram',
    x1, z1, x2, z2,
    y: y + 0.05,
    hw,
    hy: h / 2,
    mesh: body
  });
}

function addTwinTurntableSection(group, physics, { y = 0, zMid, zDeckIn, zDeckOut, offsetX = 7.4, r = 5.4, spin = 1.25, c1 = '#16cef5', c2 = '#ffe042', c1R = null, c2R = null, bridgeColor = COLORS.orange, bridgeTrim = COLORS.white }) {
  // Two cleanly separated counter-rotating discs (4.0-unit open gap in center — zero overlap!)
  addTurntable(group, physics, { x: -offsetX, y, z: zMid, r, spin, c1, c2 });
  addTurntable(group, physics, { x: offsetX, y, z: zMid, r, spin: -spin, c1: c1R || c1, c2: c2R || c2 });

  // Clean air-gap (~0.45 units) separating the mitered-end floating bridges from BOTH decks and discs!
  const gap = 0.45;
  const entryX = 4.5;
  const inNearZ = zDeckIn - gap;
  const inFarZ = zMid + r + gap;
  const outNearZ = zMid - r - gap;
  const outFarZ = zDeckOut + gap;

  // Left side floating pathways
  addAngledBridge(group, physics, { x1: -entryX, z1: inNearZ, x2: -offsetX, z2: inFarZ, y, color: bridgeColor, trim: bridgeTrim });
  addAngledBridge(group, physics, { x1: -offsetX, z1: outNearZ, x2: -entryX, z2: outFarZ, y, color: bridgeColor, trim: bridgeTrim });
  // Right side floating pathways (exact mirror)
  addAngledBridge(group, physics, { x1: entryX, z1: inNearZ, x2: offsetX, z2: inFarZ, y, color: bridgeColor, trim: bridgeTrim });
  addAngledBridge(group, physics, { x1: offsetX, z1: outNearZ, x2: entryX, z2: outFarZ, y, color: bridgeColor, trim: bridgeTrim });
}

function addBumper(group, physics, { x, y, z, r = 1.15, h = 1.8, color = COLORS.hotPink, force = 16 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 1.05, h, 24),
    glossyMat(color, { roughness: 0.2, clearcoat: 0.8 })
  );
  body.position.y = h / 2;
  body.castShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.02, 0.2, 12, 28),
    glossyMat(COLORS.yellow, { roughness: 0.22, clearcoat: 0.75 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = h * 0.55;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.95, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glossyMat(COLORS.white, { roughness: 0.25, clearcoat: 0.7 })
  );
  cap.position.y = h;
  g.add(body, ring, cap);
  group.add(g);

  physics.bumpers.push({ x, y, z, r, h, force });
}

function addSweeper(group, physics, { x, y, z, halfLen = 5.4, speed = 2.0 }) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.85, 1.8, 18),
    glossyMat(COLORS.purple, { roughness: 0.24, clearcoat: 0.7 })
  );
  post.position.y = 0.7;
  post.castShadow = true;
  pivot.add(post);

  const barTex = makeStripeTexture('#ffcf26', '#ff4fa3', 10, false);
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, halfLen * 2, 16),
    glossyMat(0xffffff, { map: barTex, roughness: 0.25, clearcoat: 0.65 })
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 0.75;
  bar.castShadow = true;
  pivot.add(bar);

  group.add(pivot);
  physics.sweepers.push({ x, y: y + 0.75, z, halfLen, radius: 0.42, speed, angle: Math.random() * 6, mesh: pivot });
}

function addPendulum(group, physics, { x, y, z, armLen = 6.2, speed = 2.1, phase = 0 }) {
  const pivotY = y + armLen + 1.4;
  const frameMat = glossyMat(COLORS.purple, { roughness: 0.3, clearcoat: 0.5 });

  // Overhead gantry bar
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(15, 0.8, 0.8), frameMat);
  topBar.position.set(x, pivotY + 0.3, z);
  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, armLen + 3, 12), frameMat);
  colL.position.set(x - 7.4, y + (armLen + 2) / 2, z);
  const colR = colL.clone();
  colR.position.x = x + 7.4;
  group.add(topBar, colL, colR);

  const pivot = new THREE.Group();
  pivot.position.set(x, pivotY, z);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, armLen, 10),
    glossyMat(0xffffff, { roughness: 0.3 })
  );
  rod.position.y = -armLen / 2;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 22, 16),
    glossyMat(COLORS.hotPink, { roughness: 0.18, clearcoat: 0.85 })
  );
  head.position.y = -armLen;
  head.castShadow = true;
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.16, 10, 24),
    glossyMat(COLORS.yellow, { roughness: 0.2 })
  );
  band.position.y = -armLen;
  pivot.add(rod, head, band);
  group.add(pivot);

  physics.pendulums.push({ x, pivotY, z, armLen, headR: 1.45, speed, phase, maxAngle: 0.82, swing: 0, mesh: pivot });
}

function addBouncePad(group, physics, { x, y, z, r = 2.0, forceY = 20, forceZ = -8 }) {
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 1.08, 0.45, 24),
    glossyMat(COLORS.green, { roughness: 0.22, clearcoat: 0.75, emissive: 0x168039, emissiveIntensity: 0.25 })
  );
  pad.position.set(x, y + 0.22, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.75, 0.14, 10, 24),
    glossyMat(COLORS.yellow, { roughness: 0.2 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.24;
  pad.add(ring);
  group.add(pad);

  physics.bouncePads.push({ x, y: y + 0.4, z, r, forceY, forceZ });
}

function addFinishArch(group, physics, { x, y, z, w = 16 }) {
  const checkTex = makeCheckerTexture('#ffffff', '#2b1b5a', 10);
  checkTex.repeat.set(3, 1);
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(w, 1.2, 8),
    glossyMat(0xffffff, { map: checkTex, roughness: 0.3, clearcoat: 0.4 })
  );
  pad.position.set(x, y, z);
  pad.receiveShadow = true;
  group.add(pad);
  physics.colliders.push({
    type: 'box', x, y, z, baseX: x, baseY: y, baseZ: z,
    hx: w / 2, hy: 0.6, hz: 4, mesh: pad
  });

  const archTex = makeStripeTexture('#16cef5', '#ffffff', 22, true);
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(w * 0.48, 0.95, 16, 48, Math.PI),
    glossyMat(0xffffff, { map: archTex, roughness: 0.22, clearcoat: 0.7 })
  );
  arch.position.set(x, y + 0.6, z + 2.2);
  arch.castShadow = true;
  group.add(arch);

  physics.finishZone = { x, y: y + 0.6, z: z - 0.5, hw: w / 2, hd: 4.0 };
}

function addCourseBalloons(group, startZ, endZ, yBase = 4) {
  const cols = [0xff4fa3, 0x16cef5, 0xffcf26, 0x7a42f5, 0x35d46a, 0xff832b];
  const animItems = [];
  for (let z = startZ; z >= endZ; z -= 18) {
    for (const side of [-1, 1]) {
      const bx = side * (14 + ((Math.abs(z) % 5) * 1.3));
      const by = yBase + 4 + (Math.abs(z) % 7);
      const col = cols[Math.abs(Math.floor(z + side * 3)) % cols.length];
      const bm = makeBalloon(col, 1.3);
      bm.position.set(bx, by, z);
      group.add(bm);
      animItems.push({ mesh: bm, baseY: by, phase: z * 0.2 + side, amp: 0.55, speed: 1.4 });
    }
  }
  return animItems;
}

// ---------- ROUND 1: DIZZY DASH (Race) ----------
function buildDizzyDash(group, physics) {
  physics.killY = -12;

  // Starting grid deck (front edge at z = -10)
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 18, d: 20, color: 0x7c4dff, trim: COLORS.gold });

  // Section 1: Spacious Separated Twin Spinning Discs + Completely Separate Mitered Floating Pathways
  addTwinTurntableSection(group, physics, { y: 0, zMid: -23, zDeckIn: -10, zDeckOut: -36, offsetX: 7.4, r: 5.4, spin: 1.25, bridgeColor: COLORS.orange, bridgeTrim: COLORS.white });

  // Checkpoint 1 Deck (near edge at z = -36) + Sweeper Gauntlet
  addDeck(group, physics, { x: 0, y: 0, z: -48, w: 16, d: 24, color: 0xff5fa8, trim: COLORS.cyan });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -38, w: 14 });
  addSweeper(group, physics, { x: -3.5, y: 0.6, z: -44, halfLen: 4.5, speed: 2.1 });
  addSweeper(group, physics, { x: 3.5, y: 0.6, z: -52, halfLen: 4.5, speed: -2.3 });

  // Boost Conveyor Lanes
  const chevTex = makeChevronTexture('#16cef5', '#ffe042');
  chevTex.repeat.set(1, 3);
  const convMat = glossyMat(0xffffff, { map: chevTex, roughness: 0.35 });
  addDeck(group, physics, {
    x: 0, y: 0, z: -68, w: 14, d: 16, mat: convMat, trim: COLORS.gold,
    conveyor: { dx: 0, dz: -1, speed: 7.5 }
  });

  // Checkpoint 2 + Swinging Hammer Bridge
  addDeck(group, physics, { x: 0, y: 0, z: -90, w: 14, d: 28, color: 0x35d46a, trim: COLORS.white });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -79, w: 12 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -84, speed: 2.1, phase: 0 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -92, speed: 2.2, phase: 2.1 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -100, speed: 2.3, phase: 4.2 });

  // Bumper Deck & Bounce Pads
  addDeck(group, physics, { x: 0, y: 0, z: -112, w: 16, d: 14, color: 0xffcf26, trim: COLORS.pink });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -107, w: 14 });
  addBumper(group, physics, { x: -4.2, y: 0.6, z: -111, r: 1.25, color: COLORS.purple });
  addBumper(group, physics, { x: 4.2, y: 0.6, z: -111, r: 1.25, color: COLORS.purple });
  addBumper(group, physics, { x: 0, y: 0.6, z: -115, r: 1.35, color: COLORS.hotPink });

  // Uphill Ramp to Finish!
  addDeck(group, physics, { x: 0, y: 0, z: -130, w: 15, d: 22, color: 0x2f80ff, trim: null, slopeZ: 4.5 });
  addBouncePad(group, physics, { x: -4, y: 0.7, z: -121, r: 1.8, forceY: 16, forceZ: -10 });
  addBouncePad(group, physics, { x: 4, y: 0.7, z: -121, r: 1.8, forceY: 16, forceZ: -10 });

  // Finish Arch
  addFinishArch(group, physics, { x: 0, y: 4.5, z: -145, w: 16 });

  const animItems = addCourseBalloons(group, 5, -150, 4);

  // 60 spawn slots on starting deck
  const spawns = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 10; col++) {
      spawns.push({
        x: (col - 4.5) * 1.55,
        y: 0.7,
        z: 7 - row * 1.75,
        yaw: Math.PI
      });
    }
  }
  return { spawns, animItems, flyover: { from: [18, 22, -130], to: [0, 12, 22], look: [0, 2, -65] } };
}

// ---------- ROUND 2: SWEEPER RING (Timing Survival Arena) ----------
function buildSweeperRing(group, physics) {
  physics.killY = -10.5;

  const arenaR = 15.5;
  // Vibrant radial-striped circular arena deck
  const floorTex = makeRadialFloorTexture('#19d4f7', '#fff5cc', 16);
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 1.02, 1.0, 56),
    glossyMat(0xffffff, { map: floorTex, roughness: 0.3, clearcoat: 0.45 })
  );
  deck.position.set(0, 0, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Decorative outer warning rim stripe
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR - 0.15, 0.24, 12, 64),
    glossyMat(COLORS.gold, { roughness: 0.24, clearcoat: 0.7 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.5;
  group.add(rim);

  physics.colliders.push({
    type: 'cylinder',
    x: 0, y: 0, z: 0,
    r: arenaR, hy: 0.5,
    mesh: deck
  });

  // Central glossy purple/gold rotor turret
  const turretR = 3.2;
  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR * 0.92, turretR, 4.2, 32),
    glossyMat(COLORS.purple, { roughness: 0.22, clearcoat: 0.75 })
  );
  turret.position.set(0, 2.6, 0);
  turret.castShadow = true;
  group.add(turret);

  const turretCap = new THREE.Mesh(
    new THREE.SphereGeometry(turretR * 0.92, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glossyMat(COLORS.gold, { roughness: 0.2, clearcoat: 0.8 })
  );
  turretCap.position.set(0, 4.7, 0);
  group.add(turretCap);

  physics.bumpers.push({ x: 0, y: 0.5, z: 0, r: turretR, h: 4.5, force: 11 });

  // Bar 1: LOW GREEN/GOLD JUMP BAR (clearable with Space, speeds up gradually!)
  const lowPivot = new THREE.Group();
  lowPivot.position.set(0, 0, 0);
  const lowLen = 12.6;
  const lowTex = makeStripeTexture('#35d46a', '#ffe042', 12, false);
  const lowBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, lowLen, 18),
    glossyMat(0xffffff, { map: lowTex, roughness: 0.22, clearcoat: 0.75 })
  );
  lowBar.rotation.z = Math.PI / 2;
  lowBar.position.set(turretR + lowLen / 2 - 0.2, 0.92, 0);
  lowBar.castShadow = true;
  lowPivot.add(lowBar);
  group.add(lowPivot);

  physics.sweepers.push({
    x: 0, y: 0.92, z: 0,
    halfLen: turretR + lowLen - 0.2,
    innerLen: turretR - 0.2,
    oneSided: true,
    radius: 0.34,
    hitMinY: 0.58,
    hitMaxY: 1.24,
    speed: 1.15,
    accel: 0.028,
    maxSpeed: 2.25,
    knock: 18,
    angle: 0.6,
    mesh: lowPivot
  });

  // Bar 2: HIGH PINK OVERHEAD BEAM (walk right under it, don't jump into it!)
  const highPivot = new THREE.Group();
  highPivot.position.set(0, 0, 0);
  const highLen = 12.6;
  const highTex = makeStripeTexture('#ff3e9d', '#ffffff', 12, false);
  const highBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, highLen, 18),
    glossyMat(0xffffff, { map: highTex, roughness: 0.2, clearcoat: 0.8 })
  );
  highBar.rotation.z = Math.PI / 2;
  highBar.position.set(turretR + highLen / 2 - 0.2, 2.7, 0);
  highBar.castShadow = true;
  highPivot.add(highBar);
  group.add(highPivot);

  physics.sweepers.push({
    x: 0, y: 2.7, z: 0,
    halfLen: turretR + highLen - 0.2,
    innerLen: turretR - 0.2,
    oneSided: true,
    radius: 0.42,
    hitMinY: 2.28,
    hitMaxY: 3.12,
    speed: -0.62,
    accel: 0.012,
    maxSpeed: 1.15,
    knock: 17,
    angle: 3.6,
    mesh: highPivot
  });

  // Swirling neon-pink slime pool below
  const slime = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 38, 1, 48),
    glossyMat(0xff2c92, { roughness: 0.15, clearcoat: 0.9, emissive: 0xaa0d5b, emissiveIntensity: 0.3 })
  );
  slime.position.y = -11.5;
  group.add(slime);

  // Decorative floating stadium ring & balloons
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(23, 0.7, 14, 60),
    glossyMat(COLORS.gold, { roughness: 0.25, clearcoat: 0.6 })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 2;
  group.add(outerRing);

  const animItems = [];
  const cols = [0xff4fa3, 0x16cef5, 0xffcf26, 0x7a42f5, 0x35d46a];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bm = makeBalloon(cols[i % cols.length], 1.35);
    bm.position.set(Math.cos(a) * 23.5, 9 + (i % 3) * 3, Math.sin(a) * 23.5);
    group.add(bm);
    animItems.push({ mesh: bm, baseY: bm.position.y, phase: i, amp: 0.6, speed: 1.5 });
  }

  // Spawns evenly distributed around the ring (player starts in front facing turret!)
  const spawns = [{ x: 0, y: 0.7, z: 10.5, yaw: Math.PI }];
  for (let i = 1; i < 60; i++) {
    const a = (i / 36) * Math.PI * 2 + Math.PI * 0.5;
    const rad = 6.2 + (i % 4) * 2.1;
    spawns.push({
      x: Math.cos(a) * rad,
      y: 0.7,
      z: Math.sin(a) * rad,
      yaw: Math.atan2(-Math.cos(a), -Math.sin(a))
    });
  }

  return { spawns, animItems, flyover: { from: [24, 18, 22], to: [0, 14, 24], look: [0, 1.5, 0] } };
}

// ---------- ROUND 3: CROWN CLIMB (Final!) ----------
function buildCrownClimb(group, physics) {
  physics.killY = -10;

  // Start platform
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 16, d: 12, color: 0x7c4dff, trim: COLORS.gold });

  // Uphill Slope 1 with Bumpers
  addDeck(group, physics, { x: 0, y: 0, z: -18, w: 14, d: 24, color: 0xff5fa8, trim: null, slopeZ: 4.5 });
  addBumper(group, physics, { x: -3.4, y: 1.6, z: -13, r: 1.25, color: COLORS.yellow });
  addBumper(group, physics, { x: 3.4, y: 2.4, z: -18, r: 1.25, color: COLORS.cyan });
  addBumper(group, physics, { x: 0, y: 3.4, z: -24, r: 1.35, color: COLORS.purple });

  // Mid Landing + Moving Sliding Doors
  addDeck(group, physics, { x: 0, y: 4.5, z: -38, w: 16, d: 16, color: 0x19d4f7, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 5.1, z: -32, w: 14 });
  addDeck(group, physics, {
    x: 0, y: 6.2, z: -38, w: 5.5, h: 2.6, d: 1.4, color: COLORS.hotPink, trim: null,
    move: { dx: 4.8, speed: 2.2, phase: 0 }
  });
  addSweeper(group, physics, { x: 0, y: 5.1, z: -43, halfLen: 5.5, speed: 2.4 });

  // Uphill Conveyor Climb + Swinging Hammers
  const chevTex = makeChevronTexture('#35d46a', '#ffe042');
  chevTex.repeat.set(1, 3);
  addDeck(group, physics, {
    x: 0, y: 4.5, z: -58, w: 13, d: 24,
    mat: glossyMat(0xffffff, { map: chevTex, roughness: 0.35 }),
    trim: null, slopeZ: 4.5,
    conveyor: { dx: 0, dz: 1, speed: 3.2 } // slight uphill resistance!
  });
  addPendulum(group, physics, { x: 0, y: 6.8, z: -56, speed: 2.3, phase: 0.5 });
  addPendulum(group, physics, { x: 0, y: 8.2, z: -64, speed: 2.5, phase: 2.8 });

  // Summit Platform + Launch Pads + Floating Golden Crown!
  addDeck(group, physics, { x: 0, y: 9.0, z: -78, w: 16, d: 16, color: 0x7c4dff, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 9.6, z: -72, w: 14 });
  addBouncePad(group, physics, { x: 0, y: 9.6, z: -79, r: 2.1, forceY: 16, forceZ: -4 });

  // Floating Golden Crown
  const crownGroup = new THREE.Group();
  const goldMat = glossyMat(COLORS.gold, { roughness: 0.16, metalness: 0.65, clearcoat: 0.9, emissive: 0xaa6f00, emissiveIntensity: 0.3 });
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.95, 0.65, 18), goldMat);
  crownGroup.add(cBase);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 6), goldMat);
    sp.position.set(Math.cos(a) * 0.88, 0.62, Math.sin(a) * 0.88);
    crownGroup.add(sp);
  }
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.1, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff08a })
  );
  aura.rotation.x = Math.PI / 2;
  crownGroup.add(aura);
  crownGroup.position.set(0, 12.2, -83.5);
  group.add(crownGroup);

  physics.crownTarget = { x: 0, y: 12.2, baseY: 12.2, z: -83.5, mesh: crownGroup };

  const animItems = addCourseBalloons(group, 4, -88, 8);

  const spawns = [];
  for (let i = 0; i < 20; i++) {
    const row = Math.floor(i / 7);
    const col = i % 7;
    spawns.push({
      x: (col - 3) * 1.9,
      y: 0.7,
      z: 3 - row * 2.0,
      yaw: Math.PI
    });
  }
  return { spawns, animItems, flyover: { from: [14, 24, -84], to: [0, 11, 16], look: [0, 8, -46] } };
}

function makeGridSpawns(cols = 10, rows = 6, startZ = 6, y = 0.7) {
  const spawns = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      spawns.push({
        x: (col - (cols - 1) / 2) * 1.5,
        y,
        z: startZ - row * 1.7,
        yaw: Math.PI
      });
    }
  }
  return spawns;
}

// ---------- ROUND 2: BUMPER BOUNCE (Pinball Race) ----------
function buildBumperBounce(group, physics) {
  physics.killY = -12;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 18, d: 18, color: 0x7c4dff, trim: COLORS.gold });

  // Giant Pinball Bumper Plaza
  addDeck(group, physics, { x: 0, y: 0, z: -24, w: 20, d: 30, color: 0xff5fa8, trim: COLORS.cyan });
  const plazaBumpers = [
    [-5, -15, COLORS.yellow], [0, -15, COLORS.cyan], [5, -15, COLORS.yellow],
    [-3, -22, COLORS.purple], [3, -22, COLORS.purple],
    [-6, -29, COLORS.cyan], [0, -29, COLORS.yellow], [6, -29, COLORS.cyan],
    [-3.5, -35, COLORS.hotPink], [3.5, -35, COLORS.hotPink]
  ];
  for (const [bx, bz, col] of plazaBumpers) {
    addBumper(group, physics, { x: bx, y: 0.6, z: bz, r: 1.3, color: col, force: 16 });
  }

  // Checkpoint 1 + Sliding Bridges
  addDeck(group, physics, { x: 0, y: 0, z: -45, w: 16, d: 12, color: 0x19d4f7, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -43, w: 14 });
  addDeck(group, physics, {
    x: 0, y: 0, z: -57, w: 10, d: 10, color: 0xffcf26, trim: null,
    move: { dx: 3.8, speed: 1.9, phase: 0 }
  });
  addDeck(group, physics, {
    x: 0, y: 0, z: -69, w: 10, d: 10, color: 0x35d46a, trim: null,
    move: { dx: 3.8, speed: 1.9, phase: Math.PI }
  });

  // Checkpoint 2 + Bumper Slalom & Bounce Launch
  addDeck(group, physics, { x: 0, y: 0, z: -87, w: 18, d: 24, color: 0xff832b, trim: COLORS.white });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -78, w: 14 });
  addBumper(group, physics, { x: -4.5, y: 0.6, z: -84, r: 1.3, color: COLORS.purple });
  addBumper(group, physics, { x: 4.5, y: 0.6, z: -84, r: 1.3, color: COLORS.purple });
  addBumper(group, physics, { x: 0, y: 0.6, z: -90, r: 1.5, color: COLORS.hotPink });
  addBouncePad(group, physics, { x: -4.5, y: 0.6, z: -96, r: 2.0, forceY: 19, forceZ: -10 });
  addBouncePad(group, physics, { x: 0, y: 0.6, z: -96, r: 2.0, forceY: 19, forceZ: -10 });
  addBouncePad(group, physics, { x: 4.5, y: 0.6, z: -96, r: 2.0, forceY: 19, forceZ: -10 });

  // Elevated Finish Deck
  addDeck(group, physics, { x: 0, y: 3.5, z: -112, w: 16, d: 14, color: 0x7c4dff, trim: COLORS.gold });
  addFinishArch(group, physics, { x: 0, y: 3.5, z: -123, w: 16 });

  const animItems = addCourseBalloons(group, 4, -126, 4);
  return { spawns: makeGridSpawns(10, 6, 6, 0.7), animItems, flyover: { from: [18, 22, -118], to: [0, 12, 20], look: [0, 2, -60] } };
}

// ---------- ROUND 4: SKY STEPPERS (Floating Platforms Race) ----------
function buildSkySteppers(group, physics) {
  physics.killY = -12;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 16, d: 16, color: 0x19d4f7, trim: COLORS.gold });

  // Three rows of sliding sky islands
  addDeck(group, physics, { x: -4.5, y: 0, z: -15, w: 7, d: 8, color: 0xff5fa8, trim: null, move: { dx: 2.4, speed: 1.6, phase: 0 } });
  addDeck(group, physics, { x: 4.5, y: 0, z: -15, w: 7, d: 8, color: 0xffcf26, trim: null, move: { dx: 2.4, speed: 1.6, phase: Math.PI } });
  addDeck(group, physics, { x: 0, y: 0.6, z: -26, w: 11, d: 9, color: 0x35d46a, trim: null, move: { dx: 3.4, speed: 1.8, phase: 1.2 } });
  addDeck(group, physics, { x: -4.5, y: 1.2, z: -37, w: 7, d: 8, color: 0x7c4dff, trim: null, move: { dx: 2.4, speed: 1.7, phase: 2.4 } });
  addDeck(group, physics, { x: 4.5, y: 1.2, z: -37, w: 7, d: 8, color: 0xff832b, trim: null, move: { dx: 2.4, speed: 1.7, phase: 0.4 } });

  // Checkpoint 1 + Canyon Bounce Launch
  addDeck(group, physics, { x: 0, y: 1.4, z: -50, w: 16, d: 14, color: 0xff5fa8, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 2.0, z: -47, w: 14 });
  addBouncePad(group, physics, { x: -4, y: 2.0, z: -54.5, r: 2.1, forceY: 19, forceZ: -11 });
  addBouncePad(group, physics, { x: 4, y: 2.0, z: -54.5, r: 2.1, forceY: 19, forceZ: -11 });

  // Checkpoint 2 (front edge at z = -79) + Spacious Separated Twin Sky Discs
  addDeck(group, physics, { x: 0, y: 2.2, z: -72, w: 16, d: 14, color: 0x35d46a, trim: COLORS.white });
  physics.checkpoints.push({ x: 0, y: 2.8, z: -70, w: 14 });
  addTwinTurntableSection(group, physics, { y: 2.2, zMid: -92, zDeckIn: -79, zDeckOut: -105, offsetX: 7.4, r: 5.4, spin: 1.35, c1: '#7c4dff', c2: '#ffcf26', c1R: '#16cef5', c2R: '#ff4fa3', bridgeColor: COLORS.orange, bridgeTrim: COLORS.white });

  // Final Moving Bridge (near edge at z = -105) to Finish
  addDeck(group, physics, { x: 0, y: 2.2, z: -110.5, w: 12, d: 11, color: 0xffcf26, trim: null, move: { dx: 2.8, speed: 1.9, phase: 0.5 } });
  addFinishArch(group, physics, { x: 0, y: 2.2, z: -122.5, w: 16 });

  const animItems = addCourseBalloons(group, 4, -126, 5);
  return { spawns: makeGridSpawns(10, 6, 5, 0.7), animItems, flyover: { from: [20, 22, -110], to: [0, 13, 20], look: [0, 2, -55] } };
}

// ---------- ROUND 5: TURBO RUNWAY (High-Speed Conveyor Race) ----------
function buildTurboRunway(group, physics) {
  physics.killY = -12;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 18, d: 16, color: 0xff832b, trim: COLORS.gold });

  const boostTex = makeChevronTexture('#16cef5', '#ffe042');
  boostTex.repeat.set(1, 4);
  const boostMat = glossyMat(0xffffff, { map: boostTex, roughness: 0.3 });
  const trapTex = makeChevronTexture('#ff3b6b', '#ffffff');
  trapTex.repeat.set(1, 4);
  const trapMat = glossyMat(0xffffff, { map: trapTex, roughness: 0.3 });

  // 3-Lane Conveyor Highway (fast outer lanes, reverse center trap)
  addDeck(group, physics, { x: -6.2, y: 0, z: -25, w: 5.5, d: 34, mat: boostMat, trim: null, conveyor: { dx: 0, dz: -1, speed: 9.2 } });
  addDeck(group, physics, { x: 0, y: 0, z: -25, w: 6.2, d: 34, mat: trapMat, trim: null, conveyor: { dx: 0, dz: 1, speed: 5.5 } });
  addDeck(group, physics, { x: 6.2, y: 0, z: -25, w: 5.5, d: 34, mat: boostMat, trim: null, conveyor: { dx: 0, dz: -1, speed: 9.2 } });
  addBumper(group, physics, { x: -6.2, y: 0.6, z: -24, r: 1.1, color: COLORS.hotPink });
  addBumper(group, physics, { x: 6.2, y: 0.6, z: -24, r: 1.1, color: COLORS.hotPink });

  // Checkpoint 1 + Dual Sweeper Plaza
  addDeck(group, physics, { x: 0, y: 0, z: -56, w: 18, d: 28, color: 0x7c4dff, trim: COLORS.cyan });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -45, w: 14 });
  addSweeper(group, physics, { x: -4.2, y: 0.6, z: -53, halfLen: 4.6, speed: 2.35 });
  addSweeper(group, physics, { x: 4.2, y: 0.6, z: -61, halfLen: 4.6, speed: -2.45 });

  // Final Turbo Strip with Sliding Gates
  const boostTex2 = makeChevronTexture('#35d46a', '#ffe042');
  boostTex2.repeat.set(1, 4);
  addDeck(group, physics, {
    x: 0, y: 0, z: -85, w: 15, d: 30,
    mat: glossyMat(0xffffff, { map: boostTex2, roughness: 0.3 }),
    trim: COLORS.gold, conveyor: { dx: 0, dz: -1, speed: 10.0 }
  });
  addDeck(group, physics, { x: 0, y: 1.7, z: -79, w: 5.5, h: 2.4, d: 1.4, color: COLORS.hotPink, trim: null, move: { dx: 4.4, speed: 2.3, phase: 0 } });
  addDeck(group, physics, { x: 0, y: 1.7, z: -91, w: 5.5, h: 2.4, d: 1.4, color: COLORS.yellow, trim: null, move: { dx: 4.4, speed: 2.3, phase: Math.PI } });

  addFinishArch(group, physics, { x: 0, y: 0, z: -105, w: 16 });
  const animItems = addCourseBalloons(group, 4, -108, 4);
  return { spawns: makeGridSpawns(10, 6, 5, 0.7), animItems, flyover: { from: [18, 20, -100], to: [0, 12, 18], look: [0, 2, -52] } };
}

// ---------- ROUND 6: HAMMER ALLEY (Pendulum Gauntlet Race) ----------
function buildHammerAlley(group, physics) {
  physics.killY = -12;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 16, d: 16, color: 0xff5fa8, trim: COLORS.gold });

  // Pendulum Gauntlet 1
  addDeck(group, physics, { x: 0, y: 0, z: -26, w: 14, d: 36, color: 0x19d4f7, trim: COLORS.white });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -14, speed: 2.0, phase: 0 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -22, speed: 2.1, phase: 1.6 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -30, speed: 2.2, phase: 3.2 });
  addPendulum(group, physics, { x: 0, y: 0.6, z: -38, speed: 2.3, phase: 4.8 });

  // Checkpoint 1 + Giant Central Turntable Hub
  addTurntable(group, physics, { x: 0, y: 0, z: -54, r: 8.8, spin: 1.25, c1: '#ffcf26', c2: '#7c4dff' });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -47, w: 10 });
  addBumper(group, physics, { x: -4.2, y: 0.5, z: -54, r: 1.2, color: COLORS.hotPink });
  addBumper(group, physics, { x: 4.2, y: 0.5, z: -54, r: 1.2, color: COLORS.hotPink });

  // Checkpoint 2 + Uphill Hammer Ramp
  addDeck(group, physics, { x: 0, y: 0, z: -78, w: 14, d: 30, color: 0x35d46a, trim: null, slopeZ: 4.0 });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -65, w: 12 });
  addPendulum(group, physics, { x: 0, y: 1.8, z: -71, speed: 2.2, phase: 0.5 });
  addPendulum(group, physics, { x: 0, y: 3.0, z: -80, speed: 2.4, phase: 2.5 });
  addPendulum(group, physics, { x: 0, y: 4.0, z: -88, speed: 2.5, phase: 4.5 });

  addFinishArch(group, physics, { x: 0, y: 4.0, z: -98, w: 16 });
  const animItems = addCourseBalloons(group, 4, -102, 5);
  return { spawns: makeGridSpawns(10, 6, 5, 0.7), animItems, flyover: { from: [18, 22, -94], to: [0, 12, 18], look: [0, 3, -50] } };
}

// ---------- ROUND 7: SLIME CLIMB (Multi-Tier Mountain Race) ----------
function buildSlimeClimb(group, physics) {
  physics.killY = -10;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 16, d: 14, color: 0x7c4dff, trim: COLORS.gold });

  // Ramp 1
  addDeck(group, physics, { x: 0, y: 0, z: -19, w: 14, d: 24, color: 0xff5fa8, trim: null, slopeZ: 4.0 });
  addBumper(group, physics, { x: -3.5, y: 1.4, z: -13, r: 1.25, color: COLORS.yellow });
  addBumper(group, physics, { x: 3.5, y: 2.2, z: -19, r: 1.25, color: COLORS.cyan });
  addBumper(group, physics, { x: 0, y: 3.2, z: -25, r: 1.3, color: COLORS.purple });

  // Mid Terrace 1 + Sweeper
  addDeck(group, physics, { x: 0, y: 4.0, z: -38, w: 16, d: 14, color: 0x19d4f7, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 4.6, z: -33, w: 14 });
  addSweeper(group, physics, { x: 0, y: 4.6, z: -38, halfLen: 5.5, speed: 2.25 });

  // Ramp 2 + Bounce Shortcuts
  addDeck(group, physics, { x: 0, y: 4.0, z: -57, w: 14, d: 24, color: 0xff832b, trim: null, slopeZ: 4.5 });
  addBouncePad(group, physics, { x: -4.2, y: 4.7, z: -47, r: 1.8, forceY: 16, forceZ: -9 });
  addBouncePad(group, physics, { x: 4.2, y: 4.7, z: -47, r: 1.8, forceY: 16, forceZ: -9 });
  addDeck(group, physics, { x: 0, y: 7.4, z: -58, w: 5.2, h: 2.4, d: 1.4, color: COLORS.hotPink, trim: null, move: { dx: 4.2, speed: 2.1, phase: 0 } });

  // Mid Terrace 2 + Pendulums
  addDeck(group, physics, { x: 0, y: 8.5, z: -76, w: 16, d: 14, color: 0x35d46a, trim: COLORS.white });
  physics.checkpoints.push({ x: 0, y: 9.1, z: -71, w: 14 });
  addPendulum(group, physics, { x: 0, y: 9.1, z: -76, speed: 2.2, phase: 0.7 });

  // Summit Ramp to Finish
  addDeck(group, physics, { x: 0, y: 8.5, z: -94, w: 14, d: 22, color: 0x2f80ff, trim: null, slopeZ: 4.5 });
  addBumper(group, physics, { x: -3.2, y: 10.6, z: -92, r: 1.2, color: COLORS.yellow });
  addBumper(group, physics, { x: 3.2, y: 11.4, z: -97, r: 1.2, color: COLORS.hotPink });

  addFinishArch(group, physics, { x: 0, y: 13.0, z: -110, w: 16 });
  const animItems = addCourseBalloons(group, 4, -114, 9);
  return { spawns: makeGridSpawns(10, 6, 4, 0.7), animItems, flyover: { from: [18, 28, -108], to: [0, 12, 18], look: [0, 7, -55] } };
}

// ---------- ROUND 8: TURBO RING (Twin-Bar Survival Arena) ----------
function buildTurboRing(group, physics) {
  physics.killY = -10.5;
  const arenaR = 13.5;
  const floorTex = makeRadialFloorTexture('#7c4dff', '#ffcf26', 16);
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 1.02, 1.0, 56),
    glossyMat(0xffffff, { map: floorTex, roughness: 0.28, clearcoat: 0.5 })
  );
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR - 0.15, 0.24, 12, 64),
    glossyMat(COLORS.hotPink, { roughness: 0.22, clearcoat: 0.75 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.5;
  group.add(rim);

  physics.colliders.push({ type: 'cylinder', x: 0, y: 0, z: 0, r: arenaR, hy: 0.5, mesh: deck });

  const turretR = 3.0;
  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR * 0.92, turretR, 4.2, 32),
    glossyMat(COLORS.hotPink, { roughness: 0.2, clearcoat: 0.8 })
  );
  turret.position.set(0, 2.6, 0);
  group.add(turret);
  physics.bumpers.push({ x: 0, y: 0.5, z: 0, r: turretR, h: 4.5, force: 11 });

  // FULL-DIAMETER TWIN LOW JUMP BAR (two arms sweeping 180 deg apart!)
  const lowPivot = new THREE.Group();
  const lowTex = makeStripeTexture('#35d46a', '#ffe042', 16, false);
  const lowBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, arenaR * 2, 18),
    glossyMat(0xffffff, { map: lowTex, roughness: 0.22, clearcoat: 0.75 })
  );
  lowBar.rotation.z = Math.PI / 2;
  lowBar.position.y = 0.85;
  lowBar.castShadow = true;
  lowPivot.add(lowBar);
  group.add(lowPivot);

  physics.sweepers.push({
    x: 0, y: 0.85, z: 0,
    halfLen: arenaR,
    oneSided: false,
    radius: 0.28,
    hitMinY: 0.56,
    hitMaxY: 1.12,
    speed: 1.22,
    accel: 0.03,
    maxSpeed: 2.35,
    knock: 18,
    angle: 0,
    mesh: lowPivot
  });

  // HIGH PINK OVERHEAD BEAM
  const highPivot = new THREE.Group();
  const highLen = arenaR - turretR + 0.4;
  const highTex = makeStripeTexture('#ff3e9d', '#ffffff', 12, false);
  const highBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, highLen, 18),
    glossyMat(0xffffff, { map: highTex, roughness: 0.2, clearcoat: 0.8 })
  );
  highBar.rotation.z = Math.PI / 2;
  highBar.position.set(turretR + highLen / 2 - 0.2, 2.7, 0);
  highBar.castShadow = true;
  highPivot.add(highBar);
  group.add(highPivot);

  physics.sweepers.push({
    x: 0, y: 2.7, z: 0,
    halfLen: arenaR,
    innerLen: turretR - 0.2,
    oneSided: true,
    radius: 0.42,
    hitMinY: 2.28,
    hitMaxY: 3.12,
    speed: -0.78,
    accel: 0.016,
    maxSpeed: 1.35,
    knock: 17,
    angle: 2.8,
    mesh: highPivot
  });

  const slime = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 38, 1, 48),
    glossyMat(0xff2c92, { roughness: 0.15, clearcoat: 0.9, emissive: 0xaa0d5b, emissiveIntensity: 0.3 })
  );
  slime.position.y = -11.5;
  group.add(slime);

  const animItems = [];
  const cols = [0xff4fa3, 0x16cef5, 0xffcf26, 0x7a42f5, 0x35d46a];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bm = makeBalloon(cols[i % cols.length], 1.35);
    bm.position.set(Math.cos(a) * 22, 9 + (i % 3) * 3, Math.sin(a) * 22);
    group.add(bm);
    animItems.push({ mesh: bm, baseY: bm.position.y, phase: i, amp: 0.6, speed: 1.5 });
  }

  const spawns = [{ x: 0, y: 0.7, z: 9.2, yaw: Math.PI }];
  for (let i = 1; i < 60; i++) {
    const a = (i / 18) * Math.PI * 2 + Math.PI * 0.5;
    const rad = 5.6 + (i % 3) * 2.1;
    spawns.push({
      x: Math.cos(a) * rad,
      y: 0.7,
      z: Math.sin(a) * rad,
      yaw: Math.atan2(-Math.cos(a), -Math.sin(a))
    });
  }
  return { spawns, animItems, flyover: { from: [22, 18, 20], to: [0, 14, 22], look: [0, 1.5, 0] } };
}

// ---------- ROUND 9: PINBALL GAUNTLET (Semi-Final Race) ----------
function buildPinballGauntlet(group, physics) {
  physics.killY = -12;
  addDeck(group, physics, { x: 0, y: 0, z: 0, w: 16, d: 14, color: 0xffcf26, trim: COLORS.purple });

  // Spacious Separated Twin Spinning Discs + Completely Separate Mitered Floating Pathways -> Sweeper Deck
  addTwinTurntableSection(group, physics, { y: 0, zMid: -20, zDeckIn: -7, zDeckOut: -33, offsetX: 7.4, r: 5.4, spin: 1.4, bridgeColor: COLORS.green, bridgeTrim: COLORS.white });
  addDeck(group, physics, { x: 0, y: 0, z: -43, w: 16, d: 20, color: 0xff5fa8, trim: COLORS.cyan });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -35, w: 14 });
  addSweeper(group, physics, { x: -3.5, y: 0.6, z: -41, halfLen: 4.5, speed: 2.4 });
  addSweeper(group, physics, { x: 3.5, y: 0.6, z: -48, halfLen: 4.5, speed: -2.5 });

  // Moving Sky Bridges
  addDeck(group, physics, { x: 0, y: 0, z: -61, w: 10, d: 10, color: 0x19d4f7, trim: null, move: { dx: 3.8, speed: 2.1, phase: 0 } });
  addDeck(group, physics, { x: 0, y: 0, z: -73, w: 10, d: 10, color: 0x35d46a, trim: null, move: { dx: 3.8, speed: 2.1, phase: Math.PI } });

  // Checkpoint 2 + Final Pendulum & Bumper Uphill Ramp
  addDeck(group, physics, { x: 0, y: 0, z: -86, w: 16, d: 12, color: 0x7c4dff, trim: COLORS.gold });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -84, w: 14 });
  addDeck(group, physics, { x: 0, y: 0, z: -105, w: 14, d: 26, color: 0xff832b, trim: null, slopeZ: 4.5 });
  addPendulum(group, physics, { x: 0, y: 1.8, z: -99, speed: 2.3, phase: 0 });
  addPendulum(group, physics, { x: 0, y: 3.4, z: -109, speed: 2.5, phase: 2.2 });
  addBumper(group, physics, { x: -3.8, y: 2.4, z: -104, r: 1.2, color: COLORS.hotPink });
  addBumper(group, physics, { x: 3.8, y: 2.4, z: -104, r: 1.2, color: COLORS.cyan });
  addBouncePad(group, physics, { x: 0, y: 0.7, z: -93, r: 1.9, forceY: 16, forceZ: -10 });

  addFinishArch(group, physics, { x: 0, y: 4.5, z: -123, w: 16 });
  const animItems = addCourseBalloons(group, 4, -128, 5);
  return { spawns: makeGridSpawns(10, 6, 4, 0.7), animItems, flyover: { from: [18, 22, -108], to: [0, 12, 18], look: [0, 3, -58] } };
}

// ---------- ROUND 5: TILE TRICKERY (Exact 6-Floor Neon Night-Club Course from Video!) ----------
function buildTileTrickery(group, physics) {
  physics.killY = -12.0;

  // Cobalt-blue checkered deck material + signature cyan skirts & lime rails
  const cobaltTex = makeCheckerTexture('#0d35f5', '#1e50ff', 8);
  cobaltTex.repeat.set(2, 2);
  const cobaltMat = glossyMat(0xffffff, { map: cobaltTex, roughness: 0.26, clearcoat: 0.5 });
  const cyanSkirtMat = glossyMat(0x1ae0ff, { roughness: 0.22, clearcoat: 0.6, emissive: 0x0a6d9c, emissiveIntensity: 0.25 });
  const limeRailMat = glossyMat(0x96f229, { roughness: 0.22, clearcoat: 0.65 });
  const rampTex = makeStripeTexture('#d938c7', '#96f229', 14, false);
  const rampMat = glossyMat(0xffffff, { map: rampTex, roughness: 0.25, clearcoat: 0.55 });
  const poleMat = glossyMat(0x16145c, { roughness: 0.4 });
  const orbCyanMat = new THREE.MeshBasicMaterial({ color: 0x6ef7ff });
  const orbMintMat = new THREE.MeshBasicMaterial({ color: 0x5effb0 });

  const addNeonDeck = ({ x, y = 0, z, w, d, signText = null, signRotY = 0, rails = ['L', 'R'] }) => {
    addDeck(group, physics, { x, y, z, w, h: 1.2, d, mat: cobaltMat, trim: null });
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.45, d + 0.16), cyanSkirtMat);
    skirt.position.set(x, y - 0.32, z);
    group.add(skirt);
    const railY = y + 0.88;
    if (rails.includes('L')) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, d - 0.6, 10), limeRailMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(x - w / 2 + 0.25, railY, z);
      group.add(r);
    }
    if (rails.includes('R')) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, d - 0.6, 10), limeRailMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(x + w / 2 - 0.25, railY, z);
      group.add(r);
    }
    if (rails.includes('B')) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, w - 0.6, 10), limeRailMat);
      r.rotation.z = Math.PI / 2;
      r.position.set(x, railY, z - d / 2 + 0.25);
      group.add(r);
    }
    if (signText) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 1.8),
        new THREE.MeshBasicMaterial({ map: makeFloorSignTexture(signText) })
      );
      sign.rotation.x = -Math.PI / 2;
      sign.rotation.z = signRotY;
      sign.position.set(x, y + 0.63, z);
      group.add(sign);
    }
  };

  const addOrbLamp = (x, y, z, mint = false) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.8, 8), poleMat);
    pole.position.set(x, y + 1.4, z);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), mint ? orbMintMat : orbCyanMat);
    orb.position.set(x, y + 3.45, z);
    group.add(pole, orb);
  };

  const addBillboard = (x, y, z, text, rotY = 0) => {
    const board = new THREE.Group();
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.5, 10), poleMat);
    post.position.y = 2.0;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.35), glossyMat(0x13114f, { roughness: 0.3 }));
    frame.position.y = 5.2;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 2.5),
      new THREE.MeshBasicMaterial({ map: makeFloorSignTexture(text, '#101866', '#4ce3ff') })
    );
    face.position.set(0, 5.2, 0.2);
    board.add(post, frame, face);
    group.add(board);
  };

  const frameGeo = new THREE.BoxGeometry(2.36, 0.26, 2.36);
  const topGeo = new THREE.BoxGeometry(2.08, 0.14, 2.08);
  const lavenderRimMat = glossyMat(0xb2a3ff, { roughness: 0.2, clearcoat: 0.7, emissive: 0x5c47cc, emissiveIntensity: 0.35 });
  const tealRimMat = glossyMat(0x3ce8ff, { roughness: 0.2, clearcoat: 0.75, emissive: 0x1680b8, emissiveIntensity: 0.45 });

  const makePathSet = (cols, rows, startCol) => {
    const set = new Set();
    let c = startCol;
    for (let r = 0; r < rows; r++) {
      set.add(`${c},${r}`);
      if (r < rows - 1 && Math.random() < 0.75) {
        const dir = c <= 0 ? 1 : c >= cols - 1 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        const steps = 1 + Math.floor(Math.random() * 2);
        for (let s = 0; s < steps; s++) {
          c = Math.max(0, Math.min(cols - 1, c + dir));
          set.add(`${c},${r}`);
        }
      }
    }
    return set;
  };

  const addTileGrid = ({ originX, originZ, cols, rows, stepX, stepZ, mode = 'hidden', realSet = null, y = 0.42, theme = 'violet' }) => {
    const callPalette = [0x16cef5, 0xffcf26, 0xff4fa3, 0x35d46a, 0xff832b, 0x9b5cff];
    const rimMat = theme === 'teal' ? tealRimMat : lavenderRimMat;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = originX + c * stepX;
        const z = originZ + r * stepZ;
        const isReal = mode === 'blink' ? false : (realSet ? realSet.has(`${c},${r}`) : false);

        const tileGroup = new THREE.Group();
        tileGroup.position.set(x, y, z);
        const frame = new THREE.Mesh(frameGeo, rimMat);
        frame.castShadow = true;
        frame.receiveShadow = true;
        tileGroup.add(frame);

        let baseColor = 0x6749e6;
        if (mode === 'blink' && theme === 'rainbow') {
          baseColor = callPalette[(r * 3 + c * 2) % callPalette.length];
        } else if (theme === 'teal') {
          baseColor = 0x126699;
        } else if (theme === 'flipflop') {
          baseColor = (r + c) % 2 === 0 ? 0x19d4f7 : 0x2654f5;
        }

        const topMat = glossyMat(baseColor, {
          roughness: 0.16,
          clearcoat: 0.88,
          emissive: mode === 'blink' ? baseColor : (theme === 'teal' ? 0x0b4c78 : 0x3a2099),
          emissiveIntensity: mode === 'blink' ? 0.3 : 0.22
        });
        const top = new THREE.Mesh(topGeo, topMat);
        top.position.y = 0.14;
        top.receiveShadow = true;
        tileGroup.add(top);
        group.add(tileGroup);

        physics.trickTiles.push({
          x, y, z,
          baseY: y,
          hx: 1.16,
          hz: 1.16,
          isReal,
          mode,
          baseColor,
          phase: theme === 'flipflop' ? ((r + c) % 2) * 2.2 : ((r + c) % 3) * 1.55,
          period: theme === 'flipflop' ? 4.4 : 4.8,
          solidDur: theme === 'flipflop' ? 1.85 : 2.15,
          warnDur: 0.95,
          state: mode === 'blink' ? 'solid' : 'idle',
          timer: 0,
          shiverTimer: 0,
          fallVel: 0,
          mesh: tileGroup,
          topMat
        });
      }
    }
  };

  // ===== FLOOR 1: HIDDEN PATH (8x5 amethyst-violet grid, straight -Z) =====
  addNeonDeck({ x: 0, z: 3, w: 20, d: 11, signText: 'HIDDEN PATH', rails: ['L', 'R'] });
  const floor1Path = makePathSet(8, 5, 2 + Math.floor(Math.random() * 4));
  // Add a second branching safe path on Floor 1 like the video!
  const floor1Alt = makePathSet(8, 5, 1);
  for (const k of floor1Alt) floor1Path.add(k);
  addTileGrid({ originX: -8.68, originZ: -4.4, cols: 8, rows: 5, stepX: 2.48, stepZ: -2.48, mode: 'hidden', realSet: floor1Path });

  // Divider Strip: MIRROR IMAGE
  addNeonDeck({ x: 0, z: -18.2, w: 20, d: 4.4, signText: 'MIRROR IMAGE', rails: ['L', 'R'] });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -18.2, w: 18, d: 4, order: 1 });

  // ===== FLOOR 2: MIRROR IMAGE (8x5 exact horizontal mirror of Floor 1!) =====
  const mirrorPath = new Set();
  for (const key of floor1Path) {
    const [c, r] = key.split(',').map(Number);
    mirrorPath.add(`${7 - c},${r}`);
  }
  addTileGrid({ originX: -8.68, originZ: -22.2, cols: 8, rows: 5, stepX: 2.48, stepZ: -2.48, mode: 'hidden', realSet: mirrorPath });
  for (let i = 0; i < 6; i++) {
    addOrbLamp(-11.2, 0.5, -4.5 - i * 5.6, i % 2 === 1);
    addOrbLamp(11.2, 0.5, -4.5 - i * 5.6, i % 2 === 0);
  }

  // Checkpoint 2 Deck (turns RIGHT +X down pink-lime striped ramp!)
  addNeonDeck({ x: 0, z: -39.0, w: 20, d: 11, signText: 'TURN RIGHT >>>', rails: ['L', 'B'] });
  physics.checkpoints.push({ x: 0, y: 0.6, z: -39.0, w: 18, d: 10, order: 2 });
  // Pink-and-lime striped connecting bridge going right (+X)
  addDeck(group, physics, { x: 14.5, y: 0, z: -39.0, w: 10, h: 1.2, d: 11, mat: rampMat, trim: null });

  // ===== FLOOR 3: COLOUR CALL (7x6 multicolor neon grid going RIGHT +X!) =====
  addNeonDeck({ x: 22.5, z: -39.0, w: 6, d: 16, signText: 'COLOUR CALL', signRotY: -Math.PI / 2, rails: [] });
  addTileGrid({ originX: 27.0, originZ: -45.2, cols: 7, rows: 6, stepX: 2.48, stepZ: 2.48, mode: 'blink', theme: 'rainbow' });
  addBillboard(34.5, 0.5, -49.5, 'COLOUR CALL', 0);
  for (let i = 0; i < 4; i++) {
    addOrbLamp(27.0 + i * 5.0, 0.5, -47.8, i % 2 === 0);
    addOrbLamp(27.0 + i * 5.0, 0.5, -30.2, i % 2 === 1);
  }

  // Checkpoint 3 Deck (turns FORWARD -Z toward Flash Memory!)
  addNeonDeck({ x: 50.5, z: -39.0, w: 16, d: 16, signText: 'FLASH MEMORY', rails: ['R'] });
  physics.checkpoints.push({ x: 50.5, y: 0.6, z: -39.0, w: 14, d: 14, order: 3 });

  // ===== FLOOR 4: FLASH MEMORY (6x6 dark-teal/cyan tile grid!) =====
  const memPath = makePathSet(6, 6, 2 + Math.floor(Math.random() * 2));
  addTileGrid({ originX: 44.3, originZ: -49.2, cols: 6, rows: 6, stepX: 2.48, stepZ: -2.48, mode: 'memory', realSet: memPath, theme: 'teal' });
  addBillboard(40.2, 0.5, -56.0, 'FLASH MEMORY', Math.PI / 3);
  for (let i = 0; i < 4; i++) {
    addOrbLamp(41.8, 0.5, -49.5 - i * 4.5, i % 2 === 0);
    addOrbLamp(59.2, 0.5, -49.5 - i * 4.5, i % 2 === 1);
  }

  // Checkpoint 4 Deck -> FLIP FLOP
  addNeonDeck({ x: 50.5, z: -68.5, w: 16, d: 10, signText: 'FLIP FLOP', rails: ['L', 'R'] });
  physics.checkpoints.push({ x: 50.5, y: 0.6, z: -68.5, w: 14, d: 9, order: 4 });

  // ===== FLOOR 5: FLIP FLOP (5x6 alternating blinking cyan/blue tiles!) =====
  addTileGrid({ originX: 45.54, originZ: -75.8, cols: 5, rows: 6, stepX: 2.48, stepZ: -2.48, mode: 'blink', theme: 'flipflop' });
  for (let i = 0; i < 4; i++) {
    addOrbLamp(42.8, 0.5, -76.0 - i * 4.4, i % 2 === 1);
    addOrbLamp(58.2, 0.5, -76.0 - i * 4.4, i % 2 === 0);
  }

  // Pink-and-lime striped uphill ramp to Floor 6!
  addDeck(group, physics, { x: 50.5, y: 0, z: -96.5, w: 15, h: 1.2, d: 14, mat: rampMat, trim: null, slopeZ: 2.6 });
  addNeonDeck({ x: 50.5, y: 2.6, z: -108.5, w: 16, d: 10, signText: 'COLOUR RECALL', rails: ['L', 'R'] });
  physics.checkpoints.push({ x: 50.5, y: 3.2, z: -108.5, w: 14, d: 9, order: 5 });

  // ===== FLOOR 6: COLOUR RECALL (6x7 rainbow neon grid -> FINISH ARCH!) =====
  addTileGrid({ originX: 44.3, originZ: -115.8, cols: 6, rows: 7, stepX: 2.48, stepZ: -2.48, mode: 'blink', theme: 'rainbow', y: 3.02 });
  addBillboard(61.5, 3.0, -124.0, 'REMEMBER!', -Math.PI / 3);
  for (let i = 0; i < 4; i++) {
    addOrbLamp(41.8, 3.1, -116.0 - i * 5.0, i % 2 === 0);
    addOrbLamp(59.2, 3.1, -116.0 - i * 5.0, i % 2 === 1);
  }

  addFinishArch(group, physics, { x: 50.5, y: 2.6, z: -138.0, w: 16 });

  // ===== SIGNATURE VIDEO PROPS: Spotlights, Floating Pink-White Donut Rings, Floating Grandstands =====
  const beamGeo = new THREE.ConeGeometry(4.2, 48, 16, 1, true);
  const beamCols = [0x29d3ff, 0xff4fa3, 0xffd43b, 0x5effb0];
  const beamPositions = [
    [-20, -10], [20, -16], [-18, -36], [36, -24], [64, -46], [34, -76], [68, -96], [34, -126], [66, -134]
  ];
  beamPositions.forEach(([bx, bz], i) => {
    const bm = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: beamCols[i % beamCols.length],
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    bm.position.set(bx, 12, bz);
    bm.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
    group.add(bm);
  });

  // Giant floating pink-and-white striped donut rings (just like the video!)
  const donutTex = makeStripeTexture('#ff4fa3', '#ffffff', 16, true);
  const donutMat = glossyMat(0xffffff, { map: donutTex, roughness: 0.22, clearcoat: 0.7 });
  const donutSpecs = [
    { x: -16, y: 4, z: -2, ry: 0.45 },
    { x: 16, y: 4, z: -2, ry: -0.45 },
    { x: 64, y: 7, z: -60, ry: -0.6 },
    { x: 36, y: 9, z: -120, ry: 0.5 }
  ];
  for (const d of donutSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.35, 16, 36), donutMat);
    ring.position.set(d.x, d.y, d.z);
    ring.rotation.y = d.ry;
    group.add(ring);
  }

  // Suspended in open fluorescent-blue space (no floor!) with subtle drifting star-specks
  const starGeo = new THREE.OctahedronGeometry(0.32, 0);
  const starCols = [0x5ef7ff, 0x78a8ff, 0xffe45e, 0xffffff];
  for (let i = 0; i < 75; i++) {
    const sm = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: starCols[i % starCols.length] }));
    sm.position.set(((i * 41) % 150) - 45, ((i * 23) % 44) - 24, -((i * 31) % 175) + 18);
    group.add(sm);
  }

  // Waypoints so AI bots navigate all 6 floors cleanly!
  physics.waypoints.push(
    { x: 0, z: -18.2 },
    { x: 0, z: -39.0 },
    { x: 22.5, z: -39.0 },
    { x: 50.5, z: -39.0 },
    { x: 50.5, z: -68.5 },
    { x: 50.5, z: -108.5 },
    { x: 50.5, z: -138.0 }
  );

  const animItems = addCourseBalloons(group, 4, -140, 6);
  return {
    spawns: makeGridSpawns(10, 6, 6.2, 0.7),
    animItems,
    flyover: { from: [64, 24, -134], to: [0, 13, 18], look: [24, 2, -62] }
  };
}

export function buildLevel(scene, physics, roundDef) {
  physics.clear();
  const group = new THREE.Group();
  let result;
  switch (roundDef.id) {
    case 'bumper-bounce': result = buildBumperBounce(group, physics); break;
    case 'sweeper-ring': result = buildSweeperRing(group, physics); break;
    case 'sky-steppers': result = buildSkySteppers(group, physics); break;
    case 'tile-trickery': result = buildTileTrickery(group, physics); break;
    case 'turbo-runway': result = buildTurboRunway(group, physics); break;
    case 'hammer-alley': result = buildHammerAlley(group, physics); break;
    case 'slime-climb': result = buildSlimeClimb(group, physics); break;
    case 'turbo-ring': result = buildTurboRing(group, physics); break;
    case 'pinball-gauntlet': result = buildPinballGauntlet(group, physics); break;
    case 'crown-climb': result = buildCrownClimb(group, physics); break;
    default: result = buildDizzyDash(group, physics); break;
  }

  scene.add(group);
  return { group, ...result };
}
