// 59 lively AI Bot brains with curated cute names, personality traits, obstacle dodging, and survival AI

const CUTE_BEAN_NAMES = [
  'Cool Bean', 'Sir Wobbles', 'Roly Poly', 'Beanstalk', 'Keen Bean', 'Razzle Dazzle',
  'Podium Pat', 'Broad Bean', 'Lean Bean', 'Jelly Roll', 'Captain Boing', 'Mochi Pop',
  'Wobble King', 'Sprout Scout', 'Butter Bean', 'Pinto Bean', 'Garbanzo', 'Snap Pea',
  'Fava Flava', 'Lima Lou', 'Mung Bean', 'Pudding Pop', 'Marshmallow', 'Turbo Tater',
  'Waffle Cone', 'Bouncy Betty', 'Dizzy Dot', 'Sunny Side', 'Flip Flop', 'Peppy Pea',
  'Zesty Zeke', 'Silly Goose', 'Mighty Mochi', 'Fluffy Puff', 'Zippy Zap', 'Cheeky Pete',
  'Lucky Duck', 'Fizzy Lizzy', 'Jolly Ollie', 'Noodle', 'Biscuit', 'Pancake',
  'Muffin Top', 'Tater Tot', 'Peanut', 'Cashew', 'Pistachio', 'Wobbly Walt',
  'Pebble', 'Bloop', 'Nifty Nugget', 'Jumpy Joe', 'Tumble Tim', 'Chilli Willy',
  'Gummy Bear', 'Wiggle Worm', 'Boba Pop', 'Berry Bounce', 'Toastie', 'Oh No'
];

let shuffledNames = [...CUTE_BEAN_NAMES];

export function shuffleBotNames() {
  shuffledNames = [...CUTE_BEAN_NAMES];
  for (let i = shuffledNames.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledNames[i], shuffledNames[j]] = [shuffledNames[j], shuffledNames[i]];
  }
}

export function generateBotName(index) {
  return shuffledNames[(index - 1 + shuffledNames.length) % shuffledNames.length];
}

export class BotBrain {
  constructor(bean) {
    this.bean = bean;
    const skill = Math.random();
    this.bean.maxSpeed = 9.2 + skill * 2.15;
    this.laneBias = (Math.random() - 0.5) * 11;
    this.rethinkTimer = Math.random() * 0.4;
    this.targetX = this.laneBias;
    this.jumpSkill = 0.35 + skill * 0.55;
    this.hexTarget = null;
  }

  update(dt, physics, levelType) {
    const b = this.bean;
    if (b.eliminated || b.qualified) {
      b.input.x = 0; b.input.z = 0; b.input.jump = false; b.input.dive = false;
      return;
    }

    this.rethinkTimer -= dt;
    b.input.jump = false;
    b.input.dive = false;

    if (levelType === 'survival') {
      this.updateHexSurvival(dt, physics);
    } else if (levelType === 'final') {
      this.updateCrownClimb(dt, physics);
    } else {
      this.updateRace(dt, physics);
    }
  }

  updateRace(dt, physics) {
    const b = this.bean;

    // Multi-stage waypoint pathing (used by Tile Trickery's sweeping U/zigzag layout!)
    if (physics.waypoints && physics.waypoints.length > 0) {
      if (this.wpIdx === undefined || b.pos.z > 2) this.wpIdx = 0;
      const wp = physics.waypoints[Math.min(this.wpIdx, physics.waypoints.length - 1)];
      const distWp = Math.hypot(wp.x - b.pos.x, wp.z - b.pos.z);
      if (distWp < 5.2 && this.wpIdx < physics.waypoints.length - 1) {
        this.wpIdx++;
      }
      const cur = physics.waypoints[Math.min(this.wpIdx, physics.waypoints.length - 1)];
      let tx = cur.x + (this.laneBias * 0.28);
      let tz = cur.z;

      const dirX = cur.x - b.pos.x;
      const dirZ = cur.z - b.pos.z;
      const dirLen = Math.hypot(dirX, dirZ) || 1;
      const fx = dirX / dirLen, fz = dirZ / dirLen;
      let bestTile = null;
      let bestScore = -Infinity;
      for (const t of physics.trickTiles) {
        if (t.state !== 'revealed' && t.state !== 'solid') continue;
        const dx = t.x - b.pos.x, dz = t.z - b.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.8 || d > 5.8) continue;
        const dot = (dx * fx + dz * fz) / d;
        if (dot > 0.55) {
          const score = dot * 3 - d * 0.25 + (t.state === 'revealed' ? 2.5 : 0);
          if (score > bestScore) { bestScore = score; bestTile = t; }
        }
      }
      if (bestTile) { tx = bestTile.x; tz = bestTile.z; }

      const dx = tx - b.pos.x;
      const dz = tz - b.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      b.input.x = dx / len;
      b.input.z = dz / len;
      if (b.grounded && Math.random() < 0.015) b.input.jump = true;
      return;
    }

    if (this.rethinkTimer <= 0) {
      this.rethinkTimer = 0.25 + Math.random() * 0.45;
      this.targetX = this.laneBias * 0.72 + (Math.random() - 0.5) * 3.5;
      if (physics.finishZone) {
        const distToFinish = b.pos.z - physics.finishZone.z;
        if (distToFinish < 22) {
          this.targetX = physics.finishZone.x + (Math.random() - 0.5) * 4;
        }
      }
    }

    let dx = this.targetX - b.pos.x;
    let dz = -1;

    // Steer onto the left or right angled floating pathway when approaching separated twin spinning discs
    for (const c of physics.colliders) {
      if (c.type === 'cylinder' && Math.abs(c.x) > 5.5) {
        const dzDisc = c.z - b.pos.z;
        if (dzDisc < 4 && dzDisc > -14) {
          const desiredSide = (this.laneBias >= 0 ? 1 : -1) * Math.abs(c.x);
          dx = desiredSide - b.pos.x;
          break;
        }
      }
    }

    for (const bmp of physics.bumpers) {
      const bz = bmp.z - b.pos.z;
      if (bz < 0 && bz > -4.8) {
        const bx = b.pos.x - bmp.x;
        if (Math.abs(bx) < bmp.r + 1.5) {
          dx += (bx >= 0 ? 1 : -1) * 5.5;
        }
      }
    }

    for (const s of physics.sweepers) {
      const dist = Math.hypot(b.pos.x - s.x, b.pos.z - s.z);
      if (dist < s.halfLen + 0.6 && Math.abs(b.pos.y - s.y) < 1.2) {
        if (b.grounded && Math.random() < this.jumpSkill * 0.22) {
          b.input.jump = true;
        }
      }
    }

    if (b.grounded && Math.random() < 0.012) {
      b.input.jump = true;
    }

    const len = Math.hypot(dx * 0.35, dz);
    b.input.x = (dx * 0.35) / len;
    b.input.z = dz / len;
  }

  updateHexSurvival(dt, physics) {
    // Sweeper Ring AI: stay comfortably on the ring and time jumps over the low green bar
    const b = this.bean;
    if (this.rethinkTimer <= 0) {
      this.rethinkTimer = 0.25 + Math.random() * 0.35;
      this.ringRadius = 7.2 + Math.random() * 4.6;
      this.orbitDir = Math.random() < 0.5 ? 1 : -1;
    }

    const r = Math.hypot(b.pos.x, b.pos.z) || 1;
    const nx = b.pos.x / r;
    const nz = b.pos.z / r;
    const targetR = this.ringRadius || 9.5;
    // Radial pull back toward safe mid-ring + gentle orbit
    const radialPull = (targetR - r) * 0.45;
    const tx = -nz * (this.orbitDir || 1) * 0.45;
    const tz = nx * (this.orbitDir || 1) * 0.45;

    let ix = nx * radialPull + tx;
    let iz = nz * radialPull + tz;
    const len = Math.hypot(ix, iz) || 1;
    b.input.x = ix / len;
    b.input.z = iz / len;

    // Detect approaching low sweeper bar (y < 1.5) and jump over it!
    for (const s of physics.sweepers) {
      if (s.y > 1.6) continue; // Ignore high pink overhead beam
      const cos = Math.cos(-s.angle), sin = Math.sin(-s.angle);
      const lx = b.pos.x * cos - b.pos.z * sin;
      const lz = b.pos.x * sin + b.pos.z * cos;
      if (lx > 2.5 && lx < s.halfLen + 0.5) {
        // Approaching side depends on sweep direction
        const approaching = s.speed > 0 ? (lz < 0 && lz > -3.6) : (lz > 0 && lz < 3.6);
        if (approaching && b.grounded && Math.random() < this.jumpSkill * 0.36) {
          b.input.jump = true;
        }
      }
    }
  }

  updateCrownClimb(dt, physics) {
    const b = this.bean;
    if (physics.crownTarget) {
      const cr = physics.crownTarget;
      const distZ = b.pos.z - cr.z;
      if (distZ < 14) {
        const dx = cr.x - b.pos.x;
        const dz = cr.z - b.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        b.input.x = dx / dist;
        b.input.z = dz / dist;
        if (dist < 4.5 && b.grounded && Math.random() < 0.28) {
          b.input.jump = true;
        }
        return;
      }
    }
    this.updateRace(dt, physics);
  }
}
