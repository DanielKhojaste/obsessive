import type { Resolved } from "./config.ts";
import { paintKey, pathOf, STYLE_ID, type Paint } from "./early.ts";
import { optionOf, rules, same, empty, setOf, tweakOf, type State } from "./state.ts";
import { write } from "./storage.ts";

/* Puts a state on the page: attributes on <html>, one stylesheet, classes for the checkboxes, and the order of the sections. */

export function paint(config: Resolved, state: State) {
  const root = document.documentElement;
  const attributes: Paint["attributes"] = {};
  for (const { key } of config.groups) {
    const value = optionOf(config, state, key);
    if (root.getAttribute(`data-${key}`) !== value) root.setAttribute(`data-${key}`, value);
    if (key in state.options) attributes[`data-${key}`] = value;
  }
  const set = setOf(config, state);
  if (set) root.dataset.colors = set;
  else delete root.dataset.colors;
  if (set && set !== config.sets[0]?.value) attributes["data-colors"] = set;

  const css = fill(rules(config, state));
  for (const t of config.tweaks) {
    if (t.type === "toggle") each(t.target, (el) => el.classList.toggle(t.property.slice(6), !!tweakOf(config, state, t.id)));
  }
  for (const g of config.groups) if (typeof g.order === "string") arrange(g.order, optionOf(config, state, g.key).split(" "));

  const changed = !same(state, empty());
  write(paintKey(pathOf(location.pathname)), changed ? ({ attributes, css } satisfies Paint) : undefined);
}

/** Writes the rules one by one, so a wrong selector or value is only left out itself. Gives back what is in the stylesheet now */
function fill(list: ReturnType<typeof rules>): string {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!list.length) {
    style?.remove();
    return "";
  }
  style ??= Object.assign(document.createElement("style"), { id: STYLE_ID });
  // the last one in the head. Moving it reads its text again, so only when it isn't there yet
  if (!style.isConnected) document.head.append(style);
  const sheet = style.sheet!;
  while (sheet.cssRules.length) sheet.deleteRule(0);
  for (const { selector, values } of list) {
    try {
      const rule = sheet.cssRules[sheet.insertRule(`${selector} {}`, sheet.cssRules.length)] as CSSStyleRule;
      for (const [property, value] of values) rule.style.setProperty(property, value, "important");
    } catch {
      console.warn(`Obsessive: "${selector}" isn't a selector.`);
    }
  }
  return [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
}

function each(selector: string, then: (el: Element) => void) {
  try {
    document.querySelectorAll(selector).forEach(then);
  } catch {
    console.warn(`Obsessive: "${selector}" isn't a selector.`);
  }
}

/** Puts the children with these ids in this order. Anything between them stays where it is */
function arrange(selector: string, ids: string[]) {
  const parent = document.querySelector(selector);
  const wanted = ids.map((id) => parent?.querySelector(`:scope > #${CSS.escape(id)}`)).filter((el) => !!el);
  const now = [...(parent?.children ?? [])].filter((el) => wanted.includes(el));
  if (now.every((el, i) => el === wanted[i])) return;
  const places = now.map((el) => {
    const place = document.createComment("");
    el.replaceWith(place);
    return place;
  });
  places.forEach((place, i) => place.replaceWith(wanted[i]));
}
