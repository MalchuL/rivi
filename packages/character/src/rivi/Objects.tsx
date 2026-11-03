/** Progress through an animated SVG object's action, from 0 to 1. */
export interface RiviObjectProps { progress: number }

const INK = "#383053";

/** A plate centered at the origin, held at its left and right edges. */
export function RiviBlock() {
  return <g data-object="block" data-part="belly"><rect x="-50" y="-26" width="100" height="52" rx="18" fill="#b5a9ef" stroke={INK} strokeWidth="10" /></g>;
}

/** The origin is the point where Rivi holds the handle. */
export function RiviUmbrella() {
  return <g data-object="umbrella" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M 0 0 v -185" fill="none" />
    <path d="M -115 -175 Q 0 -260 115 -175 Q 86 -190 58 -175 Q 29 -190 0 -175 Q -29 -190 -58 -175 Q -86 -190 -115 -175Z" fill="#e88ba6" />
    <path d="M -58 -175 Q -40 -210 0 -217 M 58 -175 Q 40 -210 0 -217 M 0 -175 v -42" fill="none" stroke="#b75e85" strokeWidth="2.5" />
    <path d="M 0 0 q 0 14 11 8" fill="none" />
  </g>;
}

/** The origin is the lower right corner held by Rivi. */
export function RiviBook() {
  return <g data-object="book" transform="translate(-12 -18)" stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M 0 -14 Q -15 -22 -32 -17 v 27 Q -14 5 0 14 Q 14 5 32 10 v -27 Q 15 -22 0 -14Z" fill="#f5dbab" />
    <path d="M 0 -14 v 28 M -24 -9 l 14 2 M -24 -2 l 13 2 M 9 -7 l 14 -2 M 9 0 l 14 -2" fill="none" strokeWidth="2" />
  </g>;
}

export function RiviPencil() {
  return <g data-object="pencil" transform="rotate(-40)" stroke={INK} strokeWidth="3" strokeLinejoin="round">
    <path d="M -4 -34 h 8 v 34 l -4 8 -4 -8Z" fill="#ffd666" /><path d="M -4 -27 h 8 M -2 3 l 2 5 2 -5" fill="none" />
  </g>;
}

/** The origin is the right side of the held gift. */
export function RiviGift({ progress }: RiviObjectProps) {
  const open = Math.max(0, Math.min(1, (progress - 0.35) / 0.22));
  return <g data-object="gift" transform="translate(-6 -16)" stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M -22 -12 h 44 v 32 h -44Z" fill="#ed87a5" />
    <path d="M 0 -12 v 32" fill="none" stroke="#ffe69b" strokeWidth="5" />
    <g transform={`translate(${open * 12} ${-open * 17}) rotate(${open * 18})`}>
      <path d="M -25 -12 h 50 v -8 h -50Z" fill="#f2aec1" />
      <path d="M -8 -20 C -26 -40 1 -40 0 -20 C 2 -40 26 -40 8 -20" fill="none" stroke="#ffe69b" strokeWidth="5" />
    </g>
  </g>;
}

export function RiviCoffee() {
  return <g data-object="coffee" transform="translate(0 -18)" stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M -17 -10 h 34 l -3 24 h -28Z" fill="#f5d9aa" /><path d="M 17 -6 Q 29 -7 25 4 Q 22 9 16 8" fill="none" />
    <path d="M -5 -17 q -6 -7 0 -12 M 7 -17 q 6 -7 0 -12" fill="none" stroke="#e8e4dc" strokeWidth="3" />
  </g>;
}

export function RiviWand() {
  return <g data-object="wand" transform="rotate(-30)" stroke={INK} strokeWidth="4" strokeLinecap="round"><path d="M 0 0 v -48" /><path d="M 0 -65 l 5 10 11 1 -8 7 2 11 -10 -5 -10 5 2 -11 -8 -7 11 -1Z" fill="#ffe070" /></g>;
}

export function RiviPhone() {
  return <g data-object="phone" transform="translate(0 -15) rotate(-15)" stroke={INK} strokeWidth="4"><path d="M -6 -22 h 12 q 4 0 4 4 v 31 q 0 4 -4 4 h -12 q -4 0 -4 -4 v -31 q 0 -4 4 -4Z" fill="#65c5bd" /><path d="M -4 9 h 8" /></g>;
}

export function RiviBulb({ progress }: RiviObjectProps) {
  const bob = Math.sin(progress * Math.PI * 4);
  return <g data-object="bulb" transform={`translate(-120 -125) scale(${0.9 + bob * 0.08})`} stroke={INK} strokeWidth="3" strokeLinejoin="round">
    <path d="M -12 3 Q -23 -7 -16 -20 Q -10 -30 0 -30 Q 10 -30 16 -20 Q 23 -7 12 3 L 8 12 H -8Z" fill="#ffe47c" />
    <path d="M -8 12 h 16 M -6 17 h 12" fill="none" stroke="#e5e0c5" strokeWidth="4" />
    <path d="M -25 -31 l -5 -7 M 0 -38 v -9 M 25 -31 l 5 -7" stroke="#ffe47c" strokeWidth="4" strokeLinecap="round" />
  </g>;
}

export function RiviHeadphones({ progress }: RiviObjectProps) {
  return <g data-object="headphones"><path d="M -87 -32 Q -103 -104 -50 -112 Q 0 -126 50 -112 Q 103 -104 87 -32" fill="none" stroke="#b7a4ff" strokeWidth="10" strokeLinecap="round" />
    <path d="M -92 -49 q 9 0 9 9 v 16 q 0 9 -9 9 t -9 -9 v -16 q 0 -9 9 -9 M 92 -49 q 9 0 9 9 v 16 q 0 9 -9 9 t -9 -9 v -16 q 0 -9 9 -9" fill="#65c5bd" stroke={INK} strokeWidth="4" />
    <g fill="#f6ce6d" fontSize="31" fontWeight="bold" transform={`translate(0 ${-progress * 20})`}><text x="115" y="-95">♪</text><text x="-135" y="-105">♫</text></g>
  </g>;
}
