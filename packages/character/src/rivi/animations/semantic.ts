import { Animation, Emotion, localPose, type SemanticPose } from "../../animation/semantic.js";
import type { BodyChannels, FaceChannels, SampleContext } from "../../animation/channels.js";
import { REST_BODY } from "../rig/rig.js";
import { RIVI_STATE_LIST } from "./states.js";
import { RIVI_ACTIONS } from "./actions.js";
import { RIVI_EMOTION_LIST } from "./emotions.js";

export function bodyPose(body: BodyChannels): SemanticPose {
  return {
    body: { x: body.bodyX, y: body.bodyY, rotation: body.bodyRotation, scaleX: body.bodyScaleX, scaleY: body.bodyScaleY },
    leftHand: { x: body.leftHandX - REST_BODY.leftHandX, y: body.leftHandY - REST_BODY.leftHandY }, rightHand: { x: body.rightHandX - REST_BODY.rightHandX, y: body.rightHandY - REST_BODY.rightHandY },
    leftFoot: { x: body.leftFootX - REST_BODY.leftFootX, y: body.leftFootY - REST_BODY.leftFootY }, rightFoot: { x: body.rightFootX - REST_BODY.rightFootX, y: body.rightFootY - REST_BODY.rightFootY },
    bubble: { emphasis: body.bubbleEmphasis },
  };
}
export function facePose(face: FaceChannels): SemanticPose {
  const eye = { open: face.eyeOpen, scaleX: face.eyeScaleX, scaleY: face.eyeScaleY, lookX: face.lookX, lookY: face.lookY, squint: face.squint };
  return {
    leftEye: eye, rightEye: { ...eye },
    leftBrow: { raise: face.browRaise }, rightBrow: { raise: face.browRaise },
    mouth: { smile: face.mouthSmile, open: face.mouthOpen, width: face.mouthWidth },
    cheeks: { blush: face.blush },
  };
}
const neutral = RIVI_EMOTION_LIST[0].sample({ time: 0, speech: null, handDirection: { left: null, right: null } });
export const RIVI_REST = { ...bodyPose(REST_BODY), ...facePose(neutral), face: { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }, leftArm: { reach: 1, bend: 0, straight: 0 }, rightArm: { reach: 1, bend: 0, straight: 0 }, grounding: { weight: 0, left: 1, right: 1 } };

export const animations: Animation[] = [...RIVI_STATE_LIST.map((clip) => ({
  id: clip.id, label: clip.label, blendDuration: clip.blendDuration, restartOnEnter: clip.restartOnEnter, overrideEmotion: false,
  sample: (ctx: SampleContext) => {
    const pose = bodyPose(clip.sample(ctx));
    if (clip.id === "happy") return localPose(pose);
    if (clip.id === "point") {
      const left = ctx.handDirection.left !== null;
      const right = ctx.handDirection.right !== null || !left;
      return localPose({ ...pose, leftArm: { straight: left ? 1 : 0 }, rightArm: { straight: right ? 1 : 0 }, grounding: { weight: 1 } });
    }
    if (["talk", "wave", "think", "listen", "surprised"].includes(clip.id)) {
      const left = clip.id === "talk" || clip.id === "wave" || clip.id === "surprised";
      const right = clip.id !== "wave";
      return localPose({ ...pose, leftArm: { bend: left ? 1 : 0 }, rightArm: { bend: right ? 1 : 0 }, grounding: { weight: 1 } });
    }
    if (clip.id === "walk") {
      const step = Math.sin(ctx.time * 5.2);
      const leftLift = Math.max(0, step) ** 2;
      const rightLift = Math.max(0, -step) ** 2;
      return localPose({ ...pose,
        leftFoot: { ...pose.leftFoot, y: -8 * leftLift },
        rightFoot: { ...pose.rightFoot, y: -8 * rightLift },
        grounding: { weight: 1, left: Math.max(0, 1 - leftLift * 4), right: Math.max(0, 1 - rightLift * 4) },
      });
    }
    return localPose({ ...pose, grounding: { weight: 1 } });
  },
})), ...RIVI_ACTIONS];
export const emotions: Emotion[] = RIVI_EMOTION_LIST.map((clip) => ({
  id: clip.id, label: clip.label, blendDuration: clip.blendDuration, restartOnEnter: false,
  sample: (ctx: SampleContext) => localPose(facePose(clip.sample(ctx))),
}));

export function bodyChannels(pose: SemanticPose): BodyChannels {
  const body = pose.body!; const leftHand = pose.leftHand!; const rightHand = pose.rightHand!;
  const leftFoot = pose.leftFoot!; const rightFoot = pose.rightFoot!;
  return {
    bodyX: body.x!, bodyY: body.y!, bodyRotation: body.rotation!, bodyScaleX: body.scaleX!, bodyScaleY: body.scaleY!,
    leftHandX: REST_BODY.leftHandX + leftHand.x!, leftHandY: REST_BODY.leftHandY + leftHand.y!, rightHandX: REST_BODY.rightHandX + rightHand.x!, rightHandY: REST_BODY.rightHandY + rightHand.y!,
    leftFootX: REST_BODY.leftFootX + leftFoot.x!, leftFootY: REST_BODY.leftFootY + leftFoot.y!, rightFootX: REST_BODY.rightFootX + rightFoot.x!, rightFootY: REST_BODY.rightFootY + rightFoot.y!,
    bubbleEmphasis: pose.bubble!.emphasis!,
  };
}
export function faceChannels(pose: SemanticPose): FaceChannels {
  const left = pose.leftEye!; const right = pose.rightEye!; const mouth = pose.mouth!;
  const avg = (key: string) => (left[key]! + right[key]!) / 2;
  return { eyeOpen: avg("open"), eyeScaleX: avg("scaleX"), eyeScaleY: avg("scaleY"), lookX: avg("lookX"), lookY: avg("lookY"), squint: avg("squint"),
    browRaise: (pose.leftBrow!.raise! + pose.rightBrow!.raise!) / 2,
    mouthSmile: mouth.smile!, mouthOpen: mouth.open!, mouthWidth: mouth.width!, blush: pose.cheeks!.blush! };
}
