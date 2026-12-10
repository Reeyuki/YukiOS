import { toonifyScene, disposeObject3D } from "./ArtStyle.js";

export class FurnitureManager {
  constructor(THREE, scene, renderer, interaction, onSave) {
    this.THREE = THREE;
    this.scene = scene;
    this.renderer = renderer;
    this.interaction = interaction;
    this.onSave = onSave;

    this.items = new Map();
    this.povGrabbedItem = null;
    this.scratchForward = new THREE.Vector3();
    this.scratchTarget = new THREE.Vector3();
  }

  registerFurniture(id, mesh, defaultPos, options = {}) {
    const basePos = defaultPos.clone
      ? defaultPos.clone()
      : new this.THREE.Vector3(defaultPos.x, defaultPos.y, defaultPos.z);
    const item = {
      id,
      mesh,
      defaultPos: basePos.clone(),
      currentPos: basePos.clone(),
      options: {
        label: options.label || id,
        yOffset: options.yOffset || 0,
        size: options.size || 0.5,
      },
    };

    mesh.position.copy(basePos);
    this.items.set(id, item);
    this.scene.add(mesh);
    toonifyScene(this.THREE, mesh);

    return item;
  }

  findByMesh(mesh) {
    for (const item of this.items.values()) {
      if (item.mesh === mesh) return item;
    }
    return null;
  }

  povGrab(item) {
    if (!item) return;
    this.povGrabbedItem = item;
  }

  releasePovGrab() {
    if (!this.povGrabbedItem) return null;
    const item = this.povGrabbedItem;
    item.currentPos.copy(item.mesh.position);
    this.povGrabbedItem = null;
    if (this.onSave) {
      this.onSave(this.getPositions());
    }
    return item;
  }

  updatePovGrabbed(camera) {
    if (!this.povGrabbedItem || !camera) return;
    const distance = 0.9;
    const forward = this.scratchForward
      .set(0, 0, -1)
      .applyQuaternion(camera.quaternion)
      .multiplyScalar(distance);
    const targetPos = this.scratchTarget.copy(camera.position).add(forward);
    targetPos.y = Math.max(0.5, targetPos.y);

    this.povGrabbedItem.mesh.position.copy(targetPos);
  }

  getPositions() {
    const positions = {};
    for (const item of this.items.values()) {
      const pos = item.mesh.position;
      positions[item.id] = { x: pos.x, y: pos.y, z: pos.z };
    }
    return positions;
  }

  restorePositions(positions) {
    if (!positions) return;
    for (const [id, pos] of Object.entries(positions)) {
      const item = this.items.get(id);
      if (item && pos) {
        item.mesh.position.set(pos.x, pos.y, pos.z);
        item.currentPos.set(pos.x, pos.y, pos.z);
      }
    }
  }

  getSnapshot() {
    return { positions: this.getPositions() };
  }

  restoreSnapshot(snapshot) {
    if (!snapshot) return;
    this.restorePositions(snapshot.positions);
  }

  getAllItems() {
    return Array.from(this.items.values());
  }

  destroy() {
    for (const item of this.items.values()) {
      if (item && item.mesh) {
        if (this.scene) this.scene.remove(item.mesh);
        disposeObject3D(item.mesh);
        item.mesh = null;
      }
    }
    this.items.clear();
    this.povGrabbedItem = null;
    this.onSave = null;
    this.scene = null;
    this.renderer = null;
    this.interaction = null;
    this.THREE = null;
  }

  spawnFurniture(id, mesh, position, options = {}) {
    const existing = this.items.get(id);
    if (existing) {
      this.scene.remove(existing.mesh);
      if (existing.mesh !== mesh) disposeObject3D(existing.mesh);
    }
    const pos = position.clone
      ? position
      : new this.THREE.Vector3(position.x, position.y, position.z);
    return this.registerFurniture(id, mesh, pos, options);
  }

  deleteFurniture(id) {
    const item = this.items.get(id);
    if (!item) return;
    this.scene.remove(item.mesh);
    disposeObject3D(item.mesh);
    this.items.delete(id);
    if (this.povGrabbedItem && this.povGrabbedItem.id === id) {
      this.povGrabbedItem = null;
    }
    if (this.onSave) this.onSave(this.getPositions());
  }

  findByName(name) {
    for (const item of this.items.values()) {
      if (item.options.label === name) return item;
    }
    return null;
  }
}
