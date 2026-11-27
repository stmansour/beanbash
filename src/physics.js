import * as THREE from 'three';

const GRAVITY = -34;
const BEAN_RADIUS = 0.48;
const BEAN_HEIGHT = 1.55;
const MAX_SPEED = 11.4;
const ACCEL = 58;
const AIR_ACCEL = 28;
const JUMP_VEL = 14.6;
const DIVE_SPEED = 16.5;
const DIVE_UP = 5.6;

export class BeanBody {
  constructor(id, name, visual, isPlayer = false) {
    this.id = id;
    this.name = name;
    this.visual = visual;
    this.isPlayer = isPlayer;

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.diving = false;
    this.diveTimer = 0;
    this.stunTimer = 0;
    this.checkpoint = new THREE.Vector3();

    this.qualified = false;
    this.eliminated = false;
    this.finishTime = 0;
    this.spawnOrder = id;
    this.input = { x: 0, z: 0, jump: false, dive: false };
    this.prevJump = false;
    this.prevDive = false;
  }

  reset(x, y, z, yaw = 0) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.diving = false;
    this.diveTimer = 0;
    this.stunTimer = 0;
    this.checkpoint.set(x, y + 1.5, z);
    this.cpOrder = 0;
    this.qualified = false;
    this.eliminated = false;
    this.finishTime = 0;
    this.input.x = 0;
    this.input.z = 0;
    this.input.jump = false;
    this.input.dive = false;
    this.prevJump = false;
    this.prevDive = false;
    this.visual.root.visible = true;
    this.syncVisual(0.016);
  }

  syncVisual(dt, extra = {}) {
    this.visual.root.position.copy(this.pos);
    this.visual.root.rotation.y = this.yaw;
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.visual.update(dt, {
      speed: hSpeed,
      grounded: this.grounded,
      diving: this.diving,
      stunned: this.stunTimer > 0,
      ...extra
    });
  }
}

export class PhysicsWorld {
  constructor() {
    this.colliders = [];
    this.hexTiles = [];
    this.trickTiles = [];
    this.waypoints = [];
    this.sweepers = [];
    this.pendulums = [];
    this.bumpers = [];
    this.bouncePads = [];
    this.checkpoints = [];
    this.finishZone = null;
    this.crownTarget = null;
    this.killY = -12;
    this.time = 0;
    this.shiverClock = 0;
    this.grid = new Map();
  }

  clear() {
    this.colliders.length = 0;
    this.hexTiles.length = 0;
    this.trickTiles.length = 0;
    this.waypoints.length = 0;
    this.sweepers.length = 0;
    this.pendulums.length = 0;
    this.bumpers.length = 0;
    this.bouncePads.length = 0;
    this.checkpoints.length = 0;
    this.finishZone = null;
    this.crownTarget = null;
    this.time = 0;
    this.shiverClock = 0;
  }

  updateWorld(dt, callbacks = {}) {
    this.time += dt;

    for (const c of this.colliders) {
      if (c.move) {
        const prevX = c.x, prevY = c.y, prevZ = c.z;
        const p = Math.sin(this.time * c.move.speed + (c.move.phase || 0));
        c.x = c.baseX + (c.move.dx || 0) * p;
        c.y = c.baseY + (c.move.dy || 0) * p;
        c.z = c.baseZ + (c.move.dz || 0) * p;
        c.vx = (c.x - prevX) / dt;
        c.vy = (c.y - prevY) / dt;
        c.vz = (c.z - prevZ) / dt;
        if (c.mesh) c.mesh.position.set(c.x, c.y, c.z);
      }
      if (c.spin) {
        c.angle = (c.angle || 0) + c.spin * dt;
        if (c.mesh) c.mesh.rotation.y = c.angle;
      }
      if (c.conveyor && c.mesh?.material?.map) {
        c.mesh.material.map.offset.y -= c.conveyor.speed * dt * 0.14;
      }
    }

    for (const s of this.sweepers) {
      if (s.accel) {
        const sign = s.speed >= 0 ? 1 : -1;
        const nextMag = Math.min(s.maxSpeed || 2.6, Math.abs(s.speed) + s.accel * dt);
        s.speed = sign * nextMag;
      }
      s.angle += s.speed * dt;
      if (s.mesh) s.mesh.rotation.y = s.angle;
    }

    for (const p of this.pendulums) {
      p.swing = Math.sin(this.time * p.speed + p.phase) * p.maxAngle;
      if (p.mesh) p.mesh.rotation.z = p.swing;
    }

    for (const h of this.hexTiles) {
      if (h.state === 'triggered') {
        h.timer -= dt;
        if (h.mesh) {
          const pulse = Math.sin(this.time * 36) * 0.5 + 0.5;
          h.mesh.material.emissiveIntensity = 0.25 + pulse * 0.55;
          h.mesh.position.y = h.baseY - (0.62 - h.timer) * 0.18;
        }
        if (h.timer <= 0) {
          h.state = 'gone';
          h.fallVel = 0;
        }
      } else if (h.state === 'gone' && h.mesh && h.mesh.visible) {
        h.fallVel -= 26 * dt;
        h.mesh.position.y += h.fallVel * dt;
        h.mesh.rotation.x += dt * 2.2;
        if (h.mesh.position.y < this.killY - 4) {
          h.mesh.visible = false;
        }
      }
    }

    // Tile Trickery: clear highlight & blink before disappearing + flash memory + rhythm blink
    if (this.trickTiles.length > 0) {
      this.shiverClock -= dt;
      if (this.shiverClock <= 0) {
        this.shiverClock = 1.3;
        const fakes = this.trickTiles.filter((t) => t.mode === 'hidden' && !t.isReal && t.state === 'idle');
        for (let k = 0; k < 3 && fakes.length > 0; k++) {
          const pick = fakes[Math.floor(Math.random() * fakes.length)];
          pick.shiverTimer = 0.42;
        }
      }
      const memPhase = this.time % 5.2;
      const memFlashOn = memPhase < 1.85;
      for (const t of this.trickTiles) {
        if (t.mode === 'blink') {
          // Colour Call / Blink Bridge: clear highlight & rapid blink before vanishing!
          const cycle = (this.time + (t.phase || 0)) % (t.period || 4.8);
          const warnStart = (t.solidDur || 2.1);
          const goneStart = warnStart + (t.warnDur || 0.95);
          if (cycle < warnStart) {
            t.state = 'solid';
            if (t.mesh) { t.mesh.visible = true; t.mesh.position.y = t.baseY; t.mesh.rotation.set(0, 0, 0); }
            if (t.topMat) {
              t.topMat.color.setHex(t.baseColor);
              t.topMat.emissive.setHex(t.baseColor);
              t.topMat.emissiveIntensity = 0.25;
            }
          } else if (cycle < goneStart) {
            t.state = 'warning';
            const blink = Math.floor(this.time * 16) % 2 === 0;
            if (t.mesh) { t.mesh.visible = true; t.mesh.position.y = t.baseY - (blink ? 0.06 : 0); }
            if (t.topMat) {
              t.topMat.color.setHex(blink ? 0xffffff : 0xff2b6d);
              t.topMat.emissive.setHex(blink ? 0xff99cc : 0xff1457);
              t.topMat.emissiveIntensity = blink ? 0.95 : 0.65;
            }
          } else {
            t.state = 'broken';
            if (t.mesh) t.mesh.visible = false;
          }
          continue;
        }

        if (t.mode === 'memory' && t.isReal && t.state === 'idle' && t.topMat) {
          if (memFlashOn) {
            t.topMat.color.setHex(0x14f078);
            t.topMat.emissive.setHex(0x14f078);
            t.topMat.emissiveIntensity = 0.72;
          } else {
            t.topMat.color.setHex(t.baseColor);
            t.topMat.emissive.setHex(0x3a2099);
            t.topMat.emissiveIntensity = 0.18;
          }
        }

        if (t.state === 'idle' && t.shiverTimer > 0) {
          t.shiverTimer = Math.max(0, t.shiverTimer - dt);
          const blink = t.shiverTimer > 0 && Math.floor(this.time * 22) % 2 === 0;
          if (t.mesh) {
            const w = t.shiverTimer > 0 ? Math.sin(this.time * 52) * 0.075 : 0;
            t.mesh.rotation.z = w;
          }
          if (t.topMat) {
            t.topMat.emissive.setHex(blink ? 0xff4fa3 : 0x3a2099);
            t.topMat.emissiveIntensity = blink ? 0.55 : 0.18;
          }
        } else if (t.state === 'shaking') {
          t.timer -= dt;
          const blink = Math.floor(this.time * 26) % 2 === 0;
          if (t.topMat) {
            t.topMat.color.setHex(blink ? 0xffffff : 0xff2b6d);
            t.topMat.emissive.setHex(blink ? 0xff88cc : 0xff1457);
            t.topMat.emissiveIntensity = 0.95;
          }
          if (t.mesh) {
            t.mesh.rotation.z = Math.sin(this.time * 68) * 0.2;
            t.mesh.position.y = t.baseY - (0.32 - Math.max(0, t.timer)) * 0.5;
          }
          if (t.timer <= 0) {
            t.state = 'broken';
            t.fallVel = -2;
          }
        } else if (t.state === 'broken' && t.mesh && t.mesh.visible) {
          t.fallVel -= 32 * dt;
          t.mesh.position.y += t.fallVel * dt;
          t.mesh.rotation.x += dt * 4.5;
          t.mesh.rotation.z += dt * 2.8;
          if (t.mesh.position.y < this.killY - 6) t.mesh.visible = false;
        }
      }
    }

    if (this.crownTarget?.mesh) {
      this.crownTarget.y = this.crownTarget.baseY + Math.sin(this.time * 2.6) * 0.65;
      this.crownTarget.mesh.position.y = this.crownTarget.y;
      this.crownTarget.mesh.rotation.y += dt * 1.9;
    }

    if (callbacks.onTick) callbacks.onTick(this.time);
  }

  stepBeans(beans, dt, roundActive, callbacks = {}) {
    for (const b of beans) {
      if (b.eliminated || b.qualified) continue;

      if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);
      if (b.diveTimer > 0) {
        b.diveTimer -= dt;
        if (b.diveTimer <= 0) b.diving = false;
      }

      const wantJump = roundActive && b.input.jump && (!b.prevJump || (b.isPlayer && b.grounded));
      const wantDive = roundActive && b.input.dive && !b.prevDive;
      b.prevJump = b.input.jump;
      b.prevDive = b.input.dive;

      if (wantJump) b.jumpBuf = 0.22;
      else b.jumpBuf = Math.max(0, b.jumpBuf - dt);

      if (b.grounded) b.coyote = 0.16;
      else b.coyote = Math.max(0, b.coyote - dt);

      const canControl = roundActive && b.stunTimer <= 0 && !b.diving;

      if (canControl) {
        let ix = b.input.x;
        let iz = b.input.z;
        const mag = Math.hypot(ix, iz);
        if (mag > 1) { ix /= mag; iz /= mag; }

        const maxSpd = (b.maxSpeed || MAX_SPEED);
        const accel = b.grounded ? ACCEL : AIR_ACCEL;
        const targetVx = ix * maxSpd;
        const targetVz = iz * maxSpd;

        const dvx = targetVx - b.vel.x;
        const dvz = targetVz - b.vel.z;
        const dMag = Math.hypot(dvx, dvz);
        const maxDelta = accel * dt;
        if (dMag > maxDelta) {
          b.vel.x += (dvx / dMag) * maxDelta;
          b.vel.z += (dvz / dMag) * maxDelta;
        } else {
          b.vel.x = targetVx;
          b.vel.z = targetVz;
        }

        if (mag > 0.08) {
          const targetYaw = Math.atan2(ix, iz);
          let diff = targetYaw - b.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.yaw += diff * Math.min(1, dt * 14);
        }
      } else {
        const damp = b.grounded ? Math.pow(0.06, dt) : Math.pow(0.65, dt);
        b.vel.x *= damp;
        b.vel.z *= damp;
      }

      if (b.jumpBuf > 0 && b.coyote > 0 && (b.stunTimer <= 0 || b.isPlayer) && !b.diving) {
        b.vel.y = JUMP_VEL;
        b.grounded = false;
        b.coyote = 0;
        b.jumpBuf = 0;
        b.stunTimer = 0;
        b.visual.triggerSquash(1.24);
        if (b.isPlayer && callbacks.onJump) callbacks.onJump(b);
      }

      if (wantDive && b.stunTimer <= 0 && !b.diving) {
        b.diving = true;
        b.diveTimer = 0.42;
        const dx = Math.sin(b.yaw);
        const dz = Math.cos(b.yaw);
        b.vel.x = dx * DIVE_SPEED;
        b.vel.z = dz * DIVE_SPEED;
        b.vel.y = Math.max(b.vel.y, DIVE_UP);
        b.grounded = false;
        b.visual.triggerSquash(1.28);
        if (b.isPlayer && callbacks.onDive) callbacks.onDive(b);
      }

      b.vel.y += GRAVITY * dt;
      b.vel.y = Math.max(b.vel.y, -38);

      const prevY = b.pos.y;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;

      const wasGrounded = b.grounded;
      b.grounded = false;

      this.resolveWorldCollisions(b, prevY, dt, callbacks);

      if (!wasGrounded && b.grounded) {
        b.visual.triggerSquash(0.76);
      }

      for (const cp of this.checkpoints) {
        const hitArea = cp.d
          ? (Math.abs(b.pos.x - cp.x) <= cp.w * 0.5 && Math.abs(b.pos.z - cp.z) <= cp.d * 0.5 && b.pos.y > cp.y - 3)
          : (b.pos.z <= cp.z && b.pos.y > cp.y - 3 && cp.z < b.checkpoint.z);
        if (hitArea && (!cp.order || cp.order > (b.cpOrder || 0))) {
          if (cp.order) b.cpOrder = cp.order;
          b.checkpoint.set(
            cp.x + (Math.random() - 0.5) * Math.min(6, cp.w * 0.4),
            cp.y + 1.4,
            cp.z + (Math.random() - 0.5) * Math.min(4, (cp.d || 2) * 0.3)
          );
        }
      }

      if (roundActive && this.finishZone) {
        const fz = this.finishZone;
        if (
          Math.abs(b.pos.x - fz.x) < fz.hw &&
          Math.abs(b.pos.z - fz.z) < fz.hd &&
          b.pos.y > fz.y - 2 && b.pos.y < fz.y + 6
        ) {
          if (callbacks.onQualify) callbacks.onQualify(b);
        }
      }

      if (roundActive && this.crownTarget) {
        const cr = this.crownTarget;
        const dist = Math.hypot(b.pos.x - cr.x, (b.pos.y + 0.9) - cr.y, b.pos.z - cr.z);
        if (dist < 1.65) {
          if (callbacks.onCrownGrab) callbacks.onCrownGrab(b);
        }
      }

      if (b.pos.y < this.killY) {
        if (callbacks.onFall) callbacks.onFall(b);
      }
    }

    this.resolveBeanCollisions(beans);
  }

  resolveWorldCollisions(b, prevY, dt, callbacks) {
    for (const c of this.colliders) {
      if (c.type === 'parallelogram') {
        const minZ = Math.min(c.z1, c.z2) - BEAN_RADIUS * 0.45;
        const maxZ = Math.max(c.z1, c.z2) + BEAN_RADIUS * 0.45;
        if (b.pos.z < minZ || b.pos.z > maxZ) continue;
        const t = THREE.MathUtils.clamp((b.pos.z - c.z1) / (c.z2 - c.z1), 0, 1);
        const cx = c.x1 + (c.x2 - c.x1) * t;
        if (Math.abs(b.pos.x - cx) > c.hw + BEAN_RADIUS * 0.45) continue;
        const topY = c.y + c.hy;
        if (prevY >= topY - 0.55 && b.pos.y <= topY + 0.08 && b.vel.y <= 2) {
          b.pos.y = topY;
          b.vel.y = 0;
          b.grounded = true;
        }
        continue;
      }

      if (c.type === 'box') {
        if (c.rotY) {
          const cos = Math.cos(c.rotY), sin = Math.sin(c.rotY);
          const relX = b.pos.x - c.x;
          const relZ = b.pos.z - c.z;
          const lx = relX * cos - relZ * sin;
          const lz = relX * sin + relZ * cos;
          const maxX = c.hx + BEAN_RADIUS;
          const maxZ = c.hz + BEAN_RADIUS;
          if (Math.abs(lx) > maxX || Math.abs(lz) > maxZ) continue;
          const topY = c.y + c.hy;
          const botY = c.y - c.hy;
          if (prevY >= topY - 0.55 && b.pos.y <= topY + 0.08 && b.vel.y <= 2) {
            b.pos.y = topY;
            b.vel.y = 0;
            b.grounded = true;
            continue;
          }
          if (b.pos.y + BEAN_HEIGHT > botY + 0.1 && b.pos.y < topY - 0.25) {
            const dxL = lx + maxX;
            const dxR = maxX - lx;
            const dzF = lz + maxZ;
            const dzB = maxZ - lz;
            const m = Math.min(dxL, dxR, dzF, dzB);
            let nlx = lx, nlz = lz;
            if (m === dxL) nlx = -maxX;
            else if (m === dxR) nlx = maxX;
            else if (m === dzF) nlz = -maxZ;
            else nlz = maxZ;
            b.pos.x = c.x + (nlx * cos + nlz * sin);
            b.pos.z = c.z + (-nlx * sin + nlz * cos);
          }
          continue;
        }

        const minX = c.x - c.hx - BEAN_RADIUS;
        const maxX = c.x + c.hx + BEAN_RADIUS;
        const minZ = c.z - c.hz - BEAN_RADIUS;
        const maxZ = c.z + c.hz + BEAN_RADIUS;
        if (b.pos.x < minX || b.pos.x > maxX || b.pos.z < minZ || b.pos.z > maxZ) continue;

        let topY = c.y + c.hy;
        if (c.slopeZ) {
          const t = THREE.MathUtils.clamp((b.pos.z - (c.z - c.hz)) / (c.hz * 2), 0, 1);
          topY = c.y + c.hy + (1 - t) * c.slopeZ;
        }
        const botY = c.y - c.hy;

        if (prevY >= topY - 0.55 && b.pos.y <= topY + 0.08 && b.vel.y <= 2) {
          b.pos.y = topY;
          b.vel.y = 0;
          b.grounded = true;
          if (c.vx) b.pos.x += c.vx * dt;
          if (c.vz) b.pos.z += c.vz * dt;
          if (c.conveyor) {
            b.pos.x += c.conveyor.dx * c.conveyor.speed * dt;
            b.pos.z += c.conveyor.dz * c.conveyor.speed * dt;
          }
          continue;
        }

        if (b.pos.y + BEAN_HEIGHT > botY + 0.1 && b.pos.y < topY - 0.25) {
          const dxL = b.pos.x - minX;
          const dxR = maxX - b.pos.x;
          const dzF = b.pos.z - minZ;
          const dzB = maxZ - b.pos.z;
          const m = Math.min(dxL, dxR, dzF, dzB);
          if (m === dxL) { b.pos.x = minX; if (b.vel.x > 0) b.vel.x = 0; }
          else if (m === dxR) { b.pos.x = maxX; if (b.vel.x < 0) b.vel.x = 0; }
          else if (m === dzF) { b.pos.z = minZ; if (b.vel.z > 0) b.vel.z = 0; }
          else { b.pos.z = maxZ; if (b.vel.z < 0) b.vel.z = 0; }
        }
      } else if (c.type === 'cylinder') {
        const dx = b.pos.x - c.x;
        const dz = b.pos.z - c.z;
        const dist = Math.hypot(dx, dz);
        const topY = c.y + c.hy;
        if (dist <= c.r + BEAN_RADIUS * 0.55) {
          if (prevY >= topY - 0.5 && b.pos.y <= topY + 0.08 && b.vel.y <= 2) {
            b.pos.y = topY;
            b.vel.y = 0;
            b.grounded = true;
            if (c.spin) {
              const ang = c.spin * dt;
              const cos = Math.cos(ang), sin = Math.sin(ang);
              const rx = dx * cos + dz * sin;
              const rz = -dx * sin + dz * cos;
              b.pos.x = c.x + rx;
              b.pos.z = c.z + rz;
            }
          }
        }
      }
    }

    // Tile Trickery tiles (Hidden Path, Flash Memory, Colour Call / Blink Bridge)
    for (const t of this.trickTiles) {
      if (t.state === 'broken') continue;
      if (Math.abs(b.pos.x - t.x) > t.hx + BEAN_RADIUS * 0.45) continue;
      if (Math.abs(b.pos.z - t.z) > t.hz + BEAN_RADIUS * 0.45) continue;
      const topY = t.y + 0.18;
      if (prevY >= topY - 0.5 && b.pos.y <= topY + 0.1 && b.vel.y <= 2) {
        if (t.mode === 'blink') {
          b.pos.y = topY;
          b.vel.y = 0;
          b.grounded = true;
        } else if (t.isReal) {
          b.pos.y = topY;
          b.vel.y = 0;
          b.grounded = true;
          if (t.state === 'idle') {
            t.state = 'revealed';
            if (t.topMat) {
              t.topMat.color.setHex(0x14f078);
              t.topMat.emissive.setHex(0x14f078);
              t.topMat.emissiveIntensity = 0.75;
            }
            if (b.isPlayer && callbacks.onTileStep) callbacks.onTileStep(t, true);
          }
        } else {
          if (t.state === 'idle') {
            t.state = 'shaking';
            t.timer = 0.30;
            if (b.isPlayer && callbacks.onTileStep) callbacks.onTileStep(t, false);
          }
          // Brief hold while blinking so tapping forward lets you jump back!
          if (t.state === 'shaking' && t.timer > 0.14) {
            b.pos.y = topY;
            b.vel.y = 0;
            b.grounded = true;
          }
        }
      }
    }

    for (const h of this.hexTiles) {
      if (h.state === 'gone') continue;
      const dx = b.pos.x - h.x;
      const dz = b.pos.z - h.z;
      if (dx * dx + dz * dz > (h.r + 0.25) * (h.r + 0.25)) continue;
      const topY = h.y + 0.18;
      if (prevY >= topY - 0.45 && b.pos.y <= topY + 0.08 && b.vel.y <= 1.5) {
        b.pos.y = topY;
        b.vel.y = 0;
        b.grounded = true;
        if (h.state === 'solid') {
          h.state = 'triggered';
          h.timer = 0.62;
          if (b.isPlayer && callbacks.onTileStep) callbacks.onTileStep(h);
        }
      }
    }

    for (const pad of this.bouncePads) {
      const dist = Math.hypot(b.pos.x - pad.x, b.pos.z - pad.z);
      if (dist < pad.r + 0.25 && Math.abs(b.pos.y - pad.y) < 0.75) {
        b.vel.y = pad.forceY || 21;
        b.vel.z += pad.forceZ || -5;
        b.grounded = false;
        b.visual.triggerSquash(1.35);
        if (b.isPlayer && callbacks.onBounce) callbacks.onBounce(b, pad);
      }
    }

    for (const bmp of this.bumpers) {
      if (b.pos.y + BEAN_HEIGHT < bmp.y - 0.2 || b.pos.y > bmp.y + bmp.h + 0.2) continue;
      const dx = b.pos.x - bmp.x;
      const dz = b.pos.z - bmp.z;
      const dist = Math.hypot(dx, dz);
      const minD = bmp.r + BEAN_RADIUS;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        b.pos.x = bmp.x + nx * (minD + 0.05);
        b.pos.z = bmp.z + nz * (minD + 0.05);
        const knock = bmp.force || 15;
        b.vel.x = nx * knock;
        b.vel.z = nz * knock;
        b.vel.y = Math.max(b.vel.y, 6.2);
        b.stunTimer = Math.max(b.stunTimer, 0.28);
        b.visual.triggerSquash(0.7);
        if (callbacks.onBonk) callbacks.onBonk(b, bmp.x, bmp.y + 1, bmp.z);
      }
    }

    if (callbacks.hazardsActive === false) return;

    for (const s of this.sweepers) {
      const barMinY = s.hitMinY ?? (s.y - s.radius);
      const barMaxY = s.hitMaxY ?? (s.y + s.radius);
      if (b.pos.y + BEAN_HEIGHT < barMinY || b.pos.y > barMaxY) continue;
      const cos = Math.cos(-s.angle), sin = Math.sin(-s.angle);
      const relX = b.pos.x - s.x;
      const relZ = b.pos.z - s.z;
      const lx = relX * cos - relZ * sin;
      const lz = relX * sin + relZ * cos;
      const minX = s.oneSided ? (s.innerLen ?? 0) : -s.halfLen;
      const maxX = s.halfLen;
      if (lx > minX - BEAN_RADIUS && lx < maxX + BEAN_RADIUS && Math.abs(lz) < s.radius + BEAN_RADIUS) {
        const sign = s.speed >= 0 ? 1 : -1;
        // Tangential sweep direction in world space for +X local bar rotating by +angle around Y
        const tx = -Math.sin(s.angle) * sign * (lx >= 0 ? 1 : -1);
        const tz = -Math.cos(s.angle) * sign * (lx >= 0 ? 1 : -1);
        const rDist = Math.hypot(relX, relZ) || 1;
        const knock = s.knock || 16;
        b.vel.x = tx * knock + (relX / rDist) * 5.5;
        b.vel.z = tz * knock + (relZ / rDist) * 5.5;
        b.vel.y = Math.max(b.vel.y, 7.2);
        b.stunTimer = 0.42;
        b.visual.triggerSquash(0.68);
        if (callbacks.onBonk) callbacks.onBonk(b, b.pos.x, b.pos.y + 0.8, b.pos.z);
      }
    }

    for (const p of this.pendulums) {
      const headX = p.x + Math.sin(p.swing) * p.armLen;
      const headY = p.pivotY - Math.cos(p.swing) * p.armLen;
      const dist = Math.hypot(b.pos.x - headX, (b.pos.y + 0.8) - headY, b.pos.z - p.z);
      if (dist < p.headR + BEAN_RADIUS) {
        const dir = Math.cos(this.time * p.speed + p.phase) >= 0 ? 1 : -1;
        b.vel.x = dir * 18;
        b.vel.z += (b.pos.z - p.z) * 5;
        b.vel.y = 8.5;
        b.stunTimer = 0.48;
        b.visual.triggerSquash(0.65);
        if (callbacks.onBonk) callbacks.onBonk(b, headX, headY, p.z);
      }
    }
  }

  resolveBeanCollisions(beans) {
    this.grid.clear();
    const cellSize = 1.4;
    for (const b of beans) {
      if (b.eliminated || b.qualified) continue;
      const cx = Math.floor(b.pos.x / cellSize);
      const cz = Math.floor(b.pos.z / cellSize);
      const key = (cx << 16) ^ cz;
      let bucket = this.grid.get(key);
      if (!bucket) { bucket = []; this.grid.set(key, bucket); }
      bucket.push(b);
    }

    const minDist = BEAN_RADIUS * 1.88;
    const minDistSq = minDist * minDist;

    for (const a of beans) {
      if (a.eliminated || a.qualified) continue;
      const cx = Math.floor(a.pos.x / cellSize);
      const cz = Math.floor(a.pos.z / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const bucket = this.grid.get(((cx + ox) << 16) ^ (cz + oz));
          if (!bucket) continue;
          for (const b of bucket) {
            if (b.id <= a.id) continue;
            if (Math.abs(a.pos.y - b.pos.y) > 1.35) continue;
            const dx = b.pos.x - a.pos.x;
            const dz = b.pos.z - a.pos.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < minDistSq && dSq > 0.0001) {
              const d = Math.sqrt(dSq);
              const overlap = (minDist - d) * 0.5;
              const nx = dx / d;
              const nz = dz / d;
              a.pos.x -= nx * overlap;
              a.pos.z -= nz * overlap;
              b.pos.x += nx * overlap;
              b.pos.z += nz * overlap;
              const push = 1.6;
              a.vel.x -= nx * push;
              a.vel.z -= nz * push;
              b.vel.x += nx * push;
              b.vel.z += nz * push;
            }
          }
        }
      }
    }
  }
}
