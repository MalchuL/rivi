import { easeInOut, interpolate } from "popmotion";
import { AnimationState } from "../../animation/animation-state.js";
import type { BodyChannels, SampleContext } from "../../animation/channels.js";
import {
  REST_BODY,
  armRest,
  chainRoot,
  offsetToward,
  withRest,
} from "../rig/rig.js";

const POINT_REACH = 32;

// Absolute-time samplers are independent of frame rate and safe to seek in previews.
const happyTimes = [0, 0.18, 0.30, 0.46, 0.58, 0.72, 0.82, 1.02, 1.8];
const happyLift = interpolate(happyTimes, [0, 0, 14, 30, 26, 0, 0, 0, 0], { ease: easeInOut });
const happyScale = interpolate(happyTimes, [1, 0.94, 1.04, 1, 1.02, 0.94, 0.98, 1, 1], { ease: easeInOut });
const happyArms = interpolate(
  [0, 0.18, 0.34, 0.52, 0.66, 0.82, 1.10, 1.8],
  [-10, 12, 6, -24, -24, -16, -10, -10], { ease: easeInOut },
);
const surprisePop = interpolate([0, 0.10, 0.22, 0.38, 0.62], [0, 1, 1, 0.2, 0], { ease: easeInOut });
const surpriseHands = interpolate([0, 0.10, 0.34, 0.50], [0, 0.3, 1, 1], { ease: easeInOut });

function waveTarget(time: number): { x: number; y: number } {
  const root = chainRoot(armRest("left"));
  // A hand-led arc stays outside the torso even with the low attachment point.
  const phase = time % 2.4;
  const envelope = phase < 1.6 ? Math.sin(Math.PI * phase / 1.6) ** 2 : 0;
  const angle = (-18 + Math.sin(phase * 10) * 13 * envelope) * Math.PI / 180;
  return { x: root.x + 40 * Math.cos(angle), y: root.y + 40 * Math.sin(angle) };
}

function pointAims(ctx: SampleContext): { side: "left" | "right"; dir: { x: number; y: number } }[] {
  const right = ctx.handDirection.right;
  const left = ctx.handDirection.left;
  if (right && left) {
    return [
      { side: "right", dir: right },
      { side: "left", dir: left },
    ];
  }
  if (left) return [{ side: "left", dir: left }];
  if (right) return [{ side: "right", dir: right }];
  return [{ side: "right", dir: { x: -1, y: -0.35 } }];
}

export class IdleState extends AnimationState {
  readonly id = "idle";
  readonly label = "Idle";

  sample(ctx: SampleContext): BodyChannels {
    const breath = Math.sin(ctx.time * 1.7);
    const sway = (1 + Math.sin(ctx.time * 1.15)) * 2.5;
    return withRest({
      bodyY: breath * 1.6,
      bodyScaleX: 1 + breath * 0.012,
      bodyScaleY: 1 - breath * 0.018,
      leftHandX: REST_BODY.leftHandX - sway,
      rightHandX: REST_BODY.rightHandX + sway,
    });
  }
}

export class TalkState extends AnimationState {
  readonly id = "talk";
  readonly label = "Talk";

  sample(ctx: SampleContext): BodyChannels {
    const bounce = Math.sin(ctx.time * 8);
    const breath = Math.sin(ctx.time * 1.7);
    return withRest({
      bodyY: breath * 1.2 + bounce * 3.2,
      bodyScaleX: 1 + breath * 0.01 + bounce * bounce * 0.02,
      bodyScaleY: 1 - breath * 0.012,
      bubbleEmphasis: 0.16,
      leftHandX: REST_BODY.leftHandX - 5,
      rightHandX: REST_BODY.rightHandX + 5,
      leftHandY: REST_BODY.leftHandY + Math.sin(ctx.time * 8 - 0.4) * 5,
      rightHandY: REST_BODY.rightHandY - Math.sin(ctx.time * 8 - 0.4) * 5,
    });
  }
}

export class WaveState extends AnimationState {
  readonly id = "wave";
  readonly label = "Wave";

  sample(ctx: SampleContext): BodyChannels {
    const hand = waveTarget(ctx.time);
    const bob = Math.sin(ctx.time * 9) * 1.5;
    return withRest({
      bodyY: bob,
      bodyRotation: Math.sin(ctx.time * 9) * 0.03,
      leftHandX: hand.x,
      leftHandY: hand.y,
    });
  }
}

export class PointState extends AnimationState {
  readonly id = "point";
  readonly label = "Point";

  sample(ctx: SampleContext): BodyChannels {
    let pose = withRest({ bodyRotation: -0.04 });
    for (const aim of pointAims(ctx)) {
      const goal = offsetToward(chainRoot(armRest(aim.side)), aim.dir, POINT_REACH);
      if (aim.side === "left") pose = { ...pose, leftHandX: goal.x, leftHandY: goal.y };
      else pose = { ...pose, rightHandX: goal.x, rightHandY: goal.y };
    }
    return pose;
  }
}

export class WalkState extends AnimationState {
  readonly id = "walk";
  readonly label = "Walk";

  sample(ctx: SampleContext): BodyChannels {
    const cycle = ctx.time * 5.2;
    const left = Math.sin(cycle);
    const right = Math.sin(cycle + Math.PI);
    return withRest({
      bodyY: -2.5 + Math.cos(cycle * 2) * 2.5,
      bodyX: Math.sin(cycle * 0.5) * 2,
      bodyRotation: left * 0.04,
      bodyScaleX: 1 - Math.cos(cycle * 2) * 0.025,
      bodyScaleY: 1 + Math.cos(cycle * 2) * 0.025,
      leftFootX: REST_BODY.leftFootX + left * 6,
      leftFootY: REST_BODY.leftFootY - (1 - Math.cos(cycle)) * 5,
      rightFootX: REST_BODY.rightFootX + right * 6,
      rightFootY: REST_BODY.rightFootY - (1 - Math.cos(cycle + Math.PI)) * 5,
      leftHandX: REST_BODY.leftHandX - 10 - left * 5,
      leftHandY: REST_BODY.leftHandY + Math.sin(cycle - 0.4) * 8,
      rightHandX: REST_BODY.rightHandX + 10 + right * 5,
      rightHandY: REST_BODY.rightHandY + Math.sin(cycle + Math.PI - 0.4) * 8,
    });
  }
}

export class ShyState extends AnimationState {
  readonly id = "shy";
  readonly label = "Shy";

  sample(ctx: SampleContext): BodyChannels {
    const settle = Math.sin(ctx.time * 1.3);
    return withRest({
      bodyY: 1.5 + settle * 0.6,
      bodyScaleX: 1.015,
      bodyScaleY: 0.985 - settle * 0.006,
      bodyRotation: -0.035,
    });
  }
}

export class HappyState extends AnimationState {
  readonly id = "happy";
  readonly label = "Happy";

  readonly blendDuration = 0.16;

  sample(ctx: SampleContext): BodyChannels {
    const time = ctx.time % 1.8;
    const scaleY = happyScale(time);
    const scaleX = 1 / scaleY;
    const angle = happyArms(time) * Math.PI / 180;
    const root = chainRoot(armRest("left"));
    const hand = { x: root.x + 40 * Math.cos(angle), y: root.y + 40 * Math.sin(angle) };
    return withRest({
      // Plant both feet at world y=138 during preparation, landing, and the hold.
      bodyY: 138 - 132 * scaleY - happyLift(time),
      bodyScaleX: scaleX,
      bodyScaleY: scaleY,
      leftHandX: hand.x,
      leftHandY: hand.y,
      rightHandX: -hand.x,
      rightHandY: hand.y,
      leftFootX: 50 / scaleX,
      rightFootX: -50 / scaleX,
      leftFootY: 132,
      rightFootY: 132,
    });
  }
}

export class ThinkState extends AnimationState {
  readonly id = "think";
  readonly label = "Think";

  sample(ctx: SampleContext): BodyChannels {
    const nod = Math.sin(ctx.time * 1.4) * 2;
    const root = chainRoot(armRest("right"));
    return withRest({
      bodyY: nod * 0.4,
      bodyRotation: 0.04,
      rightHandX: root.x - 32,
      rightHandY: root.y - 12 + nod * 0.3,
    });
  }
}

export class ListenState extends AnimationState {
  readonly id = "listen";
  readonly label = "Listen";

  sample(ctx: SampleContext): BodyChannels {
    const lean = 0.07 + Math.sin(ctx.time * 1.2) * 0.008;
    return withRest({
      bodyX: 6,
      bodyRotation: lean,
      bodyY: Math.sin(ctx.time * 1.5) * 0.3,
      rightHandX: REST_BODY.rightHandX + 10,
      rightHandY: REST_BODY.rightHandY - 12,
    });
  }
}

export class SurprisedState extends AnimationState {
  readonly id = "surprised";
  readonly label = "Surprised";

  readonly blendDuration = 0.12;

  sample(ctx: SampleContext): BodyChannels {
    const pop = surprisePop(ctx.time);
    const hands = surpriseHands(ctx.time);
    const left = chainRoot(armRest("left"));
    return withRest({
      bodyY: -pop * 8,
      bodyScaleX: 1 / (1 + pop * 0.035),
      bodyScaleY: 1 + pop * 0.035,
      // A narrow, recoiling pose reads differently from Happy's open-arm arc.
      leftHandX: REST_BODY.leftHandX + (left.x + 29 - REST_BODY.leftHandX) * hands,
      leftHandY: REST_BODY.leftHandY + (left.y - 24 - REST_BODY.leftHandY) * hands,
      rightHandX: REST_BODY.rightHandX + (-left.x - 29 - REST_BODY.rightHandX) * hands,
      rightHandY: REST_BODY.rightHandY + (left.y - 24 - REST_BODY.rightHandY) * hands,
    });
  }
}

export const RIVI_STATE_LIST = [
  new IdleState(),
  new TalkState(),
  new WaveState(),
  new PointState(),
  new WalkState(),
  new ShyState(),
  new HappyState(),
  new ThinkState(),
  new ListenState(),
  new SurprisedState(),
] as const;

export type RiviStateId = (typeof RIVI_STATE_LIST)[number]["id"];

export const RIVI_STATES: readonly { id: RiviStateId; label: string }[] = RIVI_STATE_LIST.map((state) => ({
  id: state.id,
  label: state.label,
}));
