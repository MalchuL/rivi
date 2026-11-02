import { describe, expect, it } from "vitest";
import { ARM_REACH, LEG_REACH, transformPoint } from "../src/rivi/rig";
import { Rivi } from "../src/rivi/rivi";

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function middle(points: readonly { x: number; y: number }[]): { x: number; y: number } {
  const point = points[Math.floor(points.length / 2)];
  if (!point) throw new Error("limb has no middle joint");
  return point;
}

/** Signed side of `point` relative to the line from `origin` through `toward`. */
function cross(
  origin: { x: number; y: number },
  toward: { x: number; y: number },
  point: { x: number; y: number },
): number {
  return (toward.x - origin.x) * (point.y - origin.y) - (toward.y - origin.y) * (point.x - origin.x);
}

/** A pole on the opposite side of the root-to-target line from `side`. */
function oppositePole(
  origin: { x: number; y: number },
  toward: { x: number; y: number },
  side: number,
): { x: number; y: number } {
  const tx = toward.x - origin.x;
  const ty = toward.y - origin.y;
  const length = Math.hypot(tx, ty) || 1;
  const nx = -ty / length;
  const ny = tx / length;
  const flip = side >= 0 ? -1 : 1;
  return { x: origin.x + nx * 36 * flip, y: origin.y + ny * 36 * flip };
}

function settle(character: Rivi, steps = 8): void {
  for (let i = 0; i < steps; i += 1) character.tick(0.05);
}

describe("Rivi", () => {
  it("starts with relaxed downward arms and keeps the original limb attachments", () => {
    const rivi = new Rivi();
    for (const dt of [0, 0.05, 0.35]) {
      rivi.tick(dt);
      const frame = rivi.getFrame();
      for (const [side, direction] of [["left", 1], ["right", -1]] as const) {
        expect(frame[`${side}Arm`].root).toEqual(
          transformPoint({ x: direction * 70.78, y: 92.37 }, frame.body),
        );
        expect(frame[`${side}Leg`].root).toEqual(
          transformPoint({ x: direction * 50, y: 108 }, frame.body),
        );
      }
      for (const [arm, direction] of [[frame.leftArm, 1], [frame.rightArm, -1]] as const) {
        expect((arm.end.x - arm.root.x) * direction).toBeGreaterThan(0);
        expect(arm.end.y - arm.root.y).toBeGreaterThan(ARM_REACH * 0.6);
        expect((middle(arm.points).x - (arm.root.x + arm.end.x) / 2) * direction).toBeGreaterThan(1);
        expect(arm.points).toHaveLength(7);
      }
      for (const leg of [frame.leftLeg, frame.rightLeg]) {
        expect(leg.end.y - leg.root.y).toBeGreaterThan(LEG_REACH * 0.8);
        // Grounded feet stay in place as the body leans slightly.
        expect(Math.abs(leg.end.x - leg.root.x)).toBeLessThan(8);
        expect(leg.points).toHaveLength(7);
      }
    }
  });

  it("keeps the hands lowered in everyday and passive motions", () => {
    for (const id of ["idle", "shy", "talk", "walk", "fart", "listen-music"]) {
      const rivi = new Rivi();
      rivi.play(id); rivi.tick(0.9);
      const frame = rivi.getFrame();
      for (const arm of [frame.leftArm, frame.rightArm]) {
        expect(arm.end.y - arm.root.y, id).toBeGreaterThan(ARM_REACH * 0.3);
      }
    }
  });

  it("straightens the pointing arm without changing the resting arm", () => {
    const rivi = new Rivi(); rivi.play("point"); rivi.tick(0.8);
    const { leftArm, rightArm } = rivi.getFrame();
    expect(distance(rightArm.root, rightArm.end)).toBeGreaterThan(ARM_REACH * 0.98);
    expect(distance(leftArm.root, leftArm.end)).toBeLessThan(ARM_REACH * 0.95);
    rivi.rig.hand("right")!.setDirection({ x: -1, y: -0.4 }); rivi.tick(0.8);
    const directed = rivi.getFrame().rightArm;
    expect(distance(directed.root, directed.end)).toBeGreaterThan(ARM_REACH * 0.98);
  });

  it("uses the opposite elbow direction for the moving arms in expressive loops", () => {
    for (const [id, sides] of [["talk", ["left", "right"]], ["wave", ["left"]], ["think", ["right"]], ["listen", ["right"]], ["surprised", ["left", "right"]]] as const) {
      const rivi = new Rivi(); rivi.play(id); rivi.tick(0.8);
      for (const side of sides) expect(rivi.rig.get(`${side}Arm`)!.getValue().bend, `${id} ${side}`).toBeCloseTo(1);
    }
  });

  it("sets and clears speech", () => {
    const rivi = new Rivi();
    expect(rivi.getSpeech()).toBeNull();
    rivi.say("Hi");
    expect(rivi.getSpeech()).toBe("Hi");
    rivi.say(null);
    expect(rivi.getSpeech()).toBeNull();
    rivi.say("   ");
    expect(rivi.getSpeech()).toBeNull();
  });

  it("eases a hand back to the pose when the target is cleared", () => {
    const driven = new Rivi();
    const baseline = new Rivi();
    settle(driven);
    settle(baseline);

    const root = driven.getFrame().rightArm.root;
    const target = { x: root.x - 18, y: root.y - 14 };
    driven.rig.hand("right")!.setTarget(target);

    for (let i = 0; i < 40; i += 1) {
      driven.tick(0.05);
      baseline.tick(0.05);
    }

    expect(distance(driven.getFrame().rightArm.end, target)).toBeLessThan(1.25);

    driven.rig.hand("right")!.setTarget(null);
    for (let i = 0; i < 50; i += 1) {
      driven.tick(0.05);
      baseline.tick(0.05);
    }

    const released = driven.getFrame().rightArm.end;
    const posed = baseline.getFrame().rightArm.end;
    expect(distance(released, posed)).toBeLessThan(0.05);
    expect(distance(released, target)).toBeGreaterThan(8);
  });

  it("keeps a dragged hand and foot inside a short reach", () => {
    const rivi = new Rivi();
    settle(rivi);
    const armRoot = rivi.getFrame().leftArm.root;
    const legRoot = rivi.getFrame().leftLeg.root;
    rivi.rig.hand("left")!.setTarget({ x: armRoot.x + 400, y: armRoot.y });
    rivi.rig.foot("left")!.setTarget({ x: legRoot.x, y: legRoot.y + 400 });

    for (let i = 0; i < 40; i += 1) rivi.tick(0.05);

    const frame = rivi.getFrame();
    expect(distance(frame.leftArm.end, armRoot)).toBeLessThanOrEqual(ARM_REACH + 1);
    expect(distance(frame.leftLeg.end, legRoot)).toBeLessThanOrEqual(LEG_REACH + 1);
  });

  it("aims the middle joint at an elbow or knee pole and restores the default bend", () => {
    const rivi = new Rivi();
    settle(rivi);

    const armRoot = rivi.getFrame().leftArm.root;
    const handTarget = { x: armRoot.x + 12, y: armRoot.y - 34 };
    rivi.rig.hand("left")!.setTarget(handTarget);

    const legRoot = rivi.getFrame().leftLeg.root;
    const footTarget = { x: legRoot.x + 8, y: legRoot.y + 20 };
    rivi.rig.foot("left")!.setTarget(footTarget);

    for (let i = 0; i < 40; i += 1) rivi.tick(0.05);

    const defaultArm = rivi.getFrame().leftArm;
    const defaultLeg = rivi.getFrame().leftLeg;
    const defaultElbow = middle(defaultArm.points);
    const defaultKnee = middle(defaultLeg.points);
    const elbowSide = cross(defaultArm.root, handTarget, defaultElbow);
    const kneeSide = cross(defaultLeg.root, footTarget, defaultKnee);
    expect(Math.abs(elbowSide)).toBeGreaterThan(1);
    expect(Math.abs(kneeSide)).toBeGreaterThan(1);

    const elbowPole = oppositePole(defaultArm.root, handTarget, elbowSide);
    const kneePole = oppositePole(defaultLeg.root, footTarget, kneeSide);
    rivi.rig.hand("left")!.setPole(elbowPole);
    rivi.rig.foot("left")!.setPole(kneePole);

    const bent = rivi.getFrame();
    expect(Math.sign(cross(bent.leftArm.root, handTarget, middle(bent.leftArm.points)))).toBe(
      Math.sign(cross(bent.leftArm.root, handTarget, elbowPole)),
    );
    expect(Math.sign(cross(bent.leftLeg.root, footTarget, middle(bent.leftLeg.points)))).toBe(
      Math.sign(cross(bent.leftLeg.root, footTarget, kneePole)),
    );
    expect(distance(bent.leftArm.end, handTarget)).toBeLessThan(1.25);
    expect(distance(bent.leftLeg.end, footTarget)).toBeLessThan(1.25);
    expect(distance(bent.leftArm.end, bent.leftArm.root)).toBeLessThanOrEqual(ARM_REACH + 1);
    expect(distance(bent.leftLeg.end, bent.leftLeg.root)).toBeLessThanOrEqual(LEG_REACH + 1);

    rivi.rig.hand("left")!.setPole(null);
    rivi.rig.foot("left")!.setPole(null);
    const cleared = rivi.getFrame();
    expect(distance(middle(cleared.leftArm.points), defaultElbow)).toBeLessThan(0.05);
    expect(distance(middle(cleared.leftLeg.points), defaultKnee)).toBeLessThan(0.05);
    expect(Math.sign(cross(cleared.leftArm.root, handTarget, middle(cleared.leftArm.points)))).toBe(
      Math.sign(elbowSide),
    );
    expect(Math.sign(cross(cleared.leftLeg.root, footTarget, middle(cleared.leftLeg.points)))).toBe(
      Math.sign(kneeSide),
    );
  });

  it("round-trips table offset, rotation, and censor visibility", () => {
    const rivi = new Rivi();
    expect(rivi.getFrame().table).toEqual({ offset: { x: 0, y: 0 }, rotation: 0 });
    expect(rivi.getFrame().censor.visible).toBe(false);
    expect(rivi.getFrame().censor.attach).toEqual({ x: 0, y: 84 });

    const offset = { x: 12, y: -4 };
    rivi.setTableOffset(offset);
    rivi.setTableRotation(0.5);
    rivi.setCensorVisible(true);
    rivi.setCensorAttach({ x: 3, y: 90 });
    offset.x = 99;

    const frame = rivi.getFrame();
    expect(frame.table.offset).toEqual({ x: 12, y: -4 });
    expect(frame.table.rotation).toBe(0.5);
    expect(frame.censor.visible).toBe(true);
    expect(frame.censor.attach).toEqual({ x: 3, y: 90 });

    rivi.setTableOffset({ x: 0, y: 0 });
    rivi.setTableRotation(0);
    rivi.setCensorVisible(false);
    expect(rivi.getFrame().table).toEqual({ offset: { x: 0, y: 0 }, rotation: 0 });
    expect(rivi.getFrame().censor.visible).toBe(false);
  });

  it("reports the destination state immediately and keeps it after the blend", () => {
    const rivi = new Rivi();
    expect(rivi.getState()).toBe("shy");
    expect(rivi.getEmotion()).toBe("shy");
    rivi.setState("wave");
    rivi.setEmotion("happy");
    expect(rivi.getState()).toBe("wave");
    expect(rivi.getEmotion()).toBe("happy");
    rivi.tick(0.35);
    expect(rivi.getState()).toBe("wave");
    expect(rivi.getEmotion()).toBe("happy");
  });
});
