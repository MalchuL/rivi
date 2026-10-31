# rivi

Code-driven SVG character. `Character` is the interface. Each character is its own class. `Rivi` is the first one.

Shared animation code (`AnimationState`, `Emotion`, and the pose blend) does not know about a specific character. Add another character by subclassing those types, implementing `Character`, and drawing a view for its frame.

## Coordinate space

One character space, **y-down**, origin at the body center. The same numbers are used for IK targets, `setHandDirection`, the SVG `viewBox` (`RIVI_VIEWBOX`: `-210 -240 450 490`), and pointer mapping.

- `+x` is screen right, which is the character's **left** side (`"left"`).
- `+y` is down.
- `"right"` is the character's right hand, on the screen-left side.

## Usage

```tsx
import { Rivi, RiviView } from "rivi";

const rivi = new Rivi();

rivi.setState("wave");
rivi.setEmotion("happy");
rivi.say("Hi, I'm Rivi");
rivi.setHandDirection("left", { x: 0.2, y: -1 });
rivi.setHandTarget("right", { x: -40, y: 30 });

// RiviView calls tick() and renders getFrame() as SVG.
<RiviView character={rivi} />;

// Without the view, drive it yourself:
rivi.tick(1 / 60);
const frame = rivi.getFrame();
```

`setState` and `setEmotion` may go from any clip to any other. The pose eases over the destination blend duration (normally 0.35s for states and 0.25s for emotions; Happy and Surprised enter faster). Body performances restart on entry so preparation precedes the action; outgoing clips continue on their own clocks during blends. Emotions use the shared clock. State and emotion remain independent: pair `setState("happy")` with `setEmotion("happy")` for the full celebration. The demo pairs them when selecting a motion and allows changing the emotion afterward.

Motion implementation and source references are in [`docs/motion-design.md`](../../docs/motion-design.md).

Each arm and each leg is one curve through a chain of at least six joints. `setHandTarget` / `setFootTarget` aim that chain. Pass `null` to ease the curve back to the animated pose. `setHandDirection` aims from the shoulder along a direction at a comfortable reach; an explicit hand target wins for that hand.

`say(null)` or a blank string clears speech. The teal bubble grows to fit the text and shrinks when speech is cleared. While speech is set, a viseme plays on the mouth in every body state.
