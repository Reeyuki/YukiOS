import { StorageKeys } from "../framework.js";
import { christmasGreeting, isChristmasSeason } from "./christmas/schedule.js";
import { halloweenGreeting, isHalloweenSeason } from "./halloween/schedule.js";
import {
  birthdayGreeting,
  getBirthdayAge,
  isBirthdaySeason,
} from "./birthday/schedule.js";
import {
  getCelebratedYear,
  isNewYearSeason,
  newYearGreeting,
} from "./newyear/schedule.js";
import "./christmas/christmas.css";
import "./halloween/halloween.css";
import "./newyear/newyear.css";
import "./birthday/birthday.css";

export const SEASONAL_EVENTS = [
  {
    id: "newyear",
    name: "New Year",
    icon: "fas fa-champagne-glasses",
    dates: "30 December to 2 January",
    description: "City fireworks and a midnight countdown",
    modeKey: StorageKeys.newYearEventMode,
    isInSeason: isNewYearSeason,
    greeting: newYearGreeting,
    scenery: [
      () => import("./newyear/skyline.js").then((m) => m.mountSkyline),
      () => import("./newyear/fireworks.js").then((m) => m.mountFireworks),
      () => import("./newyear/countdown.js").then((m) => m.mountCountdown),
      () =>
        import("./newyear/bunting.js").then(
          (m) => (layer) =>
            m.mountBunting(layer, [
              `HAPPY NEW YEAR ${getCelebratedYear()}`,
              String(getCelebratedYear()),
            ]),
        ),
    ],
    desktopExtras: [
      () =>
        import("./newyear/taskbarConfetti.js").then(
          (m) => m.mountTaskbarConfetti,
        ),
      () => import("./newyear/popper.js").then((m) => m.mountPopper),
    ],
  },
  {
    id: "birthday",
    name: "YukiOS Birthday",
    icon: "fas fa-cake-candles",
    dates: "19 to 21 December",
    description: "A giant cake, balloons and a wish",
    modeKey: StorageKeys.birthdayEventMode,
    isInSeason: isBirthdaySeason,
    greeting: birthdayGreeting,
    scenery: [
      () => import("./birthday/cakeScene.js").then((m) => m.mountCakeScene),
      () => import("./birthday/balloons.js").then((m) => m.mountBalloons),
      () =>
        import("./newyear/bunting.js").then(
          (m) => (layer) =>
            m.mountBunting(layer, [
              "HAPPY BIRTHDAY YUKIOS",
              `YUKIOS ${getBirthdayAge()}`,
            ]),
        ),
    ],
    desktopExtras: [
      () =>
        import("./newyear/taskbarConfetti.js").then(
          (m) => m.mountTaskbarConfetti,
        ),
      () => import("./birthday/wishCake.js").then((m) => m.mountWishCake),
    ],
  },
  {
    id: "christmas",
    name: "Christmas",
    icon: "fas fa-snowflake",
    dates: "1 December to 6 January",
    description: "Snow, lights and a village",
    modeKey: StorageKeys.christmasEventMode,
    isInSeason: isChristmasSeason,
    greeting: christmasGreeting,
    scenery: [
      () => import("./christmas/villageScene.js").then((m) => m.mountVillage),
      () => import("./christmas/liteMotion.js").then((m) => m.mountLiteMotion),
      () =>
        import("./christmas/stringLights.js").then((m) => m.mountStringLights),
      () => import("./christmas/sleigh.js").then((m) => m.mountSleigh),
      () => import("./christmas/snowfall.js").then((m) => m.mountSnowfall),
    ],
    desktopExtras: [
      () =>
        import("./christmas/taskbarSnow.js").then((m) => m.mountTaskbarSnow),
      () => import("./christmas/gift.js").then((m) => m.mountGift),
    ],
  },
  {
    id: "halloween",
    name: "Halloween",
    icon: "fas fa-ghost",
    dates: "10 October to 1 November",
    description: "A haunted hill, bats and pumpkins",
    modeKey: StorageKeys.halloweenEventMode,
    isInSeason: isHalloweenSeason,
    greeting: halloweenGreeting,
    scenery: [
      () => import("./halloween/hauntedScene.js").then((m) => m.mountHaunted),
      () =>
        import("./halloween/pumpkinLights.js").then(
          (m) => m.mountPumpkinLights,
        ),
      () => import("./halloween/witch.js").then((m) => m.mountWitch),
      () => import("./halloween/nightLife.js").then((m) => m.mountNightLife),
    ],
    desktopExtras: [
      () =>
        import("./halloween/taskbarSlime.js").then((m) => m.mountTaskbarSlime),
      () => import("./halloween/treat.js").then((m) => m.mountTreat),
    ],
  },
];
