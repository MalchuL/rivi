import { useEffect, useState, type PointerEvent } from "react";
import {
  RIVI_EMOTIONS,
  RIVI_STATES,
  RIVI_VIEWBOX,
  Rivi,
  RiviView,
  type RiviEmotionId,
  type RiviStateId,
  type Side,
  type Vec2,
} from "rivi";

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

export function App() {
  const [rivi] = useState(() => new Rivi());
  const [frame, setFrame] = useState(() => rivi.getFrame());
  const [stateId, setStateId] = useState<RiviStateId>("shy");
  const [emotionId, setEmotionId] = useState<RiviEmotionId>("shy");
  const [speech, setSpeech] = useState("");
  const [hand, setHand] = useState<Side>("right");
  const [directions, setDirections] = useState<Record<Side, Vec2 | null>>({ left: null, right: null });
  const [targets, setTargets] = useState<Targets>(EMPTY_TARGETS);
  const [ik, setIk] = useState(true);

  useEffect(() => rivi.subscribe(() => setFrame(rivi.getFrame())), [rivi]);

  function chooseState(id: RiviStateId) {
    setStateId(id);
    rivi.setState(id);
  }

  function chooseEmotion(id: RiviEmotionId) {
    setEmotionId(id);
    rivi.setEmotion(id);
  }

  function updateSpeech(value: string) {
    setSpeech(value);
    rivi.say(value);
  }

  function aim(side: Side, direction: Vec2 | null) {
    setDirections((current) => ({ ...current, [side]: direction }));
    rivi.setHandDirection(side, direction);
  }

  function placeTarget(key: TargetKey, point: Vec2 | null) {
    setTargets((current) => ({ ...current, [key]: point }));
    if (key === "leftHand") rivi.setHandTarget("left", point);
    else if (key === "rightHand") rivi.setHandTarget("right", point);
    else if (key === "leftFoot") rivi.setFootTarget("left", point);
    else rivi.setFootTarget("right", point);
  }

  function placePole(key: PoleKey, point: Vec2 | null) {
    setTargets((current) => ({ ...current, [key]: point }));
    if (key === "leftElbow") rivi.setElbowTarget("left", point);
    else if (key === "rightElbow") rivi.setElbowTarget("right", point);
    else if (key === "leftKnee") rivi.setKneeTarget("left", point);
    else rivi.setKneeTarget("right", point);
  }

  function resetTargets() {
    setTargets(EMPTY_TARGETS);
    rivi.setHandTarget("left", null);
    rivi.setHandTarget("right", null);
    rivi.setElbowTarget("left", null);
    rivi.setElbowTarget("right", null);
    rivi.setFootTarget("left", null);
    rivi.setFootTarget("right", null);
    rivi.setKneeTarget("left", null);
    rivi.setKneeTarget("right", null);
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

  return (
    <main className="page">
      <section className="stage-wrap" aria-label="Character stage">
        <div className="stage">
          <RiviView character={rivi} className="character" />
          <svg className="overlay" viewBox={VIEW_BOX} aria-hidden={ik ? undefined : true}>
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
              </g>
            ) : null}
          </svg>
        </div>
      </section>
      <aside className="panel">
        <h1>Rivi</h1>
        <p className="hint">Character space is y-down. +x is screen right, the character&apos;s left.</p>

        <section>
          <h2>State</h2>
          <div className="choices">
            {RIVI_STATES.map((state) => (
              <button
                key={state.id}
                type="button"
                aria-pressed={stateId === state.id}
                onClick={() => chooseState(state.id)}
              >
                {state.label}
              </button>
            ))}
          </div>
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
          <p className="hint">Teal handles move a hand or foot. Gold handles aim the elbow or knee.</p>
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
          <h2>Calls</h2>
          <pre className="readout">{readout(stateId, emotionId, speech, directions, targets)}</pre>
        </section>
      </aside>
    </main>
  );
}

function readout(
  stateId: RiviStateId,
  emotionId: RiviEmotionId,
  speech: string,
  directions: Record<Side, Vec2 | null>,
  targets: Targets,
): string {
  const said = speech.trim().length > 0 ? speech : null;
  return [
    `rivi.setState(${JSON.stringify(stateId)})`,
    `rivi.setEmotion(${JSON.stringify(emotionId)})`,
    `rivi.say(${said === null ? "null" : JSON.stringify(said)})`,
    `rivi.setHandDirection("left", ${formatVec(directions.left)})`,
    `rivi.setHandDirection("right", ${formatVec(directions.right)})`,
    `rivi.setHandTarget("left", ${formatVec(targets.leftHand)})`,
    `rivi.setHandTarget("right", ${formatVec(targets.rightHand)})`,
    `rivi.setElbowTarget("left", ${formatVec(targets.leftElbow)})`,
    `rivi.setElbowTarget("right", ${formatVec(targets.rightElbow)})`,
    `rivi.setFootTarget("left", ${formatVec(targets.leftFoot)})`,
    `rivi.setFootTarget("right", ${formatVec(targets.rightFoot)})`,
    `rivi.setKneeTarget("left", ${formatVec(targets.leftKnee)})`,
    `rivi.setKneeTarget("right", ${formatVec(targets.rightKnee)})`,
  ].join("\n");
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
  variant: "end" | "joint";
  onDrag: (point: Vec2) => void;
}) {
  const joint = variant === "joint";
  return (
    <circle
      cx={point.x}
      cy={point.y}
      r={joint ? 8 : 11}
      fill={joint ? "#f0c14e" : "#5cbdb3"}
      stroke="#383053"
      strokeWidth={3}
      role="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const next = eventToCharacter(event);
        if (next) onDrag(next);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const next = eventToCharacter(event);
        if (next) onDrag(next);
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
