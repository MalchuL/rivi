import { type CSSProperties } from "react";
import type { Rivi } from "./rivi.js";
import { useCharacterFrame } from "../use-character-frame.js";
import type { Vec2 } from "../vec.js";
import { Arm, BellyPlate, BodyShape, Face, Leg, SpeechBubble, bodyTransform } from "./parts.js";
import { CENSOR_GRID, tableLocalTransform } from "./table.js";
import { Visuals } from "./Visuals.js";
import { GROUND_Y } from "./rig.js";
import { RIVI_VIEWBOX, riviViewBoxAttr } from "./view-box.js";

export interface RiviViewProps {
  character: Rivi;
  className?: string;
}

export function RiviView({ character, className }: RiviViewProps) {
  const frame = useCharacterFrame(character);

  const plateTransform = tableLocalTransform(frame.body, frame.table.offset, frame.table.rotation);
  const height = Math.max(0, GROUND_Y - Math.max(frame.leftLeg.end.y, frame.rightLeg.end.y));

  return (
    <div className={className} style={{ position: "relative" }}>
      <svg
        viewBox={riviViewBoxAttr()}
        role="img"
        aria-label={character.name}
        data-state={frame.state}
        data-emotion={frame.emotion}
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <ellipse data-part="ground-shadow" aria-hidden="true" cx={frame.body.x} cy={GROUND_Y + 8}
          rx={70 + Math.min(height, 50) * 0.25} ry={6} fill="#7569a0" opacity={0.2 * Math.max(0.3, 1 - height / 80)} />
        <Visuals frame={frame} layer="behind" />
        <Leg limb={frame.rightLeg} side="right" />
        <Leg limb={frame.leftLeg} side="left" />
        <g data-part="torso" transform={bodyTransform(frame.body)}>
          <BodyShape />
          <Face face={frame.face} />
          {plateTransform ? (
            <g transform={plateTransform}>
              <BellyPlate />
            </g>
          ) : (
            <BellyPlate />
          )}
        </g>
        <Visuals frame={frame} layer="underArms" />
        <Arm limb={frame.rightArm} side="right" />
        <Arm limb={frame.leftArm} side="left" />
        <Visuals frame={frame} layer="front" />
        <SpeechBubble bubble={frame.bubble} />
        <Visuals frame={frame} layer="top" />
      </svg>
      {frame.censor.visible ? <div data-part="censor" style={censorStyle(frame.censor.attach)} /> : null}
    </div>
  );
}

/** CSS blur of whatever is behind the field. Backdrop pixelation is not reliable. */
function censorStyle(attach: Vec2): CSSProperties {
  const box = RIVI_VIEWBOX;
  const { width, height } = CENSOR_GRID;
  return {
    position: "absolute",
    left: `${((attach.x - width / 2 - box.minX) / box.width) * 100}%`,
    top: `${((attach.y - height / 2 - box.minY) / box.height) * 100}%`,
    width: `${(width / box.width) * 100}%`,
    height: `${(height / box.height) * 100}%`,
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    pointerEvents: "none",
  };
}
