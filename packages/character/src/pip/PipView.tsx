import { useCharacterFrame } from "../react/use-character-frame.js";
import type { Pip } from "./pip.js";

export interface PipViewProps { character: Pip; className?: string }
export function PipView({ character, className }: PipViewProps) {
  const { elements: p, speech, animation, emotion } = useCharacterFrame(character);
  const body = p.body!;
  const left = p.leftHand!; const right = p.rightHand!;
  const mouth = p.mouth!;
  return <svg className={className} viewBox="-100 -115 200 220" role="img" aria-label={character.name} data-state={animation} data-emotion={emotion}>
    <g transform={`translate(${body.x} ${body.y}) rotate(${body.rotation! * 180 / Math.PI}) scale(${body.scaleX} ${body.scaleY})`}>
      <path data-part="tail" d="M 35 32 Q 72 58 70 8" fill="none" stroke="#394458" strokeWidth="9" strokeLinecap="round" transform={`rotate(${p.tail!.angle} 35 32)`} />
      <ellipse cx="0" cy="0" rx="50" ry="58" fill="#e8a86e" stroke="#394458" strokeWidth="7" />
      <path data-part="left-hand" d={`M 40 10 Q 52 14 ${60 + left.x!} ${8 + left.y!}`} fill="none" stroke="#394458" strokeWidth="8" strokeLinecap="round" />
      <path data-part="right-hand" d={`M -40 10 Q -52 14 ${-60 + right.x!} ${8 + right.y!}`} fill="none" stroke="#394458" strokeWidth="8" strokeLinecap="round" />
      <ellipse data-part="left-eye" cx="20" cy="-10" rx="5" ry={Math.max(0.5, 7 * p.leftEye!.open!)} fill="#263044" />
      <ellipse data-part="right-eye" cx="-20" cy="-10" rx="5" ry={Math.max(0.5, 7 * p.rightEye!.open!)} fill="#263044" />
      <path data-part="left-brow" d={`M 12 ${-23 - p.leftBrow!.raise! * 4} h 16`} stroke="#263044" strokeWidth="3" />
      <path data-part="right-brow" d={`M -28 ${-23 - p.rightBrow!.raise! * 4} h 16`} stroke="#263044" strokeWidth="3" />
      {mouth.open! > 0 ? <ellipse cx="0" cy="21" rx={6 * mouth.width!} ry={mouth.open! * 6} fill="#263044" /> : null}
      <path data-part="mouth" d={`M ${-12 * mouth.width!} 19 Q 0 ${19 + mouth.smile! * 12} ${12 * mouth.width!} 19`} fill="none" stroke="#263044" strokeWidth="4" strokeLinecap="round" />
    </g>
    {speech ? <text x="0" y="-78" textAnchor="middle" fontSize="12" fill="currentColor">{speech}</text> : null}
  </svg>;
}
