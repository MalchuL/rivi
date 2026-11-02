import { Animation, Emotion, type SemanticPose } from "../semantic.js";
import type { BodyChannels, FaceChannels, SampleContext } from "../channels.js";
import { REST_BODY } from "./rig.js";
import { RIVI_STATE_LIST } from "./states.js";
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
export const RIVI_REST = { ...bodyPose(REST_BODY), ...facePose(neutral) };

export const animations: Animation[] = RIVI_STATE_LIST.map((clip) => ({
  id: clip.id, label: clip.label, blendDuration: clip.blendDuration, restartOnEnter: clip.restartOnEnter,
  sample: (ctx: SampleContext) => bodyPose(clip.sample(ctx)),
}));
export const emotions: Emotion[] = RIVI_EMOTION_LIST.map((clip) => ({
  id: clip.id, label: clip.label, blendDuration: clip.blendDuration, restartOnEnter: false,
  sample: (ctx: SampleContext) => facePose(clip.sample(ctx)),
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
