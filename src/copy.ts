import type { Resolved } from "./config.ts";
import { colorOf, rules, setOf, type State } from "./state.ts";

/* What was changed, as text to paste somewhere else. */

export function toCSS(config: Resolved, state: State): string {
  const blocks = rules(config, state).map(({ selector, values }) => `${selector} {\n${values.map(([p, v]) => `  ${p}: ${v};\n`).join("")}}`);
  const notes = [
    ...Object.entries(state.options).map(([key, value]) => `data-${key}="${value}"`),
    ...(setOf(config, state) !== config.sets[0]?.value ? [`data-colors="${setOf(config, state)}"`] : []),
  ];
  const classes = config.tweaks.filter((t) => t.type === "toggle" && t.id in state.tweaks).map((t) => `${t.target}: ${state.tweaks[t.id] ? "with" : "without"} the class "${t.property.slice(6)}"`);
  if (notes.length) blocks.unshift(`/* <html ${notes.join(" ")}> */`);
  if (classes.length) blocks.push(`/* ${classes.join("\n   ")} */`);
  return blocks.join("\n\n") || "/* nothing changed */";
}

export const toJSON = (state: State) => JSON.stringify(state, null, 2);

/** The changed values where they are in the config, to make them the design's own */
export function toConfig(config: Resolved, state: State): string {
  const text = JSON.stringify;
  const name = (key: string) => (/^[a-z_$][\w$]*$/i.test(key) ? key : text(key));
  const block = (key: string, open: string, lines: string[], close: string) => (lines.length ? [`${key}: ${open}`, ...lines.map((l) => `  ${l}`), `${close},`] : []);
  const groups = (panel: string) =>
    config.groups.filter((g) => g.panel === panel && g.key in state.options).map((g) => `${name(g.key)}: { value: ${text(state.options[g.key])} },`);
  const images = block("places", "{", groups("images"), "}");
  const lines = [
    ...block("options", "{", groups("design"), "}"),
    ...block("content", "{", groups("content"), "}"),
    ...block("images", "{", images, "}"),
    // with the colors of the set that was chosen, because the design has the first set
    ...block("colors", "{", config.colors.filter((c) => colorOf(config, state, c.key) !== colorOf(config, { options: {}, colors: {}, tweaks: {} }, c.key)).map((c) => `${name(c.key)}: { value: ${text(colorOf(config, state, c.key))} },`), "}"),
    ...block(
      "tweaks",
      "[",
      config.tweaks.filter((t) => t.id in state.tweaks).map((t) => `{ target: ${text(t.target)}, property: ${text(t.property)}, value: ${t.type === "toggle" ? !!state.tweaks[t.id] : text(state.tweaks[t.id])} },`),
      "]",
    ),
  ];
  return lines.join("\n") || "// nothing changed";
}
