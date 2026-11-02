import type { CharacterFrame, FaceFrame, LimbFrame } from "../frame.js";
import { limbPath } from "../limb-curve.js";
import { TABLE_LOCAL } from "./table.js";

const OUTLINE = "#383053";
const BODY = "#8574d9";
const TEAL = "#5cbdb3";
const BELLY = "#b5a9ef";
const INK = "#29243e";
const BLUSH = "#e4c4ef";

const EYE_X = 33.5;
const EYE_Y = -6;
const EYE_RX = 12.6;
const EYE_RY = 13.4;
const MOUTH_Y = 37;

function n(value: number): number {
  return Math.round(value * 10) / 10;
}

/** One solid stroke in the border color. The body outline is the same weight. */
const LIMB_STROKE = 12;

function LimbCurve({
  limb,
  side,
  kind,
}: {
  limb: LimbFrame;
  side: "left" | "right";
  kind: "arm" | "leg";
}) {
  const d = limbPath(limb.points);
  return (
    <g data-part={`${side}-${kind}`}>
      <path d={d} fill="none" stroke={OUTLINE} strokeWidth={LIMB_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Leg({ limb, side }: { limb: LimbFrame; side: "left" | "right" }) {
  return <LimbCurve limb={limb} side={side} kind="leg" />;
}

export function Arm({ limb, side }: { limb: LimbFrame; side: "left" | "right" }) {
  return <LimbCurve limb={limb} side={side} kind="arm" />;
}

export function BodyShape() {
  return (
    <g data-part="body">
      <rect x={-94} y={-102} width={188} height={204} rx={54} fill={BODY} stroke={OUTLINE} strokeWidth={12} />
    </g>
  );
}

export function BellyPlate() {
  return (
    <g data-part="belly">
      <rect
        x={TABLE_LOCAL.x}
        y={TABLE_LOCAL.y}
        width={TABLE_LOCAL.width}
        height={TABLE_LOCAL.height}
        rx={TABLE_LOCAL.rx}
        fill={BELLY}
        stroke={OUTLINE}
        strokeWidth={10}
      />
    </g>
  );
}

export function Face({ face }: { face: FaceFrame }) {
  const fallback = { open: face.eyeOpen, scaleX: face.eyeScaleX, scaleY: face.eyeScaleY, lookX: face.lookX, lookY: face.lookY, squint: face.squint };
  return (
    <g data-part="face" opacity={face.opacity ?? 1} transform={`translate(${face.offset?.x ?? 0} ${face.offset?.y ?? 0}) scale(${face.scale?.x ?? 1} ${face.scale?.y ?? 1})`}>
      {face.blush > 0.02 ? (
        <g data-part="blush" fill={BLUSH} opacity={Math.min(0.7, face.blush)}>
          <ellipse cx={-52} cy={16 + face.lookY * 0.2} rx={14} ry={8} />
          <ellipse cx={52} cy={16 + face.lookY * 0.2} rx={14} ry={8} />
        </g>
      ) : null}
      <Eye x={-EYE_X} eye={face.rightEye ?? fallback} brow={face.rightBrow ?? face.browRaise} />
      <Eye x={EYE_X} eye={face.leftEye ?? fallback} brow={face.leftBrow ?? face.browRaise} />
      <Mouth face={face} />
    </g>
  );
}

function Eye({ x, eye, brow }: { x: number; eye: NonNullable<FaceFrame["leftEye"]>; brow: number }) {
  const smile = Math.max(0, Math.min(1, (eye.squint - 0.35) / 0.45));
  const open = Math.max(0.06, eye.open) * (1 - eye.squint * 0.42);
  const y = EYE_Y - 18 - brow * 5;
  return <g>
    {Math.abs(brow) >= 0.18 ? <path d={`M ${n(x - 14)} ${n(y)} Q ${n(x)} ${n(y - brow * 7)} ${n(x + 14)} ${n(y)}`} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" /> : null}
    <ellipse cx={x + eye.lookX} cy={EYE_Y + eye.lookY} rx={EYE_RX * eye.scaleX} ry={EYE_RY * eye.scaleY * open} fill={INK} opacity={1 - smile} />
    <path d={`M ${x - 11} ${EYE_Y + 2} Q ${x} ${EYE_Y - 12} ${x + 11} ${EYE_Y + 2}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" opacity={smile} />
  </g>;
}

function Mouth({ face }: { face: FaceFrame }) {
  const width = 20 * face.mouthWidth;
  const curve = 11 * face.mouthSmile;
  const open = face.mouthOpen;
  const roundMouth = open > 0.4 && face.mouthSmile < 0.35;
  return (
    <g data-part="mouth" transform={`translate(0 ${MOUTH_Y})`}>
      {roundMouth ? (
        <ellipse cx={0} cy={1} rx={width * 0.48} ry={4 + open * 9} fill={INK} />
      ) : (
        <g>
          {open > 0.08 ? (
            <ellipse cx={0} cy={Math.max(2, curve * 0.35)} rx={width * 0.42} ry={2.5 + open * 8} fill={INK} />
          ) : null}
          <path
            d={`M ${n(-width)} 0 Q 0 ${n(curve)} ${n(width)} 0`}
            fill="none"
            stroke={INK}
            strokeWidth={7.5}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

export function SpeechBubble({ bubble }: { bubble: CharacterFrame["bubble"] }) {
  const deg = (bubble.rotation * 180) / Math.PI;
  const lineHeight = bubble.fontSize * 1.25;
  const count = bubble.lines.length;
  return (
    <g
      data-part="speech"
      transform={`translate(${n(bubble.x)} ${n(bubble.y)}) rotate(${n(deg)})`}
    >
      <rect
        x={n(-bubble.width / 2)}
        y={n(-bubble.height / 2)}
        width={n(bubble.width)}
        height={n(bubble.height)}
        rx={n(Math.min(bubble.radius, bubble.height / 2, bubble.width / 2))}
        fill={TEAL}
        stroke={OUTLINE}
        strokeWidth={12}
      />
      {count > 0 && bubble.textOpacity > 0.01 ? (
        <text
          textAnchor="middle"
          fill={INK}
          opacity={n(bubble.textOpacity)}
          fontSize={bubble.fontSize}
          fontWeight={700}
          fontFamily="ui-rounded, 'Segoe UI', 'Trebuchet MS', sans-serif"
        >
          {bubble.lines.map((line, index) => (
            <tspan
              key={`${index}-${line}`}
              x={0}
              y={n((index - (count - 1) / 2) * lineHeight + bubble.fontSize * 0.35)}
            >
              {line}
            </tspan>
          ))}
        </text>
      ) : null}
    </g>
  );
}

export function bodyTransform(body: CharacterFrame["body"]): string {
  const deg = (body.rotation * 180) / Math.PI;
  return `translate(${body.x} ${body.y}) rotate(${deg}) scale(${body.scaleX} ${body.scaleY})`;
}
