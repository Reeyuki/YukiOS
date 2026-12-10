import { appMap } from "../games/gamesList.js";
import { resolveIconUrl } from "../shared/assetResolver.js";
import { GameCasePhysics } from "./GameCasePhysics.js";
import { GAME_GENRES, GENRES } from "./GameState.js";
import * as CANNON from "cannon-es";
import { createElement } from "../shared/domUtils.js";

const BOOK_WIDTH = 0.3;
const BOOK_HEIGHT = 0.42;
const BOOK_DEPTH = 0.04;
const TEXTURE_W = 320;
const TEXTURE_H = 440;
const SPAWN_Y = 2.5;
const BATCH_PER_FRAME = 4;
const INITIAL_SPAWN = 20;
const EXCLUDED = new Set([
  "TMNP",
  "vscode",
  "paint",
  "photopea",
  "nightInTheWoods",
]);

const FIXED_POSITIONS = {
  seaSweeper: { x: -1.917, y: 0.02, z: 0.933, rx: -1.571, ry: 0, rz: 1.01 },
  deltaruneCh5: { x: -0.936, y: 0.82, z: -0.74, rx: -1.571, ry: 0, rz: -0.01 },
  slimeRancher: { x: 2.759, y: 0.02, z: -0.545, rx: -1.571, ry: 0, rz: -2.781 },
  tabs: { x: 1.076, y: 0.02, z: 1.09, rx: -1.571, ry: 0, rz: -0.296 },
  plagueIncEvolved: {
    x: -3.212,
    y: 0.02,
    z: -1.365,
    rx: -1.571,
    ry: 0,
    rz: 0.406,
  },
  pttr: { x: -2.8, y: 0.02, z: -1.2, rx: -1.571, ry: 0, rz: 0.3 },
  fiveNightsAtFrickbears3: {
    x: 2.0,
    y: 0.056,
    z: -0.748,
    rx: -1.704,
    ry: 0.065,
    rz: 1.735,
  },
  helltaker: { x: 2.367, y: 0.02, z: 0.699, rx: -1.571, ry: 0, rz: -0.548 },
  daddy: { x: 1.9, y: 0.02, z: 1.318, rx: -1.571, ry: 0, rz: -0.278 },
  suicideGuy: { x: -3.525, y: 0.535, z: 0.782, rx: -1.571, ry: 0, rz: 2.018 },
  ytlifeomg: {
    x: 1.999,
    y: 0.089,
    z: -0.802,
    rx: -1.704,
    ry: 0.065,
    rz: 2.734,
  },
  slenderina: {
    x: 1.751,
    y: 0.048,
    z: -0.627,
    rx: -1.703,
    ry: 0.065,
    rz: 0.911,
  },
  baldiBalds: { x: 1.93, y: 0.02, z: -0.257, rx: -1.571, ry: 0, rz: 0.097 },
  baldisBasicsTeachingOnTwos: {
    x: 0.19,
    y: 0.02,
    z: -2.388,
    rx: -1.571,
    ry: 0,
    rz: 1.344,
  },
  playtimeHellBear5van: {
    x: 2.437,
    y: 0.02,
    z: -2.496,
    rx: -1.571,
    ry: 0,
    rz: 0.828,
  },
};

const FIXED_SHELVES = {
  angryBirds2: 70,
  lobotomyCorporation: 49,
  catGoesFishing: 79,
  inscryption: 46,
  stardew: 52,
  inStarsAndTime: 40,
};

function hashId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h << 5) - h + id.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let ly = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    const metrics = ctx.measureText(test);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, ly);
}

export function getGameList() {
  return Object.entries(appMap)
    .filter(
      ([id, data]) =>
        data.type !== "system" && !EXCLUDED.has(id) && data.icon && data.title,
    )
    .map(([id, data]) => ({
      id,
      title: data.title,
      icon: data.icon,
    }));
}

export class GameCaseManager {
  constructor(scene, bounds, interaction, colliders) {
    this.scene = scene;
    this.bounds = bounds;
    this.interaction = interaction;
    this.gameCases = [];
    this.spawnQueue = [];
    this.gamePool = [];
    this.trashed = [];
    this.physics = new GameCasePhysics(bounds, colliders);
    this.ballBody = null;
    this.THREE = null;
    this.done = false;
    this.gameMode = false;
    this.gameState = null;
    this.sparkles = [];
    this.flashes = [];
    this.shatterSpeed = 20;
    this.squashAt = 0;
  }

  init(THREE, savedPositions, savedShelves) {
    this.THREE = THREE;
    this.savedPositions = savedPositions || {};
    this.savedShelves = savedShelves || {};
    const games = getGameList();
    const canvas = createElement("canvas");
    canvas.width = TEXTURE_W;
    canvas.height = TEXTURE_H;
    const ctx = canvas.getContext("2d");
    const size = new THREE.Vector3(BOOK_WIDTH, BOOK_HEIGHT, BOOK_DEPTH);

    for (let i = 0; i < games.length; i++) {
      const game = games[i];

      if (i < INITIAL_SPAWN) {
        const tex = this.drawTexture(game, ctx, canvas);
        const mesh = this.createMesh(tex);
        mesh.userData.title = game.title;

        const saved = this.savedPositions[game.id];
        const fixed = !saved && FIXED_POSITIONS[game.id];
        let pos;
        if (saved) {
          pos = new THREE.Vector3(saved.x, saved.y, saved.z);
          mesh.position.copy(pos);
          mesh.rotation.set(saved.rx, saved.ry, saved.rz);
        } else if (fixed) {
          pos = new THREE.Vector3(fixed.x, fixed.y, fixed.z);
          mesh.position.copy(pos);
          mesh.rotation.set(fixed.rx, fixed.ry, fixed.rz);
        } else {
          pos = this.spawnPosition(game);
          mesh.position.copy(pos);
        }

        const dynamicMass = 0.3 + Math.random() * 0.3;
        const isStatic = !!(saved || fixed);
        const mass = isStatic ? 0 : dynamicMass;
        const body = this.physics.createBody(pos, size, mass);
        if (isStatic) {
          body.velocity.set(0, 0, 0);
          body.angularVelocity.set(0, 0, 0);
          body.quaternion.copy(mesh.quaternion);
          body.mass = 0;
          body.invMass = 0;
          body.updateMassProperties();
        } else {
          body.velocity.set(
            (Math.random() - 0.5) * 0.15,
            -0.1 - Math.random() * 0.1,
            (Math.random() - 0.5) * 0.15,
          );
          body.angularVelocity.set(
            (Math.random() - 0.5) * 0.08,
            (Math.random() - 0.5) * 0.08,
            (Math.random() - 0.5) * 0.08,
          );
        }

        const shelfSlotIndex =
          this.savedShelves[game.id] ?? FIXED_SHELVES[game.id] ?? null;

        this.spawnQueue.push({
          mesh,
          pos: pos.clone(),
          size: size.clone(),
          mass,
          dynamicMass,
          body,
          grabbed: false,
          gameId: game.id,
          title: game.title,
          tex,
          iconUrl: game.icon,
          loadedIcon: null,
          shelvedAt: shelfSlotIndex != null ? shelfSlotIndex : null,
          type: "book",
          fragile: false,
          shattered: false,
          respawnAt: 0,
          prevSpeed: 0,
          squashAt: 0,
        });
      } else {
        this.gamePool.push({
          id: game.id,
          title: game.title,
          icon: game.icon,
        });
      }
    }

    this.loadIcons();
  }

  spawnFromCatalog(gameId) {
    const THREE = this.THREE;

    const queueIdx = this.spawnQueue.findIndex((b) => b.gameId === gameId);
    if (queueIdx !== -1) {
      const gameCase = this.spawnQueue.splice(queueIdx, 1)[0];
      this.scene.add(gameCase.mesh);
      gameCase.body.position.set(
        gameCase.pos.x,
        gameCase.pos.y,
        gameCase.pos.z,
      );
      gameCase.body.velocity.set(0, 0, 0);
      gameCase.body.angularVelocity.set(0, 0, 0);
      gameCase.body.wakeUp();
      gameCase.mesh.position.set(
        gameCase.pos.x,
        gameCase.pos.y,
        gameCase.pos.z,
      );
      this.gameCases.push(gameCase);
      return gameCase;
    }

    const spawned = this.gameCases.find((b) => b.gameId === gameId);
    if (spawned) return spawned;

    const idx = this.gamePool.findIndex((g) => g.id === gameId);
    if (idx === -1) return null;
    const game = this.gamePool[idx];
    this.gamePool.splice(idx, 1);

    const canvas = createElement("canvas");
    canvas.width = TEXTURE_W;
    canvas.height = TEXTURE_H;
    const ctx = canvas.getContext("2d");
    const tex = this.drawTexture(game, ctx, canvas);
    const mesh = this.createMesh(tex);
    mesh.userData.title = game.title;

    const size = new THREE.Vector3(BOOK_WIDTH, BOOK_HEIGHT, BOOK_DEPTH);
    const saved = this.savedPositions[game.id];
    const fixed = !saved && FIXED_POSITIONS[game.id];
    const boxPos = saved
      ? new THREE.Vector3(saved.x, saved.y, saved.z)
      : fixed
        ? new THREE.Vector3(fixed.x, fixed.y, fixed.z)
        : new THREE.Vector3(0.55, 0.9, -1.3);
    const dynamicMass = 0.3 + Math.random() * 0.3;
    const isStatic = !!(saved || fixed);
    const mass = isStatic ? 0 : dynamicMass;
    const body = this.physics.createBody(boxPos, size, mass);

    if (isStatic) {
      if (saved) mesh.rotation.set(saved.rx, saved.ry, saved.rz);
      else mesh.rotation.set(fixed.rx, fixed.ry, fixed.rz);
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.mass = 0;
      body.invMass = 0;
      body.updateMassProperties();
    } else {
      body.velocity.set(
        (Math.random() - 0.5) * 0.5,
        0.6 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.5,
      );
      body.angularVelocity.set(
        (Math.random() - 0.5) * 1.5,
        (Math.random() - 0.5) * 1.5,
        (Math.random() - 0.5) * 1.5,
      );
    }

    this.scene.add(mesh);

    const gameCase = {
      mesh,
      pos: boxPos.clone(),
      size: size.clone(),
      mass,
      dynamicMass,
      body,
      grabbed: false,
      gameId: game.id,
      title: game.title,
      tex,
      iconUrl: game.icon,
      loadedIcon: null,
      type: "book",
      fragile: false,
      shattered: false,
      respawnAt: 0,
      prevSpeed: 0,
      squashAt: 0,
    };

    this.gameCases.push(gameCase);
    this.loadSingleIcon(gameCase).catch(() => {});

    return gameCase;
  }

  trashCase(gameCase) {
    gameCase.grabbed = false;
    if (gameCase.mesh) this.scene.remove(gameCase.mesh);
    if (gameCase.body) this.physics.removeBody(gameCase.body);
    if (gameCase.mesh && gameCase.mesh.material) {
      const map = gameCase.mesh.material.map;
      if (map && typeof map.dispose === "function") map.dispose();
      if (
        gameCase.tex &&
        gameCase.tex !== map &&
        typeof gameCase.tex.dispose === "function"
      ) {
        gameCase.tex.dispose();
      }
      gameCase.mesh.material.dispose();
      if (gameCase.mesh.geometry) gameCase.mesh.geometry.dispose();
    } else if (gameCase.tex && typeof gameCase.tex.dispose === "function") {
      gameCase.tex.dispose();
    }
    gameCase.tex = null;
    gameCase.mesh = null;
    gameCase.body = null;
    const bIdx = this.gameCases.indexOf(gameCase);
    if (bIdx !== -1) this.gameCases.splice(bIdx, 1);
    this.trashed.push(gameCase.gameId);

    if (this.interaction && this.interaction.povGrabbedCase === gameCase) {
      this.interaction.povGrabbedCase = null;
    }
    if (this.interaction && this.interaction.grabbedCase === gameCase) {
      this.interaction.grabbedCase = null;
    }
  }

  recoverFromTrash(gameId) {
    const idx = this.trashed.indexOf(gameId);
    if (idx === -1) return;
    this.trashed.splice(idx, 1);
    const games = getGameList();
    const game = games.find((g) => g.id === gameId);
    if (!game) return;
    this.gamePool.push({
      id: game.id,
      title: game.title,
      icon: game.icon,
    });
  }

  recoverAllTrashed() {
    const ids = [...this.trashed];
    this.trashed = [];
    const games = getGameList();
    for (const id of ids) {
      const game = games.find((g) => g.id === id);
      if (game) {
        this.gamePool.push({
          id: game.id,
          title: game.title,
          icon: game.icon,
        });
      }
    }
  }

  getCatalogueData() {
    const spawned = this.gameCases.map((b) => ({
      id: b.gameId,
      title: b.title,
      icon: b.iconUrl,
    }));
    return { spawned, pool: this.gamePool, trashed: [...this.trashed] };
  }

  drawTexture(game, ctx, canvas) {
    const genre = this.getGenreForGame(game.id);
    const genreInfo = GENRES[genre];
    const genreColor = genreInfo ? genreInfo.color : 0x44cc88;
    const r2 = ((genreColor >> 16) & 0xff) / 255;
    const g2 = ((genreColor >> 8) & 0xff) / 255;
    const b2 = (genreColor & 0xff) / 255;
    const max = Math.max(r2, g2, b2);
    const min = Math.min(r2, g2, b2);
    const d = max - min;
    let hue = 0;
    if (d > 0) {
      if (max === r2) hue = ((g2 - b2) / d) % 6;
      else if (max === g2) hue = (b2 - r2) / d + 2;
      else hue = (r2 - g2) / d + 4;
      hue = Math.round(hue * 60);
      if (hue < 0) hue += 360;
    }
    const sat = 55;
    const lit = 28;

    ctx.clearRect(0, 0, TEXTURE_W, TEXTURE_H);

    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
    ctx.fillRect(0, 0, TEXTURE_W, TEXTURE_H);

    ctx.fillStyle = `hsla(${hue}, ${sat}%, ${lit + 10}%, 0.5)`;
    ctx.fillRect(0, TEXTURE_H - 88, TEXTURE_W, 88);

    const cx = TEXTURE_W / 2;
    const cy = 176;
    const radius = 120;
    ctx.fillStyle = `hsl(${hue}, 80%, 60%)`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 96px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(game.title.charAt(0).toUpperCase(), cx, cy);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    wrapText(
      ctx,
      game.title,
      TEXTURE_W / 2,
      TEXTURE_H - 44,
      TEXTURE_W - 32,
      24,
    );

    const genreLabel = genreInfo ? genreInfo.label : genre;
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      "[" + genreLabel.toUpperCase() + "]",
      TEXTURE_W / 2,
      TEXTURE_H - 64,
    );

    const tex = new this.THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  async loadIcons() {
    const all = [...this.spawnQueue];
    const promises = all.map((gameCase) =>
      this.loadSingleIcon(gameCase).catch(() => {}),
    );
    await Promise.allSettled(promises);
  }

  async loadSingleIcon(gameCase) {
    if (/^fa[srb]?\s+fa-/.test(gameCase.iconUrl)) return;
    const url = resolveIconUrl(gameCase.iconUrl);
    if (!url) return;
    const img = await this.loadImage(url);
    const canvas = createElement("canvas");
    canvas.width = TEXTURE_W;
    canvas.height = TEXTURE_H;
    const ctx = canvas.getContext("2d");

    const genre = this.getGenreForGame(gameCase.gameId);
    const genreInfo = GENRES[genre];
    const genreColor = genreInfo ? genreInfo.color : 0x44cc88;
    const r2 = ((genreColor >> 16) & 0xff) / 255;
    const g2 = ((genreColor >> 8) & 0xff) / 255;
    const b2 = (genreColor & 0xff) / 255;
    const max = Math.max(r2, g2, b2);
    const min = Math.min(r2, g2, b2);
    const d = max - min;
    let hue = 0;
    if (d > 0) {
      if (max === r2) hue = ((g2 - b2) / d) % 6;
      else if (max === g2) hue = (b2 - r2) / d + 2;
      else hue = (r2 - g2) / d + 4;
      hue = Math.round(hue * 60);
      if (hue < 0) hue += 360;
    }
    const sat = 55;
    const lit = 28;

    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
    ctx.fillRect(0, 0, TEXTURE_W, TEXTURE_H);

    ctx.fillStyle = `hsla(${hue}, ${sat}%, ${lit + 10}%, 0.5)`;
    ctx.fillRect(0, TEXTURE_H - 88, TEXTURE_W, 88);

    const size = 260;
    const ix = (TEXTURE_W - size) / 2;
    const iy = 46;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, size, size);
    ctx.clip();
    ctx.drawImage(img, ix, iy, size, size);
    ctx.restore();
    gameCase.loadedIcon = img;

    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    wrapText(
      ctx,
      gameCase.title,
      TEXTURE_W / 2,
      TEXTURE_H - 44,
      TEXTURE_W - 32,
      24,
    );

    const genreLabel = genreInfo ? genreInfo.label : genre;
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      "[" + genreLabel.toUpperCase() + "]",
      TEXTURE_W / 2,
      TEXTURE_H - 64,
    );

    const newTex = new this.THREE.CanvasTexture(canvas);
    newTex.needsUpdate = true;
    if (gameCase.mesh && gameCase.mesh.material) {
      gameCase.mesh.material.map = newTex;
      gameCase.mesh.material.needsUpdate = true;
    }
    if (gameCase.tex && gameCase.tex !== newTex) gameCase.tex.dispose();
    gameCase.tex = newTex;
  }

  loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Failed to load: " + url));
      img.src = url;
    });
  }

  spawnPosition(game) {
    const h = hashId(game.id);
    const angle = h * 0.618;
    const radius = 1 + ((h % 3000) / 3000) * 3;
    return new this.THREE.Vector3(
      Math.cos(angle) * radius,
      Math.min(SPAWN_Y + (h % 20) * 0.05, 2.7),
      Math.sin(angle) * radius,
    );
  }

  createMesh(texture) {
    const T = this.THREE;
    const geo = new T.BoxGeometry(BOOK_WIDTH, BOOK_HEIGHT, BOOK_DEPTH);
    const mat = new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.7,
      metalness: 0.05,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.isBook = true;
    mesh.userData.isCase = true;
    return mesh;
  }

  getGameCases() {
    return this.gameCases;
  }

  searchGameCases(query) {
    if (!query || query.length < 1) return [];
    const q = query.toLowerCase();
    return this.gameCases.filter((b) => b.title.toLowerCase().includes(q));
  }

  highlightGameCases(query) {
    for (const gameCase of this.gameCases) {
      if (
        query &&
        query.length > 0 &&
        gameCase.title.toLowerCase().includes(query.toLowerCase())
      ) {
        gameCase.mesh.material.emissive.setHex(0x00ddff);
        gameCase.mesh.material.emissiveIntensity = 0.6;
      } else {
        gameCase.mesh.material.emissive.setHex(0x000000);
        gameCase.mesh.material.emissiveIntensity = 0;
      }
    }
  }

  clearHighlights() {
    for (const gameCase of this.gameCases) {
      gameCase.mesh.material.emissive.setHex(0x000000);
      gameCase.mesh.material.emissiveIntensity = 0;
    }
  }

  getPositions() {
    const positions = {};
    for (const gameCase of this.gameCases) {
      if (gameCase.shelved) continue;
      const p = gameCase.mesh.position;
      const r = gameCase.mesh.rotation;
      positions[gameCase.gameId] = {
        x: p.x,
        y: p.y,
        z: p.z,
        rx: r.x,
        ry: r.y,
        rz: r.z,
      };
    }
    return positions;
  }

  placeShelvedCases(shelfManager) {
    const quat = new this.THREE.Quaternion();
    quat.setFromAxisAngle(new this.THREE.Vector3(0, 1, 0), Math.PI / 2);

    for (const gameCase of this.gameCases) {
      if (gameCase.shelvedAt == null) continue;
      const slot = shelfManager.getSlotByIndex(gameCase.shelvedAt);
      if (!slot || slot.occupied) continue;

      slot.occupied = true;
      slot.gameCase = gameCase;
      gameCase.shelved = true;
      gameCase.grabbed = false;

      gameCase.mesh.position.copy(slot.position);
      gameCase.mesh.quaternion.copy(quat);
      gameCase.body.position.set(
        slot.position.x,
        slot.position.y,
        slot.position.z,
      );
      gameCase.body.quaternion.set(quat.x, quat.y, quat.z, quat.w);
      gameCase.body.type = CANNON.Body.KINEMATIC;
      gameCase.body.velocity.set(0, 0, 0);
      gameCase.body.angularVelocity.set(0, 0, 0);
      gameCase.body.mass = 0;
      gameCase.body.invMass = 0;
      gameCase.body.updateMassProperties();

      gameCase.shelvedAt = null;
    }
  }

  getMeshes() {
    return this.gameCases.filter((b) => !b.grabbed).map((b) => b.mesh);
  }

  setGameMode(enabled, gameState) {
    this.gameMode = enabled;
    this.gameState = gameState;
  }

  getGenreForGame(gameId) {
    return GAME_GENRES[gameId] || "casual";
  }

  scatteredSpawnPosition(gameId, index) {
    const T = this.THREE;
    const b = this.bounds;
    const margin = 0.8;
    const zones = [
      { xMin: b.minX + margin, xMax: -1, zMin: b.minZ + margin, zMax: -0.5 },
      { xMin: 0.5, xMax: b.maxX - margin, zMin: b.minZ + margin, zMax: -0.5 },
      { xMin: b.minX + margin, xMax: -1, zMin: 0.5, zMax: b.maxZ - margin },
      { xMin: 0.5, xMax: b.maxX - margin, zMin: 0.5, zMax: b.maxZ - margin },
      { xMin: -0.5, xMax: 0.5, zMin: b.minZ + margin, zMax: b.maxZ - margin },
    ];
    const zone = zones[index % zones.length];
    const h = hashId(gameId);
    const rx = zone.xMin + ((h % 1000) / 1000) * (zone.xMax - zone.xMin);
    const rz =
      zone.zMin + (((h >> 10) % 1000) / 1000) * (zone.zMax - zone.zMin);
    const ry = (h % 360) * (Math.PI / 180);
    return new T.Vector3(rx, 0.02, rz);
  }

  startGameMode(gameState) {
    const THREE = this.THREE;
    this.setGameMode(true, gameState);
    for (const gameCase of this.gameCases) {
      if (gameCase.shelved) {
        this.interaction.shelfManager?.popCaseFromSlot(gameCase);
      }
      this.scene.remove(gameCase.mesh);
      this.physics.removeBody(gameCase.body);
      const map = gameCase.mesh.material.map;
      if (map && typeof map.dispose === "function") map.dispose();
      if (
        gameCase.tex &&
        gameCase.tex !== map &&
        typeof gameCase.tex.dispose === "function"
      ) {
        gameCase.tex.dispose();
      }
      gameCase.mesh.material.dispose();
      gameCase.mesh.geometry.dispose();
      gameCase.tex = null;
      gameCase.mesh = null;
      gameCase.body = null;
    }
    this.gameCases.length = 0;

    const SLOTS_PER_GENRE = 3;
    const TARGET_TOTAL = SLOTS_PER_GENRE * Object.keys(GENRES).length;
    const genreGames = Object.entries(GAME_GENRES)
      .map(([id, genre]) => {
        const data = appMap[id];
        if (
          !data ||
          data.type === "system" ||
          EXCLUDED.has(id) ||
          !data.icon ||
          !data.title
        )
          return null;
        return { id, title: data.title, icon: data.icon, genre };
      })
      .filter(Boolean);

    const byGenre = {};
    for (const game of genreGames) {
      (byGenre[game.genre] ||= []).push(game);
    }

    const selected = [];
    const genreKeys = Object.keys(GENRES);
    for (const genre of genreKeys) {
      const bucket = byGenre[genre] || [];
      const take = Math.min(bucket.length, SLOTS_PER_GENRE);
      for (let i = 0; i < take; i++) {
        selected.push(bucket[i]);
      }
    }

    for (let i = selected.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [selected[i], selected[j]] = [selected[j], selected[i]];
    }

    const totalToSpawn = selected.length;
    const canvas = createElement("canvas");
    canvas.width = TEXTURE_W;
    canvas.height = TEXTURE_H;
    const ctx = canvas.getContext("2d");
    const size = new THREE.Vector3(BOOK_WIDTH, BOOK_HEIGHT, BOOK_DEPTH);

    for (let i = 0; i < totalToSpawn; i++) {
      const game = selected[i];
      const tex = this.drawTexture(game, ctx, canvas);
      const mesh = this.createMesh(tex);
      mesh.userData.title = game.title;
      mesh.userData.genre = this.getGenreForGame(game.id);

      const pos = this.scatteredSpawnPosition(game.id, i);
      mesh.position.copy(pos);
      const flatRotation = new THREE.Euler(
        -Math.PI / 2,
        0,
        (hashId(game.id) % 628) / 100 - 3.14,
      );
      mesh.rotation.copy(flatRotation);

      const dynamicMass = 0.3 + Math.random() * 0.3;
      const body = this.physics.createBody(pos, size, dynamicMass);
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.quaternion.set(
        mesh.quaternion.x,
        mesh.quaternion.y,
        mesh.quaternion.z,
        mesh.quaternion.w,
      );

      const gameCase = {
        mesh,
        pos: pos.clone(),
        size: size.clone(),
        mass: dynamicMass,
        dynamicMass,
        body,
        grabbed: false,
        gameId: game.id,
        title: game.title,
        genre: this.getGenreForGame(game.id),
        tex,
        iconUrl: game.icon,
        loadedIcon: null,
        shelvedAt: null,
        shelved: false,
        isCorrect: false,
        type: "book",
        fragile: false,
        shattered: false,
        respawnAt: 0,
        prevSpeed: 0,
        squashAt: 0,
      };

      this.scene.add(mesh);
      this.gameCases.push(gameCase);
      this.loadSingleIcon(gameCase).catch(() => {});
    }

    gameState.totalGameCases = this.gameCases.length;
    gameState.remaining = this.gameCases.length;
  }

  getRestY() {
    return 0.02;
  }

  randomFloorPosition(gameCase) {
    const T = this.THREE;
    const b = this.bounds;
    if (b) {
      const margin = 0.8;
      const minX = b.minX + margin;
      const maxX = b.maxX - margin;
      const minZ = b.minZ + margin;
      const maxZ = b.maxZ - margin;
      const x = minX + Math.random() * Math.max(0.1, maxX - minX);
      const z = minZ + Math.random() * Math.max(0.1, maxZ - minZ);
      return new T.Vector3(x, this.getRestY(), z);
    }
    if (gameCase) return this.spawnPosition({ id: gameCase.gameId });
    return new T.Vector3(
      (Math.random() - 0.5) * 2,
      this.getRestY(),
      (Math.random() - 0.5) * 2,
    );
  }

  spawnFlashRing(position, color, grow, maxLife) {
    const T = this.THREE;
    const geo = new T.RingGeometry(0.2, 0.26, 24);
    const mat = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(position);
    mesh.rotation.x = -Math.PI / 2;
    this.scene.add(mesh);
    this.flashes.push({
      mesh,
      basePos: position.clone(),
      grow,
      maxLife,
      maxOpacity: 0.9,
      life: 0,
    });
  }

  spawnSparkle(position, color) {
    const T = this.THREE;
    const count = 16;
    const arr = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      arr[i * 3] = position.x + (Math.random() - 0.5) * 0.5;
      arr[i * 3 + 1] = position.y + (Math.random() - 0.5) * 0.5;
      arr[i * 3 + 2] = position.z + (Math.random() - 0.5) * 0.5;
      velocities.push(
        new T.Vector3(
          (Math.random() - 0.5) * 1.5,
          Math.random() * 1.5,
          (Math.random() - 0.5) * 1.5,
        ),
      );
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(arr, 3));
    const mat = new T.PointsMaterial({
      size: 0.05,
      color,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const points = new T.Points(geo, mat);
    this.scene.add(points);
    this.sparkles.push({ points, velocities, life: 0, maxLife: 0.7 });
  }

  spawnSnapFlash(position, color) {
    const c = color || 0x44ff88;
    this.spawnFlashRing(position, c, 0.55, 0.8);
    this.spawnSparkle(position, c);
  }

  spawnDustPuff(position) {
    this.spawnFlashRing(position, 0x9a9088, 0.7, 0.35);
  }

  spawnCatchPulse(position) {
    this.spawnFlashRing(position, 0xffcc44, 0.3, 0.6);
  }

  updateSquash(delta) {
    const ease = Math.min(1, delta / 0.15);
    for (const gameCase of this.gameCases) {
      if (gameCase.shattered || gameCase.grabbed || gameCase.shelved) continue;
      if (!gameCase.body || gameCase.body.mass <= 0) continue;
      const speed = gameCase.body.velocity.length();
      if (
        gameCase.prevSpeed > 2.5 &&
        speed < 0.8 &&
        gameCase.body.position.y <= this.getRestY() + 0.5 &&
        performance.now() >= gameCase.squashAt
      ) {
        gameCase.mesh.scale.set(1.12, 0.8, 1.12);
        gameCase.squashAt = performance.now() + 400;
        this.spawnDustPuff(
          new this.THREE.Vector3(
            gameCase.body.position.x,
            this.getRestY(),
            gameCase.body.position.z,
          ),
        );
      } else if (
        gameCase.mesh.scale.x !== 1 ||
        gameCase.mesh.scale.y !== 1 ||
        gameCase.mesh.scale.z !== 1
      ) {
        const s = gameCase.mesh.scale;
        gameCase.mesh.scale.set(
          s.x + (1 - s.x) * ease,
          s.y + (1 - s.y) * ease,
          s.z + (1 - s.z) * ease,
        );
      }
      gameCase.prevSpeed = speed;
    }
  }

  setHintGlow(active, time) {
    const pulse = active ? 0.3 + Math.sin(time * 3) * 0.2 : 0;
    for (const gameCase of this.gameCases) {
      if (gameCase.shelved || gameCase.grabbed || gameCase.shattered) continue;
      const mesh = gameCase.mesh;
      if (!mesh.material) continue;
      if (!mesh.userData.hintEmissiveSaved) {
        mesh.userData.hintEmissiveSaved = mesh.material.emissive.clone();
        mesh.userData.hintEmissiveISaved = mesh.material.emissiveIntensity;
      }
      if (active) {
        mesh.material.emissive.setHex(0x44ccff);
        mesh.material.emissiveIntensity = pulse;
      } else {
        mesh.material.emissive.copy(mesh.userData.hintEmissiveSaved);
        mesh.material.emissiveIntensity = mesh.userData.hintEmissiveISaved;
      }
    }
  }

  update(delta) {
    let spawned = 0;
    while (this.spawnQueue.length > 0 && spawned < BATCH_PER_FRAME) {
      const gameCase = this.spawnQueue.shift();
      this.scene.add(gameCase.mesh);
      gameCase.body.position.set(
        gameCase.pos.x,
        gameCase.pos.y,
        gameCase.pos.z,
      );
      gameCase.body.velocity.set(0, 0, 0);
      gameCase.body.angularVelocity.set(0, 0, 0);
      gameCase.body.wakeUp();
      gameCase.mesh.position.set(
        gameCase.pos.x,
        gameCase.pos.y,
        gameCase.pos.z,
      );
      this.gameCases.push(gameCase);
      spawned++;
    }
    if (this.spawnQueue.length === 0 && !this.done) {
      this.done = true;
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const flash = this.flashes[i];
      flash.life += delta;
      const t = Math.min(1, flash.life / flash.maxLife);
      const scale = 0.25 + t * flash.grow;
      flash.mesh.scale.set(scale, scale, scale);
      flash.mesh.position.copy(flash.basePos);
      flash.mesh.position.y += t * 0.2;
      flash.mesh.material.opacity = 0.9 * (1 - t);
      if (flash.life >= flash.maxLife) {
        this.scene.remove(flash.mesh);
        flash.mesh.geometry.dispose();
        flash.mesh.material.dispose();
        this.flashes.splice(i, 1);
      }
    }
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sparkle = this.sparkles[i];
      sparkle.life += delta;
      const arr = sparkle.points.geometry.attributes.position.array;
      for (let p = 0; p < sparkle.velocities.length; p++) {
        const v = sparkle.velocities[p];
        v.y -= 0.6 * delta;
        arr[p * 3] += v.x * delta;
        arr[p * 3 + 1] += v.y * delta;
        arr[p * 3 + 2] += v.z * delta;
      }
      sparkle.points.geometry.attributes.position.needsUpdate = true;
      sparkle.points.material.opacity =
        0.9 * (1 - sparkle.life / sparkle.maxLife);
      if (sparkle.life >= sparkle.maxLife) {
        this.scene.remove(sparkle.points);
        sparkle.points.geometry.dispose();
        sparkle.points.material.dispose();
        this.sparkles.splice(i, 1);
      }
    }
    for (const gameCase of this.gameCases) {
      if (
        !gameCase.fragile ||
        gameCase.shattered ||
        gameCase.grabbed ||
        gameCase.shelved
      )
        continue;
      if (!gameCase.body || gameCase.body.mass <= 0) continue;
      const speed = gameCase.body.velocity.length();
      if (speed > this.shatterSpeed && !gameCase.body.sleepState) {
        gameCase.shattered = true;
        gameCase.mesh.visible = false;
        gameCase.body.type = 0;
        gameCase.body.collisionResponse = false;
        gameCase.body.velocity.set(0, 0, 0);
        gameCase.body.angularVelocity.set(0, 0, 0);
        gameCase.respawnAt = performance.now() + 2500;
      }
    }
    for (const gameCase of this.gameCases) {
      if (!gameCase.shattered || !gameCase.respawnAt) continue;
      if (performance.now() < gameCase.respawnAt) continue;
      const pos = this.randomFloorPosition(gameCase);
      gameCase.mesh.position.copy(pos);
      gameCase.body.position.set(pos.x, pos.y, pos.z);
      gameCase.body.type = 1;
      gameCase.body.collisionResponse = true;
      gameCase.body.mass = gameCase.dynamicMass;
      gameCase.body.updateMassProperties();
      gameCase.body.velocity.set(0, 0, 0);
      gameCase.body.wakeUp();
      gameCase.mesh.visible = true;
      gameCase.mesh.scale.set(1, 1, 1);
      gameCase.shattered = false;
      gameCase.respawnAt = 0;
    }
    this.updateSquash(delta);
    this.physics.update(this.gameCases, delta, this.ballBody);
  }

  getSpawnProgress() {
    const total = this.gameCases.length + this.spawnQueue.length;
    return total > 0 ? this.gameCases.length / total : 1;
  }

  destroy() {
    const disposeCase = (gameCase) => {
      if (!gameCase) return;
      if (gameCase.body && this.physics) this.physics.removeBody(gameCase.body);
      if (gameCase.mesh && this.scene) this.scene.remove(gameCase.mesh);
      if (gameCase.mesh && gameCase.mesh.material) {
        const map = gameCase.mesh.material.map;
        if (map && typeof map.dispose === "function") map.dispose();
        if (
          gameCase.tex &&
          gameCase.tex !== map &&
          typeof gameCase.tex.dispose === "function"
        ) {
          gameCase.tex.dispose();
        }
        if (typeof gameCase.mesh.material.dispose === "function") {
          gameCase.mesh.material.dispose();
        }
        if (
          gameCase.mesh.geometry &&
          typeof gameCase.mesh.geometry.dispose === "function"
        ) {
          gameCase.mesh.geometry.dispose();
        }
      } else if (gameCase.tex && typeof gameCase.tex.dispose === "function") {
        gameCase.tex.dispose();
      }
      gameCase.tex = null;
      gameCase.mesh = null;
      gameCase.body = null;
      gameCase.loadedIcon = null;
    };

    for (const gameCase of this.gameCases) {
      disposeCase(gameCase);
    }
    for (const gameCase of this.spawnQueue) {
      disposeCase(gameCase);
    }
    for (const flash of this.flashes) {
      if (!flash || !flash.mesh) continue;
      if (this.scene) this.scene.remove(flash.mesh);
      if (flash.mesh.geometry) flash.mesh.geometry.dispose();
      if (flash.mesh.material) flash.mesh.material.dispose();
      flash.mesh = null;
    }
    for (const sparkle of this.sparkles) {
      if (!sparkle || !sparkle.points) continue;
      if (this.scene) this.scene.remove(sparkle.points);
      if (sparkle.points.geometry) sparkle.points.geometry.dispose();
      if (sparkle.points.material) sparkle.points.material.dispose();
      sparkle.points = null;
    }
    this.flashes = [];
    this.sparkles = [];
    if (this.physics) this.physics.destroy();
    this.gameCases = [];
    this.spawnQueue = [];
    this.gamePool = [];
    this.trashed = [];
    this.ballBody = null;
    this.gameState = null;
    this.scene = null;
    this.bounds = null;
    this.interaction = null;
    this.THREE = null;
  }

  dispose() {
    this.destroy();
  }
}
