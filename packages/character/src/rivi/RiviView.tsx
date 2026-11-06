import type { Rivi } from "./rivi.js";
import { useCharacterFrame } from "../react/use-character-frame.js";
import { Arm, BodyShape, Face, Leg, bodyTransform } from "./rendering/parts.js";
import { CENSOR_GRID, DEFAULT_CENSOR_ATTACH } from "./rig/table.js";
import { Visuals } from "./rendering/Visuals.js";
import { GROUND_Y } from "./rig/rig.js";
import { SpeechBlock, type SpeechBlockOptions } from "./rendering/SpeechBlock.js";
import { riviViewBoxAttr } from "./rendering/view-box.js";

export interface RiviViewProps {
  character: Rivi;
  className?: string;
  speechBlock?: SpeechBlockOptions;
}

export function RiviView({ character, className, speechBlock }: RiviViewProps) {
  const frame = useCharacterFrame(character);

  const placement = speechBlock?.placement ?? "above";
  const hasSpeechBlock = !!frame.speech || speechBlock?.content != null;
  const horizontal = placement === "left" || placement === "right";
  const block = hasSpeechBlock ? <SpeechBlock speech={frame.speech} elapsed={character.getSpeechElapsed()} options={speechBlock} /> : null;

  const height = Math.max(0, GROUND_Y - Math.max(frame.leftLeg.end.y, frame.rightLeg.end.y));

  return (
    <div className={className} style={{ position: "relative", display: "flex", flexDirection: horizontal ? "row" : "column", alignItems: "center", gap: hasSpeechBlock ? "0.5rem" : 0 }}>
      {block}
      <svg
        viewBox={riviViewBoxAttr()}
        role="img"
        aria-label={character.name}
        data-state={frame.state}
        data-emotion={frame.emotion}
        data-part="character-svg"
        style={{ width: "100%", height: "100%", display: "block", flex: "1 1 0", minWidth: 0, minHeight: 0, order: 1 }}
      >
        <ellipse data-part="ground-shadow" aria-hidden="true" cx={frame.body.x} cy={GROUND_Y + 8}
          rx={70 + Math.min(height, 50) * 0.25} ry={6} fill="#7569a0" opacity={0.2 * Math.max(0.3, 1 - height / 80)} />
        <Visuals frame={frame} layer="behind" />
        <Leg limb={frame.rightLeg} side="right" />
        <Leg limb={frame.leftLeg} side="left" />
        <g data-part="torso" transform={bodyTransform(frame.body)}>
          <BodyShape />
          <Face face={frame.face} />
          {frame.censor.visible ? (
            <foreignObject data-part="censor" x={DEFAULT_CENSOR_ATTACH.x - CENSOR_GRID.width / 2}
              y={DEFAULT_CENSOR_ATTACH.y - CENSOR_GRID.height / 2} width={CENSOR_GRID.width} height={CENSOR_GRID.height}>
              <div style={{ width: "100%", height: "100%", backgroundColor: "rgba(56, 48, 83, 0.2)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }} />
            </foreignObject>
          ) : null}
        </g>
        <Visuals frame={frame} layer="underArms" />
        <Arm limb={frame.rightArm} side="right" />
        <Arm limb={frame.leftArm} side="left" />
        <Visuals frame={frame} layer="front" />
        <Visuals frame={frame} layer="top" />
      </svg>
    </div>
  );
}
