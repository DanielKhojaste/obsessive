import assert from "node:assert/strict";
import { test } from "node:test";
import { attributes, resolve, type Config } from "../src/config.ts";

const wrong = (config: Config, message: RegExp) => assert.throws(() => resolve(config), message);

test("fills in what is left out", () => {
  const { groups, tweaks } = resolve({
    options: { "hero-photo": { choices: { left: "On the left", farRight: {} } } },
    tweaks: [{ property: "--gap", value: 80, min: 0, max: 200 }],
  });
  assert.equal(groups[0].label, "Hero photo");
  assert.equal(groups[0].value, "left");
  assert.equal(groups[0].choices[1].label, "Far right");
  assert.deepEqual([tweaks[0].id, tweaks[0].type, tweaks[0].step, tweaks[0].label], [":root|--gap", "range", 1, "Gap"]);
});

test("finds out what a tweak is", () => {
  const type = (tweak: object) => resolve({ tweaks: [{ property: "--x", ...tweak }] }).tweaks[0].type;
  assert.equal(type({ value: 1 }), "number");
  assert.equal(type({ value: "#fff" }), "color");
  assert.equal(type({ property: "background-color" }), "color");
  assert.equal(type({ value: "1fr 2fr" }), "text");
  assert.equal(type({ choices: ["a", "b"] }), "select");
  assert.equal(type({ property: "class:wide" }), "toggle");
});

test("says what is wrong with a config", () => {
  wrong({ options: { Hero: { choices: { a: "A" } } } }, /can't be a key/);
  wrong({ options: { hero: { choices: { a: "A" }, value: "b" } } }, /can't start with "b". It has "a"/);
  wrong({ options: { a: { choices: { x: "X" } } }, content: { a: { choices: { x: "X" } } } }, /two groups/);
  wrong({ content: { order: { order: true, value: "a", choices: { a: "A", b: "B" } } } }, /can't start with/);
  wrong({ options: { a: { when: { b: "x" }, choices: { x: "X" } } } }, /waits for "b"/);
  wrong({ colors: { page: "white" } }, /hex codes/);
  wrong({ colors: { page: {} } }, /has no value/);
  wrong({ colors: { text: { textOn: "page" } } }, /follows "page"/);
  wrong({ tweaks: [{ property: "--a", value: 1 }, [{ property: "--a", value: 2 }]] }, /two tweaks/);
});

test("the design's own choices as attributes", () => {
  assert.deepEqual(
    attributes({
      options: { hero: { value: "b", choices: { a: "A", b: "B" } } },
      content: { order: { order: true, choices: { one: "1", two: "2" } } },
      colors: { page: {} },
      colorSets: { day: { colors: { page: "#fff" } } },
    }),
    { "data-hero": "b", "data-order": "one two", "data-colors": "day" },
  );
});
