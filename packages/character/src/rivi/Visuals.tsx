import type { CharacterFrame } from "../frame.js";
import type { RiviVisualKind } from "./actions.js";
import { bodyTransform } from "./parts.js";

interface VisualsProps { frame: CharacterFrame; layer: "behind" | "underArms" | "front" | "top" }

export function Visuals({ frame, layer }: VisualsProps) {
  return <g data-part="visuals" aria-hidden="true" pointerEvents="none">
    {frame.visuals.filter((visual) => {
      const behind = visual.kind === "gas" || visual.kind === "angryGas" || visual.kind === "confetti" || visual.kind === "rain" || visual.kind === "rainstorm" || visual.kind === "snow" || visual.kind === "wind" || visual.kind === "thunder";
      return layer === "behind" ? behind : layer === "underArms" ? visual.kind === "butt"
        : layer === "top" ? visual.kind === "umbrella" : !behind && visual.kind !== "butt" && visual.kind !== "umbrella";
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
    case "bulb": return <g transform={`translate(-120 -125) scale(${0.9 + bob * 0.08})`} stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path d="M -12 3 Q -23 -7 -16 -20 Q -10 -30 0 -30 Q 10 -30 16 -20 Q 23 -7 12 3 L 8 12 H -8Z" fill="#ffe47c" />
      <path d="M -8 12 h 16 M -6 17 h 12" fill="none" stroke="#e5e0c5" strokeWidth="4" />
      <path d="M -25 -31 l -5 -7 M 0 -38 v -9 M 25 -31 l 5 -7" stroke="#ffe47c" strokeWidth="4" strokeLinecap="round" />
    </g>;
    case "headphones": return <g><path d="M -87 -32 Q -103 -104 -50 -112 Q 0 -126 50 -112 Q 103 -104 87 -32" fill="none" stroke="#b7a4ff" strokeWidth="10" strokeLinecap="round" />
      <rect x="-100" y="-49" width="17" height="34" rx="8" fill="#65c5bd" stroke={ink} strokeWidth="4" /><rect x="83" y="-49" width="17" height="34" rx="8" fill="#65c5bd" stroke={ink} strokeWidth="4" />
      <g fill="#f6ce6d" fontSize="31" fontWeight="bold" transform={`translate(0 ${-progress * 20})`}><text x="115" y="-95">♪</text><text x="-135" y="-105">♫</text></g></g>;
    case "sneeze": return <g fill="#a2d9e6" transform={`translate(${-progress * 35} ${-progress * 12})`}><circle cx="-70" cy="20" r="7" /><circle cx="-90" cy="7" r="5" /><circle cx="-112" cy="28" r="4" /></g>;
    case "bubble": return <g fill="none" stroke="#a4e2ed" strokeWidth="4" transform={`translate(0 ${-progress * 25})`}><circle cx="-75" cy="4" r="10" /><circle cx="-95" cy="-18" r="6" /><circle cx="-108" cy="4" r="4" /></g>;
    case "sleep": return <g fill="#b9aeef" fontWeight="bold" transform={`translate(0 ${-progress * 22})`}><text x="100" y="-76" fontSize="28">z</text><text x="120" y="-107" fontSize="37">Z</text></g>;
    case "rain": return <g stroke="#82caee" strokeWidth="4" strokeLinecap="round" transform={`translate(0 ${(progress * 90) % 30})`}>{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${-140 + i * 25} ${-210 + i % 3 * 32} l -7 17`} />)}</g>;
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
    case "heat": return <g fill="none" strokeLinecap="round">
      <g stroke="#ffb773" strokeWidth="5" opacity=".85" transform={`translate(0 ${-progress * 18})`}><path d="M -130 25 q -12 -12 0 -24 t 0 -24 t 0 -24" /><path d="M 130 15 q 12 -12 0 -24 t 0 -24 t 0 -24" /></g>
      <path d="M 70 -147 a 19 19 0 1 0 38 0 a 19 19 0 1 0 -38 0 M 89 -180 v -9 M 116 -147 h 10 M 62 -147 h -10" stroke="#ffce63" strokeWidth="6" />
    </g>;
    case "frost": return <g fill="#b6edff" stroke="#81cce6" strokeWidth="3" strokeLinejoin="round">
      <path d="M -91 -92 l 13 4 5 25 8 -18 9 2 7 16 8 -18 10 1 4 18 10 -17 11 1 5 20 8 -18 10 1 5 19 10 -20 12 3 7 18 10 -17 10 5 -3 22 -188 -4Z" opacity=".9" />
      <path d="M -125 -40 v 24 M -137 -28 h 24 M -133 -36 l 16 16 M -117 -36 l -16 16 M 125 16 v 24 M 113 28 h 24 M 117 20 l 16 16 M 133 20 l -16 16" fill="none" strokeLinecap="round" />
    </g>;
    case "rainstorm":
    case "thunder": {
      const flash = kind === "thunder" && progress > .32 && progress < .46;
      return <g><path d="M -105 -137 Q -132 -140 -126 -164 Q -121 -180 -101 -179 Q -91 -207 -61 -198 Q -42 -221 -15 -198 Q 12 -211 29 -190 Q 62 -198 72 -174 Q 101 -177 104 -157 Q 106 -139 84 -137Z" fill="#66647f" stroke={ink} strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => { const y = -125 + ((progress * 330 + i * 43) % 260); return <path key={i} d={`M ${-155 + i * 28} ${y} l -7 18`} stroke="#82caee" strokeWidth="4" strokeLinecap="round" />; })}
        {flash ? <path d="M 35 -155 l -23 43 h 17 l -10 41 40 -53 h -20 l 16 -31Z" fill="#ffe47c" stroke="#f9c94f" strokeWidth="3" /> : null}
      </g>;
    }
    case "snow": return <g fill="#edfaff">{Array.from({ length: 18 }, (_, i) => {
      const x = -165 + i * 19 + Math.sin(progress * 12 + i) * 10;
      const y = -220 + ((progress * 210 + i * 37) % 340);
      return <circle key={i} cx={x} cy={y} r={3 + i % 3} opacity={0.7 + i % 3 * .1} />;
    })}</g>;
    case "wind": return <g fill="none" stroke="#b9e1ef" strokeWidth="5" strokeLinecap="round" transform={`translate(${Math.sin(progress * 12) * 12} 0)`}>
      <path d="M 45 -112 h 80 q 22 0 20 -15 q -2 -13 -18 -10" /><path d="M -170 -63 h 100 M 90 -30 h 75 q 18 0 17 14" /><path d="M -160 40 h 70 M 98 68 h 65" />
      <path d="M 120 -80 q 12 -15 24 0 q -12 15 -24 0Z" fill="#c6df89" stroke="#94b77a" strokeWidth="3" />
    </g>;
    case "coffee": return <g transform="translate(0 -18)" stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M -17 -10 h 34 l -3 24 h -28Z" fill="#f5d9aa" /><path d="M 17 -6 Q 29 -7 25 4 Q 22 9 16 8" fill="none" /><path d="M -5 -17 q -6 -7 0 -12 M 7 -17 q 6 -7 0 -12" fill="none" stroke="#e8e4dc" strokeWidth="3" /></g>;
    case "book": return <g transform="translate(-12 -18)" stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M 0 -14 Q -15 -22 -32 -17 v 27 Q -14 5 0 14 Q 14 5 32 10 v -27 Q 15 -22 0 -14Z" fill="#f5dbab" /><path d="M 0 -14 v 28 M -24 -9 l 14 2 M 9 -7 l 14 -2" fill="none" strokeWidth="2" /></g>;
    case "pencil": return <g transform="rotate(-40)" stroke={ink} strokeWidth="3"><path d="M -4 -34 h 8 v 34 l -4 8 -4 -8Z" fill="#ffd666" /><path d="M -4 -27 h 8" fill="none" /></g>;
    case "gift": {
      const open = Math.max(0, Math.min(1, (progress - 0.35) / 0.22));
      return <g transform="translate(-6 -16)" stroke={ink} strokeWidth="4" strokeLinejoin="round">
        <rect x="-22" y="-12" width="44" height="32" rx="3" fill="#ed87a5" />
        <path d="M 0 -12 v 32" fill="none" stroke="#ffe69b" strokeWidth="5" />
        <g transform={`translate(${open * 12} ${-open * 17}) rotate(${open * 18})`}>
          <path d="M -25 -12 h 50 v -8 h -50Z" fill="#f2aec1" />
          <path d="M -8 -20 C -26 -40 1 -40 0 -20 C 2 -40 26 -40 8 -20" fill="none" stroke="#ffe69b" strokeWidth="5" />
        </g>
      </g>;
    }
    case "wand": return <g transform="rotate(-30)" stroke={ink} strokeWidth="4" strokeLinecap="round"><path d="M 0 0 v -48" /><path d="M 0 -65 l 5 10 11 1 -8 7 2 11 -10 -5 -10 5 2 -11 -8 -7 11 -1Z" fill="#ffe070" /></g>;
    case "umbrella": return <g stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M 0 0 v -185" /><path d="M -115 -175 Q 0 -260 115 -175 Q 86 -190 58 -175 Q 29 -190 0 -175 Q -29 -190 -58 -175 Q -86 -190 -115 -175Z" fill="#e88ba6" /><path d="M 0 0 q 0 14 11 8" fill="none" /></g>;
    case "phone": return <g transform="translate(0 -15) rotate(-15)" stroke={ink} strokeWidth="4"><rect x="-10" y="-22" width="20" height="39" rx="4" fill="#65c5bd" /><path d="M -4 9 h 8" /></g>;
    case "thumb": return <path d="M -12 7 v -18 h 9 l 4 -14 q 3 -6 7 -3 l -1 13 h 8 q 6 0 4 6 l -5 16Z" fill="#f3c6a2" stroke={ink} strokeWidth="4" strokeLinejoin="round" />;
  }
}
