import { Character } from "../character.js";
import { createRig } from "../rig/controls.js";
import { Animation, Emotion, Pose, type SemanticPose } from "../animation/semantic.js";
import type { Side } from "../animation/channels.js";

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
  sample(): Pose { return new Pose(); }
}
class Neutral extends Emotion {
  readonly id = "neutral"; readonly label = "Neutral";
  sample(): Pose { return new Pose(); }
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
  constructor() { super(createRig(REST, { x: 100, y: 116 }, 20, 20), [new Idle()], [new Neutral()], "idle", "neutral"); }
  getFrame(): PipFrame {
    const pose = this.samplePose();
    const body = pose.body!;
    const elements: Record<string, Record<string, number>> = Object.fromEntries(Object.entries(pose).map(([name, value]) => [name, { ...value }]));
    for (const side of ["left", "right"] as const satisfies readonly Side[]) {
      const hand = this.rig.hand(side)!;
      const x = side === "left" ? 60 : -60;
      const local = pose[`${side}Hand`]!;
      const cos = Math.cos(body.rotation!); const sin = Math.sin(body.rotation!);
      const world = { x: body.x! + cos * (x + local.x!) * body.scaleX! - sin * (8 + local.y!) * body.scaleY!,
        y: body.y! + sin * (x + local.x!) * body.scaleX! + cos * (8 + local.y!) * body.scaleY! };
      const rootX = side === "left" ? 40 : -40;
      const root = { x: body.x! + cos * rootX * body.scaleX! - sin * 10 * body.scaleY!,
        y: body.y! + sin * rootX * body.scaleX! + cos * 10 * body.scaleY! };
      const direction = hand.direction;
      const length = direction ? Math.hypot(direction.x, direction.y) : 0;
      const active = hand.explicit ?? (direction && length > 1e-6 ? { x: root.x + direction.x / length * 15, y: root.y + direction.y / length * 15 } : null);
      if (active) {
        const dx = active.x - root.x; const dy = active.y - root.y;
        const distance = Math.hypot(dx, dy);
        const reach = 20 * (Math.abs(body.scaleX!) + Math.abs(body.scaleY!)) / 2;
        const amount = distance > reach ? reach / distance : 1;
        hand.held = { x: root.x + dx * amount, y: root.y + dy * amount };
      }
      const target = hand.held;
      if (hand.ease.value === 0) hand.held = null;
      const end = target ? { x: world.x + (target.x - world.x) * hand.ease.value, y: world.y + (target.y - world.y) * hand.ease.value } : world;
      const dx = end.x - body.x!; const dy = end.y - body.y!;
      elements[`${side}Hand`] = { x: (cos * dx + sin * dy) / body.scaleX! - x, y: (-sin * dx + cos * dy) / body.scaleY! - 8 };
      hand.setSolved(end);
    }
    return { animation: this.getAnimation(), emotion: this.getEmotion(), speech: this.getSpeech(), elements };
  }
}
