import { Character } from "../character.js";
import { Animation, Emotion, type SemanticPose } from "../semantic.js";

const REST: SemanticPose = {
  body: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
  leftHand: { x: 0, y: 0 }, rightHand: { x: 0, y: 0 },
  leftEye: { open: 1 }, rightEye: { open: 1 },
  leftBrow: { raise: 0 }, rightBrow: { raise: 0 },
  mouth: { smile: 0.4, open: 0, width: 1 },
  tail: { angle: 0 },
};
class Idle extends Animation {
  readonly id = "idle"; readonly label = "Idle";
  sample(): SemanticPose { return {}; }
}
class Neutral extends Emotion {
  readonly id = "neutral"; readonly label = "Neutral";
  sample(): SemanticPose { return {}; }
}
export interface PipFrame {
  readonly animation: string;
  readonly emotion: string;
  readonly speech: string | null;
  readonly elements: SemanticPose;
}
/** A small second rig with hands, eyes, brows, a mouth, and a tail. */
export class Pip extends Character<PipFrame> {
  readonly id = "pip";
  readonly name = "Pip";
  constructor() { super(REST, [new Idle()], [new Neutral()], "idle", "neutral"); }
  getFrame(): PipFrame {
    return { animation: this.getAnimation(), emotion: this.getEmotion(), speech: this.getSpeech(), elements: this.samplePose() };
  }
}
