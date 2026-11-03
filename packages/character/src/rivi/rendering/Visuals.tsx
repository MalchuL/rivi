import type { CharacterFrame } from "../../rig/frame.js";
import type { RiviVisualKind } from "../animations/actions.js";
import { bodyTransform } from "./parts.js";
import { RiviBlock, RiviBook, RiviBulb, RiviCoffee, RiviGift, RiviHeadphones, RiviPencil, RiviPhone, RiviUmbrella, RiviWand, RiviFinger, RiviParcel, RiviMicrophone, RiviViolin, RiviBow, RiviPopcorn } from "./Objects.js";
import { RiviFrost, RiviHeat, RiviRain, RiviSnow, RiviStorm, RiviWind, RiviFire } from "./Weather.js";

interface VisualsProps { frame: CharacterFrame; layer: "behind" | "underArms" | "front" | "top" }

export function Visuals({ frame, layer }: VisualsProps) {
  return <g data-part="visuals" aria-hidden="true" pointerEvents="none">
    {frame.visuals.filter((visual) => {
      const behind = visual.kind === "gas" || visual.kind === "angryGas" || visual.kind === "confetti" || visual.kind === "rain" || visual.kind === "rainstorm" || visual.kind === "snow" || visual.kind === "wind" || visual.kind === "thunder" || visual.kind === "fire" || visual.kind === "wall" || visual.kind === "forecast";
      return layer === "behind" ? behind : layer === "underArms" ? visual.kind === "butt" || visual.kind === "block"
        : layer === "top" ? visual.kind === "umbrella" : !behind && visual.kind !== "butt" && visual.kind !== "block" && visual.kind !== "umbrella";
    }).map((visual, index) => {
      const anchor = visual.anchor === "leftHand" ? frame.leftArm.end : frame.rightArm.end;
      const faceEffect = visual.kind === "tear" || visual.kind === "tongue" || visual.kind === "bubble" || visual.kind === "sneeze";
      const faceOffset = faceEffect ? ` translate(${frame.face.offset?.x ?? 0} ${frame.face.offset?.y ?? 0}) scale(${frame.face.scale?.x ?? 1} ${frame.face.scale?.y ?? 1})` : "";
      const transform = visual.anchor === "world" ? "" : visual.anchor === "body" ? bodyTransform(frame.body) + faceOffset : `translate(${anchor.x} ${anchor.y})`;
      return <g key={`${visual.kind}-${index}`} data-effect={visual.kind} transform={transform} opacity={visual.opacity * (visual.anchor === "body" && faceEffect ? frame.face.opacity ?? 1 : 1)}>
        <g transform={`translate(${visual.x} ${visual.y}) rotate(${visual.rotation}) scale(${visual.scale})`}>
          <Art kind={visual.kind} progress={visual.progress} />
        </g>
      </g>;
    })}
  </g>;
}

function Art({ kind, progress }: { kind: RiviVisualKind; progress: number }) {
  const bob = Math.sin(progress * Math.PI * 4);
  const ink = "#383053";
  switch (kind) {
    case "gas":
    case "angryGas": {
      const angry = kind === "angryGas";
      return <g transform={`translate(${-105 - progress * 42} ${119 - progress * 18})`} fill={angry ? "#a5b653" : "#b4d47b"}>
        <ellipse cx="0" cy="0" rx={18 + progress * 12} ry={10 + progress * 8} opacity="0.72" />
        <ellipse cx={-24 - progress * 8} cy="-8" rx={13 + progress * 8} ry={9 + progress * 6} opacity="0.52" />
        <ellipse cx={19 + progress * 4} cy="5" rx="11" ry="7" opacity="0.62" />
        <circle cx={-46 - progress * 12} cy="-15" r={4 + progress * 3} opacity="0.38" />
        {angry ? <path d="M -18 -23 l -6 -10 M 5 -22 l 3 -10 M 24 -15 l 8 -6" fill="none" stroke="#ff715c" strokeWidth="4" strokeLinecap="round" /> : null}
      </g>;
    }
    case "tear": return <g fill="#62c9ee" transform={`translate(0 ${Math.sin(progress * 18) * 5})`}>
      <path d="M -49 10 Q -60 25 -49 30 Q -38 25 -49 10Z" /><path d="M 49 10 Q 38 25 49 30 Q 60 25 49 10Z" />
      <circle cx="-61" cy="45" r="4" /><circle cx="61" cy="55" r="5" />
    </g>;
    case "anger": return <path d="M -105 -97 l -13 -8 10 -8 -6 -12 M -114 -104 l -15 1 M -108 -111 l 7 -13" fill="none" stroke="#ff655f" strokeWidth="7" strokeLinecap="round" />;
    case "heart": return <g fill="#ff728e" transform={`translate(0 ${-progress * 20}) scale(${0.8 + 0.15 * bob})`}><path d="M 105 -70 C 77 -89 76 -109 91 -110 Q 102 -110 105 -99 Q 112 -111 123 -108 C 137 -103 130 -87 105 -70Z" /><path d="M -98 -92 C -117 -104 -115 -120 -105 -120 Q -98 -120 -95 -113 Q -89 -122 -82 -117 C -73 -110 -82 -99 -98 -92Z" /></g>;
    case "stars": return <g fill="#ffd76a" transform={`rotate(${progress * 80} 0 -120)`}><path d="M 0 -150 l 5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1Z" /><path d="M 75 -120 l 4 9 10 1 -8 7 2 10 -8 -5 -9 5 3 -10 -8 -7 10 -1Z" /><path d="M -75 -120 l 4 9 10 1 -8 7 2 10 -8 -5 -9 5 3 -10 -8 -7 10 -1Z" /></g>;
    case "sweat": return <path d="M -104 -82 Q -120 -62 -104 -57 Q -88 -62 -104 -82Z" fill="#72ceeb" stroke={ink} strokeWidth="3" />;
    case "spark": return <g fill="#ffe47c" transform={`scale(${0.85 + 0.15 * bob})`}><path d="M 115 -130 l 6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6Z" /><path d="M -110 -82 l 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z" /></g>;
    case "confetti": return <g transform={`translate(0 ${progress * 36})`}>
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-145 + i * 19} y={-190 + (i * 37 % 85)} width="7" height="14" rx="2" fill={["#ff6d82", "#ffda68", "#68cfbb", "#b8a3ff"][i % 4]} transform={`rotate(${i * 31 + progress * 120} ${-145 + i * 19} ${-190 + (i * 37 % 85)})`} />)}
    </g>;
    case "music": return <g fill="#f6ce6d" fontSize="38" fontWeight="bold" transform={`translate(0 ${-progress * 24})`}><text x="104" y="-80">♪</text><text x="-132" y="-110">♫</text></g>;
    case "bulb": return <RiviBulb progress={progress} />;
    case "headphones": return <RiviHeadphones progress={progress} />;
    case "sneeze": return <g fill="#a2d9e6" transform={`translate(${-progress * 35} ${-progress * 12})`}><circle cx="-70" cy="20" r="7" /><circle cx="-90" cy="7" r="5" /><circle cx="-112" cy="28" r="4" /></g>;
    case "bubble": return <g fill="none" stroke="#a4e2ed" strokeWidth="4" transform={`translate(0 ${-progress * 25})`}><circle cx="-75" cy="4" r="10" /><circle cx="-95" cy="-18" r="6" /><circle cx="-108" cy="4" r="4" /></g>;
    case "sleep": return <g fill="#b9aeef" fontWeight="bold" transform={`translate(0 ${-progress * 22})`}><text x="100" y="-76" fontSize="28">z</text><text x="120" y="-107" fontSize="37">Z</text></g>;
    case "rain": return <RiviRain progress={progress} />;
    case "middleFinger": return <g transform="translate(0 -11)" fill="#b5a9ef" stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M -15 12 v -20 q 0 -5 5 -5 q 4 0 4 5 v -27 q 0 -5 5 -5 t 5 5 v 22 q 2 -4 6 -3 q 4 0 4 5 v 23 q -4 8 -14 8 q -10 0 -15 -8Z" />
      <path d="M -6 -7 v 8 M 4 -10 v 11" fill="none" />
    </g>;
    case "knock": {
      const impact = Math.max(...[0.39, 0.53, 0.67].map((hit) =>
        Math.abs(progress - hit) < 0.035 ? Math.cos((progress - hit) * Math.PI / 0.07) ** 8 : 0));
      return <g stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M -12 5 v -12 q 0 -7 7 -7 h 10 q 7 0 7 7 v 12 q 0 8 -12 8 t -12 -8Z" fill="#b5a9ef" />
        <path d="M -5 -12 v 8 M 4 -12 v 8" fill="none" />
        <g data-part="knock-impact" opacity={impact} fill="none" stroke="#ffe47c" strokeWidth="4"><circle r="22" /><path d="M -30 0 h -9 M 30 0 h 9 M 0 -30 v -9" /></g>
      </g>;
    }
    case "butt": {
      const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
      const turn = smooth((progress - 0.10) / 0.25) * (1 - smooth((progress - 0.78) / 0.18));
      const clap = Math.max(...[0.40, 0.54, 0.68].map((hit) =>
        Math.abs(progress - hit) < 0.05 ? Math.cos((progress - hit) * Math.PI / 0.10) ** 2 : 0));
      return <g data-part="butt-art" transform={`translate(${(1 - turn) * 58} ${105 - (1 - turn) * 20}) scale(${0.45 + turn * 0.55 + clap * 0.06} ${0.45 + turn * 0.55 - clap * 0.04})`} stroke={ink} strokeWidth="5" strokeLinejoin="round">
        <path d="M 0 -12 C -10 -26 -40 -20 -42 1 C -44 25 -19 31 0 14 C 19 31 44 25 42 1 C 40 -20 10 -26 0 -12Z" fill="#b5a9ef" />
        <path d="M 0 -11 v 25" fill="none" />
        <path d="M -52 0 l -10 -5 M 52 0 l 10 -5" stroke="#ffe47c" opacity={clap} />
      </g>;
    }
    case "tongue": return <g transform={`translate(0 38) rotate(${bob * 5})`}><path d="M -5 0 Q -6 11 0 12 Q 6 11 5 0Z" fill="#f482a1" stroke={ink} strokeWidth="2" /><path d="M 0 3 v 4" stroke="#c95678" strokeWidth="1" /></g>;
    case "heat": return <RiviHeat progress={progress} />;
    case "frost": return <RiviFrost />;
    case "rainstorm": return <RiviStorm progress={progress} />;
    case "thunder": return <RiviStorm progress={progress} thunder />;
    case "snow": return <RiviSnow progress={progress} />;
    case "wind": return <RiviWind progress={progress} />;
    case "fire": return <RiviFire progress={progress} />;
    case "spinner": {
      const fall = Math.max(0, Math.min(1, (progress - .72) / .2));
      const angle = 720 * Math.min(progress, .72) + fall * 90;
      return <g data-object="spinner" transform={`translate(${fall * 75} ${-155 + fall * 85}) rotate(${angle})`} fill="none" stroke="#f9db81" strokeWidth="6" strokeLinecap="round"><circle r="20" opacity=".25" /><path d="M 0 -20 A 20 20 0 0 1 19 -6" /></g>;
    }
    case "finger": return <RiviFinger />;
    case "parcel": return <RiviParcel />;
    case "microphone": return <RiviMicrophone progress={progress} />;
    case "violin": return <RiviViolin />;
    case "bow": return <RiviBow />;
    case "popcorn": return <RiviPopcorn />;
    case "wall": return <g data-object="wall" stroke="#b1e8f3" strokeWidth="3" opacity={Math.sin(progress * Math.PI) * .6}><path d="M 130 -135 v 250 M 138 -110 v 200" strokeDasharray="10 9" /></g>;
    case "check": return <g data-object="check" transform="translate(-125 -125)" stroke="#a1dfab" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"><circle r="25" /><path d="M -12 0 l 8 9 17 -19" /></g>;
    case "button": return <g data-object="button" transform="translate(-125 65)" stroke={ink} strokeWidth="4"><path d="M -30 8 h 60 v 15 h -60Z" fill="#b9b2cf" /><path d="M -20 8 q 0 -20 20 -20 t 20 20Z" fill={progress > .42 && progress < .75 ? "#ffd55f" : "#ef7180"} /></g>;
    case "forecast": return <g data-object="forecast">{progress < .42 || progress > .82 ? <RiviHeat progress={progress} /> : <RiviRain progress={progress} />}</g>;
    case "zap": return <g data-object="zap" opacity={progress > .42 && progress < .68 ? 1 : 0} stroke="#ffe47c" strokeWidth="5" strokeLinecap="round"><path d="M -125 -100 l -18 -14 10 -9 -15 -15 M 120 -70 l 18 -14 -10 -9 15 -15" /></g>;
    case "coffee": return <RiviCoffee />;
    case "block": return <RiviBlock />;
    case "book": return <RiviBook />;
    case "pencil": return <RiviPencil />;
    case "gift": return <RiviGift progress={progress} />;
    case "wand": return <RiviWand />;
    case "umbrella": return <RiviUmbrella />;
    case "phone": return <RiviPhone />;
    case "thumb": return <path d="M -12 7 v -18 h 9 l 4 -14 q 3 -6 7 -3 l -1 13 h 8 q 6 0 4 6 l -5 16Z" fill="#f3c6a2" stroke={ink} strokeWidth="4" strokeLinejoin="round" />;
  }
}
