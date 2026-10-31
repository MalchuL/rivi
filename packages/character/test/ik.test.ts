import { describe, expect, it } from "vitest";
import { solveChain } from "../src/chain";

const LENGTHS = [24, 24, 24, 24, 24, 24];

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function sideOf(target: { x: number; y: number }, point: { x: number; y: number }): number {
  return target.x * point.y - target.y * point.x;
}

function maxTurnDegrees(points: readonly { x: number; y: number }[]): number {
  let max = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const next = points[index + 1];
    if (!previous || !current || !next) continue;
    const ax = current.x - previous.x;
    const ay = current.y - previous.y;
    const bx = next.x - current.x;
    const by = next.y - current.y;
    const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
    if (turn > max) max = turn;
  }
  return (max * 180) / Math.PI;
}

describe("solveChain", () => {
  it("reaches a reachable target with one chain of at least six joints", () => {
    const root = { x: 0, y: 0 };
    const target = { x: 40, y: 50 };
    const solved = solveChain({ root, target, lengths: LENGTHS, bend: { x: 0, y: 40 } });
    const end = solved[solved.length - 1];
    expect(solved.length).toBe(LENGTHS.length + 1);
    expect(solved.length).toBeGreaterThanOrEqual(7);
    expect(end).toBeDefined();
    if (!end) return;
    expect(distance(end, target)).toBeLessThan(0.2);
    expect(solved.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
    expect(maxTurnDegrees(solved)).toBeLessThanOrEqual(56);
  });

  it("clamps an unreachable target to the chain length", () => {
    const solved = solveChain({
      root: { x: 0, y: 0 },
      target: { x: 500, y: 20 },
      lengths: LENGTHS,
      bend: { x: 0, y: 40 },
    });
    const end = solved[solved.length - 1];
    expect(end).toBeDefined();
    if (!end) return;
    const reach = distance(end, { x: 0, y: 0 });
    expect(reach).toBeLessThanOrEqual(144 + 1e-3);
    expect(reach).toBeGreaterThan(143.5);
    expect(solved.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
  });

  it("bends toward the pole and does not flip", () => {
    const target = { x: 80, y: 10 };
    const down = solveChain({
      root: { x: 0, y: 0 },
      target,
      lengths: LENGTHS,
      bend: { x: 0, y: 40 },
    });
    const up = solveChain({
      root: { x: 0, y: 0 },
      target,
      lengths: LENGTHS,
      bend: { x: 0, y: -40 },
    });
    const downMid = down[3];
    const upMid = up[3];
    expect(downMid).toBeDefined();
    expect(upMid).toBeDefined();
    if (!downMid || !upMid) return;
    expect(sideOf(target, downMid)).toBeGreaterThan(0);
    expect(sideOf(target, upMid)).toBeLessThan(0);
    expect(maxTurnDegrees(down)).toBeLessThanOrEqual(56);
    expect(maxTurnDegrees(up)).toBeLessThanOrEqual(56);
  });
});
