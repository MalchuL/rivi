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

  const direction = toTarget.clone();
  direction.rotate(toTarget.cross(bendOffset) >= 0 ? 0.65 : -0.65);

  chain.addBone(new Bone2D(root, undefined, direction, first, BEND_DEGREES, BEND_DEGREES));
  for (let index = 1; index < input.lengths.length; index += 1) {
    const length = input.lengths[index] ?? first;
    chain.addConsecutiveBone(direction, length, BEND_DEGREES, BEND_DEGREES);
  }
  chain.setBaseboneConstraintType(BaseboneConstraintType.GLOBAL_ROTOR);
  chain.setBaseboneConstraintUV(toTarget);
  chain.solveForTarget(target);

  const base = chain.bones[0];
  if (!base) throw new Error("IK chain has no bones");
  const points: Vec2[] = [{ x: base.start.x, y: base.start.y }];
  for (const bone of chain.bones) {
    points.push({ x: bone.end.x, y: bone.end.y });
  }
  return points;
}
