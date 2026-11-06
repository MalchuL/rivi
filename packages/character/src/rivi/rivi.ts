import { clamp, easeInOut, mix } from "popmotion";
import { Character } from "../character.js";
import { createRig, type LimbControl } from "../rig/controls.js";
import { type BodyChannels, type SampleContext, type Side } from "../animation/channels.js";
import type { CharacterFrame, EyeFrame, LimbFrame } from "../rig/frame.js";
import type { Vec2 } from "../geometry/vec.js";
import type { ElementPose } from "../animation/semantic.js";
import {
  ARM_SEGMENT,
  LEG_SEGMENT,
  GROUND_Y,
  SEGMENT_COUNT,
  armBend,
  armRest,
  legBend,
  legRest,
  segmentLengths,
  transformPoint,
} from "./rig/rig.js";
import { RiviAction, type RiviVisual } from "./animations/actions.js";
import { DEFAULT_CENSOR_ATTACH } from "./rig/table.js";
import { blinkAmount, layoutSpeech, overlayViseme, speechDuration } from "./animations/speech.js";
import { animations, emotions, RIVI_REST, bodyChannels, faceChannels } from "./animations/semantic.js";

interface Ease {
  value: number;
  from: number;
  to: number;
  elapsed: number;
  duration: number;
}

function settledEase(duration: number): Ease {
  return { value: 0, from: 0, to: 0, elapsed: duration, duration };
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

  constructor() { super(createRig(RIVI_REST, { x: 188, y: 204 }, 42, 30), animations, emotions, "shy", "shy"); }
  private fadingVisuals: readonly RiviVisual[] = [];
  private visualFadeElapsed = 0;
  private readonly speechEase = settledEase(0.32);
  private speechElapsed = 0;

  override say(text: string | null): void {
    const next = text?.trim() ? text : null;
    if (next !== this.speech) this.speechElapsed = 0;
    super.say(text);
  }

  getSpeechDuration(): number { return speechDuration(this.speech); }
  getSpeechElapsed(): number { return this.speechElapsed; }

  override play(id: string): void {
    const previous = this.getAction();
    const fading = this.fadingVisuals;
    const elapsed = this.visualFadeElapsed;
    if (previous instanceof RiviAction) {
      this.fadingVisuals = previous.visuals({ ...this.context(), time: this.getActionTime() });
      this.visualFadeElapsed = 0;
    }
    try {
      super.play(id);
    } catch (error) {
      this.fadingVisuals = fading;
      this.visualFadeElapsed = elapsed;
      throw error;
    }
  }

  getState(): string { return this.getAnimation(); }
  setState(id: string): void { this.play(id); }
  setEmotion(id: string): void { this.express(id); }

  protected onTick(dt: number): void {
    if (this.fadingVisuals.length) {
      this.visualFadeElapsed += dt;
      if (this.visualFadeElapsed >= 0.16) this.fadingVisuals = [];
    }
    this.speechElapsed = Math.min(this.getSpeechDuration(), this.speechElapsed + dt);
    easeToward(this.speechEase, this.speech ? 1 : 0, dt);
  }

  getFrame(): CharacterFrame {
    const pose = this.samplePose();
    const body = bodyChannels(pose);
    const remainingSpeech = this.getSpeechDuration() - this.speechElapsed;
    const face = overlayViseme(faceChannels(pose), this.time, this.speech, Math.min(1, remainingSpeech / 0.12));
    const blink = blinkAmount(this.time);
    const bodyTransform = {
      x: body.bodyX, y: body.bodyY, rotation: body.bodyRotation,
      scaleX: body.bodyScaleX, scaleY: body.bodyScaleY,
    };
    const scale = (bodyTransform.scaleX + bodyTransform.scaleY) / 2;

    const action = this.getAction();
    const grounding = Math.max(0, Math.min(1, pose.grounding!.weight!));
    const footContact = (side: Side): number => grounding * Math.max(0, Math.min(1, pose.grounding![side]!));
    if (grounding) {
      // Lower the torso only as far as necessary for both planted feet to remain reachable.
      let correction = 0;
      const reach = LEG_SEGMENT * SEGMENT_COUNT * scale;
      for (const side of ["left", "right"] as const) {
        const root = transformPoint(legRest(side)[0]!, bodyTransform);
        const dx = (side === "left" ? 50 : -50) - root.x;
        if (Math.abs(dx) >= reach) continue;
        const availableY = Math.sqrt(reach * reach - dx * dx) - 0.1;
        correction = Math.max(correction, (GROUND_Y - root.y - availableY) * footContact(side) * (1 - this.rig.foot(side)!.ease.value));
      }
      bodyTransform.y += correction;
    }
    const leftArm = this.limb("arm", "left", bodyTransform, scale, handGoal(body, "left"), this.rig.hand("left")!, pose.leftArm!);
    const rightArm = this.limb("arm", "right", bodyTransform, scale, handGoal(body, "right"), this.rig.hand("right")!, pose.rightArm!);
    const groundedFoot = (side: Side): Vec2 => {
      const goal = footGoal(body, side);
      const contact = footContact(side);
      if (!grounding || Math.abs(bodyTransform.scaleX) < 1e-6 || Math.abs(bodyTransform.scaleY) < 1e-6) return goal;
      const world = transformPoint(goal, bodyTransform);
      const x = mix(world.x, side === "left" ? 50 : -50, contact) - bodyTransform.x;
      // Swinging feet may lift, but should not pass through the ground plane.
      const limitedY = mix(world.y, Math.min(world.y, GROUND_Y), grounding * (1 - this.rig.foot(side)!.ease.value));
      const y = mix(limitedY, GROUND_Y, contact) - bodyTransform.y;
      const cos = Math.cos(bodyTransform.rotation); const sin = Math.sin(bodyTransform.rotation);
      return { x: (cos * x + sin * y) / bodyTransform.scaleX, y: (-sin * x + cos * y) / bodyTransform.scaleY };
    };
    const leftLeg = this.limb("leg", "left", bodyTransform, scale, groundedFoot("left"), this.rig.foot("left")!);
    const rightLeg = this.limb("leg", "right", bodyTransform, scale, groundedFoot("right"), this.rig.foot("right")!);

    const bubbleLocal = { x: 82 + this.speechEase.value * 18, y: -98 - this.speechEase.value * 14 };
    const bubbleWorld = transformPoint(bubbleLocal, bodyTransform);
    const layout = layoutSpeech(this.speech, this.speechEase.value, body.bubbleEmphasis);
    const actionVisuals = action instanceof RiviAction ? action.visuals({ ...this.context(), time: this.getActionTime() }) : [];
    const raisedBlock = actionVisuals.find((visual) => visual.kind === "block" && visual.anchor === "body" && visual.x === 0 && visual.y < DEFAULT_CENSOR_ATTACH.y && visual.opacity > 0.95);

    return {
      visuals: [
        ...this.fadingVisuals.map((visual) => ({ ...visual, opacity: visual.opacity * (1 - easeInOut(Math.min(1, this.visualFadeElapsed / 0.16))) })),
        ...actionVisuals,
      ],
      state: this.getState(),
      emotion: this.getEmotion(),
      speech: this.speech,
      body: bodyTransform,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      censor: {
        visible: raisedBlock !== undefined,
        attach: transformPoint(DEFAULT_CENSOR_ATTACH, bodyTransform),
      },
      face: {
        ...face,
        offset: {
          x: Math.max(-80, Math.min(80, pose.face!.x!)),
          y: Math.max(-12, Math.min(12, pose.face!.y!)),
        },
        scale: {
          x: Math.max(0.7, Math.min(1.2, pose.face!.scaleX!)),
          y: Math.max(0.7, Math.min(1.2, pose.face!.scaleY!)),
        },
        opacity: Math.max(0, Math.min(1, pose.face!.opacity!)),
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
        left: this.rig.hand("left")!.direction,
        right: this.rig.hand("right")!.direction,
      },
    };
  }

  private limb(
    kind: "arm" | "leg",
    side: Side,
    body: CharacterFrame["body"],
    scale: number,
    goalLocal: Vec2,
    override: LimbControl,
    armPose?: ElementPose,
  ): LimbFrame {
    const rest = kind === "arm" ? armRest(side) : legRest(side);
    const bend = kind === "arm" ? armBend(side) : legBend(side);
    const segment = kind === "arm" ? ARM_SEGMENT : LEG_SEGMENT;
    const root = transformPoint(rest[0]!, body);
    const goalWorld = transformPoint(goalLocal, body);
    // Interactive targets retain the ordinary reach while action poses can stretch.
    const styleWeight = kind === "arm" && !override.pole ? 1 - override.ease.value : 0;
    const bendAmount = clamp(0, 1, armPose?.bend ?? 0) * styleWeight;
    const switchStraight = 1 - (2 * bendAmount - 1) ** 2;
    const desiredReach = kind === "arm" ? mix(Math.max(1, Math.min(2.5, armPose?.reach ?? 1)), 1, override.ease.value) : 1;
    const actionReach = mix(desiredReach, 1, switchStraight);
    const lengths = segmentLengths(segment, scale * actionReach);
    const straight = Math.max(clamp(0, 1, armPose?.straight ?? 0) * styleWeight, switchStraight);
    const dx = goalWorld.x - root.x; const dy = goalWorld.y - root.y;
    const distance = Math.hypot(dx, dy);
    const extended = distance > 1e-6 ? mix(distance, Math.max(distance, lengths.reduce((sum, length) => sum + length, 0)), straight) / distance : 1;
    const target = { x: root.x + dx * extended, y: root.y + dy * extended };
    return override.solve({
      root, target, lengths, bend: transformPoint(bend, body),
      ...(kind === "arm" ? { maxTargetY: GROUND_Y - 6 } : {}),
      bendSign: side === "left" ? (bendAmount >= 0.5 ? 1 : -1) : (bendAmount >= 0.5 ? -1 : 1),
      directionReach: segment * SEGMENT_COUNT * scale * (override.pole ? 0.74 : mix(0.74, 1, clamp(0, 1, armPose?.straight ?? 0))),
    });
  }
}
