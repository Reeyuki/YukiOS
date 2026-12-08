import { APP_MANIFESTS } from "./registry/AppManifest.js";
import { getWebAppClass } from "./apps/webApps.js";

// Class re-exports live in ./registry/classes/<serviceKey>.js. Adding an app
// with a JS class means adding that file (and its manifest) only; this map is
// built automatically.
const appClassModules = import.meta.glob("./registry/classes/*.js", {
  eager: true,
});

const APP_CLASS_MAP = Object.fromEntries(
  Object.entries(appClassModules).map(([path, module]) => {
    const fileName = path.slice(path.lastIndexOf("/") + 1);
    return [fileName.replace(/\.js$/, ""), module && module.default];
  }),
);

const APP_DEFINITIONS = APP_MANIFESTS.map((manifest) => {
  let AppClass;

  if (manifest.targetUrl) {
    AppClass = getWebAppClass(manifest.serviceKey);
  } else {
    AppClass = APP_CLASS_MAP[manifest.serviceKey];
  }

  if (!AppClass) return null;

  const definition = {
    serviceKey: manifest.serviceKey,
    AppClass,
  };

  if (manifest.onLoad) {
    definition.onLoad = manifest.onLoad;
  }

  return definition;
}).filter(Boolean);

export function loadApps(os, preloaded = {}) {
  const applySingletonWrapper = (instance) => {
    const singletonIds = instance.singletonWindowIds;
    if (
      Array.isArray(singletonIds) &&
      singletonIds.length > 0 &&
      typeof instance.open === "function"
    ) {
      const openAppInstance = instance.open.bind(instance);
      instance.open = async (openOptions = {}) => {
        for (const singletonWinId of singletonIds) {
          if (await instance.isSingletonOpen(singletonWinId)) return;
        }
        return openAppInstance(openOptions);
      };
    }
  };

  for (const { serviceKey, AppClass, onLoad } of APP_DEFINITIONS) {
    if (preloaded[serviceKey]) continue;
    const instance = new AppClass(os);
    applySingletonWrapper(instance);
    preloaded[serviceKey] = instance;
    os.app.register(serviceKey, instance);
    if (onLoad) onLoad(instance, preloaded);
  }

  let room3dInst = null;
  const ensureRoom3D = async () => {
    if (!room3dInst) {
      const { Room3DApp } = await import("./apps/room3d.js");
      room3dInst = new Room3DApp(os);
      applySingletonWrapper(room3dInst);
    }
    return room3dInst;
  };
  const lazyRoom3D = {
    open: (...a) => ensureRoom3D().then((i) => i.open(...a)),
    launchSystemMode: (...a) =>
      ensureRoom3D().then((i) => i.launchSystemMode(...a)),
    exitSystemMode: (...a) =>
      room3dInst ? room3dInst.exitSystemMode(...a) : undefined,
    closeRoom: (...a) => (room3dInst ? room3dInst.closeRoom(...a) : undefined),
    onClose: (...a) => (room3dInst ? room3dInst.onClose(...a) : undefined),
  };
  preloaded.room3dApp = lazyRoom3D;
  os.app.register("room3dApp", lazyRoom3D);

  return preloaded;
}
