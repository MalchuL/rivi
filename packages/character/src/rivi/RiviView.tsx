import { useEffect, useState } from "react";
import type { Character } from "../character";
import type { CharacterFrame } from "../frame";
import { Arm, BellyPlate, BodyShape, Face, Leg, SpeechBubble, bodyTransform } from "./parts";
import { riviViewBoxAttr } from "./view-box";

export function RiviView({
  character,
  className,
}: {
  character: Character;
  className?: string;
}) {
  const [frame, setFrame] = useState<CharacterFrame>(() => character.getFrame());

  useEffect(() => {
    let frameId = 0;
    let last = performance.now();
    const unsubscribe = character.subscribe(() => {
      setFrame(character.getFrame());
    });
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      character.tick(dt);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      unsubscribe();
    };
  }, [character]);

  return (
    <svg
      className={className}
      viewBox={riviViewBoxAttr()}
      role="img"
      aria-label={character.name}
      data-state={frame.state}
      data-emotion={frame.emotion}
    >
      <Leg limb={frame.rightLeg} side="right" />
      <Leg limb={frame.leftLeg} side="left" />
      <g data-part="torso" transform={bodyTransform(frame.body)}>
        <BodyShape />
        <BellyPlate />
        <Face face={frame.face} />
      </g>
      <Arm limb={frame.rightArm} side="right" />
      <Arm limb={frame.leftArm} side="left" />
      <SpeechBubble bubble={frame.bubble} />
    </svg>
  );
}
