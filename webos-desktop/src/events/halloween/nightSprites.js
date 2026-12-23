import { createElement } from "../../shared/domUtils.js";

export function createBatSprite(pose, bodyColor, rimColor) {
  const sprite = createElement("canvas");
  sprite.width = 96;
  sprite.height = 48;
  const drawing = sprite.getContext("2d");
  const lift = [0, 9, 18, 9, 0][pose];
  drawing.beginPath();
  drawing.moveTo(48, 24);
  drawing.bezierCurveTo(35, 6 - lift, 21, 4 - lift, 4, 8 + lift);
  drawing.bezierCurveTo(13, 15, 12, 18, 3, 24);
  drawing.bezierCurveTo(16, 22, 20, 30, 26, 34);
  drawing.bezierCurveTo(30, 28, 34, 28, 39, 31);
  drawing.bezierCurveTo(42, 26, 45, 25, 48, 24);
  drawing.bezierCurveTo(51, 25, 54, 26, 57, 31);
  drawing.bezierCurveTo(62, 28, 66, 28, 70, 34);
  drawing.bezierCurveTo(76, 30, 80, 22, 93, 24);
  drawing.bezierCurveTo(84, 18, 83, 15, 92, 8 + lift);
  drawing.bezierCurveTo(75, 4 - lift, 61, 6 - lift, 48, 24);
  drawing.closePath();
  drawing.shadowColor = rgba(rimColor, 0.7);
  drawing.shadowBlur = 7;
  drawing.fillStyle = bodyColor;
  drawing.fill();
  drawing.strokeStyle = rimColor;
  drawing.lineWidth = 1.2;
  drawing.stroke();
  return sprite;
}

export function createGhostSprite(color, inkColor) {
  const sprite = createElement("canvas");
  sprite.width = 128;
  sprite.height = 166;
  const drawing = sprite.getContext("2d");
  drawing.shadowColor = rgba(color, 0.7);
  drawing.shadowBlur = 16;
  drawing.fillStyle = rgba(color, 0.72);
  drawing.beginPath();
  drawing.moveTo(18, 148);
  drawing.lineTo(18, 53);
  drawing.bezierCurveTo(18, 8, 110, 8, 110, 53);
  drawing.lineTo(110, 148);
  drawing.bezierCurveTo(99, 137, 91, 137, 80, 148);
  drawing.bezierCurveTo(69, 159, 60, 159, 49, 148);
  drawing.bezierCurveTo(38, 137, 29, 137, 18, 148);
  drawing.fill();
  drawing.shadowBlur = 0;
  drawing.fillStyle = inkColor;
  drawing.beginPath();
  drawing.ellipse(48, 70, 5, 8, 0, 0, Math.PI * 2);
  drawing.ellipse(80, 70, 5, 8, 0, 0, Math.PI * 2);
  drawing.fill();
  drawing.beginPath();
  drawing.arc(64, 77, 12, 0.2, Math.PI - 0.2);
  drawing.strokeStyle = inkColor;
  drawing.lineWidth = 3;
  drawing.stroke();
  return sprite;
}

export function createFogSprite(color, index) {
  const sprite = createElement("canvas");
  sprite.width = 360;
  sprite.height = 140;
  const drawing = sprite.getContext("2d");
  const gradient = drawing.createRadialGradient(180, 70, 5, 180, 70, 180);
  gradient.addColorStop(0, rgba(color, 0.8));
  gradient.addColorStop(0.45, rgba(color, 0.4));
  gradient.addColorStop(1, rgba(color, 0));
  drawing.fillStyle = gradient;
  drawing.beginPath();
  drawing.ellipse(180, 70, 175 - index, 64 + index, 0, 0, Math.PI * 2);
  drawing.fill();
  return sprite;
}

export function resolveColor(value) {
  const probe = createElement("canvas").getContext("2d");
  probe.fillStyle = value;
  return probe.fillStyle;
}

export function rgba(color, alpha) {
  const value = color.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
}

export function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
