import { describe, expect, it } from "vitest";
import { Animation, Character, Emotion, Pip, Rivi, Pose, Rig, HandControl } from "../src/index";

class Greeting extends Animation {
  readonly id = "test-shared-greeting"; readonly label = "Greeting";
  sample(): Pose { const p = new Pose(); p.hand("left").set({ y: -0.6 }); p.control("tail").set({ angle: 30 }); p.control("extraHand").set({ x: 20 }); return p; }
}
class Variation extends Greeting {
  override sample(): Pose { const p = new Pose(); p.hand("left").set({ y: -1.25 }); p.control("tail").set({ angle: -20 }); return p; }
}
class Wink extends Emotion {
  readonly id = "test-shared-wink"; readonly label = "Wink";
  sample(): Pose { const p = new Pose(); p.eye("left").set({ open: 0.1 }); p.brow("left").set({ raise: 0.8 }); return p; }
}

describe("semantic character API", () => {
  it("registers reusable clips at runtime, ignores missing elements and resolves local overrides", () => {
    const rivi = new Rivi();
    const pip = new Pip();
    const other = new Pip();
    Character.registerAnimation(new Greeting());
    Character.registerEmotion(new Wink());
    expect(rivi.getAnimations().some((clip) => clip.id === "test-shared-greeting")).toBe(true);
    expect(() => Character.registerAnimation(new Greeting())).toThrow(/already registered/);
    rivi.play("test-shared-greeting"); pip.play("test-shared-greeting"); other.play("test-shared-greeting");
    rivi.express("test-shared-wink"); pip.express("test-shared-wink");
    rivi.tick(1); pip.tick(1); other.tick(1);
    expect(pip.getFrame().elements.tail!.angle).toBeCloseTo(30);
    expect(pip.getFrame().elements.leftHand!.y).toBeCloseTo(-12);
    expect(pip.getFrame().elements.rightHand!.y).toBe(0);
    expect(pip.getFrame().elements.extraHand).toBeUndefined();
    expect(rivi.getFrame().face.leftEye!.open).toBeCloseTo(0.1);
    expect(rivi.getFrame().face.rightEye!.open).toBeCloseTo(1);
    expect(rivi.getFrame().face.leftBrow).toBeCloseTo(0.8);
    expect(pip.getFrame().elements.leftEye!.open).toBeCloseTo(0.1);
    expect(pip.getFrame().elements.rightEye!.open).toBeCloseTo(1);
    pip.registerAnimation(new Variation());
    expect(() => pip.registerAnimation(new Variation())).toThrow(/already registered/);
    pip.play("test-shared-greeting"); pip.tick(1);
    expect(pip.getFrame().elements.tail!.angle).toBeCloseTo(-20);
    expect(other.getFrame().elements.tail!.angle).toBeCloseTo(30);
    expect(() => pip.play("missing")).toThrow(/Unknown clip/);
    expect(pip.getAnimation()).toBe("test-shared-greeting");
  });

  it("lets a new rig expose additional named elements without changing the base API", () => {
    class Rest extends Animation {
      readonly id = "rest"; readonly label = "Rest";
      sample(): Pose { return new Pose(); }
    }
    class Neutral extends Emotion {
      readonly id = "neutral"; readonly label = "Neutral";
      sample(): Pose { return new Pose(); }
    }
    class ExtraHandCharacter extends Character<Readonly<Record<string, Readonly<Record<string, number>>>>> {
      readonly id = "extra"; readonly name = "Extra";
      constructor() { super(new Rig([new HandControl({ name: "extraHand", rest: { x: 0, y: 0 } })]), [new Rest()], [new Neutral()], "rest", "neutral"); }
      getFrame(): Readonly<Record<string, Readonly<Record<string, number>>>> { return this.samplePose(); }
    }
    const character = new ExtraHandCharacter();
    character.registerAnimation(new Greeting());
    character.play("test-shared-greeting"); character.tick(1);
    expect(character.getFrame().extraHand!.x).toBe(20);
    expect(character.getFrame().extraHand!.y).toBe(0);
    expect(character.getFrame().leftHand).toBeUndefined();
  });

  it("blends a running custom clip without snapping when interrupted", () => {
    class Move extends Animation {
      readonly label = "Move";
      constructor(readonly id: string, private readonly y: number) { super(); }
      sample(): Pose { const p = new Pose(); p.hand("left").set({ y: this.y / 20 }); return p; }
    }
    const pip = new Pip();
    pip.registerAnimation(new Move("a", -10));
    pip.registerAnimation(new Move("b", -20));
    pip.play("a"); pip.tick(0.175);
    const before = pip.getFrame().elements.leftHand!.y;
    pip.play("b");
    expect(pip.getFrame().elements.leftHand!.y).toBeCloseTo(before!);
    pip.tick(0.35);
    expect(pip.getFrame().elements.leftHand!.y).toBeCloseTo(-20);
  });

  it("moves Rivi's face as one bounded element and blends interruptions", () => {
    class FaceMove extends Animation {
      readonly id = "face-move"; readonly label = "Face move";
      sample(): Pose { const p = new Pose(); p.face.set({ x: 100 / 188, y: -8 / 204 }); return p; }
    }
    const rivi = new Rivi();
    rivi.registerAnimation(new FaceMove());
    rivi.play("face-move"); rivi.tick(1);
    expect(rivi.getFrame().face.offset).toEqual({ x: 80, y: -8 });
    rivi.play("idle");
    expect(rivi.getFrame().face.offset).toEqual({ x: 80, y: -8 });
    rivi.tick(1);
    expect(rivi.getFrame().face.offset).toEqual({ x: 0, y: 0 });
  });
});
