import { clamp, easeInOut, mix } from "popmotion";
import { vec2 } from "gl-matrix";
import type { Character } from "../character.js";
import { mixBody, mixFace, type BodyChannels, type SampleContext, type Side } from "../channels.js";
import { solveChain } from "../chain.js";
import type { CharacterFrame, LimbFrame } from "../frame.js";
import { createPoseBlend } from "../pose-blend.js";
import type { Vec2 } from "../vec.js";
import { RIVI_EMOTION_LIST } from "./emotions.js";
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
  transformChain,
  transformPoint,
  offsetToward,
} from "./rig.js";
import { DEFAULT_CENSOR_ATTACH } from "./table.js";
import { blinkAmount, layoutSpeech, overlayViseme } from "./speech.js";
import { RIVI_STATE_LIST } from "./states.js";

/** Goals inside this distance keep the authored hook. Past it, the chain unfolds into IK. */
const FOLD_GAP = 22;
const UNFOLD_SPAN = 48;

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

function gap(a: Vec2, b: Vec2): number {
  return vec2.distance(vec2.fromValues(a.x, a.y), vec2.fromValues(b.x, b.y));
}

function mixPoints(from: readonly Vec2[], to: readonly Vec2[], t: number): Vec2[] {
  return from.map((point, index) => {
    const other = to[index] ?? point;
    return { x: mix(point.x, other.x, t), y: mix(point.y, other.y, t) };
  });
}

function shearTo(points: readonly Vec2[], goal: Vec2): Vec2[] {
  const tip = points[points.length - 1];
  if (!tip) return [...points];
  const last = points.length - 1;
  return points.map((point, index) => {
    const along = last === 0 ? 0 : index / last;
    return {
      x: mix(point.x, point.x + (goal.x - tip.x), along),
      y: mix(point.y, point.y + (goal.y - tip.y), along),
    };
  });
}

function toFrame(points: readonly Vec2[]): LimbFrame {
  const root = points[0];
  const end = points[points.length - 1];
  if (!root || !end) throw new Error("Limb curve is empty");
  return { root, end, points };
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
export class Rivi implements Character {
  readonly id = "rivi";
  readonly name = "Rivi";

  private readonly bodyMachine = createPoseBlend(RIVI_STATE_LIST, "shy", mixBody);
  private readonly faceMachine = createPoseBlend(RIVI_EMOTION_LIST, "shy", mixFace);
  private readonly listeners = new Set<() => void>();
  private readonly hands: Record<Side, LimbOverride> = {
    left: limbOverride(),
    right: limbOverride(),
  };
  private readonly feet: Record<Side, LimbOverride> = {
    left: limbOverride(),
    right: limbOverride(),
  };

  private time = 0;
  private speech: string | null = null;
  private readonly speechEase = settledEase(0.32);
  private tableOffset: Vec2 = { x: 0, y: 0 };
  private tableRotation = 0;
  private censorVisible = false;
  private censorAttach: Vec2 = { x: DEFAULT_CENSOR_ATTACH.x, y: DEFAULT_CENSOR_ATTACH.y };

  getState(): string {
    return this.bodyMachine.getId();
  }

  getEmotion(): string {
    return this.faceMachine.getId();
  }

  setState(id: string): void {
    this.bodyMachine.set(id);
    this.emit();
  }

  setEmotion(id: string): void {
    this.faceMachine.set(id);
    this.emit();
  }

  say(text: string | null): void {
    const next = text && text.trim().length > 0 ? text : null;
    this.speech = next;
    this.emit();
  }

  getSpeech(): string | null {
    return this.speech;
  }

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

  tick(dtSeconds: number): void {
    const dt = Math.max(0, dtSeconds);
    this.time += dt;
    this.bodyMachine.tick(dt);
    this.faceMachine.tick(dt);
    easeToward(this.speechEase, this.speech ? 1 : 0, dt);
    easeToward(this.hands.left.ease, this.hands.left.explicit || this.hands.left.direction ? 1 : 0, dt);
    easeToward(this.hands.right.ease, this.hands.right.explicit || this.hands.right.direction ? 1 : 0, dt);
    easeToward(this.feet.left.ease, this.feet.left.explicit ? 1 : 0, dt);
    easeToward(this.feet.right.ease, this.feet.right.explicit ? 1 : 0, dt);
    this.emit();
  }

  getFrame(): CharacterFrame {
    const ctx = this.context();
    const bodyChannels = this.bodyMachine.sample(ctx);
    const faceChannels = overlayViseme(this.faceMachine.sample(ctx), this.time, this.speech);
    const blink = blinkAmount(this.time);
    const body = {
      x: bodyChannels.bodyX,
      y: bodyChannels.bodyY,
      rotation: bodyChannels.bodyRotation,
      scaleX: bodyChannels.bodyScaleX,
      scaleY: bodyChannels.bodyScaleY,
    };
    const scale = (body.scaleX + body.scaleY) / 2;

    const leftArm = this.limb("arm", "left", body, scale, handGoal(bodyChannels, "left"), this.hands.left);
    const rightArm = this.limb("arm", "right", body, scale, handGoal(bodyChannels, "right"), this.hands.right);
    const leftLeg = this.limb("leg", "left", body, scale, footGoal(bodyChannels, "left"), this.feet.left);
    const rightLeg = this.limb("leg", "right", body, scale, footGoal(bodyChannels, "right"), this.feet.right);

    const bubbleLocal = { x: 82 + this.speechEase.value * 18, y: -98 - this.speechEase.value * 14 };
    const bubbleWorld = transformPoint(bubbleLocal, body);
    const layout = layoutSpeech(this.speech, this.speechEase.value, bodyChannels.bubbleEmphasis);

    return {
      state: this.getState(),
      emotion: this.getEmotion(),
      speech: this.speech,
      body,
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
        ...faceChannels,
        eyeOpen: faceChannels.eyeOpen * (1 - blink),
      },
      bubble: {
        x: bubbleWorld.x,
        y: bubbleWorld.y,
        rotation: -0.3 + body.rotation,
        width: layout.width,
        height: layout.height,
        radius: layout.radius,
        lines: layout.lines,
        fontSize: layout.fontSize,
        textOpacity: layout.textOpacity,
      },
    };
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private context(): SampleContext {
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
    const restWorld = transformChain(rest, body);
    const goalWorld = transformPoint(goalLocal, body);
    const bendWorld = override.pole ?? transformPoint(bend, body);
    const lengths = segmentLengths(segment, scale);
    const posed = this.poseCurve(restWorld, goalWorld, lengths, bendWorld);

    const active = this.resolveTarget(posed, override, kind === "arm", segment * SEGMENT_COUNT * scale);
    if (active) override.held = active;
    const target = active ?? override.held;
    const weight = override.ease.value;
    const root = posed[0];
    if (!target || weight <= 0 || !root) {
      if (weight <= 0) override.held = null;
      return toFrame(posed);
    }

    const solved = solveChain({ root, target, lengths, bend: bendWorld });
    return toFrame(mixPoints(posed, solved, weight));
  }

  private poseCurve(
    restWorld: readonly Vec2[],
    goal: Vec2,
    lengths: readonly number[],
    bend: Vec2,
  ): Vec2[] {
    const root = restWorld[0];
    const tip = restWorld[restWorld.length - 1];
    if (!root || !tip) return [...restWorld];
    const sheared = shearTo(restWorld, goal);
    const distance = gap(tip, goal);
    if (distance <= FOLD_GAP) return sheared;
    const solved = solveChain({ root, target: goal, lengths, bend });
    const unfold = easeInOut(clamp(0, 1, (distance - FOLD_GAP) / UNFOLD_SPAN));
    return mixPoints(sheared, solved, unfold);
  }

  private resolveTarget(
    posed: readonly Vec2[],
    override: LimbOverride,
    isArm: boolean,
    fullReach: number,
  ): Vec2 | null {
    if (override.explicit) return override.explicit;
    const root = posed[0];
    if (!isArm || !override.direction || !root) return null;
    return offsetToward(root, override.direction, fullReach * COMFORTABLE_REACH);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
