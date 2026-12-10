import * as CANNON from "cannon-es";

const WINDOW = { halfW: 0.6, halfH: 0.5, centerY: 1.5 };
const CEILING_Y = 3;
const SOLVER_ITERATIONS = 12;
const FIXED_STEP = 1 / 120;
const MAX_SUB_STEPS = 4;
const MAX_DT = 0.033;
const IMPACT_THRESHOLD = 0.5;

export class GameCasePhysics {
  constructor(bounds, colliders) {
    this.bounds = bounds;
    this.colliders = colliders || [];

    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    this.world.solver.iterations = SOLVER_ITERATIONS;

    const def = this.world.defaultContactMaterial;
    def.friction = 0.8;
    def.restitution = 0.03;
    def.contactEquationStiffness = 1e9;
    def.contactEquationRelaxation = 4;

    this.timeScale = 1;
    this.timeScaleTarget = 1;
    this.trackBodies = [];
    this.trackPrev = [];
    this.partitions = [];
    this.colliderBoxes = [];
    this.defaultFriction = 0.8;
    this.defaultRestitution = 0.03;
    this.MAX_BODY_SPEED = 6;
    this.bodyHalf = { x: 0, y: 0, z: 0 };
    this.onImpact = null;
    this.impactThreshold = IMPACT_THRESHOLD;
    this.handleCollide = (event) => {
      const fn = this.onImpact;
      if (!fn) return;
      const contact = event.contact;
      const strength =
        contact && typeof contact.getImpactVelocityAlongNormal === "function"
          ? Math.abs(contact.getImpactVelocityAlongNormal())
          : 0;
      if (strength < this.impactThreshold) return;
      fn(event.body, event.target, strength);
    };
    this.world.addEventListener("collide", this.handleCollide);

    this.setupWalls();
    this.setupColliders();
    this.setupPartitions();
  }

  setupPartitions() {
    this.partitions.length = 0;
    for (let i = 0; i < this.colliderBoxes.length; i++) {
      const col = this.colliderBoxes[i];
      if (col.label !== "partition") continue;
      this.partitions.push({
        x: col.cx,
        half: 0.05,
        z0: col.minZ,
        z1: col.maxZ,
      });
    }
  }

  bodyHalfSize(body) {
    const shape = body.shapes && body.shapes[0];
    const half = this.bodyHalf;
    if (shape && shape.halfExtents) {
      half.x = shape.halfExtents.x;
      half.y = shape.halfExtents.y;
      half.z = shape.halfExtents.z;
      return half;
    }
    if (shape && typeof shape.radius === "number") {
      const r = shape.radius;
      half.x = r;
      half.y = r;
      half.z = r;
      return half;
    }
    half.x = 0.05;
    half.y = 0.05;
    half.z = 0.05;
    return half;
  }

  setupWalls() {
    const b = this.bounds;
    const shape = new CANNON.Plane();

    const floor = new CANNON.Body({ mass: 0 });
    floor.addShape(shape);
    floor.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    this.world.addBody(floor);

    const ceil = new CANNON.Body({ mass: 0 });
    ceil.addShape(shape);
    ceil.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI / 2);
    ceil.position.set(0, CEILING_Y, 0);
    this.world.addBody(ceil);

    const left = new CANNON.Body({ mass: 0 });
    left.addShape(shape);
    left.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 2);
    left.position.set(b.minX, 1.5, 0);
    this.world.addBody(left);

    const right = new CANNON.Body({ mass: 0 });
    right.addShape(shape);
    right.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -Math.PI / 2);
    right.position.set(b.maxX, 1.5, 0);
    this.world.addBody(right);

    const back = new CANNON.Body({ mass: 0 });
    back.addShape(shape);
    back.position.set(0, 1.5, b.minZ);
    this.world.addBody(back);

    const winHalfW = WINDOW.halfW;
    const winHalfH = WINDOW.halfH;
    const winCenterY = WINDOW.centerY;
    const winBottom = winCenterY - winHalfH;
    const winTop = winCenterY + winHalfH;
    const winLeft = -winHalfW;
    const winRight = winHalfW;
    const wallZ = b.maxZ;
    const wallThick = 0.05;
    const addSeg = (cx, cy, hx, hy) => {
      const body = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Box(new CANNON.Vec3(hx, hy, wallThick)),
      });
      body.position.set(cx, cy, wallZ);
      this.world.addBody(body);
    };
    addSeg(0, winBottom / 2, 5, winBottom / 2);
    addSeg(0, (winTop + CEILING_Y) / 2, 5, (CEILING_Y - winTop) / 2);
    addSeg(
      (b.minX + winLeft) / 2,
      winCenterY,
      (winLeft - b.minX) / 2,
      winHalfH,
    );
    addSeg(
      (winRight + b.maxX) / 2,
      winCenterY,
      (b.maxX - winRight) / 2,
      winHalfH,
    );
  }

  setupColliders() {
    this.colliderBoxes.length = 0;
    for (let i = 0; i < this.colliders.length; i++) {
      const col = this.colliders[i];
      const halfX = (col.max.x - col.min.x) / 2;
      const halfY = (col.max.y - col.min.y) / 2;
      const halfZ = (col.max.z - col.min.z) / 2;
      if (halfX <= 0 || halfY <= 0 || halfZ <= 0) continue;
      const cx = (col.min.x + col.max.x) / 2;
      const cy = (col.min.y + col.max.y) / 2;
      const cz = (col.min.z + col.max.z) / 2;
      const body = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Box(new CANNON.Vec3(halfX, halfY, halfZ)),
      });
      body.position.set(cx, cy, cz);
      this.world.addBody(body);
      this.colliderBoxes.push({
        label: col.label,
        halfX,
        halfY,
        halfZ,
        cx,
        cy,
        cz,
        minZ: col.min.z,
        maxZ: col.max.z,
      });
    }
  }

  createBody(position, size, mass) {
    const body = new CANNON.Body({
      mass,
      shape: new CANNON.Box(
        new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2),
      ),
      position: new CANNON.Vec3(position.x, position.y, position.z),
      linearDamping: 0.25,
      angularDamping: 0.4,
      sleepSpeedLimit: 0.05,
      sleepTimeLimit: 0.5,
    });
    this.world.addBody(body);
    return body;
  }

  removeBody(body) {
    this.world.removeBody(body);
  }

  setGravityScale(scale) {
    this.world.gravity.set(0, -9.82 * scale, 0);
  }

  setTimeScale(scale) {
    this.timeScaleTarget = scale;
  }

  setImpactListener(fn) {
    this.onImpact = typeof fn === "function" ? fn : null;
  }

  setRubberRoom(enabled) {
    const mat = this.world.defaultContactMaterial;
    if (enabled) {
      mat.restitution = 1.3;
      mat.friction = 0.1;
    } else {
      mat.restitution = this.defaultRestitution;
      mat.friction = this.defaultFriction;
    }
  }

  update(gameCases, delta, ballBody) {
    this.timeScale +=
      (this.timeScaleTarget - this.timeScale) * Math.min(1, delta * 8);
    this.trackBodies.length = 0;

    for (let i = 0; i < gameCases.length; i++) {
      const gameCase = gameCases[i];
      if (gameCase.grabbed || !gameCase.body) continue;
      this.track(gameCase.body);
    }
    if (ballBody && ballBody.type !== CANNON.Body.KINEMATIC) {
      this.track(ballBody);
    }

    let anyAwake = false;
    if (ballBody && ballBody.sleepState === 0) anyAwake = true;

    for (let i = 0; i < gameCases.length; i++) {
      const gameCase = gameCases[i];
      const body = gameCase.body;
      if (!body) continue;
      if (!gameCase.grabbed && !anyAwake && body.sleepState === 0) {
        anyAwake = true;
      }
      if (!gameCase.grabbed) continue;
      if (body.type !== CANNON.Body.KINEMATIC) {
        body.type = CANNON.Body.KINEMATIC;
        body.velocity.set(0, 0, 0);
        body.angularVelocity.set(0, 0, 0);
        body.allowSleep = false;
        body.wakeUp();
      }
      const mesh = gameCase.mesh;
      body.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
      body.quaternion.set(
        mesh.quaternion.x,
        mesh.quaternion.y,
        mesh.quaternion.z,
        mesh.quaternion.w,
      );
    }

    if (anyAwake) {
      const stepped = Math.min(delta, MAX_DT) * this.timeScale;
      this.world.step(FIXED_STEP, stepped, MAX_SUB_STEPS);
    }

    this.constrainTracked();

    for (let i = 0; i < gameCases.length; i++) {
      const gameCase = gameCases[i];
      if (gameCase.grabbed || !gameCase.body) continue;
      const body = gameCase.body;
      const mesh = gameCase.mesh;
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(
        body.quaternion.x,
        body.quaternion.y,
        body.quaternion.z,
        body.quaternion.w,
      );
      gameCase.pos.copy(mesh.position);
    }
  }

  track(body) {
    const i = this.trackBodies.length;
    let prev = this.trackPrev[i];
    if (!prev) {
      prev = { x: 0, z: 0 };
      this.trackPrev[i] = prev;
    }
    prev.x = body.position.x;
    prev.z = body.position.z;
    this.trackBodies.push(body);
  }

  constrainTracked() {
    const b = this.bounds;
    const maxSpeed = this.MAX_BODY_SPEED;
    const winHalfW = WINDOW.halfW;
    const winHalfH = WINDOW.halfH;
    const winCenterY = WINDOW.centerY;
    const winBottom = winCenterY - winHalfH;
    const winTop = winCenterY + winHalfH;

    for (let i = 0; i < this.trackBodies.length; i++) {
      const body = this.trackBodies[i];
      if (body.type === CANNON.Body.KINEMATIC) continue;
      const half = this.bodyHalfSize(body);
      const p = body.position;
      const v = body.velocity;
      const prev = this.trackPrev[i];

      for (let j = 0; j < this.partitions.length; j++) {
        const wall = this.partitions[j];
        const zOverlaps = p.z + half.z > wall.z0 && p.z - half.z < wall.z1;
        if (!zOverlaps) continue;
        const prevSide = prev.x < wall.x ? -1 : 1;
        const curSide = p.x < wall.x ? -1 : 1;
        if (prevSide === curSide) continue;
        p.x = wall.x + prevSide * (wall.half + half.x + 0.02);
        v.x = prevSide * Math.abs(v.x) * 0.3;
        body.wakeUp();
      }

      if (p.x < b.minX) {
        p.x = b.minX + half.x + 0.02;
        v.x = Math.abs(v.x) * 0.2;
      } else if (p.x > b.maxX) {
        p.x = b.maxX - half.x - 0.02;
        v.x = -Math.abs(v.x) * 0.2;
      }
      if (p.z < b.minZ) {
        p.z = b.minZ + half.z + 0.02;
        v.z = Math.abs(v.z) * 0.2;
      } else if (p.z > b.maxZ) {
        const isSmall = half.x < 0.18 && half.z < 0.18 && half.y < 0.22;
        const inWindowX = p.x > -winHalfW + half.x && p.x < winHalfW - half.x;
        const inWindowY = p.y > winBottom + half.y && p.y < winTop - half.y;
        if (isSmall && inWindowX && inWindowY) {
          const maxInside = b.maxZ + 0.3;
          if (p.z > maxInside - half.z) {
            p.z = maxInside - half.z - 0.01;
            v.z = -Math.abs(v.z) * 0.2;
          }
        } else {
          p.z = b.maxZ - half.z - 0.02;
          v.z = -Math.abs(v.z) * 0.2;
        }
      }
      if (p.y < 0) {
        p.y = half.y + 0.02;
        v.y = Math.max(v.y, 0);
      } else if (p.y > CEILING_Y) {
        p.y = CEILING_Y - half.y;
        v.y = -Math.abs(v.y) * 0.2;
      }

      const cap = body.maxSpeed || maxSpeed;
      const lenSq = v.x * v.x + v.y * v.y + v.z * v.z;
      if (lenSq > cap * cap) {
        const k = cap / Math.sqrt(lenSq);
        v.x *= k;
        v.y *= k;
        v.z *= k;
      } else if (cap > maxSpeed && lenSq < maxSpeed * maxSpeed) {
        body.maxSpeed = maxSpeed;
      }

      if (!body.collisionResponse) continue;
      for (let j = 0; j < this.colliderBoxes.length; j++) {
        const col = this.colliderBoxes[j];
        const ox = half.x + col.halfX - Math.abs(p.x - col.cx);
        const oy = half.y + col.halfY - Math.abs(p.y - col.cy);
        const oz = half.z + col.halfZ - Math.abs(p.z - col.cz);
        if (ox <= 0 || oy <= 0 || oz <= 0) continue;
        let choose = "x";
        let min = ox;
        if (oz < min) {
          choose = "z";
          min = oz;
        }
        if (oy < min && p.y >= col.cy) {
          choose = "y";
          min = oy;
        }
        if (choose === "x") {
          p.x =
            p.x < col.cx
              ? col.cx - col.halfX - half.x - 0.02
              : col.cx + col.halfX + half.x + 0.02;
          v.x *= 0.2;
        } else if (choose === "y") {
          p.y = col.cy + col.halfY + half.y + 0.02;
          v.y *= 0.2;
        } else {
          p.z =
            p.z < col.cz
              ? col.cz - col.halfZ - half.z - 0.02
              : col.cz + col.halfZ + half.z + 0.02;
          v.z *= 0.2;
        }
        body.wakeUp();
      }
    }
  }

  destroy() {
    if (this.handleCollide) {
      this.world.removeEventListener("collide", this.handleCollide);
    }
    while (this.world.bodies.length > 0) {
      this.world.removeBody(this.world.bodies[0]);
    }
  }
}
