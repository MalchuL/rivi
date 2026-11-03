import { describe, expect, it } from "vitest";
import type { SampleContext } from "../src/animation/channels";
import { createPoseBlend, type PoseClip } from "../src/animation/pose-blend";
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
  it("starts a performance at entry time and preserves the source clock when interrupted", () => {
    const clips = ["a", "b", "c"].map((id) => ({
      id, blendDuration: 0.2, restartOnEnter: true, sample: (ctx: SampleContext) => ctx.time,
    }));
    const machine = createPoseBlend(clips, "a", mix);
    machine.tick(10);
    machine.set("b");
    expect(machine.sample(context(10))).toBeCloseTo(10);
    machine.tick(0.1);
    const before = machine.sample(context(10.1));
    machine.set("c");
    expect(machine.sample(context(10.1))).toBeCloseTo(before);
    machine.tick(0.2);
    expect(machine.sample(context(10.3))).toBeCloseTo(0.2);
  });

  it("preserves the current pose across repeated interruptions and keeps clips animated", () => {
    const machine = createPoseBlend([clip("a", 0), clip("b", 10), clip("c", 20)], "a", (from, to, t) => ({
      base: mix(from.base, to.base, t),
      wave: mix(from.wave, to.wave, t),
    }));

    machine.set("b");
    machine.tick(0.175);
    expect(machine.sample(context(0)).base).toBeCloseTo(5);
    machine.set("c");
    expect(machine.sample(context(0)).base).toBeCloseTo(5);
    machine.tick(0.175);
    expect(machine.sample(context(1)).base).toBeCloseTo(12.5);
    expect(machine.sample(context(1)).wave).toBeCloseTo(Math.sin(1));
    machine.set("a");
    expect(machine.sample(context(1)).base).toBeCloseTo(12.5);
    machine.tick(0.35);
    expect(machine.sample(context(2)).base).toBeCloseTo(0);
  });

  it("supports scalar poses including zero", () => {
    const machine = createPoseBlend([
      { id: "a", blendDuration: 1, sample: () => 10 },
      { id: "b", blendDuration: 1, sample: () => 0 },
    ], "a", mix);
    machine.set("b");
    machine.tick(0.5);
    expect(machine.sample(context(0))).toBeCloseTo(5);
    machine.tick(0.5);
    expect(machine.sample(context(0))).toBe(0);
  });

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
