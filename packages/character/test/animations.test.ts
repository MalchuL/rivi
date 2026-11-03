import { describe, expect, it } from "vitest";
import { bodyTransform } from "../src/rivi/rendering/parts";
import { Rivi } from "../src/rivi/rivi";
import { RIVI_STATE_LIST } from "../src/rivi/animations/states";
import { ARM_REACH, LEG_REACH, armRest, legRest } from "../src/rivi/rig/rig";

const context = (time: number) => ({ time, speech: null, handDirection: { left: null, right: null } });

describe("animation poses", () => {
  it("preserves subtle body transforms in the SVG instead of rounding away motion", () => {
    const transform = bodyTransform({ x: 0.015, y: 0.025, rotation: 0.024, scaleX: 1.016, scaleY: 0.984 });
    expect(transform).toContain("translate(0.015 0.025)");
    expect(transform).toContain("scale(1.016 0.984)");
    expect(transform).not.toContain("rotate(1.4)");
  });

  it("plants Happy's feet, preserves body area, and opens the arm silhouette at the apex", () => {
    const happy = RIVI_STATE_LIST.find((clip) => clip.id === "happy")!;
    for (const time of [0, 0.08, 0.18, 0.72, 0.78, 0.9, 1.2, 1.8]) {
      const rivi = new Rivi();
      rivi.setState("happy");
      rivi.tick(1.8 + time);
      const frame = rivi.getFrame();
      expect(frame.leftLeg.end.x).toBeCloseTo(50, 1);
      expect(frame.rightLeg.end.x).toBeCloseTo(-50, 1);
      expect(frame.leftLeg.end.y).toBeCloseTo(138, 1);
      expect(frame.rightLeg.end.y).toBeCloseTo(138, 1);
      expect(frame.body.scaleX * frame.body.scaleY).toBeCloseTo(1, 6);
    }
    const apex = happy.sample(context(0.52));
    expect(apex.leftHandX).toBeGreaterThan(104);
    expect(apex.rightHandX).toBeLessThan(-104);
    expect(apex.leftHandY).toBeLessThan(80);
    expect(happy.sample(context(0.18)).bodyY).toBeGreaterThan(happy.sample(context(0)).bodyY);
    expect(apex.bodyY).toBeLessThan(-15);
  });

  it("samples the same performance at 30, 60, and 120 fps", () => {
    const frames = [30, 60, 120].map((fps) => {
      const rivi = new Rivi();
      rivi.tick(7);
      rivi.setState("happy");
      rivi.setEmotion("happy");
      for (let step = 0; step < fps; step += 1) rivi.tick(1 / fps);
      return rivi.getFrame();
    });
    for (const frame of frames.slice(1)) {
      expect(frame.body.y).toBeCloseTo(frames[0]!.body.y, 6);
      expect(frame.leftArm.end.x).toBeCloseTo(frames[0]!.leftArm.end.x, 4);
      expect(frame.leftLeg.end.y).toBeCloseTo(frames[0]!.leftLeg.end.y, 4);
    }
  });

  it("keeps motion continuous through loops and interrupted transitions", () => {
    const rivi = new Rivi();
    let previous = rivi.getFrame();
    for (const state of RIVI_STATE_LIST) {
      rivi.setState(state.id);
      for (let step = 0; step < 960; step += 1) {
        rivi.tick(1 / 240);
        const frame = rivi.getFrame();
        for (const key of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
          for (let index = 0; index < frame[key].points.length; index += 1) {
            const a = previous[key].points[index]!;
            const b = frame[key].points[index]!;
            expect(Math.hypot(b.x - a.x, b.y - a.y), `${state.id} ${key} joint ${index}`).toBeLessThan(2);
          }
        }
        previous = frame;
        if (step === 12) rivi.setState("idle");
        if (step === 18) rivi.setState(state.id);
      }
    }
  });

  it("has smooth timing at the hop and surprise loop boundaries", () => {
    for (const [id, times] of [["happy", [0.18, 0.30, 0.46, 0.58, 0.72, 0.82, 1.02, 1.8]], ["surprised", [0.10, 0.22, 0.38, 0.62]]] as const) {
      const state = RIVI_STATE_LIST.find((clip) => clip.id === id)!;
      for (const time of times) {
        const before = state.sample(context(time - 0.000001));
        const at = state.sample(context(time));
        const after = state.sample(context(time + 0.000001));
        for (const key of ["bodyY", "bodyScaleX", "bodyScaleY", "leftHandY", "rightHandY"] as const) {
          const velocityChange = (after[key] - 2 * at[key] + before[key]) / 0.000001;
          expect(Math.abs(velocityChange)).toBeLessThan(0.1);
        }
      }
    }
  });

  for (const state of RIVI_STATE_LIST) {
    it(`${state.id} keeps authored targets reachable and limbs at their bone lengths`, () => {
      const rivi = new Rivi();
      rivi.setState(state.id);
      for (let step = 0; step < 180; step += 1) {
        const pose = state.sample(context(step / 60));
        for (const side of ["left", "right"] as const) {
          const arm = armRest(side)[0]!;
          const leg = legRest(side)[0]!;
          expect(Math.hypot(pose[`${side}HandX`] - arm.x, pose[`${side}HandY`] - arm.y)).toBeLessThanOrEqual(ARM_REACH + 0.001);
          expect(Math.hypot(pose[`${side}FootX`] - leg.x, pose[`${side}FootY`] - leg.y)).toBeLessThanOrEqual(LEG_REACH + 0.001);
        }
        rivi.tick(1 / 60);
        const frame = rivi.getFrame();
        const scale = (frame.body.scaleX + frame.body.scaleY) / 2;
        for (const [limb, reach] of [
          [frame.leftArm, ARM_REACH], [frame.rightArm, ARM_REACH],
          [frame.leftLeg, LEG_REACH], [frame.rightLeg, LEG_REACH],
        ] as const) {
          for (let index = 1; index < limb.points.length; index += 1) {
            const a = limb.points[index - 1]!;
            const b = limb.points[index]!;
            expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(reach * scale / 6, 3);
          }
        }
      }
    });
  }
});
