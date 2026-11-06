import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SPEECH_CHARACTER_SECONDS } from "../animations/speech.js";

export type SpeechPlacement = "above" | "below" | "left" | "right";

export interface SpeechBlockOptions {
  placement?: SpeechPlacement;
  className?: string;
  style?: CSSProperties;
  content?: ReactNode;
}

interface SpeechBlockProps {
  speech: string | null;
  elapsed: number;
  options?: SpeechBlockOptions;
}

export function SpeechBlock({ speech, elapsed, options }: SpeechBlockProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [opened, setOpened] = useState(false);
  const characters = Array.from(speech ?? "");
  const horizontal = options?.placement === "left" || options?.placement === "right";
  const visible = reducedMotion ? characters.length : Math.min(characters.length, Math.floor((elapsed + 1e-9) / SPEECH_CHARACTER_SECONDS));

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpened(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      data-part="speech-block"
      className={options?.className}
      style={{
        boxSizing: "border-box", flex: "0 1 auto", minWidth: 0,
        order: options?.placement === "below" || options?.placement === "right" ? 2 : 0, maxWidth: horizontal ? "min(45%, 24rem)" : "min(100%, 24rem)",
        maxHeight: horizontal ? "100%" : "45%", overflow: "auto", overflowWrap: "anywhere", whiteSpace: "pre-wrap",
        padding: "0.85em 1em", border: "3px solid #383053", borderRadius: "1.1em",
        background: "#5cbdb3", color: "#29243e", font: "600 1rem/1.45 system-ui, sans-serif",
        opacity: opened || reducedMotion ? 1 : 0,
        transform: opened || reducedMotion ? "scale(1)" : "scale(0.9)",
        transition: reducedMotion ? "none" : "opacity 360ms ease-out, transform 360ms ease-out",
        ...options?.style,
      }}
    >
      {speech ? <>
        <span aria-hidden="true">{characters.slice(0, visible).join("")}</span>
        <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}>{speech}</span>
      </> : null}
      {visible >= characters.length && options?.content != null ? <div>{options.content}</div> : null}
    </div>
  );
}
