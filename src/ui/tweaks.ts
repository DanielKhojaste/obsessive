import { hex } from "../color.ts";
import type { App } from "../index.ts";
import type { ResolvedTweak } from "../config.ts";
import { tweakOf } from "../state.ts";
import { colorField } from "./colors.ts";
import { h, iconButton } from "./dom.ts";

type Value = number | string;
interface Field {
  /** beside the label */
  inputs: Node[];
  /** under it, in the full width */
  below?: Node;
  show(value: Value): void;
}

/** Tweaks: one row for every value, with a reset when it was changed */
export function tweakControls(app: App) {
  let group: string | undefined;
  return app.config.tweaks
    .filter((t) => !t.hidden)
    .map((t) => {
      const set = (value?: Value) => app.change({ tweaks: { [t.id]: value } });
      const id = `tweak-${app.config.tweaks.indexOf(t)}`;
      const field = fieldOf(t, id, set);
      const reset = iconButton("reset", `${t.label}, back to the design`, () => set(undefined));
      const title = t.group !== group && t.group && h("h3", {}, t.group);
      group = t.group;
      return {
        element: h("div", { class: "tweak" }, title, h("div", { class: "row" }, h("label", { htmlFor: id }, t.label, !!t.unit && h("small", {}, ` ${t.unit}`)), reset, ...field.inputs), field.below),
        sync() {
          reset.hidden = !(t.id in app.state().tweaks);
          field.show(tweakOf(app.config, app.state(), t.id));
        },
      };
    });
}

function fieldOf(t: ResolvedTweak, id: string, set: (value: Value) => void): Field {
  switch (t.type) {
    case "range":
    case "number": {
      const limits = Object.fromEntries(Object.entries({ min: t.min, max: t.max, step: t.step }).filter(([, n]) => Number.isFinite(n)));
      const typed = () => number.value !== "" && set(number.valueAsNumber);
      const number: HTMLInputElement = h("input", { type: "number", id, ...limits, onchange: () => typed() || show(Number(slider.value)) });
      const slider: HTMLInputElement = h("input", { type: "range", ...limits, "aria-label": t.label, oninput: () => set(slider.valueAsNumber) });
      const show = (value: Value) => (number.value = slider.value = String(value));
      return { inputs: [number], below: t.type === "range" ? slider : undefined, show };
    }
    case "toggle": {
      const box: HTMLInputElement = h("input", { type: "checkbox", id, onchange: () => set(Number(box.checked)) });
      return { inputs: [box], show: (value) => (box.checked = !!value) };
    }
    case "select": {
      const list: HTMLSelectElement = h("select", { id, onchange: () => set(list.value) }, ...t.choices.map((c) => h("option", { value: c.value }, c.label)));
      return { inputs: [list], show: (value) => (list.value = String(value)) };
    }
    case "text": {
      const text: HTMLInputElement = h("input", { type: "text", id, oninput: () => set(text.value) });
      return { inputs: [], below: text, show: (value) => text.value !== value && (text.value = String(value)) };
    }
    case "color": {
      const field = colorField(t.label, set);
      field.text.id = id;
      return { inputs: field.inputs, show: (value) => field.show(hex(value) ?? onPage(t)) };
    }
  }
}

/** The color that the page has where nothing was changed */
function onPage({ target, property }: ResolvedTweak): string {
  const el = document.querySelector(target);
  const value = el ? getComputedStyle(el).getPropertyValue(property).trim() : "";
  const [r, g, b] = value.match(/[\d.]+/g) ?? [];
  return hex(value) ?? (value.startsWith("rgb") ? `#${[r, g, b].map((c) => Math.round(Number(c)).toString(16).padStart(2, "0")).join("")}` : "#000000");
}
