import * as CANNON from "cannon-es";

export class RainbowBall {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.mesh = null;
    this.body = null;
    this.time = 0;
    this.onCatch = null;
    this.onHit = null;
  }

  init(position) {
    const T = this.THREE;
    const size = 0.12;

    const geo = new T.SphereGeometry(size, 24, 24);
    const mat = new T.MeshStandardMaterial({
      roughness: 0.05,
      metalness: 0.7,
      emissive: 0x000000,
      emissiveIntensity: 0.4,
    });
    this.mesh = new T.Mesh(geo, mat);
    this.mesh.position.copy(position);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.userData.isBall = true;
    this.mesh.userData.title = "Rainbow Ball";
    this.scene.add(this.mesh);

    this.body = new CANNON.Body({
      mass: 0.2,
      shape: new CANNON.Sphere(size),
      position: new CANNON.Vec3(position.x, position.y, position.z),
      linearDamping: 0.1,
      angularDamping: 0.2,
      sleepSpeedLimit: 0.05,
      sleepTimeLimit: 0.5,
    });
    this.body.wakeUp();

    this.updateColor(0);

    return this;
  }

  updateColor(hue) {
    const h = (((hue % 360) + 360) % 360) / 360;
    const space = this.THREE.SRGBColorSpace;
    this.mesh.material.color.setHSL(h, 1, 0.55, space);
    this.mesh.material.emissive.setHSL(h, 1, 0.3, space);
  }

  update(delta, time) {
    if (!this.mesh) return;
    this.time = time;
    const hue = time * 60;
    this.updateColor(hue);
  }

  triggerCatch(payload) {
    if (typeof this.onCatch === "function") this.onCatch(payload);
  }

  triggerHit(payload) {
    if (typeof this.onHit === "function") this.onHit(payload);
  }

  getPosition() {
    if (this.mesh && this.mesh.position) {
      return {
        x: this.mesh.position.x,
        y: this.mesh.position.y,
        z: this.mesh.position.z,
      };
    }
    if (this.body && this.body.position) {
      return {
        x: this.body.position.x,
        y: this.body.position.y,
        z: this.body.position.z,
      };
    }
    return null;
  }

  setPosition(pos) {
    if (!pos) return;
    if (this.mesh && this.mesh.position) {
      this.mesh.position.set(pos.x, pos.y, pos.z);
    }
    if (this.body && this.body.position) {
      this.body.position.set(pos.x, pos.y, pos.z);
      if (this.body.velocity) this.body.velocity.set(0, 0, 0);
      if (this.body.angularVelocity) this.body.angularVelocity.set(0, 0, 0);
      if (typeof this.body.wakeUp === "function") this.body.wakeUp();
    }
  }

  destroy() {
    if (this.mesh) {
      if (this.scene) this.scene.remove(this.mesh);
      if (this.mesh.geometry) this.mesh.geometry.dispose();
      if (this.mesh.material) this.mesh.material.dispose();
    }
    this.mesh = null;
    this.body = null;
    this.scene = null;
    this.THREE = null;
    this.onCatch = null;
    this.onHit = null;
  }
}
