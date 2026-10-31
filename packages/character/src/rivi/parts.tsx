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
  const open = Math.max(0.06, face.eyeOpen) * (1 - face.squint * 0.42);
  const rx = EYE_RX * face.eyeScaleX;
  const ry = EYE_RY * face.eyeScaleY * open;
  return (
    <g data-part="face">
      {face.blush > 0.02 ? (
        <g data-part="blush" fill={BLUSH} opacity={Math.min(0.7, face.blush)}>
          <ellipse cx={-52} cy={16 + face.lookY * 0.2} rx={14} ry={8} />
          <ellipse cx={52} cy={16 + face.lookY * 0.2} rx={14} ry={8} />
        </g>
      ) : null}
      <Brows face={face} />
      <g data-part="eyes" fill={INK} opacity={1 - Math.max(0, Math.min(1, (face.squint - 0.35) / 0.45))}>
        <ellipse cx={-EYE_X + face.lookX} cy={EYE_Y + face.lookY} rx={rx} ry={ry} />
        <ellipse cx={EYE_X + face.lookX} cy={EYE_Y + face.lookY} rx={rx} ry={ry} />
      </g>
      <g data-part="smiling-eyes" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"
        opacity={Math.max(0, Math.min(1, (face.squint - 0.35) / 0.45))}>
        <path d={`M ${-EYE_X - 11} ${EYE_Y + 2} Q ${-EYE_X} ${EYE_Y - 12} ${-EYE_X + 11} ${EYE_Y + 2}`} />
        <path d={`M ${EYE_X - 11} ${EYE_Y + 2} Q ${EYE_X} ${EYE_Y - 12} ${EYE_X + 11} ${EYE_Y + 2}`} />
      </g>
      <Mouth face={face} />
    </g>
  );
}

function Brows({ face }: { face: FaceFrame }) {
  if (Math.abs(face.browRaise) < 0.18) return null;
  const y = EYE_Y - 18 - face.browRaise * 5;
  const arch = face.browRaise * 7;
  return (
    <g data-part="brows" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round">
      <path d={`M ${n(-EYE_X - 14)} ${n(y)} Q ${n(-EYE_X)} ${n(y - arch)} ${n(-EYE_X + 14)} ${n(y)}`} />
      <path d={`M ${n(EYE_X - 14)} ${n(y)} Q ${n(EYE_X)} ${n(y - arch)} ${n(EYE_X + 14)} ${n(y)}`} />
    </g>
  );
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
