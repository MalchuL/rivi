import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  Animation,
  Character,
  Emotion,
  Pip,
  PipView,
  Pose,
  RIVI_ACTIONS,
  RIVI_EMOTIONS,
  RIVI_STATES,
  RIVI_VIEWBOX,
  Rivi,
  RiviView,
  tableRestCenter,
  type RiviEmotionId,
  type RiviStateId,
  type SampleContext,
  type Side,
  type Vec2,
} from "rivi";

class Greeting extends Animation {
  readonly id = "demo-greeting";
  readonly label = "Greeting";
  sample({ time }: SampleContext): Pose {
    const pose = new Pose();
    pose.hand("left").set({ y: (-10 - Math.sin(time * 5) * 6) / 42 });
    pose.control("tail").set({ angle: Math.sin(time * 5) * 22 });
    return pose;
  }
}
class PipGreeting extends Greeting {
  override sample({ time }: SampleContext): Pose {
    const pose = new Pose();
    pose.hand("left").set({ y: (-15 - Math.sin(time * 7) * 8) / 20 });
    pose.control("tail").set({ angle: Math.sin(time * 7) * 35 });
    return pose;
  }
}
class Bright extends Emotion {
  readonly id = "demo-bright";
  readonly label = "Bright";
  sample(): Pose {
    const pose = new Pose();
    pose.eye("left").set({ open: 0.7 }); pose.eye("right").set({ open: 0.7 });
    pose.mouth.set({ smile: 0.9 });
    return pose;
  }
}
if (!new Rivi().getAnimations().some(({ id }) => id === "demo-greeting")) Character.registerAnimation(new Greeting());
if (!new Rivi().getEmotions().some(({ id }) => id === "demo-bright")) Character.registerEmotion(new Bright());

const VIEW_BOX = `${RIVI_VIEWBOX.minX} ${RIVI_VIEWBOX.minY} ${RIVI_VIEWBOX.width} ${RIVI_VIEWBOX.height}`;

type TargetKey = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";
type PoleKey = "leftElbow" | "rightElbow" | "leftKnee" | "rightKnee";

interface Targets {
  leftHand: Vec2 | null;
  rightHand: Vec2 | null;
  leftFoot: Vec2 | null;
  rightFoot: Vec2 | null;
  leftElbow: Vec2 | null;
  rightElbow: Vec2 | null;
  leftKnee: Vec2 | null;
  rightKnee: Vec2 | null;
}

// Preview each motion with a coherent expression; the emotion controls can override it.
const MOTION_EMOTIONS: Record<RiviStateId, RiviEmotionId> = {
  idle: "neutral", talk: "neutral", wave: "happy", point: "neutral", walk: "neutral",
  shy: "shy", happy: "happy", think: "thinking", listen: "neutral", surprised: "surprised",
};

const EMPTY_TARGETS: Targets = {
  leftHand: null,
  rightHand: null,
  leftFoot: null,
  rightFoot: null,
  leftElbow: null,
  rightElbow: null,
  leftKnee: null,
  rightKnee: null,
};

const BACKGROUND_PRESETS = [
  { id: "black", label: "Black", value: "#000000" },
  { id: "white", label: "White", value: "#ffffff" },
  { id: "blue", label: "Blue", value: "#2f6fed" },
  { id: "green", label: "Green", value: "#2f9e6b" },
  { id: "red", label: "Red", value: "#d64550" },
] as const;

export function App() {
  const [rivi] = useState(() => new Rivi());
  const [pip] = useState(() => new Pip());
  const [pipVariation, setPipVariation] = useState(false);
  const [motionSearch, setMotionSearch] = useState("");
  const [frame, setFrame] = useState(() => rivi.getFrame());
  const [stateId, setStateId] = useState<string>("shy");
  const [emotionId, setEmotionId] = useState<string>("shy");
  const [speech, setSpeech] = useState("");
  const [hand, setHand] = useState<Side>("right");
  const [directions, setDirections] = useState<Record<Side, Vec2 | null>>({ left: null, right: null });
  const [targets, setTargets] = useState<Targets>(EMPTY_TARGETS);
  const [tableOffset, setTableOffset] = useState<Vec2>({ x: 0, y: 0 });
  const [tableDegrees, setTableDegrees] = useState(0);
  const [censorVisible, setCensorVisible] = useState(false);
  const [censorAttach, setCensorAttach] = useState<Vec2>({ x: 0, y: 84 });
  const [stageColor, setStageColor] = useState("#000000");
  const [stageImage, setStageImage] = useState<string | null>(null);
  const [ik, setIk] = useState(true);
  const imageUrl = useRef<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const tableGrab = useRef<Vec2 | null>(null);
  const censorGrab = useRef<Vec2 | null>(null);

  useEffect(() => {
    return () => {
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    };
  }, []);

  useEffect(() => rivi.subscribe(() => {
    const next = rivi.getFrame();
    setFrame(next);
    setStateId(next.state);
  }), [rivi]);

  function chooseState(id: string) {
    setStateId(id);
    rivi.play(id);
    const emotion = MOTION_EMOTIONS[id as RiviStateId];
    if (emotion) chooseEmotion(emotion);
  }

  function chooseEmotion(id: RiviEmotionId) {
    setEmotionId(id);
    rivi.express(id);
  }

  function updateSpeech(value: string) {
    setSpeech(value);
    rivi.say(value);
  }

  function aim(side: Side, direction: Vec2 | null) {
    setDirections((current) => ({ ...current, [side]: direction }));
    rivi.rig.hand(side)!.setDirection(direction);
  }

  function placeTarget(key: TargetKey, point: Vec2 | null) {
    setTargets((current) => ({ ...current, [key]: point }));
    if (key === "leftHand") rivi.rig.hand("left")!.setTarget(point);
    else if (key === "rightHand") rivi.rig.hand("right")!.setTarget(point);
    else if (key === "leftFoot") rivi.rig.foot("left")!.setTarget(point);
    else rivi.rig.foot("right")!.setTarget(point);
  }

  function placePole(key: PoleKey, point: Vec2 | null) {
    setTargets((current) => ({ ...current, [key]: point }));
    if (key === "leftElbow") rivi.rig.hand("left")!.setPole(point);
    else if (key === "rightElbow") rivi.rig.hand("right")!.setPole(point);
    else if (key === "leftKnee") rivi.rig.foot("left")!.setPole(point);
    else rivi.rig.foot("right")!.setPole(point);
  }

  function resetTargets() {
    setTargets(EMPTY_TARGETS);
    rivi.rig.hand("left")!.setTarget(null);
    rivi.rig.hand("right")!.setTarget(null);
    rivi.rig.hand("left")!.setPole(null);
    rivi.rig.hand("right")!.setPole(null);
    rivi.rig.foot("left")!.setTarget(null);
    rivi.rig.foot("right")!.setTarget(null);
    rivi.rig.foot("left")!.setPole(null);
    rivi.rig.foot("right")!.setPole(null);
  }

  function dragTable(pointer: Vec2, starting: boolean) {
    const live = rivi.getFrame();
    const rest = tableRestCenter(live.body);
    if (starting) {
      tableGrab.current = {
        x: pointer.x - rest.x - live.table.offset.x,
        y: pointer.y - rest.y - live.table.offset.y,
      };
    }
    const grab = tableGrab.current;
    if (!grab) return;
    const next = { x: pointer.x - grab.x - rest.x, y: pointer.y - grab.y - rest.y };
    setTableOffset(next);
    rivi.setTableOffset(next);
  }

  function rotateTable(degrees: number) {
    const radians = Math.round(((degrees * Math.PI) / 180) * 1000) / 1000;
    setTableDegrees(degrees);
    rivi.setTableRotation(radians);
  }

  function resetTable() {
    setTableOffset({ x: 0, y: 0 });
    setTableDegrees(0);
    rivi.setTableOffset({ x: 0, y: 0 });
    rivi.setTableRotation(0);
  }

  function showCensor(visible: boolean) {
    setCensorVisible(visible);
    rivi.setCensorVisible(visible);
  }

  function dragCensor(pointer: Vec2, starting: boolean) {
    if (starting) {
      const attach = rivi.getFrame().censor.attach;
      censorGrab.current = { x: pointer.x - attach.x, y: pointer.y - attach.y };
    }
    const grab = censorGrab.current;
    if (!grab) return;
    const next = { x: pointer.x - grab.x, y: pointer.y - grab.y };
    setCensorAttach(next);
    rivi.setCensorAttach(next);
  }

  function replaceImage(next: string | null) {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = next;
    setStageImage(next);
  }

  function chooseColor(value: string) {
    setStageColor(value.toLowerCase());
    replaceImage(null);
    if (imageInput.current) imageInput.current.value = "";
  }

  function chooseImage(file: File | undefined) {
    if (!file) return;
    replaceImage(URL.createObjectURL(file));
  }

  function clearImage() {
    replaceImage(null);
    if (imageInput.current) imageInput.current.value = "";
  }

  const handlePoint: Record<TargetKey, Vec2> = {
    leftHand: targets.leftHand ?? frame.leftArm.end,
    rightHand: targets.rightHand ?? frame.rightArm.end,
    leftFoot: targets.leftFoot ?? frame.leftLeg.end,
    rightFoot: targets.rightFoot ?? frame.rightLeg.end,
  };

  const polePoint: Record<PoleKey, Vec2> = {
    leftElbow: targets.leftElbow ?? midpoint(frame.leftArm.points),
    rightElbow: targets.rightElbow ?? midpoint(frame.rightArm.points),
    leftKnee: targets.leftKnee ?? midpoint(frame.leftLeg.points),
    rightKnee: targets.rightKnee ?? midpoint(frame.rightLeg.points),
  };
  const plateRest = tableRestCenter(frame.body);
  const plateCenter = {
    x: plateRest.x + frame.table.offset.x,
    y: plateRest.y + frame.table.offset.y,
  };

  const stageStyle: CSSProperties = {
    backgroundColor: stageColor,
    backgroundImage: stageImage ? `url("${stageImage}")` : "none",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  };

  return (
    <main className="page">
      <section className="stage-wrap" aria-label="Character stage">
        <div className="stage" style={stageStyle}>
          <RiviView character={rivi} className="character" />
          <svg className="overlay" viewBox={VIEW_BOX}>
            <DirectionArrow root={frame.leftArm.root} direction={directions.left} />
            <DirectionArrow root={frame.rightArm.root} direction={directions.right} />
            {ik ? (
              <g>
                <IkHandle variant="end" label="Left hand target" point={handlePoint.leftHand} onDrag={(point) => placeTarget("leftHand", point)} />
                <IkHandle variant="end" label="Right hand target" point={handlePoint.rightHand} onDrag={(point) => placeTarget("rightHand", point)} />
                <IkHandle variant="end" label="Left foot target" point={handlePoint.leftFoot} onDrag={(point) => placeTarget("leftFoot", point)} />
                <IkHandle variant="end" label="Right foot target" point={handlePoint.rightFoot} onDrag={(point) => placeTarget("rightFoot", point)} />
                <IkHandle variant="joint" label="Left elbow" point={polePoint.leftElbow} onDrag={(point) => placePole("leftElbow", point)} />
                <IkHandle variant="joint" label="Right elbow" point={polePoint.rightElbow} onDrag={(point) => placePole("rightElbow", point)} />
                <IkHandle variant="joint" label="Left knee" point={polePoint.leftKnee} onDrag={(point) => placePole("leftKnee", point)} />
                <IkHandle variant="joint" label="Right knee" point={polePoint.rightKnee} onDrag={(point) => placePole("rightKnee", point)} />
                <IkHandle variant="plate" label="Move table" point={plateCenter} onDrag={dragTable} />
                {censorVisible ? (
                  <IkHandle variant="censor" label="Censor attach point" point={censorAttach} onDrag={dragCensor} />
                ) : null}
              </g>
            ) : null}
          </svg>
        </div>
      </section>
      <aside className="panel">
        <h1>Rivi</h1>
        <p className="hint">Character space is y-down. +x is screen right, the character&apos;s left.</p>

        <section>
          <h2>Shared animation</h2>
          <PipView character={pip} className="pip-preview" />
          <div className="choices">
            <button type="button" onClick={() => {
              rivi.play("demo-greeting"); pip.play("demo-greeting");
              rivi.express("demo-bright"); pip.express("demo-bright");
              setStateId("demo-greeting"); setEmotionId("demo-bright");
            }}>Greet together</button>
            <button type="button" disabled={pipVariation} onClick={() => {
              pip.registerAnimation(new PipGreeting());
              pip.play("demo-greeting");
              setPipVariation(true);
            }}>Use Pip's variation</button>
          </div>
        </section>

        <section>
          <h2>Motion</h2>
          <p className="hint">Choose a loop or play a short action. Actions return to the previous loop.</p>
          <label htmlFor="motion-search">Search motions</label>
          <input id="motion-search" value={motionSearch} onChange={(event) => setMotionSearch(event.target.value)} placeholder="Search motions" />
          {[
            { name: "Everyday", clips: RIVI_STATES },
            ...["Expressions", "Conversation", "Comedy", "Aggressive", "Props", "Weather"].map((name) => ({ name, clips: RIVI_ACTIONS.filter((clip) => clip.category === name) })),
          ].map(({ name, clips }) => {
            const matches = clips.filter((clip) => clip.label.toLowerCase().includes(motionSearch.trim().toLowerCase()));
            if (!matches.length) return null;
            return <div key={name}>
              <h3>{name}</h3>
              <div className="choices">{matches.map((clip) => <button key={clip.id} type="button" aria-pressed={stateId === clip.id} onClick={() => chooseState(clip.id)}>{clip.label}</button>)}</div>
            </div>;
          })}
        </section>

        <section>
          <h2>Emotion</h2>
          <div className="choices">
            {RIVI_EMOTIONS.map((emotion) => (
              <button
                key={emotion.id}
                type="button"
                aria-pressed={emotionId === emotion.id}
                onClick={() => chooseEmotion(emotion.id)}
              >
                {emotion.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Speech</h2>
          <div className="row">
            <label className="grow" htmlFor="speech">
              Says
              <input
                id="speech"
                value={speech}
                placeholder="Say something"
                onChange={(event) => updateSpeech(event.target.value)}
              />
            </label>
            <button type="button" onClick={() => updateSpeech("")}>
              Clear
            </button>
          </div>
        </section>

        <section>
          <h2>Hand direction</h2>
          <div className="choices">
            <button type="button" aria-pressed={hand === "left"} onClick={() => setHand("left")}>
              Left hand
            </button>
            <button type="button" aria-pressed={hand === "right"} onClick={() => setHand("right")}>
              Right hand
            </button>
          </div>
          <DirectionPad direction={directions[hand]} onDirection={(direction) => aim(hand, direction)} />
          <div className="choices">
            <button type="button" onClick={() => aim(hand, { x: 0, y: -1 })}>Up</button>
            <button type="button" onClick={() => aim(hand, { x: 0, y: 1 })}>Down</button>
            <button type="button" onClick={() => aim(hand, { x: -1, y: 0 })}>Screen left</button>
            <button type="button" onClick={() => aim(hand, { x: 1, y: 0 })}>Screen right</button>
            <button type="button" onClick={() => aim(hand, null)}>Clear aim</button>
          </div>
        </section>

        <section>
          <h2>Inverse kinematics</h2>
          <p className="hint">
            Teal handles move a hand or foot. Gold handles aim the elbow or knee. Lavender moves the plate, and
            pink moves the censor while it is shown.
          </p>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={ik} onChange={(event) => setIk(event.target.checked)} />
              Draggable targets
            </label>
            <button type="button" onClick={resetTargets}>
              Reset targets
            </button>
          </div>
        </section>

        <section>
          <h2>Table</h2>
          <p className="hint">Drag the lavender handle. It hides with Draggable targets. Rotation is degrees from the current orientation.</p>
          <label className="grow table-rotation" htmlFor="table-rotation">
            Rotation ({tableDegrees}°)
            <input
              id="table-rotation"
              className="slider"
              type="range"
              min={-180}
              max={180}
              step={1}
              value={tableDegrees}
              onChange={(event) => rotateTable(Number(event.target.value))}
            />
          </label>
          <div className="choices">
            <button type="button" onClick={resetTable}>
              Reset
            </button>
          </div>
        </section>

        <section>
          <h2>Censor</h2>
          <p className="hint">The pink handle moves the attach point and hides with Draggable targets.</p>
          <label className="check">
            <input
              type="checkbox"
              checked={censorVisible}
              onChange={(event) => showCensor(event.target.checked)}
            />
            Show censor
          </label>
        </section>

        <section>
          <h2>Background</h2>
          <p className="hint">An image covers the stage. Clear it to return to the solid color.</p>
          <div className="choices">
            {BACKGROUND_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="swatch"
                style={{ background: preset.value }}
                aria-label={`${preset.label} background`}
                title={preset.label}
                aria-pressed={!stageImage && stageColor === preset.value}
                onClick={() => chooseColor(preset.value)}
              />
            ))}
            <label className="color-pick">
              Other
              <input
                type="color"
                value={stageColor}
                aria-label="Custom background color"
                onChange={(event) => chooseColor(event.target.value)}
              />
            </label>
            <label className="file-pick">
              Image
              <input
                ref={imageInput}
                type="file"
                accept="image/*"
                onChange={(event) => chooseImage(event.target.files?.[0])}
              />
            </label>
            <button type="button" onClick={clearImage}>
              Clear image
            </button>
          </div>
        </section>

        <section>
          <h2>Calls</h2>
          <pre className="readout">
            {readout(
              stateId,
              emotionId,
              speech,
              directions,
              targets,
              tableOffset,
              tableDegrees,
              censorVisible,
              censorAttach,
            )}
          </pre>
        </section>
      </aside>
    </main>
  );
}

function readout(
  stateId: string,
  emotionId: string,
  speech: string,
  directions: Record<Side, Vec2 | null>,
  targets: Targets,
  tableOffset: Vec2,
  tableDegrees: number,
  censorVisible: boolean,
  censorAttach: Vec2,
): string {
  const said = speech.trim().length > 0 ? speech : null;
  return [
    `rivi.play(${JSON.stringify(stateId)})`,
    `rivi.express(${JSON.stringify(emotionId)})`,
    `rivi.say(${said === null ? "null" : JSON.stringify(said)})`,
    `rivi.rig.hand("left")!.setDirection(${formatVec(directions.left)})`,
    `rivi.rig.hand("right")!.setDirection(${formatVec(directions.right)})`,
    `rivi.rig.hand("left")!.setTarget(${formatVec(targets.leftHand)})`,
    `rivi.rig.hand("right")!.setTarget(${formatVec(targets.rightHand)})`,
    `rivi.rig.hand("left")!.setPole(${formatVec(targets.leftElbow)})`,
    `rivi.rig.hand("right")!.setPole(${formatVec(targets.rightElbow)})`,
    `rivi.rig.foot("left")!.setTarget(${formatVec(targets.leftFoot)})`,
    `rivi.rig.foot("right")!.setTarget(${formatVec(targets.rightFoot)})`,
    `rivi.rig.foot("left")!.setPole(${formatVec(targets.leftKnee)})`,
    `rivi.rig.foot("right")!.setPole(${formatVec(targets.rightKnee)})`,
    `rivi.setTableOffset(${formatVec(tableOffset)})`,
    `rivi.setTableRotation(${formatRadians(tableDegrees)})`,
    `rivi.setCensorVisible(${censorVisible})`,
    `rivi.setCensorAttach(${formatVec(censorAttach)})`,
  ].join("\n");
}

function formatRadians(degrees: number): string {
  const radians = Math.round(((degrees * Math.PI) / 180) * 1000) / 1000;
  return String(radians);
}

function formatVec(value: Vec2 | null): string {
  if (!value) return "null";
  return `{ x: ${value.x.toFixed(1)}, y: ${value.y.toFixed(1)} }`;
}

function DirectionArrow({ root, direction }: { root: Vec2; direction: Vec2 | null }) {
  if (!direction) return null;
  const length = Math.hypot(direction.x, direction.y);
  if (length < 1e-6) return null;
  const reach = 78;
  const end = {
    x: root.x + (direction.x / length) * reach,
    y: root.y + (direction.y / length) * reach,
  };
  return (
    <line
      x1={root.x}
      y1={root.y}
      x2={end.x}
      y2={end.y}
      stroke="#5cbdb3"
      strokeWidth={3}
      strokeLinecap="round"
      opacity={0.85}
    />
  );
}

function midpoint(points: readonly Vec2[]): Vec2 {
  const point = points[Math.floor(points.length / 2)] ?? points[0];
  return point ?? { x: 0, y: 0 };
}

function IkHandle({
  point,
  label,
  variant,
  onDrag,
}: {
  point: Vec2;
  label: string;
  variant: "end" | "joint" | "plate" | "censor";
  onDrag: (point: Vec2, starting: boolean) => void;
}) {
  const appearance = {
    end: { r: 11, fill: "#5cbdb3" },
    joint: { r: 8, fill: "#f0c14e" },
    plate: { r: 14, fill: "#b5a9ef" },
    censor: { r: 8, fill: "#e07a9a" },
  }[variant];
  return (
    <circle
      cx={point.x}
      cy={point.y}
      r={appearance.r}
      fill={appearance.fill}
      stroke="#383053"
      strokeWidth={3}
      role="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const next = eventToCharacter(event);
        if (next) onDrag(next, true);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const next = eventToCharacter(event);
        if (next) onDrag(next, false);
      }}
    >
      <title>{label}</title>
    </circle>
  );
}

function eventToCharacter(event: { currentTarget: SVGElement; clientX: number; clientY: number }): Vec2 | null {
  const svg = event.currentTarget.ownerSVGElement;
  if (!svg) return null;
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

function DirectionPad({
  direction,
  onDirection,
}: {
  direction: Vec2 | null;
  onDirection: (direction: Vec2 | null) => void;
}) {
  function update(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    if (Math.hypot(x, y) < 0.16) onDirection(null);
    else onDirection({ x, y });
  }

  const knob = direction ? clampKnob(direction) : null;

  return (
    <div
      className="pad"
      role="slider"
      aria-label="Hand direction"
      aria-valuetext={direction ? `${direction.x.toFixed(2)}, ${direction.y.toFixed(2)}` : "cleared"}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        update(event);
      }}
    >
      <span className="pad-axis" />
      {knob ? (
        <span className="pad-knob" style={{ left: `${knob.left}%`, top: `${knob.top}%` }} />
      ) : (
        <span className="pad-knob pad-knob-rest" />
      )}
    </div>
  );
}

function clampKnob(direction: Vec2): { left: number; top: number } {
  const x = Math.max(-1, Math.min(1, direction.x));
  const y = Math.max(-1, Math.min(1, direction.y));
  return { left: 50 + x * 38, top: 50 + y * 38 };
}
