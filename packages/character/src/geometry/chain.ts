import { BaseboneConstraintType, Bone2D, Chain2D, V2 } from "ikts";
import type { Vec2 } from "./vec.js";

/** Degrees of bend allowed between consecutive bones. Keeps the chain a curve. */
const BEND_DEGREES = 55;

export interface ChainSolve {
  readonly root: Vec2;
  readonly target: Vec2;
  readonly lengths: readonly number[];
  /** World point the chain prefers to bend toward. */
  readonly bend: Vec2;
}

/**
 * Solves a pinned 2D bone chain with the ikts FABRIK solver.
 * The bend point only picks which side the chain curls; the solver places the bones.
 */
export function solveChain(input: ChainSolve): Vec2[] {
  const first = input.lengths[0];
  if (first === undefined || input.lengths.length < 2) {
    throw new Error("A limb chain needs at least two bones");
  }

  const chain = new Chain2D();
  chain.setFixedBaseMode(true);
  chain.setSolveDistanceThreshold(0.04);
  chain.setMaxIterationAttempts(30);

  const root = new V2(input.root.x, input.root.y);
  const target = new V2(input.target.x, input.target.y);
  const toTarget = target.minus(root);
  if (toTarget.length() < 1e-4) toTarget.set(1, 0);
  else toTarget.normalize();

  const bendOffset = new V2(input.bend.x, input.bend.y).minus(root);
  if (bendOffset.length() < 1e-4) bendOffset.set(0, 1);
  else bendOffset.normalize();

  // Seed a circular arc so FABRIK preserves an even bend instead of a sharp elbow.
  const reach = input.lengths.reduce((sum, length) => sum + length, 0);
  const ratio = Math.min(1, target.minus(root).length() / reach);
  const count = input.lengths.length;
  let low = 0;
  let high = (2 * Math.PI) / count;
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const turn = (low + high) / 2;
    const chord = Math.sin(count * turn / 2) / (count * Math.sin(turn / 2));
    if (chord > ratio) low = turn;
    else high = turn;
  }
  const turn = (low + high) / 2;
  const side = toTarget.cross(bendOffset) >= 0 ? 1 : -1;
  const direction = toTarget.clone();
  direction.rotate(side * turn * (count - 1) / 2);

  chain.addBone(new Bone2D(root, undefined, direction, first, BEND_DEGREES, BEND_DEGREES));
  for (let index = 1; index < count; index += 1) {
    const length = input.lengths[index] ?? first;
    const nextDirection = toTarget.clone();
    nextDirection.rotate(side * turn * ((count - 1) / 2 - index));
    chain.addConsecutiveBone(nextDirection, length, BEND_DEGREES, BEND_DEGREES);
  }
  chain.setBaseboneConstraintType(BaseboneConstraintType.GLOBAL_ROTOR);
  chain.setBaseboneConstraintUV(direction);
  chain.solveForTarget(target);

  const base = chain.bones[0];
  if (!base) throw new Error("IK chain has no bones");
  const points: Vec2[] = [{ x: base.start.x, y: base.start.y }];
  for (const bone of chain.bones) {
    points.push({ x: bone.end.x, y: bone.end.y });
  }
  return points;
}
