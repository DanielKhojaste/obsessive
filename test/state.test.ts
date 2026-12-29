import assert from "node:assert/strict";
import { test } from "node:test";
import { hex, textOn, tintOf } from "../src/color.ts";
import { move, resolve } from "../src/config.ts";
import { toConfig, toCSS } from "../src/copy.ts";
import { change, colorOf, empty, fit, rules, setOf } from "../src/state.ts";

const config = resolve({
  options: { hero: { choices: { left: "Left", right: "Right" } } },
  content: { order: { order: true, choices: { a: "A", b: "B", c: "C" } } },
  colors: { court: {}, page: "#ffffff", line: { tintOf: "court" }, name: { textOn: "court" } },
  colorSets: { hard: { colors: { court: "#3891f2" } }, grass: { colors: { court: "#4f9458" } } },
  tweaks: [{ target: ".a", property: "--gap", value: 10, min: 0, max: 20, unit: "vw" }, ...move(".b"), { target: ".b", property: "class:on" }],
});

test("colors", () => {
  assert.equal(hex(" ABC "), "#aabbcc");
  assert.equal(hex("#12345"), undefined);
  assert.equal(textOn("#ffffff"), "#15161c");
  assert.equal(textOn("#403d99"), "#ffffff");
  assert.equal(tintOf("#000000"), "#999999");
});

test("only keeps what differs from the design", () => {
  let state = change(config, empty(), { options: { hero: "right" }, tweaks: { ".a|--gap": 12 } });
  assert.deepEqual(state, { options: { hero: "right" }, colors: {}, tweaks: { ".a|--gap": 12 } });
  state = change(config, state, { options: { hero: "left" }, tweaks: { ".a|--gap": undefined } });
  assert.deepEqual(state, empty());
});

test("leaves out what isn't there any more", () => {
  const old = { options: { hero: "gone", gone: "x", order: "a b" }, colors: { theme: "gone", court: "red", gone: "#000000" }, tweaks: { ".a|--gap": 99, ".b|class:on": 7, gone: 1 } };
  assert.deepEqual(fit(config, old), { options: {}, colors: {}, tweaks: { ".a|--gap": 20 } });
  assert.deepEqual(fit(config, null), empty());
});

test("colors follow the set and each other", () => {
  let state = change(config, empty(), { colors: { theme: "grass" } });
  assert.equal(setOf(config, state), "grass");
  assert.equal(colorOf(config, state, "line"), tintOf("#4f9458"));
  state = change(config, state, { colors: { court: "#fafafa" } });
  assert.equal(setOf(config, state), "own");
  assert.equal(colorOf(config, state, "name"), "#15161c");
  // the same color as the set isn't a change
  assert.equal(setOf(config, change(config, state, { colors: { court: "#4F9458" } })), "grass");
});

test("the CSS of a state", () => {
  assert.deepEqual(rules(config, empty()), []);
  const state = change(config, empty(), { tweaks: { ".a|--gap": 12, ".b|y": -5, ".b|scale": 1.2, ".b|class:on": 1 }, colors: { page: "#000" } });
  assert.deepEqual(rules(config, state), [
    { selector: ":root", values: [["--c-page", "#000000"], ["--on-page", "#ffffff"]] },
    { selector: ".a", values: [["--gap", "12vw"]] },
    { selector: ".b", values: [["scale", "1.2"], ["translate", "0px -5px"]] },
  ]);
  assert.match(toCSS(config, state), /\.b: with the class "on"/);
  assert.equal(toCSS(config, empty()), "/* nothing changed */");
});

test("the changes as they are written in a config", () => {
  const state = change(config, empty(), { options: { order: "c b a" }, colors: { theme: "grass" } });
  const text = toConfig(config, state);
  assert.match(text, /content: \{\n {2}order: \{ value: "c b a" \},\n\}/);
  assert.match(text, /court: \{ value: "#4f9458" \}/);
});
