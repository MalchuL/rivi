import { clamp, easeInOut, mix } from "popmotion";
import type { FaceChannels } from "../../animation/channels.js";

export const SPEECH_CHARACTER_SECONDS = 0.035;

export function speechDuration(text: string | null): number {
  return text ? Array.from(text).length * SPEECH_CHARACTER_SECONDS : 0;
}

const REST_W = 108;
const REST_H = 100;
const REST_RADIUS = 30;

export interface SpeechLayout {
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly lines: readonly string[];
  readonly fontSize: number;
  readonly textOpacity: number;
}

export function layoutSpeech(text: string | null, open: number, emphasis: number): SpeechLayout {
  const amount = clamp(0, 1, open);
  const measured = text ? measure(text) : { width: REST_W, height: REST_H, lines: [] as string[], fontSize: 16 };
  const emphasisScale = 1 + emphasis * (0.35 + 0.15 * amount);
  return {
    width: mix(REST_W, Math.max(REST_W, measured.width), amount) * emphasisScale,
    height: mix(REST_H, Math.max(REST_H, measured.height), amount) * emphasisScale,
    radius: mix(REST_RADIUS, Math.max(REST_RADIUS, measured.height * 0.28), amount),
    lines: amount > 0.08 ? measured.lines : [],
    fontSize: measured.fontSize,
    textOpacity: clamp(0, 1, (amount - 0.12) / 0.5),
  };
}

function measure(text: string): { width: number; height: number; lines: string[]; fontSize: number } {
  const fontSize = text.length > 42 ? 14 : 16;
  const maxChars = fontSize === 14 ? 18 : 16;
  const lines = wrapSpeech(text, maxChars).slice(0, 5);
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 1);
  const charW = fontSize * 0.62;
  const lineH = fontSize * 1.28;
  return {
    width: longest * charW + 40,
    height: lines.length * lineH + 36,
    lines,
    fontSize,
  };
}

function wrapSpeech(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let current = "";
  const words = text.trim().split(/\s+/).filter((word) => word.length > 0);
  const source = words.length > 0 ? words : [text];
  for (const word of source) {
    let rest = word;
    while (rest.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      lines.push(rest.slice(0, maxChars));
      rest = rest.slice(maxChars);
    }
    if (!rest) continue;
    const next = current ? `${current} ${rest}` : rest;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = rest;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface Viseme {
  readonly open: number;
  readonly width: number;
  readonly smile: number;
}

const SHAPES: readonly Viseme[] = [
  { open: 0.04, width: 1, smile: 0.25 },
  { open: 0.5, width: 0.82, smile: 0.1 },
  { open: 0.18, width: 1.12, smile: 0.35 },
  { open: 0.72, width: 0.7, smile: 0.02 },
  { open: 0.12, width: 1.05, smile: 0.22 },
];

export function overlayViseme(face: FaceChannels, time: number, speech: string | null, weight = 1): FaceChannels {
  if (!speech || weight <= 0) return face;
  const speed = 9.5;
  const index = Math.floor(time * speed);
  const blend = easeInOut((time * speed) % 1);
  const count = SHAPES.length;
  const a = SHAPES[index % count] ?? SHAPES[0];
  const b = SHAPES[(index + 1) % count] ?? SHAPES[0];
  if (!a || !b) return face;
  const open = mix(a.open, b.open, blend);
  const width = mix(a.width, b.width, blend);
  const smile = mix(a.smile, b.smile, blend);
  return {
    ...face,
    mouthOpen: mix(face.mouthOpen, Math.max(face.mouthOpen, open), 0.88 * weight),
    mouthWidth: mix(face.mouthWidth, width, 0.65 * weight),
    mouthSmile: mix(face.mouthSmile, smile, 0.35 * weight),
  };
}

export function blinkAmount(time: number): number {
  const period = 3.6;
  const phase = time % period;
  const duration = 0.14;
  if (phase > duration) return 0;
  return Math.sin((phase / duration) * Math.PI);
}
