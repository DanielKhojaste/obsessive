import { hex, textOn, tintOf } from "./color.ts";
import { SET, sorted, type Resolved, type ResolvedColor, type ResolvedTweak } from "./config.ts";

/*
 * What is different from the design, and what that means for the page. Nothing in here touches the page, the browser or a file.
 */

/** Only what differs from the design is in it, so an untouched page has an empty one */
export interface State {
  options: Record<string, string>;
  /** the set that was chosen, under SET, and every color that was changed itself */
  colors: Record<string, string>;
  tweaks: Record<string, number | string>;
}
/** New values. Undefined goes back to the design's own */
export interface Change {
  options?: Record<string, string | undefined>;
  colors?: Record<string, string | undefined>;
  tweaks?: Record<string, number | string | undefined>;
}

export const empty = (): State => ({ options: {}, colors: {}, tweaks: {} });

/** Takes anything that was kept before and leaves out what the design has itself, or doesn't have any more */
export function fit(config: Resolved, kept: Partial<State> | null | undefined): State {
  const state = empty();
  for (const { key, value, order, choices } of config.groups) {
    const v = kept?.options?.[key];
    if (typeof v !== "string" || v === value) continue;
    if (order ? sorted(v) === sorted(value) : choices.some((c) => c.value === v)) state.options[key] = v;
  }
  const set = kept?.colors?.[SET];
  if (config.sets.slice(1).some((s) => s.value === set)) state.colors[SET] = set!;
  for (const { key } of config.colors) {
    const v = hex(kept?.colors?.[key]);
    if (v && v !== colorOf(config, state, key)) state.colors[key] = v;
  }
  for (const tweak of config.tweaks) {
    const v = fitTweak(tweak, kept?.tweaks?.[tweak.id]);
    if (v !== undefined && v !== tweak.value) state.tweaks[tweak.id] = v;
  }
  return state;
}

function fitTweak(t: ResolvedTweak, value: unknown): number | string | undefined {
  switch (t.type) {
    case "range":
    case "number":
      return typeof value === "number" && Number.isFinite(value) ? Math.min(t.max, Math.max(t.min, value)) : undefined;
    case "toggle":
      return value === 0 || value === 1 ? value : undefined;
    case "color":
      return hex(value);
    case "select":
      return t.choices.some((c) => c.value === value) ? (value as string) : undefined;
    case "text":
      return typeof value === "string" ? value : undefined;
  }
}

export function change(config: Resolved, state: State, next: Change): State {
  return fit(config, {
    options: { ...state.options, ...next.options } as State["options"],
    colors: { ...state.colors, ...next.colors } as State["colors"],
    tweaks: { ...state.tweaks, ...next.tweaks } as State["tweaks"],
  });
}

const sameValues = (a: Record<string, unknown>, b: Record<string, unknown>) => Object.keys({ ...a, ...b }).every((key) => a[key] === b[key]);
export const same = (a: State, b: State) => sameValues(a.options, b.options) && sameValues(a.colors, b.colors) && sameValues(a.tweaks, b.tweaks);

export const optionOf = (config: Resolved, state: State, key: string) => state.options[key] ?? config.groups.find((g) => g.key === key)!.value;
export const tweakOf = (config: Resolved, state: State, id: string) => state.tweaks[id] ?? config.tweaks.find((t) => t.id === id)!.value;

/** A color as it is now: changed itself, or from the set, or following another one, or the design's own */
export function colorOf(config: Resolved, state: State, key: string): string {
  const slot = config.colors.find((c) => c.key === key)!;
  return state.colors[key] ?? unchanged(config, state, slot);
}
/** The same without the change of the color itself: what a reset goes back to */
export function unchanged(config: Resolved, state: State, slot: ResolvedColor): string {
  const fromSet = config.sets.find((s) => s.value === state.colors[SET])?.colors[slot.key];
  if (fromSet) return fromSet;
  if (slot.tintOf) return tintOf(colorOf(config, state, slot.tintOf));
  if (slot.textOn) return textOn(colorOf(config, state, slot.textOn));
  return slot.value!;
}

/** The set on <html data-colors>, "own" when a color was changed itself. Undefined when there are no sets and nothing was changed */
export function setOf(config: Resolved, state: State): string | undefined {
  return config.colors.some((c) => state.colors[c.key]) ? "own" : (state.colors[SET] ?? config.sets[0]?.value);
}

export interface Rule {
  selector: string;
  values: [property: string, value: string][];
}
/** The CSS of a state. Checkboxes aren't in it, they are classes */
export function rules(config: Resolved, state: State): Rule[] {
  const found = new Map<string, Rule["values"]>();
  const add = (selector: string, property: string, value: string) => found.set(selector, [...(found.get(selector) ?? []), [property, value]]);

  const designed = empty();
  for (const slot of config.colors) {
    const color = colorOf(config, state, slot.key);
    if (color === colorOf(config, designed, slot.key)) continue;
    add(":root", slot.property, color);
    add(":root", `--on-${slot.key}`, textOn(color));
  }
  for (const t of config.tweaks) {
    const value = state.tweaks[t.id];
    if (value === undefined || t.type === "toggle" || t.property === "x" || t.property === "y") continue;
    add(t.target, t.property, `${value}${t.unit}`);
  }
  // left and right, and up and down, are one property
  for (const target of new Set(config.tweaks.map((t) => t.target))) {
    const [x, y] = ["x", "y"].map((p) => config.tweaks.find((t) => t.target === target && t.property === p));
    if (![x, y].some((t) => t && state.tweaks[t.id] !== undefined)) continue;
    add(target, "translate", [x, y].map((t) => (t ? `${tweakOf(config, state, t.id)}${t.unit}` : "0px")).join(" "));
  }
  return [...found].map(([selector, values]) => ({ selector, values }));
}
