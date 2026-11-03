import type { RiviObjectProps } from "./Objects.js";

const INK = "#383053";

export function RiviRain({ progress }: RiviObjectProps) {
  return <g data-object="rain" fill="#82caee" transform={`translate(0 ${(progress * 90) % 30})`}>
    {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${-140 + i * 25} ${-210 + i % 3 * 32} q -13 15 -8 19 q 5 4 8 -2Z`} />)}
  </g>;
}

export function RiviHeat({ progress }: RiviObjectProps) {
  return <g data-object="heat" fill="none" strokeLinecap="round">
    <g stroke="#ffb773" strokeWidth="5" opacity=".85" transform={`translate(0 ${-progress * 18})`}><path d="M -130 25 q -12 -12 0 -24 t 0 -24 t 0 -24" /><path d="M 130 15 q 12 -12 0 -24 t 0 -24 t 0 -24" /></g>
    <path d="M 70 -147 a 19 19 0 1 0 38 0 a 19 19 0 1 0 -38 0 M 89 -180 v -9 M 116 -147 h 10 M 62 -147 h -10 M 70 -166 l -7 -7 M 108 -166 l 7 -7" stroke="#ffce63" strokeWidth="6" />
  </g>;
}

export function RiviFrost() {
  return <g data-object="frost" fill="#b6edff" stroke="#81cce6" strokeWidth="3" strokeLinejoin="round">
    <path d="M -91 -92 l 13 4 5 25 8 -18 9 2 7 16 8 -18 10 1 4 18 10 -17 11 1 5 20 8 -18 10 1 5 19 10 -20 12 3 7 18 10 -17 10 5 -3 22 -188 -4Z" opacity=".9" />
    <path d="M -125 -40 v 24 M -137 -28 h 24 M -133 -36 l 16 16 M -117 -36 l -16 16 M 125 16 v 24 M 113 28 h 24 M 117 20 l 16 16 M 133 20 l -16 16" fill="none" strokeLinecap="round" />
  </g>;
}

export interface RiviStormProps extends RiviObjectProps { thunder?: boolean }

export function RiviStorm({ progress, thunder = false }: RiviStormProps) {
  const flash = thunder && progress > .32 && progress < .46;
  return <g data-object={thunder ? "thunderstorm" : "rainstorm"}>
    <path d="M -105 -137 Q -132 -140 -126 -164 Q -121 -180 -101 -179 Q -91 -207 -61 -198 Q -42 -221 -15 -198 Q 12 -211 29 -190 Q 62 -198 72 -174 Q 101 -177 104 -157 Q 106 -139 84 -137Z" fill="#66647f" stroke={INK} strokeWidth="5" />
    {Array.from({ length: 12 }, (_, i) => { const y = -125 + ((progress * 330 + i * 43) % 260); return <path key={i} d={`M ${-155 + i * 28} ${y} q -13 15 -8 19 q 5 4 8 -2Z`} fill="#82caee" />; })}
    {flash ? <path d="M 35 -155 l -23 43 h 17 l -10 41 40 -53 h -20 l 16 -31Z" fill="#ffe47c" stroke="#f9c94f" strokeWidth="3" /> : null}
  </g>;
}

export function RiviSnow({ progress }: RiviObjectProps) {
  return <g data-object="snow" fill="none" stroke="#edfaff" strokeWidth="2.5" strokeLinecap="round">{Array.from({ length: 18 }, (_, i) => {
    const x = -165 + i * 19 + Math.sin(progress * 12 + i) * 10;
    const y = -220 + ((progress * 210 + i * 37) % 340);
    const radius = 3 + i % 3;
    return <path key={i} d={`M ${x - radius} ${y} h ${radius * 2} M ${x} ${y - radius} v ${radius * 2} M ${x - radius * .7} ${y - radius * .7} l ${radius * 1.4} ${radius * 1.4} M ${x + radius * .7} ${y - radius * .7} l ${-radius * 1.4} ${radius * 1.4}`} opacity={0.7 + i % 3 * .1} />;
  })}</g>;
}

export function RiviWind({ progress }: RiviObjectProps) {
  return <g data-object="wind" fill="none" stroke="#b9e1ef" strokeWidth="5" strokeLinecap="round" transform={`translate(${Math.sin(progress * 12) * 12} 0)`}>
    <path d="M 45 -112 h 80 q 22 0 20 -15 q -2 -13 -18 -10" /><path d="M -170 -63 h 100 M 90 -30 h 75 q 18 0 17 14" /><path d="M -160 40 h 70 M 98 68 h 65" />
    <path d="M 120 -80 q 12 -15 24 0 q -12 15 -24 0Z" fill="#c6df89" stroke="#94b77a" strokeWidth="3" />
  </g>;
}

/** Flames rise around the character while staying fixed to the scene. */
export function RiviFire({ progress }: RiviObjectProps) {
  const growth = Math.min(1, Math.max(0, progress * 3));
  return <g data-object="fire" transform={`translate(0 ${135 * (1 - growth)}) scale(1 ${growth})`}>
    {[-165, -130, 130, 165].map((x, i) => <g key={x} transform={`translate(${x} 135)`}><path d={`M -23 0 Q -31 -30 -14 -${70 + i * 9} Q -12 -42 0 -${110 - i * 8} Q 30 -48 23 0Z`} fill="#ef754d" /><path d="M -12 0 Q -15 -23 0 -49 Q 17 -24 12 0Z" fill="#ffd477" /></g>)}
  </g>;
}
