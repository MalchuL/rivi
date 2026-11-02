import { describe, expect, it } from "vitest";
import { Animation, Character, Control, Emotion, HandControl, KeyframeTrack, Pip, Pose, Rig, Rivi, ScalarControl, type SampleContext } from "../src/index";

class RelativeWave extends Animation {
  readonly id = "relative-wave"; readonly label = "Relative wave";
  private readonly track = new KeyframeTrack([{ time: 0, value: 0 }, { time: 1, value: -0.5 }, { time: 2, value: 0 }], true);
  sample({ time }: SampleContext): Pose {
    const pose = new Pose();
    pose.hand("left").set({ y: this.track.sample(time) });
    pose.control("tail").set({ angle: 30 });
    pose.control("extraHand").set({ x: 0.25 });
    return pose;
  }
}

class Neutral extends Emotion {
  readonly id = "neutral"; readonly label = "Neutral";
  sample(): Pose { return new Pose(); }
}

class ExtraRig extends Character<Readonly<Record<string, Readonly<Record<string, number>>>>> {
  readonly id = "extra"; readonly name = "Extra";
  constructor() {
    super(new Rig([
      new HandControl({ name: "leftHand", rest: { x: 0, y: 0 }, units: { x: 80, y: 80 } }),
      new HandControl({ name: "extraHand", rest: { x: 0, y: 0 }, units: { x: 80, y: 80 } }),
      new ScalarControl({ name: "tail", rest: { angle: 0 } }),
    ]), [new RelativeWave()], [new Neutral()], "relative-wave", "neutral");
  }
  getFrame() { return this.samplePose(); }
}

describe("composable rig controls", () => {
  it("scales shared motion to each rig and ignores absent anatomy", () => {
    const rivi = new Rivi(); const pip = new Pip(); const extra = new ExtraRig();
    const shared = new RelativeWave();
    rivi.registerAnimation(shared); pip.registerAnimation(shared);
    rivi.play("relative-wave"); pip.play("relative-wave");
    rivi.tick(1); pip.tick(1); extra.tick(1);
    expect(rivi.rig.hand("left")!.getValue().y).toBeCloseTo(-21);
    expect(pip.getFrame().elements.leftHand!.y).toBeCloseTo(-10);
    expect(extra.getFrame().leftHand!.y).toBeCloseTo(-40);
    expect(extra.getFrame().extraHand!.x).toBeCloseTo(20);
    expect(extra.rig.limb("extraHand")).toBeInstanceOf(HandControl);
    expect(extra.getFrame().tail!.angle).toBe(30);
    expect(rivi.rig.get("tail")).toBeUndefined();
  });

  it("allows per-instance live facial overrides and returns to the animation", () => {
    const rivi = new Rivi(); const other = new Rivi();
    rivi.play("idle"); other.play("idle"); rivi.tick(1); other.tick(1);
    const face = rivi.rig.get("face")!;
    face.set({ x: 0.1, opacity: 0.5 });
    expect(rivi.getFrame().face.offset!.x).toBeCloseTo(18.8);
    expect(rivi.getFrame().face.opacity).toBeCloseTo(0.5);
    expect(other.getFrame().face.offset!.x).toBeCloseTo(0);
    expect(face.getValue().x).toBeCloseTo(18.8);
    face.clear();
    expect(rivi.getFrame().face.offset!.x).toBeCloseTo(0);
    expect(() => face.set({ x: NaN })).toThrow();
  });

  it("provides bounded live hand targets on Pip and releases them smoothly", () => {
    const pip = new Pip(); const hand = pip.rig.hand("left")!;
    pip.tick(0); const before = pip.getFrame().elements.leftHand!.x!;
    hand.setTarget({ x: 500, y: 10 }); pip.tick(1);
    const frame = pip.getFrame();
    expect(frame.elements.leftHand!.x!).toBeCloseTo(0);
    expect(hand.getPosition()!.x).toBeCloseTo(60);
    hand.setTarget({ x: 40, y: 25 }); pip.tick(1);
    expect(pip.getFrame().elements.leftHand!.x!).toBeLessThan(before);
    hand.setTarget(null); pip.tick(1);
    expect(pip.getFrame().elements.leftHand!.x!).toBeCloseTo(before);
  });

  it("solves a reusable limb with target priority and an explicit pole", () => {
    const character = new ExtraRig();
    const hand = character.rig.hand("left")!;
    const options = { root: { x: 0, y: 0 }, target: { x: 30, y: 0 }, lengths: [10, 10, 10, 10], bend: { x: 0, y: 20 } };
    hand.setTarget({ x: 15, y: 15 }); hand.setPole({ x: -10, y: 30 }); character.tick(1);
    const frame = hand.solve(options);
    expect(Math.hypot(frame.end.x - 15, frame.end.y - 15)).toBeLessThan(0.2);
    for (let i = 1; i < frame.points.length; i += 1) {
      expect(Math.hypot(frame.points[i]!.x - frame.points[i - 1]!.x, frame.points[i]!.y - frame.points[i - 1]!.y)).toBeCloseTo(10, 2);
    }
    expect(() => hand.solve({ ...options, lengths: [0, 10] })).toThrow(/geometry/);
  });

  it("samples keyed holds and loops and validates track and rig definitions", () => {
    const track = new KeyframeTrack([{ time: 0, value: 0 }, { time: 1, value: 1 }, { time: 2, value: 1 }, { time: 3, value: 0 }], true);
    expect(track.sample(1.5)).toBeCloseTo(1);
    expect(track.sample(4.5)).toBeCloseTo(1);
    const eased = new KeyframeTrack([{ time: 0, value: 0, ease: (t) => t * t }, { time: 1, value: 1 }]);
    expect(eased.sample(0.5)).toBeCloseTo(0.25);
    expect(() => new KeyframeTrack([{ time: 0, value: 1 }, { time: 0, value: 2 }])).toThrow();
    const tail = new Control({ name: "tail", rest: { angle: 0 } });
    const rig = new Rig([tail]);
    expect(() => rig.add(new Control({ name: "tail", rest: { angle: 0 } }))).toThrow(/already exists/);
    expect(() => new Rig([tail])).toThrow(/already belongs/);
  });
});
