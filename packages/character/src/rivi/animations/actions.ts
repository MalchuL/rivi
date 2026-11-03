import { easeInOut, interpolate } from "popmotion";
import { Animation, Pose } from "../../animation/semantic.js";
import type { SampleContext } from "../../animation/channels.js";
import { REST_BODY, armRest } from "../rig/rig.js";
import { DEFAULT_CENSOR_ATTACH } from "../rig/table.js";

export type RiviVisualKind = "gas" | "angryGas" | "tear" | "anger" | "heart" | "stars" | "sweat" | "spark" | "confetti" | "music" | "coffee" | "book" | "pencil" | "gift" | "wand" | "umbrella" | "rain" | "phone" | "sneeze" | "bubble" | "sleep" | "thumb" | "bulb" | "headphones" | "middleFinger" | "butt" | "block" | "knock" | "tongue" | "heat" | "frost" | "rainstorm" | "snow" | "wind" | "thunder" | "fire" | "spinner" | "finger" | "parcel" | "microphone" | "violin" | "bow" | "popcorn" | "wall" | "check" | "button" | "forecast" | "zap";
export type RiviVisualAnchor = "body" | "leftHand" | "rightHand" | "world";
export interface RiviVisual {
  readonly kind: RiviVisualKind;
  readonly anchor: RiviVisualAnchor;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rotation: number;
  readonly opacity: number;
  readonly progress: number;
}

interface Gesture {
  readonly x?: number; readonly y?: number; readonly rotation?: number; readonly scaleY?: number;
  readonly faceX?: number; readonly faceY?: number; readonly faceScaleX?: number; readonly faceScaleY?: number; readonly faceOpacity?: number;
  readonly lx?: number; readonly ly?: number; readonly rx?: number; readonly ry?: number;
  readonly lf?: number; readonly rf?: number; readonly reach?: number;
  readonly eye?: number; readonly squint?: number; readonly brow?: number;
  readonly smile?: number; readonly mouth?: number; readonly blush?: number;
}
interface ActionDefinition {
  readonly id: string; readonly label: string; readonly category: string;
  readonly duration: number; readonly pose: Gesture; readonly windup?: Gesture;
  readonly motion?: Gesture; readonly cycles?: number;
  readonly bendIn?: number;
  readonly visual?: RiviVisualKind; readonly prop?: RiviVisualKind;
  readonly propAnchor?: RiviVisualAnchor; readonly propX?: number; readonly propY?: number;
  readonly prop2?: RiviVisualKind; readonly prop2Anchor?: RiviVisualAnchor; readonly prop2X?: number; readonly prop2Y?: number;
}

// Each action has its own preparation, arrival and recovery beats in normalized clip time.
// The body leads the hands; facial anticipation begins slightly earlier.
type Beats = readonly [prepare: number, arrive: number, recover: number];
const beats: Readonly<Record<string, Beats>> = {
  laugh: [0.12, 0.24, 0.80], giggle: [0.16, 0.34, 0.77], cry: [0.20, 0.40, 0.83],
  angry: [0.14, 0.26, 0.79], frustrated: [0.18, 0.39, 0.76], embarrassed: [0.22, 0.43, 0.77],
  "love-struck": [0.20, 0.40, 0.81], sleepy: [0.25, 0.51, 0.86], dizzy: [0.10, 0.23, 0.80],
  scared: [0.09, 0.19, 0.80], nod: [0.10, 0.24, 0.76], "shake-head": [0.12, 0.26, 0.75],
  shrug: [0.19, 0.40, 0.72], clap: [0.14, 0.28, 0.82], cheer: [0.18, 0.29, 0.77],
  facepalm: [0.16, 0.36, 0.78], salute: [0.10, 0.27, 0.73], beckon: [0.16, 0.31, 0.79],
  shush: [0.13, 0.33, 0.80], "thumbs-up": [0.13, 0.29, 0.76], fart: [0.27, 0.40, 0.79],
  "angry-fart": [0.18, 0.28, 0.76], sneeze: [0.28, 0.38, 0.70], hiccup: [0.12, 0.23, 0.82],
  burp: [0.22, 0.35, 0.72], cough: [0.16, 0.29, 0.78], yawn: [0.20, 0.43, 0.79],
  stretch: [0.24, 0.47, 0.78], stumble: [0.08, 0.20, 0.75], dance: [0.10, 0.25, 0.84],
  "drink-coffee": [0.18, 0.42, 0.73], "read-book": [0.18, 0.36, 0.83],
  "write-notes": [0.15, 0.33, 0.84], idea: [0.22, 0.33, 0.79],
  "celebrate-confetti": [0.16, 0.28, 0.82], "open-gift": [0.18, 0.35, 0.82],
  "listen-music": [0.17, 0.36, 0.85], "magic-wand": [0.16, 0.33, 0.79],
  "umbrella-rain": [0.16, 0.36, 0.84], "phone-call": [0.16, 0.34, 0.82],
  processing: [.12, .32, .82], oops: [.08, .23, .79], "wait-a-second": [.10, .28, .78],
  "not-sure": [.16, .38, .78], "here-you-go": [.12, .36, .79], "hold-on": [.08, .22, .88],
  success: [.09, .26, .77], "connection-lost": [.12, .32, .83], "this-is-fine": [.16, .34, .85],
  "side-eye": [.16, .38, .79], "suspicious-stare": [.13, .34, .78], "mic-drop": [.10, .27, .81],
  "double-facepalm": [.10, .27, .79], "invisible-wall": [.08, .24, .79], "dramatic-faint": [.10, .25, .84],
  "tiny-violin": [.11, .28, .82], "popcorn-spectator": [.11, .30, .83], "loading-brain": [.14, .31, .83],
  "lost-and-found": [.11, .31, .86], "bad-idea": [.11, .29, .84], "coffee-disaster": [.12, .30, .85],
  "wrong-button": [.10, .28, .84], "weather-forecast": [.12, .31, .86],
};

interface ArmStyle { readonly left?: "bend" | "straight"; readonly right?: "bend" | "straight" }
const armStyles: Readonly<Record<string, ArmStyle>> = {
  "love-struck": { left: "straight", right: "straight" }, stretch: { left: "straight", right: "straight" },
  rage: { left: "straight", right: "straight" },
  cheer: { left: "bend", right: "bend" }, salute: { right: "bend" }, beckon: { left: "bend" },
  "thumbs-up": { left: "bend" }, "knock-screen": { right: "bend" }, yawn: { left: "bend" },
  stumble: { left: "bend", right: "bend" }, "middle-finger": { right: "bend" },
  "evil-laugh": { left: "bend", right: "bend" }, "drink-coffee": { left: "bend" }, idea: { left: "bend" },
  "celebrate-confetti": { left: "bend", right: "bend" }, "magic-wand": { left: "bend" },
  scared: { left: "bend", right: "bend" },
  frozen: { left: "bend", right: "bend" }, snow: { left: "bend", right: "bend" },
  windy: { left: "bend", right: "bend" }, thunderstorm: { left: "bend", right: "bend" },
};

// Focal points are offsets within the eyes, not global screen coordinates.
const gaze: Readonly<Record<string, readonly [number, number]>> = {
  "drink-coffee": [1, 2], "read-book": [0, 3], "write-notes": [-1, 3],
  "open-gift": [0, 3], "phone-call": [-2, 0], "magic-wand": [2, -2],
  "side-eye": [5, 0], "suspicious-stare": [3, -1], "not-sure": [3, -1], "processing": [-3, -2], "loading-brain": [0, -3],
  idea: [-2, -3], embarrassed: [-2, 2], "love-struck": [-1, -2], sleepy: [0, 2],
};

const smooth = (value: number): number => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/** Rivi-specific visual actions may be registered like other Animation clips. */
export abstract class RiviAction extends Animation {
  abstract readonly duration: number;
  abstract readonly category: string;
  override readonly overrideEmotion = true;
  abstract visuals(context: SampleContext): readonly RiviVisual[];
}

class AuthoredAction extends RiviAction {
  readonly id: string; readonly label: string; readonly category: string; readonly duration: number;
  private readonly performance: Partial<Record<keyof Gesture, (time: number) => number>>;
  override readonly blendDuration = 0.18;
  constructor(private readonly definition: ActionDefinition) {
    super();
    this.id = definition.id; this.label = definition.label; this.category = definition.category; this.duration = definition.duration;
    this.performance = Object.fromEntries(Object.entries(performances[definition.id] ?? {}).map(([key, points]) => [
      key, interpolate(points.map(([time]) => time), points.map(([, value]) => value), { ease: easeInOut }),
    ]));
  }
  sample({ time }: SampleContext): Pose {
    const t = Math.max(0, Math.min(1, time / this.duration));
    const [prepare, arrive, recover] = beats[this.id] ?? [0.16, 0.33, 0.78];
    const timing = (offset: number, crossesBody = false, raisesHand = false, reorients = false) => {
      const phase = Math.max(0, Math.min(1, t + offset));
      // Long reaches get enough travel time to remain readable and avoid whipping the IK chain.
      const arrivalTime = crossesBody || raisesHand
        ? Math.min(recover - 0.12, Math.max(arrive, prepare + (crossesBody ? (reorients ? 0.9 : 0.7) : 0.5) / this.duration)) : arrive;
      const arrival = smooth((phase - prepare) / (arrivalTime - prepare));
      const releaseStart = crossesBody
        ? Math.min(0.95, recover - offset, 1 - 0.7 / this.duration)
        : Math.min(0.95, recover - offset);
      const exit = 1 - smooth((t - releaseStart) / (1 - releaseStart));
      const anticipation = smooth(phase / prepare) * (1 - arrival);
      const rhythmPhase = Math.max(0, Math.min(1, (phase - arrivalTime) / (recover - arrivalTime)));
      const rhythm = Math.sin(Math.PI * 2 * (this.definition.cycles ?? 2) * rhythmPhase) * Math.sin(Math.PI * rhythmPhase) ** 2;
      return { energy: arrival * exit, anticipation, rhythm };
    };
    const face = timing(0.035);
    const body = timing(0);
    // Arms follow the body, with a small phase difference except for synchronized claps.
    const style = armStyles[this.id];
    const left = timing(this.id === "double-facepalm" ? -0.15 : -0.025, (this.definition.pose.lx ?? 0) < -42, (this.definition.pose.ly ?? 0) < -8, style?.left === "bend");
    const right = timing(this.id === "clap" || this.id === "double-facepalm" ? -0.025 : -0.055, (this.definition.pose.rx ?? 0) > 42, (this.definition.pose.ry ?? 0) < -8, style?.right === "bend");
    const value = (key: keyof Gesture, fallback = 0): number => {
      const current = key === "lx" || key === "ly" ? left : key === "rx" || key === "ry" ? right
        : key === "eye" || key === "squint" || key === "brow" || key === "smile" || key === "mouth" || key === "blush" ? face : body;
      const target = this.definition.pose[key] ?? fallback;
      const handAcross = ((key === "lx" || key === "ly") && (this.definition.pose.lx ?? 0) < -42)
        || ((key === "rx" || key === "ry") && (this.definition.pose.rx ?? 0) > 42);
      const naturalWindup = fallback - (target - fallback) * (key === "reach" || handAcross ? 0 : 0.12);
      const prep = this.definition.windup?.[key] ?? naturalWindup;
      return fallback + (target - fallback) * current.energy + (prep - fallback) * current.anticipation
        + (this.definition.motion?.[key] ?? 0) * current.rhythm + (this.performance[key]?.(t) ?? 0);
    };
    const rhythmicStep = this.id === "dance" || this.id === "listen-music" || this.id === "hold-on";
    const stepCycle = Math.sin(time * (this.id === "dance" ? 6.2 : 5.2));
    const stepStrength = rhythmicStep ? smooth(t / 0.2) * (1 - smooth((t - 0.75) / 0.25)) : 0;
    const leftLift = Math.max(0, stepCycle) ** 2 * stepStrength;
    const rightLift = Math.max(0, -stepCycle) ** 2 * stepStrength;
    const jumping = this.id === "cheer" || this.id === "celebrate-confetti";
    const jumpPhase = Math.max(0, Math.min(1, (t - 0.30) / 0.40));
    const jumpLift = jumping ? 24 * Math.sin(Math.PI * jumpPhase) ** 2 : 0;
    const airborne = jumping ? smooth((t - 0.29) / 0.07) * (1 - smooth((t - 0.63) / 0.07))
      : this.id === "dramatic-faint" ? smooth((t - 0.05) / 0.1) * (1 - smooth((t - 0.95) / 0.05)) : 0;
    const offstage = this.id === "hold-on" ? smooth((t - 0.06) / 0.1) * (1 - smooth((t - 0.92) / 0.08)) : 0;
    const scaleY = value("scaleY", 1) * (rhythmicStep ? 1 + 0.018 * stepCycle * stepStrength : 1);
    const lx = value("lx"); const rx = value("rx");
    const arc = (offset: number, destination: number | undefined): number => {
      if (destination === undefined || Math.abs(destination) <= 42) return 0;
      const progress = Math.max(0, Math.min(1, offset / destination));
      return 32 * Math.sin(Math.PI * progress);
    };
    // Pass around the shoulder instead of through it when reaching across the body.
    const ly = value("ly") + ((this.definition.pose.ly ?? 0) > 12 ? 1 : -1) * arc(lx, this.definition.pose.lx);
    const ry = value("ry") + ((this.definition.pose.ry ?? 0) > 12 ? 1 : -1) * arc(rx, this.definition.pose.rx);
    // Gestures authored against the original outstretched pose retain their targets.
    const raised = (x: number | undefined, y: number | undefined) => Math.abs(x ?? 0) > 30 || (y ?? 0) < -8;
    const leftRaise = raised(this.definition.pose.lx, this.definition.pose.ly) ? left.energy : 0;
    const rightRaise = raised(this.definition.pose.rx, this.definition.pose.ry) ? right.energy : 0;
    const restRoot = armRest("left")[0]!;
    const restX = REST_BODY.leftHandX - restRoot.x;
    const restY = REST_BODY.leftHandY - restRoot.y;
    const leftY = ly - restY * leftRaise;
    const rightY = ry - restY * rightRaise;
    let leftX = lx + (42 - restX) * leftRaise;
    let rightX = rx - (42 - restX) * rightRaise;
    // Guide crossing hands around the shoulder while they move between poses.
    if ((this.definition.pose.lx ?? 0) < -42) leftX += 30 * Math.sin(Math.PI * left.energy);
    if ((this.definition.pose.rx ?? 0) > 42) rightX -= 30 * Math.sin(Math.PI * right.energy);
    const maximumReach = value("reach", 1);
    // Stretch only the limb that needs to reach its target, retaining a slight IK bend.
    const reach = (x: number, y: number, offsetX: number) => {
      const slack = Math.min(5, Math.hypot(offsetX, y) * 0.3);
      return Math.min(maximumReach, Math.max(1, (Math.hypot(x, y) + slack) / 42));
    };
    const focus = gaze[this.id];
    const eye = { open: value("eye", 1), squint: value("squint"),
      ...(focus ? { lookX: focus[0] * face.energy, lookY: focus[1] * face.energy } : {}) };
    const leftFootY = rhythmicStep ? -8 * leftLift : value("lf") - jumpLift * 0.15;
    const rightFootY = rhythmicStep ? -8 * rightLift : value("rf") - jumpLift * 0.15;
    const stumbleLift = this.id === "stumble" ? smooth(Math.max(0, -leftFootY) / 4) : 0;
    const pose = new Pose();
    pose.control("grounding").set({
      weight: Math.max(0, Math.min(1, time / 0.2, (this.duration - time) / 0.2)) * (1 - airborne) * (1 - offstage),
      left: 1 - Math.max(smooth(leftLift * 4), stumbleLift), right: 1 - smooth(rightLift * 4),
    });
    pose.body.set({ x: value("x") / 188, y: (value("y") - jumpLift) / 204, rotation: value("rotation"), scaleX: 1 / scaleY, scaleY });
    pose.face.set({ x: value("faceX") / 188, y: value("faceY") / 204, scaleX: value("faceScaleX", 1), scaleY: value("faceScaleY", 1), opacity: value("faceOpacity", 1) });
    pose.hand("left").move(leftX / 42, leftY / 42); pose.hand("right").move(rightX / 42, rightY / 42);
    pose.foot("left").set({ y: leftFootY / 30 }); pose.foot("right").set({ y: rightFootY / 30 });
    const bend = smooth((t - 0.08) / (this.definition.bendIn ?? 0.45)) * (1 - smooth((t - 0.62) / 0.38));
    pose.control("leftArm").set({ reach: reach(restX + leftX, restY + leftY, leftX), bend: style?.left === "bend" ? bend : 0, straight: style?.left === "straight" ? left.energy : 0 });
    pose.control("rightArm").set({ reach: reach(-restX + rightX, restY + rightY, rightX), bend: style?.right === "bend" ? bend : 0, straight: style?.right === "straight" ? right.energy : 0 });
    pose.eye("left").set(eye); pose.eye("right").set(eye);
    pose.brow("left").set({ raise: value("brow") }); pose.brow("right").set({ raise: value("brow") });
    pose.mouth.set({ smile: value("smile", 0.35), open: value("mouth") }); pose.control("cheeks").set({ blush: value("blush") });
    return pose;
  }
  visuals({ time }: SampleContext): readonly RiviVisual[] {
    const t = Math.max(0, Math.min(1, time / this.duration));
    const [prepare, arrive, recover] = beats[this.id] ?? [0.16, 0.33, 0.78];
    const visuals: RiviVisual[] = [];
    if (this.definition.visual) {
      const impact = this.definition.visual === "gas" || this.definition.visual === "angryGas"
        || this.definition.visual === "sneeze" || this.definition.visual === "confetti" || this.definition.visual === "bulb";
      const start = impact ? arrive : prepare * 0.65;
      const opacity = smooth((t - start) / 0.07) * (1 - smooth((t - recover) / (1 - recover)));
      const weather = ["rain", "rainstorm", "snow", "wind", "thunder", "heat", "fire", "wall", "forecast"].includes(this.definition.visual);
      if (opacity > 0) visuals.push({ kind: this.definition.visual, anchor: weather ? "world" : "body", x: 0, y: 0, scale: 1, rotation: 0, opacity,
        progress: (this.definition.visual === "butt" || this.definition.visual === "forecast") ? t : Math.max(0, Math.min(1, (t - start) / (1 - start))) });
    }
    let propOpacity = smooth((t - 0.05) / 0.1) * (1 - smooth((t - recover) / (1 - recover)));
    if (this.id === "weather-forecast") propOpacity *= smooth((t - 0.38) / 0.1) * (1 - smooth((t - 0.78) / 0.1));
    if (this.id === "lost-and-found") propOpacity *= smooth((t - 0.5) / 0.12);
    if (propOpacity > 0 && this.definition.prop) {
      const sip = smooth((t - 0.45) / 0.09) * (1 - smooth((t - 0.64) / 0.10));
      const flourish = Math.sin(t * Math.PI * 4) * Math.sin(Math.PI * t) ** 2;
      const rotation = (this.id === "drink-coffee" || this.id === "coffee-disaster" || this.id === "this-is-fine") ? -25 * sip : this.id === "magic-wand" ? 15 * flourish : 0;
      visuals.push({ kind: this.definition.prop, anchor: this.definition.propAnchor ?? "leftHand", x: this.definition.propX ?? 0, y: this.definition.propY ?? 0, scale: 1, rotation, opacity: propOpacity, progress: t });
    }
    if (propOpacity > 0 && this.definition.prop2) visuals.push({ kind: this.definition.prop2, anchor: this.definition.prop2Anchor ?? "body", x: this.definition.prop2X ?? 0, y: this.definition.prop2Y ?? 0, scale: 1, rotation: 0, opacity: propOpacity, progress: t });
    return visuals;
  }
}

// Offsets are separately authored beats: they add acting, weight shifts, and follow-through
// without coupling an entire character to one mechanical sine wave.
type Track = readonly (readonly [time: number, value: number])[];
type Performance = Partial<Record<keyof Gesture, Track>>;
const performances: Readonly<Record<string, Performance>> = {
  "processing": {
    faceX: [[0,0],[.16,-9],[.28,-9],[.40,9],[.53,9],[.64,-5],[.74,0],[1,0]],
    faceY: [[0,0],[.15,-5],[.3,-3],[.48,3],[.65,-6],[.8,0],[1,0]],
    rotation: [[0,0],[.18,-.035],[.40,.035],[.62,-.025],[.8,0],[1,0]],
    ry: [[0,0],[.25,-5],[.5,3],[.7,-4],[1,0]],
  },
  "oops": {
    y: [[0,0],[.09,3],[.18,-7],[.28,1],[.48,5],[.76,4],[1,0]],
    faceY: [[0,0],[.15,-5],[.27,0],[.50,8],[.76,7],[1,0]],
    rotation: [[0,0],[.18,-.04],[.30,.03],[.52,-.045],[.8,0],[1,0]],
  },
  "wait-a-second": {
    faceX: [[0,0],[.23,0],[.36,-9],[.48,-9],[.59,8],[.7,8],[.8,0],[1,0]],
    ly: [[0,0],[.24,-8],[.34,0],[.48,-3],[.61,2],[.75,-3],[1,0]],
    y: [[0,0],[.13,3],[.25,-3],[.4,0],[1,0]],
  },
  "not-sure": {
    y: [[0,0],[.2,2],[.38,-4],[.60,-3],[.78,1],[1,0]],
    rotation: [[0,0],[.25,-.04],[.45,.05],[.65,-.035],[.8,0],[1,0]],
    faceX: [[0,0],[.3,5],[.48,-5],[.68,4],[1,0]],
    ly: [[0,0],[.35,-5],[.53,3],[.7,-2],[1,0]], ry: [[0,0],[.4,-3],[.58,3],[1,0]],
  },
  "here-you-go": {
    y: [[0,0],[.16,3],[.30,-3],[.45,0],[.7,1],[1,0]],
    x: [[0,0],[.18,-3],[.38,5],[.7,5],[1,0]],
    ly: [[0,0],[.25,5],[.44,-12],[.58,-7],[.72,-9],[1,0]],
    lx: [[0,0],[.26,-6],[.48,12],[.72,8],[1,0]],
  },
  "hold-on": { x: [[0,0],[.2,0],[.4,-350],[.52,-350],[.68,-350],[.88,0],[1,0]], faceX: [[0,0],[.22,0],[.37,-8],[.7,0],[1,0]], ly: [[0,0],[.18,-10],[.3,0],[1,0]] },
  "success": {
    y: [[0,0],[.12,4],[.27,-10],[.39,2],[.5,-5],[.62,1],[.78,-2],[1,0]],
    rotation: [[0,0],[.28,-.06],[.42,.05],[.56,-.04],[.7,.02],[1,0]],
    ly: [[0,0],[.28,-12],[.42,4],[.56,-6],[.7,2],[1,0]], ry: [[0,0],[.3,-8],[.45,3],[.6,-5],[1,0]],
  },
  "connection-lost": {
    rotation: [[0,0],[.25,.04],[.40,-.04],[.55,.05],[.7,-.03],[1,0]],
    faceX: [[0,0],[.3,-5],[.45,3],[.62,-4],[.78,0],[1,0]],
    ry: [[0,0],[.32,-5],[.43,4],[.5,-4],[.57,4],[.67,-3],[1,0]],
  },
  "this-is-fine": {
    y: [[0,0],[.25,4],[.42,3],[.7,3],[.85,2],[1,0]],
    faceX: [[0,0],[.26,0],[.44,4],[.59,-4],[.72,0],[1,0]],
    ly: [[0,0],[.35,0],[.49,-10],[.58,-10],[.69,0],[1,0]],
  },
  "side-eye": { faceX: [[0,0],[.18,0],[.46,16],[.70,16],[.86,0],[1,0]], faceY: [[0,0],[.44,-3],[.7,-3],[1,0]] },
  "suspicious-stare": {
    y: [[0,0],[.2,3],[.38,-5],[.64,-5],[.8,2],[1,0]],
    faceX: [[0,0],[.30,8],[.44,8],[.58,-8],[.7,-8],[.82,0],[1,0]],
    faceScaleX: [[0,0],[.38,-.08],[.65,-.08],[1,0]],
  },
  "mic-drop": { ry: [[0,0],[.32,-9],[.48,-9],[.62,8],[.74,3],[1,0]], x: [[0,0],[.58,0],[.76,8],[1,0]], rotation: [[0,0],[.35,-.035],[.58,.035],[.76,0],[1,0]] },
  "double-facepalm": { y: [[0,0],[.2,-3],[.34,2],[.49,5],[.6,3],[.74,6],[1,0]], faceY: [[0,0],[.3,0],[.48,4],[.7,8],[1,0]] },
  "invisible-wall": { x: [[0,0],[.19,0],[.30,15],[.38,4],[.53,11],[.7,14],[.82,0],[1,0]], rotation: [[0,0],[.28,.08],[.39,-.08],[.58,.04],[.76,0],[1,0]], ly: [[0,0],[.30,-4],[.4,5],[.55,-4],[.7,1],[1,0]] },
  "dramatic-faint": { rotation: [[0,0],[.18,-.05],[.30,.08],[.45,-.09],[.65,.65],[.78,.65],[1,0]], y: [[0,0],[.6,4],[.7,0],[.8,0],[1,0]] },
  "tiny-violin": { ly: [[0,0],[.36,-6],[.46,6],[.56,-6],[.66,6],[.76,-4],[1,0]], ry: [[0,0],[.36,5],[.46,-5],[.56,5],[.66,-5],[.76,4],[1,0]], rotation: [[0,0],[.32,-.025],[.5,.025],[.68,-.025],[1,0]] },
  "popcorn-spectator": { ry: [[0,0],[.32,4],[.43,-9],[.53,5],[.64,-9],[.75,4],[1,0]], mouth: [[0,0],[.42,.15],[.48,-.08],[.64,.15],[.7,-.08],[1,0]] },
  "loading-brain": { faceX: [[0,0],[.25,-5],[.43,5],[.60,0],[1,0]], faceY: [[0,0],[.42,-6],[.6,-6],[.74,4],[1,0]], rotation: [[0,0],[.32,-.025],[.48,.025],[.64,-.02],[1,0]] },
  "lost-and-found": { faceX: [[0,0],[.17,-14],[.27,-14],[.38,14],[.48,14],[.58,-8],[.69,0],[1,0]], rotation: [[0,0],[.17,-.06],[.38,.06],[.56,-.04],[.7,0],[1,0]], ly: [[0,0],[.48,5],[.64,-12],[.8,-8],[1,0]] },
  "bad-idea": { y: [[0,0],[.25,3],[.38,-3],[.52,3],[.60,-7],[.70,3],[.8,0],[1,0]], rotation: [[0,0],[.51,0],[.57,-.08],[.62,.08],[.68,-.03],[.78,0],[1,0]], ry: [[0,0],[.45,-5],[.58,8],[.69,-3],[1,0]] },
  "coffee-disaster": { ry: [[0,0],[.3,5],[.43,-8],[.52,-8],[.60,10],[.68,-3],[.76,4],[1,0]], y: [[0,0],[.5,0],[.57,-7],[.64,3],[.72,1],[1,0]], rotation: [[0,0],[.52,0],[.60,-.06],[.68,.04],[.8,0],[1,0]] },
  "wrong-button": { rx: [[0,0],[.28,0],[.40,-12],[.45,0],[.52,10],[.64,-12],[.71,0],[.8,4],[1,0]], y: [[0,0],[.43,0],[.51,-7],[.60,2],[.70,0],[1,0]] },
  "weather-forecast": { faceX: [[0,0],[.2,-7],[.3,-7],[.42,6],[.55,6],[.7,0],[1,0]], y: [[0,0],[.42,0],[.51,5],[.7,4],[.82,0],[1,0]], ly: [[0,0],[.3,0],[.45,5],[.6,-6],[.75,-4],[1,0]] },
  laugh: {
    y: [[0, 0], [.25, 2], [.34, -4], [.42, 2], [.51, -3], [.60, 1], [.72, -2], [1, 0]],
    mouth: [[0, 0], [.28, 0], [.37, .22], [.44, -.1], [.53, .18], [.62, -.1], [.74, .1], [1, 0]],
    ly: [[0, 0], [.38, 3], [.48, -3], [.6, 2], [1, 0]],
  },
  giggle: {
    ry: [[0, 0], [.25, 12], [.43, -4], [.53, 2], [.65, -2], [1, 0]],
    y: [[0, 0], [.36, 1], [.43, -2], [.51, 1], [.59, -1.5], [1, 0]],
  },
  cry: {
    y: [[0, 0], [.32, 3], [.42, -2], [.53, 3], [.63, -1], [.74, 2], [1, 0]],
    mouth: [[0, 0], [.34, -.1], [.43, .25], [.52, -.08], [.63, .2], [1, 0]],
  },
  angry: {
    y: [[0, 0], [.24, -3], [.35, 4], [.48, -2], [.57, 3], [.72, 0], [1, 0]],
    rotation: [[0, 0], [.30, -.05], [.42, .06], [.56, -.045], [.70, 0], [1, 0]],
  },
  frustrated: {
    x: [[0, 0], [.31, -3], [.43, 4], [.56, -2], [.70, 1], [1, 0]],
    ly: [[0, 0], [.32, 8], [.48, -5], [.67, 2], [1, 0]],
  },
  embarrassed: {
    x: [[0, 0], [.30, -4], [.50, -1], [.65, 2], [1, 0]],
    ry: [[0, 0], [.38, 3], [.55, -5], [.70, 2], [1, 0]],
  },
  "love-struck": {
    y: [[0, 0], [.30, 3], [.49, -5], [.66, -1], [.76, -2], [1, 0]],
    rotation: [[0, 0], [.35, -.04], [.56, .055], [.72, -.02], [1, 0]],
  },
  sleepy: {
    rotation: [[0, 0], [.32, -.025], [.55, .06], [.74, .08], [1, 0]],
    eye: [[0, 0], [.43, -.12], [.52, .05], [.66, -.08], [1, 0]],
  },
  dizzy: {
    x: [[0, 0], [.26, -5], [.39, 6], [.52, -5], [.65, 4], [.76, -1], [1, 0]],
    eye: [[0, 0], [.38, -.15], [.47, .12], [.58, -.12], [.68, .06], [1, 0]],
  },
  scared: {
    y: [[0, 0], [.14, -8], [.22, 5], [.33, 0], [.45, 2], [.60, 0], [1, 0]],
    lx: [[0, 0], [.25, -6], [.38, 2], [.55, -2], [1, 0]],
  },
  nod: {
    y: [[0, 0], [.24, -2], [.34, 6], [.43, -2], [.53, 5], [.63, 0], [1, 0]],
    scaleY: [[0, 0], [.34, -.025], [.43, .01], [.53, -.02], [1, 0]],
  },
  "shake-head": {
    rotation: [[0, 0], [.23, -.06], [.34, .10], [.45, -.09], [.56, .07], [.68, -.02], [1, 0]],
    x: [[0, 0], [.34, -2], [.45, 2], [.56, -1], [1, 0]],
  },
  shrug: {
    y: [[0, 0], [.18, 3], [.38, -3], [.58, -3], [.76, 2], [1, 0]],
    ly: [[0, 0], [.42, 3], [.54, -3], [.74, 2], [1, 0]],
  },
  clap: {
    lx: [[0, 0], [.28, 0], [.35, 13], [.41, -4], [.49, 12], [.55, -4], [.63, 10], [.70, -3], [1, 0]],
    rx: [[0, 0], [.28, 0], [.35, -13], [.41, 4], [.49, -12], [.55, 4], [.63, -10], [.70, 3], [1, 0]],
  },
  cheer: {
    y: [[0, 0], [.18, 6], [.30, -10], [.44, -2], [.54, 4], [.65, -5], [.74, 1], [1, 0]],
    ly: [[0, 0], [.32, 10], [.47, -5], [.62, 4], [1, 0]],
  },
  facepalm: {
    rotation: [[0, 0], [.18, .04], [.38, -.05], [.53, -.02], [.70, .02], [1, 0]],
    ry: [[0, 0], [.23, 12], [.40, -5], [.57, 1], [1, 0]],
  },
  salute: {
    ry: [[0, 0], [.19, 8], [.29, -6], [.43, 2], [.70, 0], [1, 0]],
    y: [[0, 0], [.23, 2], [.31, -2], [.45, 0], [1, 0]],
  },
  beckon: {
    lx: [[0, 0], [.31, 0], [.40, 12], [.49, -4], [.58, 12], [.67, -4], [1, 0]],
    ly: [[0, 0], [.34, -3], [.43, 6], [.52, -3], [.61, 6], [.70, 0], [1, 0]],
  },
  shush: {
    ry: [[0, 0], [.24, 12], [.38, -4], [.53, 0], [1, 0]],
    y: [[0, 0], [.25, -1], [.38, 2], [.65, 0], [1, 0]],
  },
  "thumbs-up": {
    ly: [[0, 0], [.22, 8], [.33, -7], [.47, 3], [.62, 0], [1, 0]],
    y: [[0, 0], [.24, 2], [.34, -3], [.48, 0], [1, 0]],
  },
  fart: {
    y: [[0, 0], [.22, 2], [.38, 5], [.43, -7], [.50, 3], [.61, -1], [.72, 0], [1, 0]],
    rotation: [[0, 0], [.32, -.04], [.43, .09], [.53, -.03], [.66, .01], [1, 0]],
    eye: [[0, 0], [.35, -.35], [.44, .35], [.57, .05], [1, 0]],
  },
  "angry-fart": {
    y: [[0, 0], [.20, -4], [.29, 8], [.36, -7], [.43, 5], [.53, -3], [.65, 1], [1, 0]],
    x: [[0, 0], [.29, -3], [.36, 5], [.43, -4], [.52, 2], [.66, 0], [1, 0]],
    mouth: [[0, 0], [.27, .12], [.36, .45], [.47, .05], [1, 0]],
  },
  sneeze: {
    y: [[0, 0], [.23, -3], [.34, -5], [.40, 12], [.49, -3], [.62, 2], [1, 0]],
    scaleY: [[0, 0], [.32, .025], [.40, -.055], [.50, .02], [.64, 0], [1, 0]],
    eye: [[0, 0], [.31, .15], [.40, -.2], [.52, .15], [1, 0]],
  },
  hiccup: {
    y: [[0, 0], [.30, 0], [.35, -8], [.41, 2], [.51, 0], [.56, -7], [.63, 2], [.74, 0], [1, 0]],
    mouth: [[0, 0], [.31, 0], [.35, .3], [.42, -.1], [.56, .25], [.65, 0], [1, 0]],
  },
  burp: {
    y: [[0, 0], [.24, 4], [.35, -5], [.46, 3], [.58, -1], [1, 0]],
    mouth: [[0, 0], [.31, .2], [.43, .25], [.56, -.25], [1, 0]],
  },
  cough: {
    y: [[0, 0], [.29, 0], [.36, 6], [.43, -2], [.53, 6], [.60, -1], [1, 0]],
    ry: [[0, 0], [.23, 10], [.36, -3], [.53, 2], [1, 0]],
  },
  yawn: {
    mouth: [[0, 0], [.30, -.2], [.49, .25], [.64, .2], [.79, -.15], [1, 0]],
    y: [[0, 0], [.35, 2], [.52, -3], [.75, -1], [1, 0]],
  },
  stretch: {
    y: [[0, 0], [.24, 4], [.45, -5], [.64, -4], [.79, 2], [1, 0]],
    ly: [[0, 0], [.35, 8], [.50, -6], [.69, -4], [.82, 2], [1, 0]],
  },
  stumble: {
    x: [[0, 0], [.19, 9], [.29, -7], [.40, 6], [.54, -3], [.71, 0], [1, 0]],
    rotation: [[0, 0], [.20, .1], [.31, -.12], [.43, .07], [.59, -.03], [1, 0]],
    lf: [[0, 0], [.24, -8], [.36, 4], [.47, -4], [.62, 0], [1, 0]],
  },
  dance: {
    x: [[0, 0], [.25, -5], [.36, 7], [.48, -7], [.60, 7], [.72, -5], [.84, 0], [1, 0]],
    lf: [[0, 0], [.31, -8], [.42, 1], [.55, -6], [.68, 2], [.82, 0], [1, 0]],
    rf: [[0, 0], [.31, 2], [.43, -8], [.55, 2], [.68, -6], [.82, 0], [1, 0]],
  },
  "drink-coffee": {
    ly: [[0, 0], [.18, 8], [.35, 5], [.46, -3], [.62, -3], [.76, 8], [1, 0]],
    y: [[0, 0], [.32, -1], [.46, 2], [.62, 2], [.75, 0], [1, 0]],
  },
  "read-book": {
    rotation: [[0, 0], [.30, -.025], [.50, .02], [.69, -.015], [.82, 0], [1, 0]],
    ly: [[0, 0], [.35, 2], [.54, -2], [.72, 1], [1, 0]],
  },
  "write-notes": {
    rx: [[0, 0], [.36, -2], [.42, 4], [.48, -3], [.55, 5], [.62, -2], [.70, 3], [1, 0]],
    ry: [[0, 0], [.39, -2], [.47, 2], [.55, -3], [.63, 2], [.71, -1], [1, 0]],
  },
  idea: {
    y: [[0, 0], [.21, 4], [.33, -7], [.45, 2], [.60, -1], [1, 0]],
    eye: [[0, 0], [.25, -.15], [.35, .18], [.55, 0], [1, 0]],
  },
  "celebrate-confetti": {
    y: [[0, 0], [.18, 6], [.30, -9], [.42, 2], [.54, -7], [.67, 3], [.78, 0], [1, 0]],
    ly: [[0, 0], [.32, 7], [.45, -5], [.60, 4], [.76, 0], [1, 0]],
  },
  "open-gift": {
    ly: [[0, 0], [.30, 5], [.43, -12], [.56, -16], [.69, -4], [1, 0]],
    eye: [[0, 0], [.32, -.1], [.47, .2], [.64, 0], [1, 0]],
  },
  "listen-music": {
    rotation: [[0, 0], [.30, -.04], [.43, .07], [.56, -.07], [.69, .05], [.83, 0], [1, 0]],
    y: [[0, 0], [.36, -3], [.48, 2], [.60, -3], [.74, 2], [1, 0]],
  },
  "magic-wand": {
    lx: [[0, 0], [.29, 5], [.40, -12], [.52, 8], [.64, -6], [.76, 0], [1, 0]],
    ly: [[0, 0], [.31, 8], [.42, -9], [.55, 4], [.68, -3], [1, 0]],
  },
  "umbrella-rain": {
    lx: [[0, 0], [.30, 8], [.44, -4], [.60, 1], [.77, 0], [1, 0]],
    rotation: [[0, 0], [.40, -.025], [.56, .03], [.72, -.015], [1, 0]],
  },
  yes: {
    faceY: [[0, 0], [.27, -4], [.36, 8], [.45, -4], [.54, 7], [.65, 0], [1, 0]],
    y: [[0, 0], [.27, -3], [.36, 7], [.45, -3], [.54, 6], [.65, 0], [1, 0]],
    scaleY: [[0, 0], [.36, -.035], [.45, .015], [.54, -.025], [.68, 0], [1, 0]],
  },
  no: {
    faceX: [[0, 0], [.28, -7], [.38, 10], [.48, -10], [.58, 7], [.69, 0], [1, 0]],
    rotation: [[0, 0], [.28, -.08], [.38, .11], [.48, -.11], [.58, .08], [.69, 0], [1, 0]],
    x: [[0, 0], [.38, -3], [.48, 3], [.58, -2], [.69, 0], [1, 0]],
  },
  "dont-know": {
    y: [[0, 0], [.20, 4], [.39, -4], [.61, -4], [.78, 2], [1, 0]],
    rotation: [[0, 0], [.40, -.07], [.62, -.04], [.78, .02], [1, 0]],
  },
  "middle-finger": {
    ry: [[0, 0], [.25, 10], [.42, -6], [.52, 2], [.72, 0], [1, 0]],
    rotation: [[0, 0], [.22, -.03], [.40, .06], [.70, .04], [1, 0]],
  },
  "butt-clap": {
    faceX: [[0, 0], [.10, 0], [.25, -60], [.87, -60], [1, 0]],
    faceOpacity: [[0, 0], [.10, 0], [.25, -1], [.87, -1], [1, 0]],
    faceScaleX: [[0, 0], [.10, 0], [.25, -.25], [.87, -.25], [1, 0]],
    faceScaleY: [[0, 0], [.10, 0], [.25, .06], [.87, .06], [1, 0]],
    lx: [[0, 0], [.32, 0], [.40, -12], [.47, 5], [.54, -12], [.61, 5], [.68, -10], [.77, 0], [1, 0]],
    rx: [[0, 0], [.32, 0], [.40, 12], [.47, -5], [.54, 12], [.61, -5], [.68, 10], [.77, 0], [1, 0]],
    rotation: [[0, 0], [.37, -.06], [.47, .06], [.57, -.06], [.67, .04], [.80, 0], [1, 0]],
  },
  "knock-screen": {
    rx: [[0, 0], [.30, 0], [.39, -10], [.46, 5], [.53, -10], [.60, 5], [.67, -8], [.76, 0], [1, 0]],
    ry: [[0, 0], [.35, 0], [.39, -5], [.46, 2], [.53, -5], [.60, 2], [.67, -4], [.76, 0], [1, 0]],
  },
  rage: {
    x: [[0, 0], [.25, -3], [.34, 5], [.43, -5], [.52, 5], [.61, -4], [.72, 0], [1, 0]],
    y: [[0, 0], [.25, -3], [.34, 6], [.43, -2], [.52, 5], [.61, 0], [1, 0]],
  },
  raspberry: { rotation: [[0, 0], [.32, -.05], [.45, .06], [.56, -.05], [.67, .03], [1, 0]] },
  "evil-laugh": {
    y: [[0, 0], [.30, 2], [.40, -4], [.48, 3], [.56, -3], [.64, 2], [.72, -2], [1, 0]],
    rotation: [[0, 0], [.35, -.07], [.50, .08], [.65, -.05], [.78, 0], [1, 0]],
  },
  heat: { y: [[0, 0], [.35, 4], [.53, 7], [.72, 5], [1, 0]], rotation: [[0, 0], [.40, .06], [.65, .10], [1, 0]] },
  frozen: { x: [[0, 0], [.30, -2], [.37, 2], [.44, -2], [.51, 2], [.58, -2], [.65, 2], [.73, 0], [1, 0]] },
  rainy: { y: [[0, 0], [.30, 3], [.55, 6], [.75, 4], [1, 0]] },
  snow: { rotation: [[0, 0], [.35, -.03], [.55, .04], [.75, -.02], [1, 0]] },
  windy: { rotation: [[0, 0], [.25, -.08], [.40, -.16], [.55, -.09], [.68, -.14], [.80, -.04], [1, 0]] },
  thunderstorm: { y: [[0, 0], [.31, 3], [.40, -5], [.47, 6], [.57, 2], [.75, 3], [1, 0]] },
  "phone-call": {
    ry: [[0, 0], [.25, 10], [.41, -4], [.57, 1], [.76, 0], [1, 0]],
    mouth: [[0, 0], [.39, .12], [.46, -.06], [.53, .22], [.61, -.04], [.69, .14], [.77, 0], [1, 0]],
  },
};

const actions: readonly ActionDefinition[] = [
  { id: "laugh", label: "Laugh", category: "Expressions", duration: 2.4, pose: { y: -2, eye: 0.6, squint: 0.8, smile: 1, mouth: 0.55, lx: -5, rx: 5 }, motion: { y: 4, rotation: 0.05, ly: 5, ry: -5 }, cycles: 4 },
  { id: "giggle", label: "Giggle", category: "Expressions", duration: 1.8, pose: { rotation: -0.05, eye: 0.75, squint: 0.6, smile: 0.95, blush: 0.6, rx: 92, ry: -55, reach: 2.35 }, motion: { y: 1.5, rotation: 0.025 }, cycles: 3 },
  { id: "cry", label: "Cry", category: "Expressions", duration: 2.7, pose: { y: 6, scaleY: 0.95, eye: 0.6, brow: -0.8, smile: -0.85, mouth: 0.3, ly: 13, ry: 13 }, motion: { y: 2, rotation: 0.025 }, cycles: 4, visual: "tear" },
  { id: "angry", label: "Angry", category: "Expressions", duration: 2, pose: { y: 3, scaleY: 0.97, eye: 0.7, brow: -1, smile: -0.8, lx: -13, rx: 13, ly: 12, ry: 12 }, motion: { x: 1.5, rotation: 0.025 }, cycles: 6, visual: "anger" },
  { id: "frustrated", label: "Frustrated", category: "Expressions", duration: 2.2, pose: { rotation: 0.08, eye: 0.65, brow: -0.75, smile: -0.5, lx: -4, ly: -30, rx: 4, ry: -30, reach: 1.3 }, motion: { rotation: 0.06, y: 2 }, cycles: 3, visual: "sweat" },
  { id: "embarrassed", label: "Embarrassed", category: "Expressions", duration: 2.2, pose: { rotation: -0.09, y: 4, eye: 0.72, smile: 0.1, blush: 0.9, lx: -12, ly: 16, rx: 12, ry: 16 }, motion: { x: 1.5, rotation: 0.02 }, cycles: 2, visual: "sweat" },
  { id: "love-struck", label: "Love-struck", category: "Expressions", duration: 2.6, pose: { y: -4, eye: 0.85, squint: 0.35, smile: 1, blush: 0.85, lx: -8, ly: -18, rx: 8, ry: -18 }, motion: { y: 2, rotation: 0.04 }, cycles: 2, visual: "heart" },
  { id: "sleepy", label: "Sleepy", category: "Expressions", duration: 3, pose: { y: 5, rotation: 0.09, eye: 0.2, brow: -0.2, mouth: 0.2, ly: 20, ry: 20 }, motion: { y: 1.5, rotation: 0.025 }, cycles: 1, visual: "sleep" },
  { id: "dizzy", label: "Dizzy", category: "Expressions", duration: 2.8, pose: { rotation: 0.12, eye: 0.55, mouth: 0.5, smile: 0, lx: -6, rx: 6 }, motion: { rotation: 0.14, x: 5 }, cycles: 3, visual: "stars" },
  { id: "scared", label: "Scared", category: "Expressions", duration: 2.3, pose: { y: 6, scaleY: 0.94, eye: 1.3, brow: 1, mouth: 0.8, smile: 0, lx: -65, rx: 65, ly: -70, ry: -70, reach: 2 }, motion: { x: 2, rotation: 0.03 }, cycles: 6, visual: "sweat" },
  { id: "nod", label: "Nod", category: "Conversation", duration: 1.7, pose: { smile: 0.7, ly: 8, ry: 8 }, motion: { y: 5, scaleY: 0.025 }, cycles: 2 },
  { id: "shake-head", label: "Shake head", category: "Conversation", duration: 1.7, pose: { smile: -0.2, brow: -0.2 }, motion: { rotation: 0.10, x: 3 }, cycles: 3 },
  { id: "shrug", label: "Shrug", category: "Conversation", duration: 2, pose: { y: -4, eye: 0.85, brow: 0.7, smile: 0.1, lx: -10, rx: 10, ly: -22, ry: -22 }, windup: { y: 3, ly: 8, ry: 8 } },
  { id: "clap", label: "Clap", category: "Conversation", duration: 2.3, pose: { eye: 0.85, smile: 0.9, lx: -110, ly: 6, rx: 110, ry: 6, reach: 2.5 }, motion: { lx: 15, rx: -15, y: 2 }, cycles: 4, visual: "spark" },
  { id: "cheer", label: "Cheer", category: "Conversation", duration: 2.1, pose: { y: -10, eye: 0.75, squint: 0.65, smile: 1, mouth: 0.55, lx: -8, rx: 8, ly: -32, ry: -32, reach: 1.35 }, windup: { y: 6, scaleY: 0.94 }, motion: { y: 4, rotation: 0.04 }, cycles: 3, visual: "spark" },
  { id: "facepalm", label: "Facepalm", category: "Conversation", duration: 2.2, pose: { y: 3, rotation: -0.08, eye: 0.55, brow: -0.5, smile: -0.4, rx: 80, ry: -98, reach: 2.5 }, windup: { rotation: 0.04 }, visual: "sweat" },
  { id: "salute", label: "Salute", category: "Conversation", duration: 2.1, pose: { eye: 1.1, brow: 0.35, smile: 0.6, rx: 70, ry: -98, reach: 2.5 }, windup: { y: 2 } },
  { id: "beckon", label: "Beckon", category: "Conversation", duration: 2.2, pose: { rotation: 0.04, smile: 0.8, lx: -15, ly: -22, reach: 1.2 }, motion: { lx: 12, ly: 8 }, cycles: 3 },
  { id: "shush", label: "Shush", category: "Conversation", duration: 2.2, pose: { eye: 0.8, brow: -0.2, smile: 0, mouth: 0.24, rx: 95, ry: -55, reach: 2.5 }, visual: "bubble" },
  { id: "thumbs-up", label: "Thumbs up", category: "Conversation", duration: 1.8, pose: { smile: 0.9, eye: 0.8, lx: -12, ly: -30, reach: 1.3 }, prop: "thumb" },
  { id: "fart", label: "Fart", category: "Comedy", duration: 2.2, pose: { y: 5, rotation: 0.06, eye: 0.75, smile: 0.15, blush: 0.35, ly: 14, ry: 14 }, windup: { y: 8, scaleY: 0.94 }, motion: { y: 3, rotation: 0.035 }, cycles: 2, visual: "gas" },
  { id: "angry-fart", label: "Angry fart", category: "Comedy", duration: 2.3, pose: { y: 7, scaleY: 0.94, rotation: -0.08, eye: 0.65, brow: -1, smile: -0.8, lx: -14, rx: 14, ly: 12, ry: 12 }, windup: { y: -5, scaleY: 1.04 }, motion: { x: 3, y: 3, rotation: 0.06 }, cycles: 5, visual: "angryGas" },
  { id: "sneeze", label: "Sneeze", category: "Comedy", duration: 1.8, pose: { y: 8, scaleY: 0.92, eye: 0.2, mouth: 0.7, smile: 0, lx: -10, ly: -10 }, windup: { y: -8, scaleY: 1.06, eye: 1.2, mouth: 0.5 }, visual: "sneeze" },
  { id: "hiccup", label: "Hiccup", category: "Comedy", duration: 2.2, pose: { eye: 1.1, mouth: 0.4, smile: 0.05, lx: -8, rx: 8 }, motion: { y: -7, scaleY: 0.04, mouth: 0.3 }, cycles: 3, visual: "bubble" },
  { id: "burp", label: "Burp", category: "Comedy", duration: 2, pose: { rotation: -0.08, eye: 0.7, mouth: 0.7, smile: 0, rx: 20, ry: 12 }, windup: { y: 5, scaleY: 0.96 }, visual: "bubble" },
  { id: "cough", label: "Cough", category: "Comedy", duration: 2, pose: { y: 5, eye: 0.5, mouth: 0.45, smile: -0.2, rx: 70, ry: -45, reach: 2 }, motion: { y: 4, rotation: -0.03 }, cycles: 3 },
  { id: "yawn", label: "Yawn", category: "Comedy", duration: 2.7, pose: { y: -3, eye: 0.22, mouth: 0.9, smile: 0, lx: -8, ly: -28, reach: 1.25 }, visual: "sleep" },
  { id: "stretch", label: "Stretch", category: "Comedy", duration: 2.7, pose: { y: -8, scaleY: 1.08, eye: 0.45, smile: 0.7, lx: -10, rx: 10, ly: -36, ry: -36, reach: 1.4 }, windup: { y: 4, scaleY: 0.95 } },
  { id: "stumble", label: "Stumble", category: "Comedy", duration: 2, pose: { x: 15, rotation: 0.2, eye: 1.3, mouth: 0.6, smile: 0, lx: -16, rx: 16, ly: -18, ry: -18, lf: -12 }, motion: { rotation: 0.08, x: 5, lf: 8 }, cycles: 2, visual: "stars" },
  { id: "dance", label: "Dance", category: "Comedy", duration: 3.4, pose: { smile: 1, squint: 0.4, lx: -8, rx: 8, ly: -22, ry: -22 }, motion: { x: 8, y: 5, rotation: 0.12, ly: 10, ry: -10, lf: -8, rf: 8 }, cycles: 4, visual: "music" },
  { id: "drink-coffee", label: "Drink coffee", category: "Props", duration: 3.1, pose: { eye: 0.7, smile: 0.5, lx: -100, ly: -52, reach: 2.15 }, windup: { lx: -8, ly: 10 }, prop: "coffee" },
  { id: "read-book", label: "Read book", category: "Props", duration: 3.2, pose: { eye: 0.8, brow: 0.3, lx: -80, ly: -15, rx: 80, ry: -15, reach: 1.65 }, motion: { y: 1, rotation: 0.015 }, cycles: 2, prop: "book", propX: -20 },
  { id: "write-notes", label: "Write notes", category: "Props", duration: 3, pose: { eye: 0.8, brow: 0.2, lx: -80, ly: -3, rx: 80, ry: -3, reach: 1.65 }, motion: { rx: 6, ry: 4 }, cycles: 4, prop: "pencil", propAnchor: "rightHand", prop2: "book", prop2Anchor: "leftHand", prop2X: -20 },
  { id: "idea", label: "Have an idea", category: "Props", duration: 2.3, pose: { y: -4, eye: 1.2, brow: 0.9, smile: 0.8, mouth: 0.25, lx: -10, ly: -28, reach: 1.3 }, windup: { eye: 0.65, brow: -0.3 }, visual: "bulb" },
  { id: "celebrate-confetti", label: "Confetti celebration", category: "Props", duration: 3, pose: { y: -8, smile: 1, squint: 0.65, mouth: 0.5, lx: -10, rx: 10, ly: -32, ry: -32, reach: 1.35 }, motion: { y: 5, rotation: 0.07 }, cycles: 3, visual: "confetti" },
  { id: "open-gift", label: "Open gift", category: "Props", duration: 3, pose: { eye: 1.2, brow: 0.8, smile: 1, mouth: 0.3, lx: -80, ly: -6, rx: 80, ry: -6, reach: 1.65 }, motion: { ly: -9, y: -2 }, cycles: 1, prop: "gift", visual: "spark", propX: -16 },
  { id: "listen-music", label: "Listen to music", category: "Props", duration: 3.4, pose: { eye: 0.6, squint: 0.5, smile: 0.9, ly: 8, ry: 8 }, motion: { rotation: 0.1, y: 3, lx: 5, rx: -5 }, cycles: 3, visual: "headphones" },
  { id: "magic-wand", label: "Magic wand", category: "Props", duration: 2.7, pose: { eye: 1.1, brow: 0.6, smile: 0.85, lx: -15, ly: -28, reach: 1.35 }, motion: { lx: 12, ly: -10, rotation: 0.03 }, cycles: 2, prop: "wand", visual: "spark" },
  { id: "umbrella-rain", label: "Umbrella in rain", category: "Props", duration: 3.4, pose: { eye: 0.75, brow: 0.25, smile: 0.2, lx: -110, ly: -25, reach: 2 }, motion: { x: 2, rotation: 0.02 }, cycles: 2, prop: "umbrella", visual: "rain" },
  { id: "yes", label: "Yes!", category: "Conversation", duration: 1.9, pose: { smile: 0.95, eye: 0.85, ly: -8, ry: -8 } },
  { id: "no", label: "No!", category: "Conversation", duration: 1.9, pose: { smile: -0.45, brow: -0.55, lx: -6, rx: 6, ly: -8, ry: -8 } },
  { id: "dont-know", label: "I don't know", category: "Conversation", duration: 2.3, pose: { y: -3, rotation: -0.06, eye: 0.85, brow: 0.8, smile: 0.05, lx: -14, rx: 14, ly: -27, ry: -27, reach: 1.25 }, windup: { y: 3, ly: 8, ry: 8 } },
  { id: "middle-finger", label: "Fuck you", category: "Aggressive", duration: 2.5, pose: { rotation: 0.06, eye: 0.65, brow: -1, smile: -0.8, rx: 6, ry: -30, reach: 1.35 }, windup: { y: 3, ry: 10 }, prop: "middleFinger", propAnchor: "rightHand" },
  { id: "butt-clap", label: "Butt clap", category: "Comedy", duration: 2.8, pose: { y: 5, scaleY: 0.96, smile: 0.9, squint: 0.5, lx: -70, rx: 70, ly: 20, ry: 20, reach: 1.8 }, visual: "butt" },
  { id: "knock-screen", label: "Knock on screen", category: "Conversation", duration: 3.15, pose: { rotation: -0.05, eye: 1.1, brow: 0.5, smile: 0.1, rx: 38, ry: -45, reach: 1.65 }, bendIn: 0.5, prop: "knock", propAnchor: "rightHand" },
  { id: "rage", label: "Rage", category: "Aggressive", duration: 2.5, pose: { y: 5, scaleY: 0.95, eye: 0.65, brow: -1.2, smile: -1, mouth: 0.55, lx: -20, rx: 20, ly: -12, ry: -12 }, visual: "anger" },
  { id: "raspberry", label: "Stick tongue out", category: "Comedy", duration: 2.3, pose: { rotation: -0.06, eye: 0.7, squint: 0.5, smile: 0.5, mouth: 0.45, lx: -14, rx: 14, ly: -14, ry: -14 }, visual: "tongue" },
  { id: "evil-laugh", label: "Evil laugh", category: "Aggressive", duration: 2.9, pose: { rotation: -0.06, eye: 0.6, brow: -0.8, smile: 0.9, mouth: 0.65, lx: -14, rx: 14, ly: -20, ry: -20 }, motion: { y: 2, rotation: 0.03 }, cycles: 3, visual: "spark" },
  { id: "heat", label: "Too hot", category: "Weather", duration: 3.4, pose: { y: 7, rotation: 0.09, scaleY: 0.96, eye: 0.5, brow: -0.4, smile: -0.4, mouth: 0.4, ly: 20, ry: 20 }, visual: "heat", prop2: "sweat" },
  { id: "frozen", label: "Frozen", category: "Weather", duration: 3.4, pose: { y: 5, scaleY: 0.96, eye: 0.6, brow: 0.5, smile: -0.55, lx: -22, rx: 22, ly: -12, ry: -12 }, motion: { x: 1.5 }, cycles: 5, visual: "frost" },
  { id: "rainy", label: "Caught in rain", category: "Weather", duration: 3.4, pose: { y: 5, rotation: -0.05, eye: 0.7, brow: -0.35, smile: -0.55, ly: 18, ry: 18 }, visual: "rainstorm" },
  { id: "snow", label: "Snowfall", category: "Weather", duration: 3.6, pose: { eye: 0.9, brow: 0.5, smile: 0.8, lx: -12, rx: 12, ly: -22, ry: -22 }, visual: "snow" },
  { id: "windy", label: "Windy", category: "Weather", duration: 3.2, pose: { x: -7, eye: 0.55, squint: 0.4, mouth: 0.2, lx: -16, rx: 14, ly: -20, ry: -20 }, visual: "wind" },
  { id: "thunderstorm", label: "Thunderstorm", category: "Weather", duration: 3.4, pose: { y: 6, scaleY: 0.95, eye: 1.15, brow: 0.9, smile: -0.5, mouth: 0.5, lx: -15, rx: 15, ly: -12, ry: -12 }, visual: "thunder" },
  { id: "processing", label: "Processing", category: "Conversation", duration: 4, pose: { eye: .85, brow: .5, smile: .1, rx: 58, ry: -44, reach: 1.8 }, visual: "spinner" },
  { id: "oops", label: "Oops", category: "Expressions", duration: 3.5, pose: { eye: 1.1, brow: .7, mouth: .35, smile: -.35, rx: 75, ry: -65, reach: 2 }, visual: "sweat" },
  { id: "wait-a-second", label: "Wait a second", category: "Conversation", duration: 4, pose: { eye: 1.05, brow: .5, smile: .2, lx: 10, ly: -46, reach: 1.4 }, prop: "finger" },
  { id: "not-sure", label: "Not sure", category: "Conversation", duration: 3.4, pose: { eye: .8, squint: .3, brow: .5, smile: -.1, lx: -8, rx: 8, ly: -15, ry: -15 } },
  { id: "here-you-go", label: "Here you go", category: "Props", duration: 4.5, pose: { eye: .9, smile: .8, lx: 16, ly: -40, reach: 1.5 }, prop: "parcel" },
  { id: "hold-on", label: "Hold on", category: "Conversation", duration: 6.5, pose: { eye: 1, brow: .5, smile: .15, lx: 10, ly: -44, reach: 1.4 }, prop: "finger" },
  { id: "success", label: "Success", category: "Conversation", duration: 3.7, pose: { eye: .8, smile: 1, mouth: .35, lx: 12, rx: -12, ly: -42, ry: -42, reach: 1.4 }, visual: "check" },
  { id: "connection-lost", label: "Connection lost", category: "Props", duration: 4.4, pose: { eye: .85, brow: .4, smile: -.3, rx: 48, ry: -65, reach: 2 }, prop: "phone", propAnchor: "rightHand" },
  { id: "this-is-fine", label: "This is fine", category: "Comedy", duration: 5.5, pose: { eye: .7, smile: .5, lx: 8, ly: -40, reach: 1.4 }, visual: "fire", prop: "coffee" },
  { id: "side-eye", label: "Side-eye", category: "Expressions", duration: 3.6, pose: { eye: .7, squint: .3, brow: -.3, smile: -.1 } },
  { id: "suspicious-stare", label: "Suspicious stare", category: "Expressions", duration: 3.8, pose: { eye: .6, squint: .45, brow: -.5, smile: -.2 } },
  { id: "mic-drop", label: "Mic drop", category: "Comedy", duration: 4, pose: { eye: .8, brow: -.2, smile: .65, rx: -8, ry: -45, reach: 1.35 }, prop: "microphone", propAnchor: "rightHand" },
  { id: "double-facepalm", label: "Double facepalm", category: "Comedy", duration: 4.5, pose: { eye: .5, brow: -.6, smile: -.5, lx: -78, rx: 78, ly: -84, ry: -84, reach: 2.3 } },
  { id: "invisible-wall", label: "Invisible wall", category: "Comedy", duration: 4.5, pose: { eye: 1.05, brow: .6, mouth: .25, lx: 28, ly: -35, rx: -8, ry: -20, reach: 1.5 }, visual: "wall" },
  { id: "dramatic-faint", label: "Dramatic faint", category: "Comedy", duration: 4.5, pose: { eye: .5, brow: .7, mouth: .4, lx: -12, rx: 12, ly: -20, ry: -20 }, visual: "stars" },
  { id: "tiny-violin", label: "Tiny violin", category: "Comedy", duration: 4.2, pose: { eye: .65, smile: -.15, lx: -95, ly: -45, rx: 110, ry: -45, reach: 2.5 }, prop: "violin", prop2: "bow", prop2Anchor: "rightHand" },
  { id: "popcorn-spectator", label: "Popcorn spectator", category: "Comedy", duration: 4.7, pose: { eye: .95, smile: .5, lx: -25, ly: -25, rx: 75, ry: -65, reach: 2 }, prop: "popcorn" },
  { id: "loading-brain", label: "Loading brain", category: "Comedy", duration: 5, pose: { eye: .8, brow: .5, mouth: .18, smile: 0, rx: 48, ry: -55, reach: 1.8 }, visual: "spinner" },
  { id: "lost-and-found", label: "Lost and found", category: "Props", duration: 6, pose: { eye: 1, brow: .5, smile: .4, lx: 10, ly: -36, reach: 1.4 }, prop: "parcel" },
  { id: "bad-idea", label: "Bad idea", category: "Comedy", duration: 5.5, pose: { eye: 1, brow: .6, mouth: .3, rx: -18, ry: -50, reach: 1.4 }, visual: "bulb", prop2: "zap" },
  { id: "coffee-disaster", label: "Coffee disaster", category: "Comedy", duration: 5.5, pose: { eye: .8, brow: .3, smile: .15, rx: 95, ry: -30, reach: 2 }, prop: "coffee", propAnchor: "rightHand", visual: "sweat" },
  { id: "wrong-button", label: "The wrong button", category: "Comedy", duration: 5.5, pose: { eye: 1, brow: .5, mouth: .3, rx: -30, ry: -40, reach: 1.5 }, visual: "button", prop2: "zap" },
  { id: "weather-forecast", label: "Weather forecast", category: "Weather", duration: 6, pose: { eye: .85, smile: .3, lx: 8, ly: -42, reach: 1.4 }, visual: "forecast", prop: "umbrella" },
  { id: "phone-call", label: "Phone call", category: "Props", duration: 3, pose: { eye: 0.85, brow: 0.4, smile: 0.55, rx: 48, ry: -70, reach: 2 }, motion: { mouth: 0.25, y: 1.5 }, cycles: 4, prop: "phone", propAnchor: "rightHand", visual: "bubble" },
];

class RevealBlock extends RiviAction {
  readonly id = "reveal-block";
  readonly label = "Lift the block";
  readonly category = "Props";
  readonly duration = 13;
  override readonly blendDuration = 0.25;

  private placement(time: number) {
    const entrance = smooth((time - 0.8) / 0.7);
    const exit = smooth((time - 10.2) / 0.9);
    const lift = smooth((time - 4.8) / 1.2) * (1 - smooth((time - 8.5) / 1.2));
    return {
      x: -110 * (1 - entrance + exit),
      y: DEFAULT_CENSOR_ATTACH.y - 58 * lift - 40 * (Math.sin(Math.PI * entrance) + Math.sin(Math.PI * exit)),
      opacity: smooth((time - 0.25) / 0.35) * (1 - smooth((time - 12) / 0.7)),
    };
  }

  sample({ time }: SampleContext): Pose {
    const block = this.placement(time);
    const rightGrip = smooth((time - 0.1) / 0.7) * (1 - smooth((time - 12) / 0.7));
    const leftGrip = smooth((time - 0.85) / 0.65) * (1 - smooth((time - 10.2) / 0.65));
    const pose = new Pose();
    pose.control("grounding").set({ weight: 1 });
    for (const [side, grip, edge] of [["left", leftGrip, 50], ["right", rightGrip, -50]] as const) {
      const rest = side === "left" ? { x: REST_BODY.leftHandX, y: REST_BODY.leftHandY } : { x: REST_BODY.rightHandX, y: REST_BODY.rightHandY };
      const root = armRest(side)[0]!;
      const x = rest.x + (block.x + edge - rest.x) * grip;
      const y = rest.y + (block.y - rest.y) * grip;
      const reach = Math.min(2.5, Math.max(1, (Math.hypot(x - root.x, y - root.y) + 2) / 42));
      pose.hand(side).move((x - rest.x) / 42, (y - rest.y) / 42);
      pose.control(`${side}Arm`).set({ reach });
    }
    return pose;
  }

  visuals({ time }: SampleContext): readonly RiviVisual[] {
    const block = this.placement(time);
    return block.opacity > 0 ? [{ kind: "block", anchor: "body", x: block.x, y: block.y, scale: 1, rotation: 0, opacity: block.opacity, progress: time / this.duration }] : [];
  }
}

export const RIVI_ACTIONS: readonly RiviAction[] = [...actions.map((action) => new AuthoredAction(action)), new RevealBlock()];
