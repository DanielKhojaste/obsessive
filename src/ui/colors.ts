import { hex } from "../color.ts";
import type { App } from "../index.ts";
import { SET, type ResolvedColor } from "../config.ts";
import { colorOf, empty, setOf, unchanged } from "../state.ts";
import { copyButton, h, iconButton } from "./dom.ts";

/** A color picker with a field for the hex code beside it. The picker of the browser also takes a color from the screen */
export function colorField(label: string, pick: (color: string) => void) {
  const wheel = h("input", { type: "color", "aria-label": `${label}, color picker`, oninput: () => pick(wheel.value) });
  const text = h("input", {
    type: "text",
    class: "hex",
    spellcheck: false,
    "aria-label": `${label}, hex code`,
    oninput: () => {
      const color = hex(text.value);
      text.classList.toggle("wrong", !color && text.value.replace("#", "").length >= 6);
      if (color) pick(color);
    },
    onfocus: () => text.select(),
    onchange: () => show(wheel.value),
  });
  const show = (color: string, typed = false) => {
    wheel.value = color;
    if (!typed) text.value = color;
    text.classList.remove("wrong");
  };
  return {
    inputs: [wheel, text],
    /** leaves the field alone while its text already means this color */
    show: (color: string) => show(color, hex(text.value) === color),
    text,
  };
}

/** Colors: the ready-made sets, and under them every color on its own */
export function colorControls(app: App) {
  const { config } = app;
  const set = (colors: Record<string, string | undefined>) => app.change({ colors });

  // a set takes the place of every color that was changed itself
  const own = Object.fromEntries(config.colors.map((c) => [c.key, undefined]));
  const sets = config.sets.map((s, i) => ({
    value: s.value,
    button: h(
      "button",
      { type: "button", class: "set", onclick: () => set({ ...own, [SET]: i ? s.value : undefined }) },
      h("span", {}, ...Object.values(s.colors).map((color) => h("i", { style: `background:${color}` }))),
      h("b", {}, s.label),
      h("small", {}, s.note ?? (i ? "" : "As designed")),
    ),
  }));
  const slots = config.colors.filter((c) => !c.hidden).map((slot) => colorSlot(app, slot, (color) => set({ [slot.key]: color })));
  return [
    ...(sets.length
      ? [
          {
            element: h("div", { class: "sets" }, ...sets.map((s) => s.button)),
            sync: () => sets.forEach((s) => (s.button.ariaPressed = String(s.value === setOf(config, app.state())))),
          },
        ]
      : []),
    ...slots,
  ];
}

function colorSlot(app: App, slot: ResolvedColor, set: (color?: string) => void) {
  const { config } = app;
  const now = () => colorOf(config, app.state(), slot.key);
  const reset = iconButton("reset", `${slot.label}, back to the design`, () => set(undefined));
  const copy = copyButton(now, now, { title: "Copy" });

  const swatch = (color: string, onclick?: () => void) => h("button", { type: "button", class: "swatch", style: `background:${color}`, title: color, "aria-label": color, onclick });
  // the first one is the design's own color, or the one that follows another color
  const first = swatch("", () => set(undefined));
  const swatches = slot.swatches.map((color) => ({ color, button: swatch(color, () => set(color)) }));
  // the color in use, when it's none of these
  const other = swatch("");
  const field = colorField(slot.label, set);
  const more = h("div", { class: "more", hidden: true }, ...field.inputs);
  const plus = iconButton("plus", "Another color", () => {
    more.hidden = !more.hidden;
    plus.ariaExpanded = String(!more.hidden);
    if (!more.hidden) field.text.focus();
  });

  return {
    element: h("div", { class: "color" }, h("div", { class: "heading" }, h("h3", {}, slot.label), reset, copy.button), h("div", { class: "swatches" }, first, ...swatches.map((s) => s.button), other, plus), more),
    sync() {
      const color = now();
      const designed = unchanged(config, app.state(), slot);
      Object.assign(first, { title: designed, ariaLabel: designed }).style.background = designed;
      const at = color === designed ? first : swatches.find((s) => s.color === color)?.button;
      for (const button of [first, ...swatches.map((s) => s.button)]) button.ariaPressed = String(button === at);
      other.hidden = !!at;
      other.ariaPressed = String(!at);
      Object.assign(other, { title: color, ariaLabel: color }).style.background = color;
      reset.hidden = !(slot.key in app.state().colors) || colorOf(config, empty(), slot.key) === color;
      field.show(color);
      copy.sync();
    },
  };
}
