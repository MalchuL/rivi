import { vec2 } from "gl-matrix";
import type { BodyChannels, Side } from "../channels.js";
import type { CharacterFrame } from "../frame.js";
import type { Vec2 } from "../vec.js";

/**
 * Six bones per limb. Segment length is the drag limit: a target past
 * this reach stops at the end of the chain instead of growing a long stick.
 * Arm reach is 42, leg reach is 30, on a body that is 188 by 204.
 */
export const SEGMENT_COUNT = 6;
export const ARM_SEGMENT = 7;
export const LEG_SEGMENT = 5;
export const ARM_REACH = SEGMENT_COUNT * ARM_SEGMENT;
export const LEG_REACH = SEGMENT_COUNT * LEG_SEGMENT;
export const COMFORTABLE_REACH = 0.74;

/**
 * Small hook on the lower corner, beside the belly.
 * The root is the stroke centerline, radius 54 around the corner center
 * (40, 48), inward of the outer rim. The curl is about 5 by 6.
 */
export const LEFT_ARM_REST: readonly Vec2[] = [
  { x: 70.78, y: 92.37 },
  { x: 73.78, y: 93.37 },
  { x: 75.78, y: 95.37 },
  { x: 75.78, y: 97.37 },
  { x: 73.78, y: 98.37 },
  { x: 71.78, y: 97.87 },
  { x: 70.78, y: 96.37 },
];

/**
 * Stub at the belly's bottom edge. The round cap ends just below it,
 * splayed slightly outward.
 */
export const LEFT_LEG_REST: readonly Vec2[] = [
  { x: 50, y: 108 },
  { x: 50.6, y: 110 },
  { x: 51.2, y: 112 },
  { x: 51.8, y: 114 },
  { x: 52.5, y: 116 },
  { x: 53.2, y: 118 },
  { x: 54, y: 120 },
];

/** Center of the belly rect (`x=-50 y=58`, 100 by 52) in body space. */
export const BELLY_CENTER: Vec2 = { x: 0, y: 84 };

export const RIGHT_ARM_REST: readonly Vec2[] = LEFT_ARM_REST.map((point) => ({ x: -point.x, y: point.y }));
export const RIGHT_LEG_REST: readonly Vec2[] = LEFT_LEG_REST.map((point) => ({ x: -point.x, y: point.y }));

/** Outside of the body, so a reach curls away from the face. */
export const LEFT_ARM_BEND: Vec2 = { x: 132, y: 128 };
export const RIGHT_ARM_BEND: Vec2 = { x: -132, y: 128 };
export const LEFT_LEG_BEND: Vec2 = { x: 52, y: 168 };
export const RIGHT_LEG_BEND: Vec2 = { x: -52, y: 168 };

function tip(points: readonly Vec2[]): Vec2 {
  const end = points[points.length - 1];
  if (!end) throw new Error("Rest curve is empty");
  return end;
}

const leftHand = tip(LEFT_ARM_REST);
const rightHand = tip(RIGHT_ARM_REST);
const leftFoot = tip(LEFT_LEG_REST);
const rightFoot = tip(RIGHT_LEG_REST);

export const REST_BODY: BodyChannels = {
  bodyX: 0,
  bodyY: 0,
  bodyRotation: 0,
  bodyScaleX: 1,
  bodyScaleY: 1,
  leftHandX: leftHand.x,
  leftHandY: leftHand.y,
  rightHandX: rightHand.x,
  rightHandY: rightHand.y,
  leftFootX: leftFoot.x,
  leftFootY: leftFoot.y,
  rightFootX: rightFoot.x,
  rightFootY: rightFoot.y,
  bubbleEmphasis: 0,
};

export function withRest(patch: Partial<BodyChannels>): BodyChannels {
  return { ...REST_BODY, ...patch };
}

export function segmentLengths(segment: number, scale: number): number[] {
  return Array.from({ length: SEGMENT_COUNT }, () => segment * scale);
}

export function chainRoot(points: readonly Vec2[]): Vec2 {
  const root = points[0];
  if (!root) throw new Error("Rest curve is empty");
  return root;
}

export function offsetToward(origin: Vec2, direction: Vec2, distance: number): Vec2 {
  const vector = vec2.fromValues(direction.x, direction.y);
  const length = vec2.length(vector);
  if (length < 1e-6) return { x: origin.x + distance, y: origin.y };
  vec2.scale(vector, vector, distance / length);
  return { x: origin.x + vector[0], y: origin.y + vector[1] };
}

export function transformPoint(local: Vec2, body: CharacterFrame["body"]): Vec2 {
  const scaled = vec2.fromValues(local.x * body.scaleX, local.y * body.scaleY);
  const rotated = vec2.create();
  vec2.rotate(rotated, scaled, vec2.fromValues(0, 0), body.rotation);
  return { x: rotated[0] + body.x, y: rotated[1] + body.y };
}

export function transformChain(points: readonly Vec2[], body: CharacterFrame["body"]): Vec2[] {
  return points.map((point) => transformPoint(point, body));
}

export function armRest(side: Side): readonly Vec2[] {
  return side === "left" ? LEFT_ARM_REST : RIGHT_ARM_REST;
}

export function legRest(side: Side): readonly Vec2[] {
  return side === "left" ? LEFT_LEG_REST : RIGHT_LEG_REST;
}

export function armBend(side: Side): Vec2 {
  return side === "left" ? LEFT_ARM_BEND : RIGHT_ARM_BEND;
}

export function legBend(side: Side): Vec2 {
  return side === "left" ? LEFT_LEG_BEND : RIGHT_LEG_BEND;
}
