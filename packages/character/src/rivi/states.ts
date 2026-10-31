import { AnimationState } from "../animation-state.js";
import type { BodyChannels, SampleContext } from "../channels.js";
import {
  REST_BODY,
  armRest,
  chainRoot,
  offsetToward,
  withRest,
} from "./rig.js";

const POINT_REACH = 32;

function waveTarget(time: number): { x: number; y: number } {
  const root = chainRoot(armRest("left"));
  const flap = Math.sin(time * 9);
  return {
    x: root.x + 16 + flap * 6,
    y: root.y - 26 - Math.abs(flap) * 8,
  };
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
    const sway = Math.sin(ctx.time * 1.15) * 5;
    return withRest({
      bodyY: breath * 1.6,
      bodyScaleX: 1 + breath * 0.012,
      bodyScaleY: 1 - breath * 0.018,
      leftHandX: REST_BODY.leftHandX + sway,
      rightHandX: REST_BODY.rightHandX - sway,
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
      bodyScaleX: 1 + breath * 0.01 + Math.abs(bounce) * 0.01,
      bodyScaleY: 1 - breath * 0.012,
      bubbleEmphasis: 0.16,
      leftHandY: REST_BODY.leftHandY + bounce * 3,
      rightHandY: REST_BODY.rightHandY - bounce * 3,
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
      bodyY: Math.abs(Math.sin(cycle)) * -5,
      bodyX: Math.sin(cycle * 0.5) * 2,
      bodyRotation: left * 0.04,
      bodyScaleY: 1 + Math.abs(left) * 0.02,
      leftFootX: REST_BODY.leftFootX + left * 6,
      leftFootY: REST_BODY.leftFootY - Math.max(0, left) * 16,
      rightFootX: REST_BODY.rightFootX + right * 6,
      rightFootY: REST_BODY.rightFootY - Math.max(0, right) * 16,
      leftHandX: REST_BODY.leftHandX - left * 8,
      leftHandY: REST_BODY.leftHandY - Math.abs(left) * 4,
      rightHandX: REST_BODY.rightHandX - right * 8,
      rightHandY: REST_BODY.rightHandY - Math.abs(right) * 4,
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
      bodyRotation: -0.02,
    });
  }
}

export class HappyState extends AnimationState {
  readonly id = "happy";
  readonly label = "Happy";

  sample(ctx: SampleContext): BodyChannels {
    const phase = (ctx.time * 2.4) % 1;
    const hop = Math.sin(phase * Math.PI);
    const squash = phase > 0.82 ? (phase - 0.82) / 0.18 : phase < 0.12 ? 1 - phase / 0.12 : 0;
    const left = chainRoot(armRest("left"));
    const right = chainRoot(armRest("right"));
    return withRest({
      bodyY: -hop * 16 + squash * 4,
      bodyScaleX: 1 + squash * 0.06 - hop * 0.02,
      bodyScaleY: 1 - squash * 0.08 + hop * 0.04,
      leftHandX: left.x + 28,
      leftHandY: left.y - 96 - hop * 18,
      rightHandX: right.x - 28,
      rightHandY: right.y - 96 - hop * 18,
      leftFootY: REST_BODY.leftFootY - hop * 6,
      rightFootY: REST_BODY.rightFootY - hop * 6,
    });
  }
}

export class ThinkState extends AnimationState {
  readonly id = "think";
  readonly label = "Think";

  sample(ctx: SampleContext): BodyChannels {
    const nod = Math.sin(ctx.time * 1.4) * 2;
    return withRest({
      bodyY: nod * 0.4,
      bodyRotation: 0.04,
      rightHandX: -116,
      rightHandY: 2 + nod * 0.15,
    });
  }
}

export class ListenState extends AnimationState {
  readonly id = "listen";
  readonly label = "Listen";

  sample(ctx: SampleContext): BodyChannels {
    const lean = 0.1 + Math.sin(ctx.time * 1.2) * 0.02;
    return withRest({
      bodyX: 6,
      bodyRotation: lean,
      bodyY: Math.sin(ctx.time * 1.5) * 0.8,
      rightHandX: REST_BODY.rightHandX - 6,
      rightHandY: REST_BODY.rightHandY - 4,
    });
  }
}

export class SurprisedState extends AnimationState {
  readonly id = "surprised";
  readonly label = "Surprised";

  sample(ctx: SampleContext): BodyChannels {
    const phase = (ctx.time % 1.6) / 1.6;
    const jump = phase < 0.28 ? Math.sin((phase / 0.28) * Math.PI) : 0;
    const left = chainRoot(armRest("left"));
    const right = chainRoot(armRest("right"));
    return withRest({
      bodyY: -jump * 20,
      bodyScaleX: 1 - jump * 0.04,
      bodyScaleY: 1 + jump * 0.06,
      leftHandX: left.x + 78,
      leftHandY: left.y - 28 - jump * 30,
      rightHandX: right.x - 78,
      rightHandY: right.y - 28 - jump * 30,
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
