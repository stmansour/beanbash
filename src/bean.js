import * as THREE from 'three';
import { makeBeanTexture, makeStripeTexture, COLORS } from './palette.js';

const sharedGeo = {};

function initSharedGeo() {
  if (sharedGeo.ready) return;
  sharedGeo.ready = true;

  const pts = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = (t - 0.5) * Math.PI;
    const y = Math.sin(angle) * 0.68 + 0.88;
    const bulge = 1.0 + 0.1 * Math.sin(t * Math.PI * 1.15) - 0.08 * t;
    const r = Math.max(0.001, Math.cos(angle) * 0.46 * bulge);
    pts.push(new THREE.Vector2(r, y));
  }
  sharedGeo.body = new THREE.LatheGeometry(pts, 44);
  sharedGeo.body.computeVertexNormals();

  const faceShape = new THREE.Shape();
  const fw = 0.25, fh = 0.165, fr = 0.085;
  faceShape.moveTo(-fw + fr, -fh);
  faceShape.lineTo(fw - fr, -fh);
  faceShape.quadraticCurveTo(fw, -fh, fw, -fh + fr);
  faceShape.lineTo(fw, fh - fr);
  faceShape.quadraticCurveTo(fw, fh, fw - fr, fh);
  faceShape.lineTo(-fw + fr, fh);
  faceShape.quadraticCurveTo(-fw, fh, -fw, fh - fr);
  faceShape.lineTo(-fw, -fh + fr);
  faceShape.quadraticCurveTo(-fw, -fh, -fw + fr, -fh);

  sharedGeo.face = new THREE.ExtrudeGeometry(faceShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 5,
    curveSegments: 16
  });
  sharedGeo.face.center();
  const fp = sharedGeo.face.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    const y = fp.getY(i);
    const z = fp.getZ(i);
    fp.setZ(i, z - (x * x * 0.95 + y * y * 0.35));
  }
  sharedGeo.face.computeVertexNormals();

  sharedGeo.eye = new THREE.CapsuleGeometry(0.036, 0.055, 6, 10);
  sharedGeo.catchlight = new THREE.SphereGeometry(0.015, 8, 8);
  sharedGeo.cheek = new THREE.SphereGeometry(0.035, 10, 8);
  sharedGeo.cheek.scale(1.35, 0.72, 0.45);

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, 0.008, 0),
    new THREE.Vector3(0, -0.022, 0.006),
    new THREE.Vector3(0.042, 0.008, 0)
  ]);
  sharedGeo.smile = new THREE.TubeGeometry(smileCurve, 12, 0.012, 6, false);

  sharedGeo.arm = new THREE.CapsuleGeometry(0.072, 0.21, 6, 12);
  sharedGeo.hand = new THREE.SphereGeometry(0.088, 12, 10);
  sharedGeo.leg = new THREE.CapsuleGeometry(0.088, 0.15, 6, 12);
  sharedGeo.foot = new THREE.SphereGeometry(0.115, 12, 10);
  sharedGeo.foot.scale(1.0, 0.72, 1.32);

  const shCanvas = document.createElement('canvas');
  shCanvas.width = 64;
  shCanvas.height = 64;
  const sctx = shCanvas.getContext('2d');
  const g = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(29, 17, 64, 0.42)');
  g.addColorStop(0.65, 'rgba(29, 17, 64, 0.16)');
  g.addColorStop(1, 'rgba(29, 17, 64, 0)');
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 64, 64);
  const shTex = new THREE.CanvasTexture(shCanvas);
  sharedGeo.shadowMat = new THREE.MeshBasicMaterial({
    map: shTex,
    transparent: true,
    depthWrite: false
  });
  sharedGeo.shadowPlane = new THREE.PlaneGeometry(1.1, 1.1);
  sharedGeo.shadowPlane.rotateX(-Math.PI / 2);

  sharedGeo.faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbe5d8,
    roughness: 0.48,
    clearcoat: 0.18
  });
  sharedGeo.faceRimMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a54,
    roughness: 0.55
  });
  sharedGeo.eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x161224,
    roughness: 0.1,
    clearcoat: 0.9
  });
  sharedGeo.whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  sharedGeo.cheekMat = new THREE.MeshStandardMaterial({
    color: 0xff9db5,
    roughness: 0.65
  });
  sharedGeo.smileMat = new THREE.MeshStandardMaterial({
    color: 0x221738,
    roughness: 0.5
  });
}

function makeTaperedCurvedHorn(points, rBase, rTip, radialSegs = 12, lengthSegs = 16) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(lengthSegs, false);
  const positions = [];
  const indices = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const t = i / lengthSegs;
    const pt = curve.getPointAt(t);
    const r = Math.max(0.002, rBase * (1 - t) + rTip * t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      positions.push(
        pt.x + r * (c * N.x + s * B.x),
        pt.y + r * (c * N.y + s * B.y),
        pt.z + r * (c * N.z + s * B.z)
      );
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHat(hatType) {
  const g = new THREE.Group();
  if (hatType === 'crown') {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd22e,
      roughness: 0.2,
      metalness: 0.58,
      clearcoat: 0.85
    });
    const velvetMat = new THREE.MeshPhysicalMaterial({
      color: 0xc91e52,
      roughness: 0.6,
      clearcoat: 0.1
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.20, 0.14, 18), goldMat);
    base.position.y = 0.05;
    g.add(base);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), velvetMat);
    cap.position.y = 0.07;
    g.add(cap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 8, 24), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.01;
    g.add(rim);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 6), goldMat);
      spike.position.set(Math.sin(a) * 0.185, 0.185, Math.cos(a) * 0.185);
      g.add(spike);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
      orb.position.set(Math.sin(a) * 0.185, 0.275, Math.cos(a) * 0.185);
      g.add(orb);
    }
    const gemColors = [0xff2f8e, 0x16cef5, 0x35d46a];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.04),
        new THREE.MeshPhysicalMaterial({ color: gemColors[i % gemColors.length], roughness: 0.1, clearcoat: 1 })
      );
      gem.position.set(Math.sin(a) * 0.22, 0.06, Math.cos(a) * 0.22);
      g.add(gem);
    }
  } else if (hatType === 'pirate') {
    // Sculpted 3-pointed tricorn pirate hat with golden rim & white skull-and-crossbones emblem
    const hatMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e1d36,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.45,
      side: THREE.DoubleSide
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: 0xffc627,
      roughness: 0.25,
      metalness: 0.25,
      clearcoat: 0.65
    });
    const boneMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7f8fc,
      roughness: 0.3,
      clearcoat: 0.4
    });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hatMat
    );
    dome.scale.set(1.02, 0.82, 1.02);
    dome.position.y = -0.02;
    dome.castShadow = true;
    g.add(dome);

    const segsA = 60;
    const segsR = 5;
    const positions = [];
    const indices = [];
    const rimPts = [];

    for (let i = 0; i <= segsA; i++) {
      const a = (i / segsA) * Math.PI * 2;
      const peak = Math.pow(0.5 + 0.5 * Math.cos(3 * a), 1.35);
      const rInner = 0.205;
      const rOuter = 0.34 + 0.145 * peak;
      const yInner = -0.01;
      const yOuter = -0.015 + 0.265 * peak;

      if (i < segsA) {
        rimPts.push(new THREE.Vector3(Math.sin(a) * rOuter, yOuter, Math.cos(a) * rOuter));
      }

      for (let j = 0; j <= segsR; j++) {
        const u = j / segsR;
        const r = rInner + (rOuter - rInner) * u;
        const curl = u * u;
        const y = yInner + (yOuter - yInner) * curl;
        positions.push(Math.sin(a) * r, y, Math.cos(a) * r);
      }
    }

    const rowStride = segsR + 1;
    for (let i = 0; i < segsA; i++) {
      for (let j = 0; j < segsR; j++) {
        const a0 = i * rowStride + j;
        const a1 = a0 + 1;
        const b0 = (i + 1) * rowStride + j;
        const b1 = b0 + 1;
        indices.push(a0, b0, a1, a1, b0, b1);
      }
    }

    const brimGeo = new THREE.BufferGeometry();
    brimGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    brimGeo.setIndex(indices);
    brimGeo.computeVertexNormals();
    const brimMesh = new THREE.Mesh(brimGeo, hatMat);
    brimMesh.castShadow = true;
    g.add(brimMesh);

    const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
    const rimTube = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 72, 0.022, 8, true), trimMat);
    g.add(rimTube);

    const emblem = new THREE.Group();
    emblem.position.set(0, 0.135, 0.375);
    emblem.rotation.x = -0.42;

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), boneMat);
    skull.scale.set(1.18, 0.92, 0.56);
    emblem.add(skull);

    const boneGeo = new THREE.CapsuleGeometry(0.013, 0.135, 5, 8);
    const boneL = new THREE.Mesh(boneGeo, boneMat);
    boneL.position.set(0, -0.025, -0.012);
    boneL.rotation.z = 0.88;
    const boneR = new THREE.Mesh(boneGeo, boneMat);
    boneR.position.set(0, -0.025, -0.012);
    boneR.rotation.z = -0.88;
    emblem.add(boneL, boneR);

    g.add(emblem);
    g.position.y = -0.02;
  } else if (hatType === 'wizard') {
    // Bent indigo-violet wizard hat with wavy brim, bright band & golden stars
    const hatMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b28cc,
      roughness: 0.32,
      clearcoat: 0.45,
      side: THREE.DoubleSide
    });
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6297a,
      roughness: 0.3,
      clearcoat: 0.5
    });
    const starMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd93b,
      roughness: 0.2,
      metalness: 0.35,
      emissive: 0x553d00,
      emissiveIntensity: 0.25
    });

    const segsA = 44;
    const segsR = 4;
    const bPos = [];
    const bIdx = [];
    for (let i = 0; i <= segsA; i++) {
      const a = (i / segsA) * Math.PI * 2;
      const wave = Math.sin(a * 3 + 0.5) * 0.022 + Math.cos(a * 2) * 0.015;
      for (let j = 0; j <= segsR; j++) {
        const u = j / segsR;
        const r = 0.20 + 0.24 * u;
        const y = -0.04 + (-0.03 + wave) * u * u;
        bPos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      }
    }
    for (let i = 0; i < segsA; i++) {
      for (let j = 0; j < segsR; j++) {
        const a0 = i * (segsR + 1) + j;
        const b0 = (i + 1) * (segsR + 1) + j;
        bIdx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
    const brimGeo = new THREE.BufferGeometry();
    brimGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    brimGeo.setIndex(bIdx);
    brimGeo.computeVertexNormals();
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.castShadow = true;
    g.add(brim);

    const conePts = [
      new THREE.Vector3(0, -0.04, 0),
      new THREE.Vector3(0.01, 0.16, -0.01),
      new THREE.Vector3(0.05, 0.36, -0.05),
      new THREE.Vector3(0.14, 0.52, -0.11),
      new THREE.Vector3(0.21, 0.57, -0.14)
    ];
    const cone = new THREE.Mesh(makeTaperedCurvedHorn(conePts, 0.23, 0.004, 18, 18), hatMat);
    cone.castShadow = true;
    g.add(cone);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.232, 0.075, 22), bandMat);
    band.position.y = 0.005;
    g.add(band);

    const starSpots = [
      [0, 0.16, 0.175, 0.036],
      [-0.12, 0.28, 0.07, 0.028],
      [0.13, 0.24, 0.08, 0.026],
      [0.03, 0.37, -0.12, 0.032],
      [-0.11, 0.15, -0.13, 0.026]
    ];
    for (const [sx, sy, sz, sr] of starSpots) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(sr), starMat);
      st.position.set(sx, sy, sz);
      st.rotation.set(0.4, 0.6, 0.3);
      g.add(st);
    }
  } else if (hatType === 'cowboy') {
    // Classic saddle-brown cowboy hat with upward-curled sides, pinched crown & turquoise band
    const leatherMat = new THREE.MeshPhysicalMaterial({
      color: 0x8f4e27,
      roughness: 0.44,
      clearcoat: 0.25,
      side: THREE.DoubleSide
    });
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: 0x1bc9dd,
      roughness: 0.3,
      clearcoat: 0.5
    });
    const buckleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd22e,
      roughness: 0.2,
      metalness: 0.65
    });

    const segsA = 48;
    const segsR = 5;
    const bPos = [];
    const bIdx = [];
    for (let i = 0; i <= segsA; i++) {
      const a = (i / segsA) * Math.PI * 2;
      const s = Math.sin(a);
      const c = Math.cos(a);
      for (let j = 0; j <= segsR; j++) {
        const u = j / segsR;
        const rx = 0.20 + 0.25 * u;
        const rz = 0.23 + 0.26 * u;
        const sideLift = 0.155 * (s * s) * (u * u);
        const frontDip = -0.045 * (c * c) * u;
        const y = -0.05 + sideLift + frontDip;
        bPos.push(s * rx, y, c * rz);
      }
    }
    for (let i = 0; i < segsA; i++) {
      for (let j = 0; j < segsR; j++) {
        const a0 = i * (segsR + 1) + j;
        const b0 = (i + 1) * (segsR + 1) + j;
        bIdx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
    const brimGeo = new THREE.BufferGeometry();
    brimGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    brimGeo.setIndex(bIdx);
    brimGeo.computeVertexNormals();
    const brim = new THREE.Mesh(brimGeo, leatherMat);
    brim.castShadow = true;
    g.add(brim);

    const crownGeo = new THREE.CylinderGeometry(0.185, 0.225, 0.25, 24, 6);
    const cp = crownGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      let x = cp.getX(i);
      let y = cp.getY(i);
      let z = cp.getZ(i);
      z *= 1.14;
      if (y > 0.04) {
        const topT = (y - 0.04) / 0.085;
        const crease = Math.exp(-(x * x) / 0.0085) * 0.065 * topT;
        y -= crease;
        if (z > 0.05) x *= 1 - 0.16 * topT * Math.min(1, z / 0.22);
      }
      cp.setXYZ(i, x, y, z);
    }
    crownGeo.computeVertexNormals();
    const crown = new THREE.Mesh(crownGeo, leatherMat);
    crown.position.y = 0.075;
    crown.castShadow = true;
    g.add(crown);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.065, 24), bandMat);
    band.scale.set(1.0, 1.0, 1.14);
    band.position.y = -0.015;
    g.add(band);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 0.03), buckleMat);
    buckle.position.set(0, -0.015, 0.262);
    g.add(buckle);
  } else if (hatType === 'earmuffs') {
    // Sleek black arched headband with golden-yellow cushioned ear cups
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b1a28,
      roughness: 0.32,
      clearcoat: 0.5
    });
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0xffcf26,
      roughness: 0.24,
      clearcoat: 0.7
    });
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x262436,
      roughness: 0.75
    });

    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, -0.35, 0),
      new THREE.Vector3(-0.40, -0.08, 0),
      new THREE.Vector3(-0.22, 0.065, 0),
      new THREE.Vector3(0, 0.105, 0),
      new THREE.Vector3(0.22, 0.065, 0),
      new THREE.Vector3(0.40, -0.08, 0),
      new THREE.Vector3(0.44, -0.35, 0)
    ]);
    const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 32, 0.036, 10, false), bandMat);
    arch.castShadow = true;
    g.add(arch);

    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(side * 0.44, -0.36, 0);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.075, 18), padMat);
      pad.rotation.z = Math.PI / 2;
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), cupMat);
      shell.scale.set(0.55, 1.02, 1.02);
      shell.position.x = side * 0.04;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14), bandMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * 0.095;
      ear.add(pad, shell, cap);
      g.add(ear);
    }
  } else if (hatType === 'chef') {
    // Fluffy pleated white chef's toque
    const clothMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbfcff,
      roughness: 0.48,
      clearcoat: 0.18
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.225, 0.17, 22), clothMat);
    band.position.y = 0.04;
    band.castShadow = true;
    g.add(band);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.12, 4, 6), clothMat);
      rib.position.set(Math.sin(a) * 0.235, 0.045, Math.cos(a) * 0.235);
      g.add(rib);
    }

    const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 14), clothMat);
    centerPuff.position.set(0, 0.29, 0);
    centerPuff.scale.set(1.05, 0.92, 1.05);
    centerPuff.castShadow = true;
    g.add(centerPuff);

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), clothMat);
      puff.position.set(Math.sin(a) * 0.155, 0.245 + (i % 2) * 0.025, Math.cos(a) * 0.155);
      puff.castShadow = true;
      g.add(puff);
    }
  } else if (hatType === 'viking') {
    // Steel-blue metallic viking helmet with bronze rim & curved ivory horns
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: 0x90a4be,
      roughness: 0.26,
      metalness: 0.52,
      clearcoat: 0.65
    });
    const bronzeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd99b2e,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.55
    });
    const hornMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7f5eb,
      roughness: 0.34,
      clearcoat: 0.35
    });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      steelMat
    );
    dome.position.y = -0.16;
    dome.castShadow = true;
    g.add(dome);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.032, 10, 28), bronzeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.145;
    g.add(rim);

    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.02, 8, 22, Math.PI * 0.88), bronzeMat);
    ridge.rotation.y = Math.PI / 2;
    ridge.rotation.z = Math.PI * 0.06;
    ridge.position.y = -0.16;
    g.add(ridge);

    for (const side of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.05, 12), bronzeMat);
      collar.position.set(side * 0.30, -0.05, 0);
      collar.rotation.z = -side * 1.15;
      g.add(collar);

      const hPts = [
        new THREE.Vector3(side * 0.29, -0.055, 0),
        new THREE.Vector3(side * 0.42, 0.01, 0.02),
        new THREE.Vector3(side * 0.50, 0.14, 0.04),
        new THREE.Vector3(side * 0.48, 0.27, 0.05)
      ];
      const horn = new THREE.Mesh(makeTaperedCurvedHorn(hPts, 0.062, 0.005, 12, 14), hornMat);
      horn.castShadow = true;
      g.add(horn);
    }
  } else if (hatType === 'party') {
    // Crisp green-and-white striped party cone with fluffy white pom-pom
    const stripeTex = makeStripeTexture('#45d959', '#ffffff', 6, false);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.20, 0.46, 20),
      new THREE.MeshPhysicalMaterial({ map: stripeTex, roughness: 0.32, clearcoat: 0.45 })
    );
    cone.position.y = 0.18;
    cone.castShadow = true;
    g.add(cone);
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 })
    );
    pom.position.y = 0.425;
    g.add(pom);
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.20, 0.024, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.045;
    g.add(trim);
  } else if (hatType === 'sprout') {
    const greenMat = new THREE.MeshPhysicalMaterial({ color: 0x43d96b, roughness: 0.3, clearcoat: 0.4 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.22, 8), greenMat);
    stem.position.y = 0.09;
    g.add(stem);
    const leafGeo = new THREE.SphereGeometry(0.095, 10, 8);
    leafGeo.scale(1.5, 0.35, 0.85);
    const l1 = new THREE.Mesh(leafGeo, greenMat);
    l1.position.set(0.1, 0.21, 0);
    l1.rotation.z = 0.35;
    const l2 = new THREE.Mesh(leafGeo, greenMat);
    l2.position.set(-0.1, 0.21, 0);
    l2.rotation.z = -0.35;
    g.add(l1, l2);
  } else if (hatType === 'propeller') {
    // 4-color segmented dome beanie (4 equal 90-degree color panels) + front visor + spinning propeller
    const panelColors = [0xff4769, 0xffcf26, 0x2699ff, 0x23d4a4];
    for (let i = 0; i < 4; i++) {
      const panel = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 14, 12, i * (Math.PI / 2), Math.PI / 2, 0, Math.PI * 0.49),
        new THREE.MeshPhysicalMaterial({
          color: panelColors[i],
          roughness: 0.3,
          clearcoat: 0.5
        })
      );
      panel.position.y = -0.155;
      panel.castShadow = true;
      g.add(panel);
    }
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.032, 18, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      new THREE.MeshPhysicalMaterial({ color: 0xff4769, roughness: 0.3, clearcoat: 0.5 })
    );
    visor.position.set(0, -0.135, 0.14);
    visor.rotation.x = 0.18;
    g.add(visor);
    const btn = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xff385c, roughness: 0.25, clearcoat: 0.6 })
    );
    btn.position.y = 0.17;
    g.add(btn);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0xd8dde8, metalness: 0.6, roughness: 0.25 })
    );
    stem.position.y = 0.21;
    g.add(stem);
    const prop = new THREE.Group();
    prop.position.y = 0.255;
    const blade1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.17, 4, 8),
      new THREE.MeshPhysicalMaterial({ color: 0xffd43b, roughness: 0.25, clearcoat: 0.5 })
    );
    blade1.rotation.z = Math.PI / 2;
    blade1.position.x = 0.11;
    blade1.scale.set(0.35, 1, 1.35);
    const blade2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.17, 4, 8),
      new THREE.MeshPhysicalMaterial({ color: 0xff4769, roughness: 0.25, clearcoat: 0.5 })
    );
    blade2.rotation.z = Math.PI / 2;
    blade2.position.x = -0.11;
    blade2.scale.set(0.35, 1, 1.35);
    prop.add(blade1, blade2);
    prop.userData.isPropeller = true;
    g.add(prop);
  }
  return g;
}

function makeNameplateSprite(label, isPlayer = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const font = isPlayer ? '900 42px "Nunito", system-ui, sans-serif' : '900 36px "Nunito", system-ui, sans-serif';
  ctx.font = font;
  const textW = Math.min(316, ctx.measureText(label).width);
  const padX = isPlayer ? 28 : 24;
  const pillW = Math.max(96, textW + padX * 2);
  const pillH = isPlayer ? 62 : 56;
  const px = (canvas.width - pillW) / 2;
  const py = 14;
  const r = pillH / 2;

  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, r);
  ctx.fillStyle = isPlayer ? '#ff2e93' : 'rgba(22, 16, 56, 0.86)';
  ctx.fill();
  ctx.lineWidth = isPlayer ? 6 : 4;
  ctx.strokeStyle = isPlayer ? '#ffffff' : 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  if (isPlayer) {
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 12, py + pillH - 2);
    ctx.lineTo(canvas.width / 2 + 12, py + pillH - 2);
    ctx.lineTo(canvas.width / 2, py + pillH + 14);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, canvas.width / 2, py + pillH / 2 + 2, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(isPlayer ? 2.1 : 2.35, isPlayer ? 0.62 : 0.68, 1);
  return sprite;
}

export class BeanVisual {
  constructor(opts = {}) {
    initSharedGeo();
    this.primary = opts.primary || '#7a3ef5';
    this.secondary = opts.secondary || '#ffcf26';
    this.pattern = opts.pattern || 'stripes';
    this.hat = opts.hat || 'none';
    this.isPlayer = !!opts.isPlayer;
    this.nameLabel = opts.name || (this.isPlayer ? 'YOU' : '');

    this.root = new THREE.Group();
    this.rig = new THREE.Group();
    this.root.add(this.rig);

    this.blinkTimer = 1.5 + Math.random() * 3.5;
    this.animPhase = Math.random() * Math.PI * 2;
    this.squash = 1;
    this.propeller = null;
    this.nameSprite = null;

    this.build();
  }

  build() {
    while (this.rig.children.length) this.rig.remove(this.rig.children[0]);

    const bodyTex = makeBeanTexture(this.primary, this.secondary, this.pattern);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      map: bodyTex,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18
    });

    const accentColor = this.pattern === 'stripes' ? this.secondary : this.primary;
    const armMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      roughness: 0.28,
      clearcoat: 0.55
    });
    const legMat = new THREE.MeshPhysicalMaterial({
      color: this.primary,
      roughness: 0.28,
      clearcoat: 0.55
    });

    this.bodyMesh = new THREE.Mesh(sharedGeo.body, bodyMat);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.rig.add(this.bodyMesh);

    this.faceGroup = new THREE.Group();
    this.faceGroup.position.set(0, 1.15, 0.466);
    this.faceGroup.rotation.x = -0.20;

    const rim = new THREE.Mesh(sharedGeo.face, sharedGeo.faceRimMat);
    rim.scale.set(1.06, 1.07, 0.72);
    rim.position.z = -0.012;
    this.faceGroup.add(rim);

    const plate = new THREE.Mesh(sharedGeo.face, sharedGeo.faceMat);
    this.faceGroup.add(plate);

    this.eyeL = new THREE.Group();
    this.eyeL.position.set(-0.088, 0.025, 0.046);
    this.eyeL.rotation.z = 0.08;
    const eyeMeshL = new THREE.Mesh(sharedGeo.eye, sharedGeo.eyeMat);
    const catchL = new THREE.Mesh(sharedGeo.catchlight, sharedGeo.whiteMat);
    catchL.position.set(-0.014, 0.022, 0.028);
    this.eyeL.add(eyeMeshL, catchL);

    this.eyeR = new THREE.Group();
    this.eyeR.position.set(0.088, 0.025, 0.046);
    this.eyeR.rotation.z = -0.08;
    const eyeMeshR = new THREE.Mesh(sharedGeo.eye, sharedGeo.eyeMat);
    const catchR = new THREE.Mesh(sharedGeo.catchlight, sharedGeo.whiteMat);
    catchR.position.set(-0.014, 0.022, 0.028);
    this.eyeR.add(eyeMeshR, catchR);

    this.faceGroup.add(this.eyeL, this.eyeR);

    const cheekL = new THREE.Mesh(sharedGeo.cheek, sharedGeo.cheekMat);
    cheekL.position.set(-0.155, -0.045, 0.028);
    const cheekR = new THREE.Mesh(sharedGeo.cheek, sharedGeo.cheekMat);
    cheekR.position.set(0.155, -0.045, 0.028);
    this.faceGroup.add(cheekL, cheekR);

    const smile = new THREE.Mesh(sharedGeo.smile, sharedGeo.smileMat);
    smile.position.set(0, -0.048, 0.050);
    this.faceGroup.add(smile);

    this.rig.add(this.faceGroup);

    this.armL = new THREE.Group();
    this.armL.position.set(-0.44, 0.94, 0.02);
    const armMeshL = new THREE.Mesh(sharedGeo.arm, armMat);
    armMeshL.position.y = -0.14;
    armMeshL.castShadow = true;
    const handL = new THREE.Mesh(sharedGeo.hand, armMat);
    handL.position.y = -0.27;
    this.armL.add(armMeshL, handL);
    this.armL.rotation.z = -0.34;
    this.rig.add(this.armL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.44, 0.94, 0.02);
    const armMeshR = new THREE.Mesh(sharedGeo.arm, armMat);
    armMeshR.position.y = -0.14;
    armMeshR.castShadow = true;
    const handR = new THREE.Mesh(sharedGeo.hand, armMat);
    handR.position.y = -0.27;
    this.armR.add(armMeshR, handR);
    this.armR.rotation.z = 0.34;
    this.rig.add(this.armR);

    this.legL = new THREE.Group();
    this.legL.position.set(-0.19, 0.32, 0);
    const legMeshL = new THREE.Mesh(sharedGeo.leg, legMat);
    legMeshL.position.y = -0.1;
    const footL = new THREE.Mesh(sharedGeo.foot, legMat);
    footL.position.set(0, -0.22, 0.04);
    this.legL.add(legMeshL, footL);
    this.rig.add(this.legL);

    this.legR = new THREE.Group();
    this.legR.position.set(0.19, 0.32, 0);
    const legMeshR = new THREE.Mesh(sharedGeo.leg, legMat);
    legMeshR.position.y = -0.1;
    const footR = new THREE.Mesh(sharedGeo.foot, legMat);
    footR.position.set(0, -0.22, 0.04);
    this.legR.add(legMeshR, footR);
    this.rig.add(this.legR);

    this.propeller = null;
    if (this.hat && this.hat !== 'none') {
      const hatGroup = buildHat(this.hat);
      hatGroup.position.set(0, 1.54, 0);
      hatGroup.traverse((c) => {
        if (c.userData?.isPropeller) this.propeller = c;
      });
      this.rig.add(hatGroup);
    }

    if (this.isPlayer && !this.playerMarker) {
      const markerGeo = new THREE.ConeGeometry(0.16, 0.28, 4);
      markerGeo.rotateX(Math.PI);
      this.playerMarker = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({ color: COLORS.gold })
      );
      this.playerMarker.position.set(0, 2.15, 0);
      this.playerMarker.visible = false;
      this.root.add(this.playerMarker);
    }

    // Attach floating nameplate directly to this.rig so it bounces in sync with the bean!
    if (this.nameSprite) {
      this.nameSprite.position.set(0, this.hat && this.hat !== 'none' ? 2.48 : 2.14, 0);
      this.rig.add(this.nameSprite);
    }

    if (!this.shadow) {
      this.shadow = new THREE.Mesh(sharedGeo.shadowPlane, sharedGeo.shadowMat);
      this.shadow.position.y = 0.03;
      this.root.add(this.shadow);
    }
  }

  setNameTag(label, visible = false) {
    if (label && label !== this.nameLabel && this.nameSprite) {
      this.rig.remove(this.nameSprite);
      this.nameSprite.material.map?.dispose();
      this.nameSprite.material.dispose();
      this.nameSprite = null;
    }
    if (label) this.nameLabel = label;
    if (!this.nameSprite && this.nameLabel) {
      this.nameSprite = makeNameplateSprite(this.nameLabel, this.isPlayer);
      this.nameSprite.position.set(0, this.hat && this.hat !== 'none' ? 2.48 : 2.14, 0);
      this.rig.add(this.nameSprite);
    }
    if (this.nameSprite) this.nameSprite.visible = !!visible;
  }

  setStyle({ primary, secondary, pattern, hat }) {
    if (primary) this.primary = primary;
    if (secondary) this.secondary = secondary;
    if (pattern) this.pattern = pattern;
    if (hat !== undefined) this.hat = hat;
    this.build();
  }

  triggerSquash(amount = 0.78) {
    this.squash = amount;
  }

  update(dt, state = {}) {
    const speed = state.speed ?? 0;
    const grounded = state.grounded ?? true;
    const diving = state.diving ?? false;
    const stunned = state.stunned ?? false;
    const celebrate = state.celebrate ?? false;
    const menuIdle = state.menuIdle ?? false;

    this.squash += (1 - this.squash) * Math.min(1, dt * 13);
    const invSq = 1 / Math.sqrt(Math.max(0.5, this.squash));
    this.rig.scale.set(invSq, this.squash, invSq);

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.2 + Math.random() * 3.8;
    }
    const blinking = this.blinkTimer < 0.11;
    const eyeSy = blinking ? 0.12 : 1;
    this.eyeL.scale.y = eyeSy;
    this.eyeR.scale.y = eyeSy;

    if (this.propeller) {
      this.propeller.rotation.y += dt * 14;
    }

    if (this.playerMarker && this.playerMarker.visible) {
      this.playerMarker.position.y = 2.15 + Math.sin(performance.now() * 0.006) * 0.1;
      this.playerMarker.rotation.y += dt * 3;
    }

    if (stunned) {
      this.animPhase += dt * 14;
      this.rig.rotation.x = Math.sin(this.animPhase) * 0.65;
      this.rig.rotation.z = Math.cos(this.animPhase * 1.1) * 0.75;
      this.armL.rotation.z = -1.7;
      this.armR.rotation.z = 1.7;
      this.legL.rotation.x = Math.sin(this.animPhase * 1.5) * 0.8;
      this.legR.rotation.x = -Math.sin(this.animPhase * 1.5) * 0.8;
      return;
    }

    if (diving) {
      this.rig.rotation.x += (1.18 - this.rig.rotation.x) * Math.min(1, dt * 16);
      this.rig.rotation.z *= 0.85;
      this.armL.rotation.x = -1.4;
      this.armR.rotation.x = -1.4;
      this.armL.rotation.z = -0.2;
      this.armR.rotation.z = 0.2;
      this.legL.rotation.x = 0.5;
      this.legR.rotation.x = 0.5;
      return;
    }

    if (celebrate) {
      this.animPhase += dt * 8.5;
      const hop = Math.abs(Math.sin(this.animPhase));
      this.rig.position.y = hop * 0.42;
      this.rig.rotation.x = 0;
      this.rig.rotation.z = Math.sin(this.animPhase * 0.5) * 0.14;
      this.armL.rotation.z = -2.35 + Math.sin(this.animPhase * 2) * 0.25;
      this.armR.rotation.z = 2.35 - Math.sin(this.animPhase * 2) * 0.25;
      this.armL.rotation.x = 0;
      this.armR.rotation.x = 0;
      this.legL.rotation.x = hop * 0.4;
      this.legR.rotation.x = -hop * 0.4;
      return;
    }

    if (menuIdle) {
      this.animPhase += dt * 2.8;
      this.rig.position.y = Math.sin(this.animPhase) * 0.035;
      this.rig.rotation.x = 0;
      this.rig.rotation.z = Math.sin(this.animPhase * 0.5) * 0.04;
      this.armL.rotation.z = -0.34 + Math.sin(this.animPhase) * 0.06;
      this.armR.rotation.z = 0.34 - Math.sin(this.animPhase) * 0.06;
      this.armL.rotation.x = 0;
      this.armR.rotation.x = 0;
      this.legL.rotation.x = 0;
      this.legR.rotation.x = 0;
      return;
    }

    this.rig.position.y = 0;
    if (!grounded) {
      this.rig.rotation.x += (0.14 - this.rig.rotation.x) * Math.min(1, dt * 10);
      this.rig.rotation.z *= 0.9;
      this.armL.rotation.z = -1.65;
      this.armR.rotation.z = 1.65;
      this.armL.rotation.x = -0.3;
      this.armR.rotation.x = -0.3;
      this.legL.rotation.x = 0.45;
      this.legR.rotation.x = -0.35;
    } else if (speed > 0.6) {
      const rate = 9 + speed * 0.9;
      this.animPhase += dt * rate;
      const swing = Math.sin(this.animPhase);
      this.rig.position.y = Math.abs(swing) * 0.08;
      this.rig.rotation.x += (0.12 - this.rig.rotation.x) * Math.min(1, dt * 10);
      this.rig.rotation.z = swing * 0.11;
      this.armL.rotation.x = swing * 0.85;
      this.armR.rotation.x = -swing * 0.85;
      this.armL.rotation.z = -0.45;
      this.armR.rotation.z = 0.45;
      this.legL.rotation.x = -swing * 0.85;
      this.legR.rotation.x = swing * 0.85;
    } else {
      this.animPhase += dt * 3;
      this.rig.rotation.x *= 0.85;
      this.rig.rotation.z *= 0.85;
      this.armL.rotation.x *= 0.85;
      this.armR.rotation.x *= 0.85;
      this.armL.rotation.z = -0.34 + Math.sin(this.animPhase) * 0.04;
      this.armR.rotation.z = 0.34 - Math.sin(this.animPhase) * 0.04;
      this.legL.rotation.x *= 0.85;
      this.legR.rotation.x *= 0.85;
    }
  }
}
