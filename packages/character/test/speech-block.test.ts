import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Rivi, RiviView } from "../src/index";

describe("Rivi speech block", () => {
  it("provides the full speech outside the SVG and preserves it in the frame", () => {
    const rivi = new Rivi();
    const speech = "A long guide message ".repeat(12);
    rivi.say(speech);
    const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
    expect(html).toContain(speech);
    expect(html.indexOf('data-part="speech-block"')).toBeLessThan(html.indexOf("<svg"));
    expect(html).not.toContain('data-part="speech"');
    expect(rivi.getFrame().speech).toBe(speech);
  });

  it("renders custom content without speech with the requested placement", () => {
    const rivi = new Rivi();
    const html = renderToStaticMarkup(createElement(RiviView, {
      character: rivi,
      speechBlock: { placement: "below", className: "guide", content: createElement("button", null, "Next") },
    }));
    expect(html).toContain("order:2");
    expect(html).toContain('class="guide"');
    expect(html).toContain("<button>Next</button>");
  });
});

describe("speech timing", () => {
  it("reveals text and stops the speech mouth together while retaining the message", () => {
    const rivi = new Rivi();
    const quiet = new Rivi();
    rivi.say("Hello!");
    expect(rivi.getSpeechDuration()).toBeCloseTo(0.21);
    rivi.tick(0.07);
    quiet.tick(0.07);
    expect(renderToStaticMarkup(createElement(RiviView, { character: rivi }))).toContain('aria-hidden="true">He</span>');
    expect(rivi.getFrame().face.mouthOpen).not.toBe(quiet.getFrame().face.mouthOpen);
    rivi.tick(0.14);
    quiet.tick(0.14);
    expect(rivi.getSpeechElapsed()).toBeCloseTo(rivi.getSpeechDuration());
    expect(rivi.getFrame().face.mouthOpen).toBeCloseTo(quiet.getFrame().face.mouthOpen);
    expect(rivi.getFrame().speech).toBe("Hello!");
    expect(renderToStaticMarkup(createElement(RiviView, { character: rivi }))).toContain('aria-hidden="true">Hello!</span>');
  });

  it("restarts for new speech, preserves progress for the same text, and clears", () => {
    const rivi = new Rivi();
    rivi.say("first message");
    rivi.tick(0.1);
    rivi.say("first message");
    expect(rivi.getSpeechElapsed()).toBeCloseTo(0.1);
    rivi.say("🙂!");
    expect(rivi.getSpeechElapsed()).toBe(0);
    expect(rivi.getSpeechDuration()).toBeCloseTo(0.07);
    rivi.tick(1);
    expect(rivi.getSpeechElapsed()).toBeCloseTo(0.07);
    rivi.say(null);
    expect(rivi.getSpeechDuration()).toBe(0);
    expect(rivi.getSpeechElapsed()).toBe(0);
  });
});
