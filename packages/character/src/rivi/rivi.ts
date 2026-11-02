import { clamp, easeInOut, mix } from "popmotion";
import { Character } from "../character.js";
import { type BodyChannels, type SampleContext, type Side } from "../channels.js";
import { solveChain } from "../chain.js";
import type { CharacterFrame, EyeFrame, LimbFrame } from "../frame.js";
import type { Vec2 } from "../vec.js";
import type { ElementPose } from "../semantic.js";
import {
  ARM_SEGMENT,
  COMFORTABLE_REACH,
  LEG_SEGMENT,
  SEGMENT_COUNT,
  armBend,
  armRest,
  legBend,
  legRest,
  segmentLengths,
  transformPoint,
  offsetToward,
} from "./rig.js";
import { DEFAULT_CENSOR_ATTACH } from "./table.js";
import { blinkAmount, layoutSpeech, overlayViseme } from "./speech.js";
import { animations, emotions, RIVI_REST, bodyChannels, faceChannels } from "./semantic.js";

interface Ease {
  value: number;
  from: number;
  to: number;
  elapsed: number;
  duration: number;
}

interface LimbOverride {
  explicit: Vec2 | null;
  direction: Vec2 | null;
  /** World pole the chain bends toward. Null keeps the authored outward bend. */
  pole: Vec2 | null;
  /** Last world target, kept while the weight eases back to the pose. */
  held: Vec2 | null;
  ease: Ease;
}

function copyVec(value: Vec2 | null): Vec2 | null {
  if (!value) return null;
  return { x: value.x, y: value.y };
}

function settledEase(duration: number): Ease {
  return { value: 0, from: 0, to: 0, elapsed: duration, duration };
}

function limbOverride(): LimbOverride {
  return { explicit: null, direction: null, pole: null, held: null, ease: settledEase(0.28) };
}

function easeToward(ease: Ease, goal: number, dt: number): void {
  if (goal !== ease.to) {
    ease.from = ease.value;
    ease.to = goal;
    ease.elapsed = 0;
  }
  ease.elapsed += dt;
  if (ease.elapsed >= ease.duration) {
    ease.value = ease.to;
    ease.elapsed = ease.duration;
    return;
  }
  ease.value = mix(ease.from, ease.to, easeInOut(clamp(0, 1, ease.elapsed / ease.duration)));
}

function toFrame(points: readonly Vec2[]): LimbFrame {
  const root = points[0];
  const end = points[points.length - 1];
  if (!root || !end) throw new Error("Limb curve is empty");
  return { root, end, points };
}

function eyeFrame(eye: ElementPose, blink: number): EyeFrame {
  return { open: eye.open! * (1 - blink), scaleX: eye.scaleX!, scaleY: eye.scaleY!,
    lookX: eye.lookX!, lookY: eye.lookY!, squint: eye.squint! };
}

function handGoal(channels: BodyChannels, side: Side): Vec2 {
  return side === "left"
    ? { x: channels.leftHandX, y: channels.leftHandY }
    : { x: channels.rightHandX, y: channels.rightHandY };
}

function footGoal(channels: BodyChannels, side: Side): Vec2 {
  return side === "left"
    ? { x: channels.leftFootX, y: channels.leftFootY }
    : { x: channels.rightFootX, y: channels.rightFootY };
}

/**
 * Rivi, the first character.
 * Geometry and poses live here. Shared blending does not know this type.
 */
export class Rivi extends Character<CharacterFrame> {
  readonly id = "rivi";
  readonly name = "Rivi";

  constructor() { super(RIVI_REST, animations, emotions, "shy", "shy"); }
  private readonly hands: Record<Side, LimbOverride> = {
    left: limbOverride(),
    right: limbOverride(),
  };
  private readonly feet: Record<Side, LimbOverride> = {
    left: limbOverride(),
    right: limbOverride(),
  };

  private readonly speechEase = settledEase(0.32);
  private tableOffset: Vec2 = { x: 0, y: 0 };
  private tableRotation = 0;
  private censorVisible = false;
  private censorAttach: Vec2 = { x: DEFAULT_CENSOR_ATTACH.x, y: DEFAULT_CENSOR_ATTACH.y };

  getState(): string { return this.getAnimation(); }
  setState(id: string): void { this.play(id); }
  setEmotion(id: string): void { this.express(id); }

  setHandDirection(side: Side, direction: Vec2 | null): void {
    this.hands[side].direction = copyVec(direction);
    this.emit();
  }

  setHandTarget(side: Side, target: Vec2 | null): void {
    this.hands[side].explicit = copyVec(target);
    this.emit();
  }

  setElbowTarget(side: Side, target: Vec2 | null): void {
    this.hands[side].pole = copyVec(target);
    this.emit();
  }

  setFootTarget(side: Side, target: Vec2 | null): void {
    this.feet[side].explicit = copyVec(target);
    this.emit();
  }

  setKneeTarget(side: Side, target: Vec2 | null): void {
    this.feet[side].pole = copyVec(target);
    this.emit();
  }

  setTableOffset(offset: Vec2): void {
    this.tableOffset = { x: offset.x, y: offset.y };
    this.emit();
  }

  setTableRotation(radians: number): void {
    this.tableRotation = radians;
    this.emit();
  }

  setCensorVisible(visible: boolean): void {
    this.censorVisible = visible;
    this.emit();
  }

  setCensorAttach(point: Vec2): void {
    this.censorAttach = { x: point.x, y: point.y };
    this.emit();
  }

  protected onTick(dt: number): void {
    easeToward(this.speechEase, this.speech ? 1 : 0, dt);
    easeToward(this.hands.left.ease, this.hands.left.explicit || this.hands.left.direction ? 1 : 0, dt);
    easeToward(this.hands.right.ease, this.hands.right.explicit || this.hands.right.direction ? 1 : 0, dt);
    easeToward(this.feet.left.ease, this.feet.left.explicit ? 1 : 0, dt);
    easeToward(this.feet.right.ease, this.feet.right.explicit ? 1 : 0, dt);
  }

  getFrame(): CharacterFrame {
    const pose = this.samplePose();
    const body = bodyChannels(pose);
    const face = overlayViseme(faceChannels(pose), this.time, this.speech);
    const blink = blinkAmount(this.time);
    const bodyTransform = {
      x: body.bodyX, y: body.bodyY, rotation: body.bodyRotation,
      scaleX: body.bodyScaleX, scaleY: body.bodyScaleY,
    };
    const scale = (bodyTransform.scaleX + bodyTransform.scaleY) / 2;

    const leftArm = this.limb("arm", "left", bodyTransform, scale, handGoal(body, "left"), this.hands.left);
    const rightArm = this.limb("arm", "right", bodyTransform, scale, handGoal(body, "right"), this.hands.right);
    const leftLeg = this.limb("leg", "left", bodyTransform, scale, footGoal(body, "left"), this.feet.left);
    const rightLeg = this.limb("leg", "right", bodyTransform, scale, footGoal(body, "right"), this.feet.right);

    const bubbleLocal = { x: 82 + this.speechEase.value * 18, y: -98 - this.speechEase.value * 14 };
    const bubbleWorld = transformPoint(bubbleLocal, bodyTransform);
    const layout = layoutSpeech(this.speech, this.speechEase.value, body.bubbleEmphasis);

    return {
      state: this.getState(),
      emotion: this.getEmotion(),
      speech: this.speech,
      body: bodyTransform,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      table: {
        offset: { x: this.tableOffset.x, y: this.tableOffset.y },
        rotation: this.tableRotation,
      },
      censor: {
        visible: this.censorVisible,
        attach: { x: this.censorAttach.x, y: this.censorAttach.y },
      },
      face: {
        ...face,
        eyeOpen: face.eyeOpen * (1 - blink),
        leftEye: eyeFrame(pose.leftEye!, blink),
        rightEye: eyeFrame(pose.rightEye!, blink),
        leftBrow: pose.leftBrow!.raise,
        rightBrow: pose.rightBrow!.raise,
      },
      bubble: {
        x: bubbleWorld.x,
        y: bubbleWorld.y,
        rotation: -0.3 + bodyTransform.rotation,
        width: layout.width,
        height: layout.height,
        radius: layout.radius,
        lines: layout.lines,
        fontSize: layout.fontSize,
        textOpacity: layout.textOpacity,
      },
    };
  }

  protected context(): SampleContext {
    return {
      time: this.time,
      speech: this.speech,
      handDirection: {
        left: this.hands.left.direction,
        right: this.hands.right.direction,
      },
    };
  }

  private limb(
    kind: "arm" | "leg",
    side: Side,
    body: CharacterFrame["body"],
    scale: number,
    goalLocal: Vec2,
    override: LimbOverride,
  ): LimbFrame {
    const rest = kind === "arm" ? armRest(side) : legRest(side);
    const bend = kind === "arm" ? armBend(side) : legBend(side);
    const segment = kind === "arm" ? ARM_SEGMENT : LEG_SEGMENT;
    const root = transformPoint(rest[0]!, body);
    const goalWorld = transformPoint(goalLocal, body);
    const bendWorld = override.pole ?? transformPoint(bend, body);
    const lengths = segmentLengths(segment, scale);
    const active = this.resolveTarget(root, override, kind === "arm", segment * SEGMENT_COUNT * scale);
    if (active) override.held = active;
    const target = active ?? override.held;
    const weight = override.ease.value;
    if (weight <= 0) override.held = null;
    // Blend targets before solving so transitions retain bone lengths and a single arc.
    const goal = target && weight > 0 ? {
      x: mix(goalWorld.x, target.x, weight),
      y: mix(goalWorld.y, target.y, weight),
    } : goalWorld;
    return toFrame(solveChain({ root, target: goal, lengths, bend: bendWorld }));
  }

  private resolveTarget(
    root: Vec2,
    override: LimbOverride,
    isArm: boolean,
    fullReach: number,
  ): Vec2 | null {
    if (override.explicit) return override.explicit;
    if (!isArm || !override.direction) return null;
    return offsetToward(root, override.direction, fullReach * COMFORTABLE_REACH);
  }

}
