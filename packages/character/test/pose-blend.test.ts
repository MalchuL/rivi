import { describe, expect, it } from "vitest";
import type { SampleContext } from "../src/channels";
import { createPoseBlend, type PoseClip } from "../src/pose-blend";
import { mix } from "popmotion";

interface Pose {
  readonly base: number;
  readonly wave: number;
}

function context(time: number): SampleContext {
  return { time, speech: null, handDirection: { left: null, right: null } };
}

function clip(id: string, base: number): PoseClip<Pose> {
  return {
    id,
    blendDuration: 0.35,
    sample(ctx) {
      return { base, wave: Math.sin(ctx.time) };
    },
  };
}

describe("pose blend", () => {
  it("switches from A to B and finishes on the destination after the blend", () => {
    const machine = createPoseBlend([clip("a", 0), clip("b", 10)], "a", (from, to, t) => ({
      base: mix(from.base, to.base, t),
      wave: mix(from.wave, to.wave, t),
    }));

    expect(machine.getId()).toBe("a");
    expect(machine.sample(context(0)).base).toBeCloseTo(0);

    machine.set("b");
    expect(machine.getId()).toBe("b");

    machine.tick(0.175);
    const mid = machine.sample(context(0.2));
    expect(mid.base).toBeCloseTo(5, 5);
    expect(mid.wave).toBeCloseTo(Math.sin(0.2), 5);

    machine.tick(0.175);
    expect(machine.getId()).toBe("b");
    const done = machine.sample(context(0.4));
    expect(done.base).toBeCloseTo(10, 5);
    expect(done.wave).toBeCloseTo(Math.sin(0.4), 5);
  });
});
