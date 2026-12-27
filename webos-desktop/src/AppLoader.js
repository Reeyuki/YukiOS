import { APP_MANIFESTS } from "./registry/AppManifest.js";
import { getWebAppClass } from "./apps/webApps.js";

const eagerModules = import.meta.glob(
  "./registry/classes/{achievementsApp,clipboardManagerApp,colorPickerApp,displayPerformanceApp,launchpadApp,magnifierApp,networkTrayApp,runApp,screenshotApp,taskManagerApp,wallpaperEngineApp}.js",
  { eager: true },
);
const appClassLoaders = import.meta.glob("./registry/classes/*.js");

const APP_CLASS_LOADERS = Object.fromEntries(
  Object.entries(appClassLoaders).map(([path, loader]) => {
    const fileName = path.slice(path.lastIndexOf("/") + 1);
    return [fileName.replace(/\.js$/, ""), loader];
  }),
);

const APP_DEFINITIONS = APP_MANIFESTS.map((manifest) => {
  if (manifest.targetUrl) {
    return {
      serviceKey: manifest.serviceKey,
      AppClass: getWebAppClass(manifest.serviceKey),
      onLoad: manifest.onLoad,
    };
  }

  const eager = eagerModules[`./registry/classes/${manifest.serviceKey}.js`];
  if (eager) {
    return {
      serviceKey: manifest.serviceKey,
      AppClass: eager.default,
      onLoad: manifest.onLoad,
    };
  }

  const loader = APP_CLASS_LOADERS[manifest.serviceKey];
  if (!loader) return null;

  return {
    serviceKey: manifest.serviceKey,
    loader,
    onLoad: manifest.onLoad,
  };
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

  for (const { serviceKey, AppClass, loader, onLoad } of APP_DEFINITIONS) {
    if (preloaded[serviceKey]) continue;
    if (AppClass) {
      const instance = new AppClass(os);
      applySingletonWrapper(instance);
      preloaded[serviceKey] = instance;
      os.app.register(serviceKey, instance);
      if (onLoad) onLoad(instance, preloaded);
      continue;
    }
    let realInstance = null;
    let pendingLoad = null;
    const ensureInstance = () => {
      if (realInstance) return Promise.resolve(realInstance);
      if (pendingLoad) return pendingLoad;
      pendingLoad = loader()
        .then((module) => {
          const LoadedClass = module && module.default;
          const instance = new LoadedClass(os);
          applySingletonWrapper(instance);
          realInstance = instance;
          preloaded[serviceKey] = instance;
          os.app.register(serviceKey, instance);
          if (onLoad) onLoad(instance, preloaded);
          pendingLoad = null;
          return instance;
        })
        .catch((error) => {
          pendingLoad = null;
          throw error;
        });
      return pendingLoad;
    };
    const methodCache = new Map();
    const proxy = new Proxy(
      {},
      {
        get(target, prop) {
          if (prop === "then") return undefined;
          if (realInstance) {
            const val = realInstance[prop];
            return typeof val === "function" ? val.bind(realInstance) : val;
          }
          if (typeof prop === "symbol") return undefined;
          if (!methodCache.has(prop)) {
            methodCache.set(prop, (...args) =>
              ensureInstance().then((inst) => {
                const fn = inst[prop];
                return typeof fn === "function" ? fn.apply(inst, args) : fn;
              }),
            );
          }
          return methodCache.get(prop);
        },
      },
    );
    preloaded[serviceKey] = proxy;
    os.app.register(serviceKey, proxy);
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
