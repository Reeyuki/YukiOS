const GRADIENT_STOPS = [
  [0.34, 0.3, 0.42],
  [0.52, 0.48, 0.6],
  [0.78, 0.75, 0.88],
  [1.0, 0.98, 1.0],
];

const converted = new WeakSet();
let gradientCache = null;
let toonDefaults = null;
const materialCache = new Map();

function makeMaterialCacheKey(type, color, options) {
  let c = color;
  if (c && typeof c === "object" && typeof c.getHexString === "function")
    c = "#" + c.getHexString();
  else if (typeof c === "number") c = "#" + c.toString(16).padStart(6, "0");
  const opt =
    options && typeof options === "object" ? JSON.stringify(options) : "";
  return `${type}|${c ?? ""}|${opt}`;
}

export function getMaterialFromCache(type, color, options) {
  return materialCache.get(makeMaterialCacheKey(type, color, options)) || null;
}

export function setMaterialCache(type, color, options, mat) {
  if (!mat) return mat;
  materialCache.set(makeMaterialCacheKey(type, color, options), mat);
  return mat;
}

export function getOrCreateMaterial(THREE, type, color, options) {
  const keyType = type || "MeshToonMaterial";
  const cached = getMaterialFromCache(keyType, color, options);
  if (cached) return cached;
  const opts = { ...(options || {}) };
  if (color !== undefined && color !== null) opts.color = color;
  const Ctor = THREE[keyType] || THREE.MeshToonMaterial;
  const mat = new Ctor(opts);
  setMaterialCache(keyType, color, options, mat);
  return mat;
}

export function clearMaterialCache() {
  for (const mat of materialCache.values()) {
    if (mat && typeof mat.dispose === "function") mat.dispose();
  }
  materialCache.clear();
}

export function hashStringToInt(str) {
  const s = String(str ?? "");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hashToUnitFloat(seed, salt) {
  const h = hashStringToInt(`${seed}|${salt ?? ""}`);
  return (h % 1000000) / 1000000;
}

export function makeCanvasTexture(THREE, canvas, opts) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
  else if ("encoding" in tex && THREE.sRGBEncoding !== undefined)
    tex.encoding = THREE.sRGBEncoding;
  const anisotropy =
    opts && typeof opts.anisotropy === "number" ? opts.anisotropy : 4;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createOutlineMesh(THREE, sourceMesh, opts) {
  if (!sourceMesh || !sourceMesh.geometry) return null;
  const thickness =
    opts && typeof opts.thickness === "number" ? opts.thickness : 1.04;
  const color = opts && opts.color !== undefined ? opts.color : 0x000000;
  const geo = sourceMesh.geometry;
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const outline = new THREE.Mesh(geo, mat);
  outline.name = (sourceMesh.name || "mesh") + "_outline";
  outline.scale.setScalar(thickness);
  outline.raycast = () => {};
  return outline;
}

export function addOutline(THREE, sourceMesh, opts) {
  const outline = createOutlineMesh(THREE, sourceMesh, opts);
  if (!outline) return null;
  sourceMesh.add(outline);
  outline.position.set(0, 0, 0);
  outline.rotation.set(0, 0, 0);
  if (outline.quaternion && sourceMesh.quaternion)
    outline.quaternion.set(0, 0, 0, 1);
  return outline;
}

export function getToonGradient(THREE) {
  if (gradientCache) return gradientCache;
  const size = GRADIENT_STOPS.length;
  const data = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const stop = GRADIENT_STOPS[i];
    data[i * 4] = Math.round(stop[0] * 255);
    data[i * 4 + 1] = Math.round(stop[1] * 255);
    data[i * 4 + 2] = Math.round(stop[2] * 255);
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradientCache = tex;
  return tex;
}

function getToonDefaults(THREE) {
  if (toonDefaults) return toonDefaults;
  const probe = new THREE.MeshToonMaterial();
  toonDefaults = {
    type: probe.type,
    defines: probe.defines ? { ...probe.defines } : {},
  };
  probe.dispose();
  return toonDefaults;
}

export function toonifyMaterial(THREE, mat) {
  if (!mat || mat.isMeshToonMaterial || !mat.isMeshStandardMaterial) return mat;
  if (converted.has(mat)) return mat;
  const defaults = getToonDefaults(THREE);
  Object.setPrototypeOf(mat, THREE.MeshToonMaterial.prototype);
  mat.isMeshStandardMaterial = false;
  if (mat.isMeshPhysicalMaterial) mat.isMeshPhysicalMaterial = false;
  mat.isMeshToonMaterial = true;
  mat.type = defaults.type;
  mat.defines = { ...defaults.defines };
  mat.gradientMap = getToonGradient(THREE);
  mat.needsUpdate = true;
  converted.add(mat);
  return mat;
}

export function toonifyScene(THREE, root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < mats.length; i++) {
      toonifyMaterial(THREE, mats[i]);
    }
  });
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (!obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < mats.length; i++) {
      const mat = mats[i];
      for (const key in mat) {
        if (key === "gradientMap") continue;
        const value = mat[key];
        if (value && value.isTexture) value.dispose();
      }
      mat.dispose();
    }
  });
}
