import type { CharacterFrame } from "../frame.js";
import type { Vec2 } from "../vec.js";
import { BELLY_CENTER, transformPoint } from "./rig.js";

/**
 * Belly plate ("table") in body-local space.
 * The center sits between the legs. Offset is in character space from that
 * center after the body pose. Rotation 0 keeps the body's orientation.
 */
export const TABLE_LOCAL = {
  x: -50,
  y: 58,
  width: 100,
  height: 52,
  rx: 18,
} as const;

export const TABLE_LOCAL_CENTER: Vec2 = BELLY_CENTER;

/** Censor field in character space, about as wide as the table, centered on its attach point. */
export const CENSOR_GRID = {
  width: TABLE_LOCAL.width,
  height: 60,
} as const;

/** Rest attach point: the table center while the body is at the origin. */
export const DEFAULT_CENSOR_ATTACH: Vec2 = {
  x: TABLE_LOCAL_CENTER.x,
  y: TABLE_LOCAL_CENTER.y,
};

export function tableRestCenter(body: CharacterFrame["body"]): Vec2 {
  return transformPoint(TABLE_LOCAL_CENTER, body);
}

/**
 * Extra transform inside the body group.
 * Undefined when the plate should stay on its authored geometry.
 */
export function tableLocalTransform(
  body: CharacterFrame["body"],
  offset: Vec2,
  rotation: number,
): string | undefined {
  if (offset.x === 0 && offset.y === 0 && rotation === 0) return undefined;

  const sx = body.scaleX === 0 ? 1 : body.scaleX;
  const sy = body.scaleY === 0 ? 1 : body.scaleY;
  const cos = Math.cos(body.rotation);
  const sin = Math.sin(body.rotation);
  const lox = (cos * offset.x + sin * offset.y) / sx;
  const loy = (-sin * offset.x + cos * offset.y) / sy;
  if (rotation === 0) return `translate(${fine(lox)} ${fine(loy)})`;

  const cx = TABLE_LOCAL_CENTER.x;
  const cy = TABLE_LOCAL_CENTER.y;
  const deg = (rotation * 180) / Math.PI;
  return `translate(${fine(cx + lox)} ${fine(cy + loy)}) scale(${fine(1 / sx)} ${fine(1 / sy)}) rotate(${fine(deg)}) scale(${fine(sx)} ${fine(sy)}) translate(${fine(-cx)} ${fine(-cy)})`;
}

/**
 * Places {@link TABLE_LOCAL} in character space.
 * For a layer that is not already inside the body group.
 */
export function tableCharacterTransform(
  body: CharacterFrame["body"],
  offset: Vec2,
  rotation: number,
): string {
  const rest = tableRestCenter(body);
  const placedX = rest.x + offset.x;
  const placedY = rest.y + offset.y;
  const deg = ((body.rotation + rotation) * 180) / Math.PI;
  const cx = TABLE_LOCAL_CENTER.x;
  const cy = TABLE_LOCAL_CENTER.y;
  return `translate(${fine(placedX)} ${fine(placedY)}) rotate(${fine(deg)}) scale(${fine(body.scaleX)} ${fine(body.scaleY)}) translate(${fine(-cx)} ${fine(-cy)})`;
}

function fine(value: number): number {
  return Math.round(value * 10000) / 10000;
}
