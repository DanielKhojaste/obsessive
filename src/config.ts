import { hex } from "./color.ts";

/*
 * What can change on a page. People write a Config, short where they like. Everything else works with a Resolved, where every
 * label and default is filled in and every mistake has been found.
 */

export interface Choice {
  label?: string;
  note?: string;
  /** address of a picture of it, for Images */
  image?: string;
}

/** Versions of one part of a page. The one that is chosen is on <html> as data-KEY="value" */
export interface Group {
  label?: string;
  /** the design's own: the first choice when it isn't given. For an order: the choices with spaces between them */
  value?: string;
  /** "value: label", or "value: { label, note }" */
  choices: Record<string, string | Choice>;
  /** a list to put in order. With a selector, the elements in it that have the values as their id are moved too */
  order?: boolean | string;
  /** only in the panel while these other choices are made: { hero: "photo" } */
  when?: Record<string, string>;
  /** a short group: one line, under a heading that it shares with the others that have the same one */
  under?: string;
  /** load the page again after a change, for scripts that only read the choice once */
  reload?: boolean;
  /** leave it out of the panel */
  hidden?: boolean;
}

/** Which picture goes where. Every place takes one of the same pictures, by its number */
export interface Images {
  choices: Record<string, string | Choice>;
  /** "key: the picture it starts with", or more. The key is the same as the one of a group: data-KEY */
  places: Record<string, string | Pick<Group, "label" | "value" | "reload" | "hidden">>;
}

export interface Color {
  label?: string;
  /** the design's own color. The first of the color sets has it when it isn't given */
  value?: string;
  /** instead of a value: a light tint of this other color, until this one is changed itself */
  tintOf?: string;
  /** instead of a value: white, or dark when this other color is light, until this one is changed itself */
  textOn?: string;
  swatches?: string[];
  /** the custom property it sets, "--c-KEY" when it isn't given */
  property?: string;
  hidden?: boolean;
}

export interface ColorSet {
  label?: string;
  note?: string;
  /** "color: value", for as many of the colors as it changes */
  colors: Record<string, string>;
}

export interface Tweak {
  /** a selector. Every match gets the value. ":root" when it isn't given */
  target?: string;
  /** a custom property, any CSS property, "x" or "y" (both are "translate"), or "class:NAME" for a checkbox */
  property: string;
  label?: string;
  group?: string;
  /** what it is follows from the rest, so this is only for the cases where that is wrong */
  type?: "range" | "number" | "color" | "toggle" | "select" | "text";
  /** the design's own value. A color can go without one: then it is what the page has */
  value?: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** for a select: "value: label", or only the values */
  choices?: Record<string, string> | string[];
  hidden?: boolean;
}

export interface Config {
  /** the name it is all kept under. The path of the page when it isn't given. Pages with the same one share everything */
  page?: string;
  /** versions of parts of the page (Design) */
  options?: Record<string, Group>;
  /** versions of the words, and the order of the sections (Content) */
  content?: Record<string, Group>;
  images?: Images;
  colors?: Record<string, string | Color>;
  /** ready-made sets of these colors. The first one is the design as it is */
  colorSets?: Record<string, ColorSet>;
  tweaks?: (Tweak | Tweak[])[];
  /** where the saved styles of the project are, for a site that isn't at the root of its domain. "/__obsessive/" otherwise */
  saved?: string;
}

export type PanelName = "design" | "content" | "images";

export interface ResolvedChoice extends Choice {
  value: string;
  label: string;
}
export interface ResolvedGroup {
  panel: PanelName;
  key: string;
  label: string;
  value: string;
  choices: ResolvedChoice[];
  order: boolean | string;
  when: Record<string, string>;
  under?: string;
  reload: boolean;
  hidden: boolean;
}
export interface ResolvedColor {
  key: string;
  label: string;
  value?: string;
  tintOf?: string;
  textOn?: string;
  swatches: string[];
  property: string;
  hidden: boolean;
}
export interface ResolvedSet {
  value: string;
  label: string;
  note?: string;
  colors: Record<string, string>;
}
export interface ResolvedTweak {
  /** "target|property": what a saved style knows it by */
  id: string;
  target: string;
  property: string;
  label: string;
  group?: string;
  type: NonNullable<Tweak["type"]>;
  /** a toggle is 1 or 0, a color without one is "" */
  value: number | string;
  min: number;
  max: number;
  step: number;
  unit: string;
  choices: { value: string; label: string }[];
  hidden: boolean;
}
export interface Resolved {
  groups: ResolvedGroup[];
  colors: ResolvedColor[];
  sets: ResolvedSet[];
  tweaks: ResolvedTweak[];
}

/** What the chosen color set is kept under, beside the colors that were changed one by one. So no color can have this name */
export const SET = "theme";

const fail = (message: string): never => {
  throw new Error(`Obsessive: ${message}`);
};
/** "photo-left" is "Photo left" */
const words = (key: string) => {
  const text = key.replace(/^--/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim().toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const known = (values: string[]) => values.map((v) => `"${v}"`).join(", ");
export const sorted = (value: string) => value.split(" ").sort().join(" ");

export function resolve(config: Config): Resolved {
  const groups = resolveGroups(config);
  const { colors, sets } = resolveColors(config);
  return { groups, colors, sets, tweaks: resolveTweaks(config) };
}

function resolveGroups({ options = {}, content = {}, images }: Config): ResolvedGroup[] {
  const groups: ResolvedGroup[] = [];
  const add = (panel: PanelName, key: string, group: Group) => {
    if (!/^[a-z][a-z0-9-]*$/.test(key)) fail(`"${key}" can't be a key. It becomes data-${key}, so use small letters, digits and "-".`);
    if (key === "colors") fail(`"colors" can't be a key, data-colors has the set of colors.`);
    if (groups.some((g) => g.key === key)) fail(`there are two groups with the key "${key}".`);
    const choices = Object.entries(group.choices).map(([value, c]) => {
      const choice = typeof c === "string" ? { label: c } : c;
      return { ...choice, value, label: choice.label ?? words(value) };
    });
    const values = choices.map((c) => c.value);
    if (!values.length) fail(`"${key}" has no choices.`);
    if (group.order && values.some((v) => /\s/.test(v))) fail(`the values of "${key}" are put in a row, so they can't have spaces in them.`);
    const value = group.value ?? (group.order ? values.join(" ") : values[0]);
    if (group.order ? sorted(value) !== sorted(values.join(" ")) : !values.includes(value)) fail(`"${key}" can't start with "${value}". It has ${known(values)}.`);
    groups.push({
      panel,
      key,
      label: group.label ?? words(key),
      value,
      choices,
      order: group.order ?? false,
      when: group.when ?? {},
      under: group.under,
      reload: group.reload ?? false,
      hidden: group.hidden ?? false,
    });
  };
  for (const [key, group] of Object.entries(options)) add("design", key, group);
  for (const [key, group] of Object.entries(content)) add("content", key, group);
  for (const [key, place] of Object.entries(images?.places ?? {})) {
    add("images", key, { ...(typeof place === "string" ? { value: place } : place), choices: images!.choices });
  }
  for (const group of groups) {
    for (const other of Object.keys(group.when)) if (!groups.some((g) => g.key === other)) fail(`"${group.key}" waits for "${other}", which isn't there.`);
  }
  return groups;
}

function resolveColors({ colors = {}, colorSets = {} }: Config) {
  const color = (where: string, value: string) => hex(value) ?? fail(`${where} is "${value}". Colors are hex codes, like "#3891f2".`);
  const sets = Object.entries(colorSets).map(([value, set]) => ({
    value,
    label: set.label ?? words(value),
    note: set.note,
    colors: Object.fromEntries(Object.entries(set.colors).map(([key, c]) => [key, color(`"${key}" of the set "${value}"`, c)])),
  }));
  if (sets.some((s) => s.value === "own")) fail(`a set can't be called "own", that is what data-colors says when a color was changed.`);
  const slots = Object.entries(colors).map(([key, c]): ResolvedColor => {
    const slot = typeof c === "string" ? { value: c } : c;
    if (key === SET) fail(`a color can't be called "${SET}".`);
    const other = slot.tintOf ?? slot.textOn;
    const value = slot.value ?? sets[0]?.colors[key];
    if (other !== undefined) {
      const followed = colors[other];
      if (!followed) fail(`the color "${key}" follows "${other}", which isn't there.`);
      if (typeof followed === "object" && (followed.tintOf ?? followed.textOn)) fail(`the color "${key}" follows "${other}", which follows another one itself.`);
    } else if (!value) fail(`the color "${key}" has no value.`);
    return {
      key,
      label: slot.label ?? words(key),
      value: value && color(`"${key}"`, value),
      tintOf: slot.tintOf,
      textOn: slot.textOn,
      swatches: (slot.swatches ?? []).map((s) => color(`a swatch of "${key}"`, s)),
      property: slot.property ?? `--c-${key}`,
      hidden: slot.hidden ?? false,
    };
  });
  return { colors: slots, sets };
}

function resolveTweaks({ tweaks = [] }: Config): ResolvedTweak[] {
  const ids = new Set<string>();
  return tweaks.flat().map((t) => {
    const target = t.target ?? ":root";
    const id = `${target}|${t.property}`;
    if (ids.has(id)) fail(`there are two tweaks for "${t.property}" on "${target}".`);
    ids.add(id);
    const type = t.type ?? typeOf(t);
    const { min = -Infinity, max = Infinity } = t;
    if (type === "range" && !(Number.isFinite(min) && Number.isFinite(max))) fail(`the slider "${id}" needs a min and a max.`);
    if ((type === "range" || type === "number") && typeof t.value !== "number") fail(`"${id}" needs a number as its value.`);
    if (type === "toggle" && !t.property.startsWith("class:")) fail(`"${id}" is a checkbox, so its property has to be "class:NAME".`);
    const choices = Array.isArray(t.choices) ? t.choices.map((v) => ({ value: v, label: v })) : Object.entries(t.choices ?? {}).map(([value, label]) => ({ value, label }));
    const value = type === "toggle" ? Number(t.value ?? 0) : type === "select" ? String(t.value ?? choices[0]?.value) : ((t.value as number | string | undefined) ?? "");
    if (type === "select" && !choices.some((c) => c.value === value)) fail(`"${id}" can't start with "${value}". It has ${known(choices.map((c) => c.value))}.`);
    const size = max - min;
    return {
      id,
      target,
      property: t.property,
      label: t.label ?? words(t.property.replace(/^class:/, "")),
      group: t.group,
      type,
      value: type === "color" ? (hex(value) ?? value) : value,
      min,
      max,
      step: t.step ?? (size <= 5 ? 0.01 : size <= 20 ? 0.1 : 1),
      unit: t.unit ?? (t.property === "x" || t.property === "y" ? "px" : ""),
      choices,
      hidden: t.hidden ?? false,
    };
  });
}

function typeOf({ property, choices, value, min, max }: Tweak): ResolvedTweak["type"] {
  if (property.startsWith("class:")) return "toggle";
  if (choices) return "select";
  if (typeof value === "number") return min !== undefined && max !== undefined ? "range" : "number";
  return hex(value) || (value === undefined && /color|fill|stroke/.test(property)) ? "color" : "text";
}

/** The design's own choices as attributes, to put on <html> yourself, so they are there without any JavaScript */
export function attributes(config: Config): Record<string, string> {
  const { groups, sets } = resolve(config);
  return {
    ...Object.fromEntries(groups.map((g) => [`data-${g.key}`, g.value])),
    ...(sets.length ? { "data-colors": sets[0].value } : {}),
  };
}

/** Four tweaks for one element: where it is, its size and its opacity */
export function move(target: string, { group, range = 400 }: { group?: string; range?: number } = {}): Tweak[] {
  return [
    { target, group, property: "x", label: "Left / right", min: -range, max: range, value: 0 },
    { target, group, property: "y", label: "Up / down", min: -range, max: range, value: 0 },
    { target, group, property: "scale", label: "Size", min: 0.4, max: 1.8, value: 1 },
    { target, group, property: "opacity", label: "Opacity", min: 0, max: 1, value: 1 },
  ];
}
