const TURN = Math.PI * 2;

const spread = (count, build) =>
  Array.from({ length: count }, (entry, index) =>
    build((index / count) * TURN, index),
  );

const particle = (angle, speed, options) => ({
  vx: Math.cos(angle) * speed,
  vy: Math.sin(angle) * speed,
  life: 1.5 + Math.random() * 0.7,
  gravity: 60,
  drag: 1.5,
  size: 9,
  ...options,
});

const createSphere = (color, count = 70, speed = 260) =>
  spread(count, (angle) =>
    particle(angle, speed * Math.sqrt(0.15 + Math.random() * 0.85), { color }),
  );

function createRing(color) {
  const tilt = Math.random() * Math.PI;
  return spread(48, (angle) => {
    const x = Math.cos(angle) * 270;
    const y = Math.sin(angle) * 110;
    return particle(0, 0, {
      color,
      vx: x * Math.cos(tilt) - y * Math.sin(tilt),
      vy: x * Math.sin(tilt) + y * Math.cos(tilt),
    });
  });
}

const createWillow = () =>
  spread(60, (angle) =>
    particle(angle, 90 + Math.random() * 160, {
      color: "gold",
      life: 2.6 + Math.random() * 0.8,
      gravity: 95,
      drag: 1.1,
      size: 7,
      trail: 2.4,
    }),
  );

const createHeart = (color) =>
  spread(56, (angle) =>
    particle(0, 0, {
      color,
      vx: 16 * Math.sin(angle) ** 3 * 15,
      vy:
        -15 *
        (13 * Math.cos(angle) -
          5 * Math.cos(2 * angle) -
          2 * Math.cos(3 * angle) -
          Math.cos(4 * angle)),
      gravity: 28,
    }),
  );

const createDouble = (color) => [
  ...createSphere(color, 44, 290),
  ...createSphere("white", 26, 130),
];

const createCrackle = (color) =>
  createSphere(color, 40, 250).map((spark) => ({
    ...spark,
    life: 0.8 + Math.random() * 0.5,
    isCrackling: true,
  }));

const BURSTS = [
  createSphere,
  createRing,
  createWillow,
  createHeart,
  createDouble,
  createCrackle,
];

export function createBurst(color) {
  const build = BURSTS[Math.floor(Math.random() * BURSTS.length)];
  return build(color);
}

export const createPops = (spark) =>
  spread(4, (angle) =>
    particle(angle + spark.life, 70 + Math.random() * 60, {
      color: "white",
      life: 0.35,
      size: 5,
      x: spark.x,
      y: spark.y,
    }),
  );

export const STILL_BURSTS = [
  { x: 0.22, y: 0.26, create: () => createSphere("gold") },
  { x: 0.52, y: 0.18, create: () => createRing("rose") },
  { x: 0.8, y: 0.3, create: () => createSphere("cyan") },
];
