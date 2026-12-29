import type { App } from "../index.ts";
import type { PanelName, ResolvedGroup } from "../config.ts";
import { optionOf } from "../state.ts";
import { h, icon, iconButton } from "./dom.ts";

/* Design, Content and Images: the choices. Every control has a sync, which shows what the page has now. */

interface Control {
  element: HTMLElement;
  sync(): void;
}

export function groupControls(app: App, panel: PanelName): Control[] {
  const groups = app.config.groups.filter((g) => g.panel === panel && !g.hidden);
  if (panel === "images") return groups.length ? [pictures(app, groups)] : [];
  const headings = new Set<string>();
  return groups.flatMap((g) => {
    if (!g.under) return [g.order ? orderList(app, g) : versions(app, g)];
    if (headings.has(g.under)) return [];
    headings.add(g.under);
    return [lines(app, g.under, groups.filter((x) => x.under === g.under))];
  });
}

const valueOf = (app: App, g: ResolvedGroup) => optionOf(app.config, app.state(), g.key);
const choose = (app: App, g: ResolvedGroup, value?: string) => app.change({ options: { [g.key]: value } });
const isShown = (app: App, g: ResolvedGroup) => Object.entries(g.when).every(([key, value]) => optionOf(app.config, app.state(), key) === value);

/** A heading with the reset and the lock of one or more groups */
function heading(app: App, title: string, groups: ResolvedGroup[], element: HTMLElement): Control {
  const keys = groups.map((g) => g.key);
  const reset = iconButton("reset", "Back to the design", () => app.change({ options: Object.fromEntries(keys.map((k) => [k, undefined])) }));
  const lock = iconButton("open", `Lock ${title}`, () => app.styles.lock(keys, lock.ariaPressed !== "true"), { class: "icon lock" });
  return {
    element: h("div", { class: "heading" }, h("h3", {}, title), reset, lock),
    sync() {
      const on = keys.every((k) => app.styles.locked().includes(k));
      reset.hidden = on || !keys.some((k) => k in app.state().options);
      lock.ariaPressed = String(on);
      lock.title = on ? "Locked. Click to unlock" : "Lock";
      lock.replaceChildren(icon(on ? "closed" : "open"));
      element.classList.toggle("locked", on);
      for (const field of element.querySelectorAll<HTMLInputElement>("input")) field.disabled = on;
    },
  };
}

/** Versions under each other, with a note where the label isn't enough */
function versions(app: App, g: ResolvedGroup): Control {
  const element = h("fieldset");
  const head = heading(app, g.label, [g], element);
  const inputs = g.choices.map((c) => h("input", { type: "radio", name: g.key, value: c.value, onchange: () => choose(app, g, c.value) }));
  element.append(
    head.element,
    ...g.choices.map((c, i) => h("label", { class: "version" }, inputs[i], h("b", {}, c.label), c.value === g.value && h("i", {}, "as designed"), !!c.note && h("small", {}, c.note))),
  );
  return {
    element,
    sync() {
      element.hidden = !isShown(app, g);
      for (const i of inputs) i.checked = i.value === valueOf(app, g);
      head.sync();
    },
  };
}

/** Short groups: one line each, with the choices beside each other. With two choices each, one button switches all of them */
function lines(app: App, title: string, groups: ResolvedGroup[]): Control {
  const element = h("fieldset");
  const head = heading(app, title, groups, element);
  const rows = groups.map((g) => {
    const inputs = g.choices.map((c) => h("input", { type: "radio", name: g.key, value: c.value, onchange: () => choose(app, g, c.value) }));
    const row = h("div", { class: "line", role: "radiogroup", "aria-label": g.label }, h("b", {}, g.label), h("div", {}, ...g.choices.map((c, i) => h("label", {}, inputs[i], c.label))));
    return { g, row, inputs };
  });
  const other = (g: ResolvedGroup) => g.choices.find((c) => c.value !== valueOf(app, g))!.value;
  const all = h("button", { type: "button", class: "wide", onclick: () => app.change({ options: Object.fromEntries(groups.map((g) => [g.key, other(g)])) }) }, "Switch all");
  element.append(head.element, ...rows.map((r) => r.row), ...(groups.length > 1 && groups.every((g) => g.choices.length === 2) ? [all] : []));
  return {
    element,
    sync() {
      for (const { g, row, inputs } of rows) {
        row.hidden = !isShown(app, g);
        for (const i of inputs) i.checked = i.value === valueOf(app, g);
      }
      element.hidden = rows.every((r) => r.row.hidden);
      head.sync();
    },
  };
}

/** A list to put in order, by dragging or with the arrows */
function orderList(app: App, g: ResolvedGroup): Control {
  const element = h("fieldset");
  const head = heading(app, g.label, [g], element);
  const list = h("ol");
  const items = g.choices.map((c) => {
    const up = iconButton("up", `${c.label} up`, () => step(-1, up, down));
    const down = iconButton("down", `${c.label} down`, () => step(1, down, up));
    const li = h("li", { "data-value": c.value }, icon("grip") as SVGElement, h("span", {}, c.label), up, down);
    const step = (by: 1 | -1, pressed: HTMLButtonElement, instead: HTMLButtonElement) => {
      if (by < 0) li.previousElementSibling?.before(li);
      else li.nextElementSibling?.after(li);
      save();
      // at the end of the list the arrow that was pressed is off
      (pressed.disabled ? instead : pressed).focus();
    };
    return { value: c.value, li, up, down };
  });
  const save = () => choose(app, g, [...list.children].map((li) => (li as HTMLElement).dataset.value).join(" "));

  let held: Element | null = null;
  list.addEventListener("pointerdown", (e) => {
    const on = e.target as Element;
    if (e.button || on.closest("button") || element.classList.contains("locked")) return;
    held = on.closest("li");
    held?.classList.add("held");
    if (held) list.setPointerCapture(e.pointerId);
  });
  // the row changes places with the one that the pointer is over
  list.addEventListener("pointermove", (e) => {
    if (!held) return;
    const over = [...list.children].find((li) => {
      const box = li.getBoundingClientRect();
      return li !== held && e.clientY > box.top && e.clientY < box.bottom;
    });
    if (over) over[held.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING ? "after" : "before"](held);
  });
  const drop = () => {
    if (!held) return;
    held.classList.remove("held");
    held = null;
    save();
  };
  list.addEventListener("pointerup", drop);
  list.addEventListener("pointercancel", drop);

  element.append(head.element, list);
  return {
    element,
    sync() {
      element.hidden = !isShown(app, g);
      const order = valueOf(app, g).split(" ");
      const wanted = order.map((value) => items.find((i) => i.value === value)!);
      // only when it is different, so the focus stays where it is
      if (wanted.some((i, n) => list.children[n] !== i.li)) list.append(...wanted.map((i) => i.li));
      wanted.forEach((i, n) => {
        i.up.disabled = n === 0;
        i.down.disabled = n === wanted.length - 1;
      });
      head.sync();
    },
  };
}

/** One grid with all the pictures and their numbers, and a field for the number of every place. A choice without a picture is 0 */
function pictures(app: App, groups: ResolvedGroup[]): Control {
  const { choices } = groups[0];
  // 0 is for none, so without one the numbers start at 1
  const first = choices[0].image ? 1 : 0;
  const tiles = choices.filter((c) => c.image).map((c) => ({ value: c.value, tile: h("li", {}, h("b", {}, String(choices.indexOf(c) + first)), h("img", { src: c.image, alt: "", loading: "lazy" }), c.label) }));
  const rows = groups.map((g) => {
    const element = h("div", { class: "place" });
    const head = heading(app, g.label, [g], element);
    const name = h("span");
    const number = () => String(choices.findIndex((c) => c.value === valueOf(app, g)) + first);
    const input = h("input", {
      type: "number",
      min: String(first),
      max: String(choices.length - 1 + first),
      "aria-label": g.label,
      onfocus: () => input.select(),
      oninput: () => {
        const c = input.value && choices[Number(input.value) - first];
        if (c) choose(app, g, c.value);
      },
      // a number that isn't there: back to the one it has
      onchange: () => (input.value = number()),
    });
    element.append(name, input, head.element);
    const sync = () => {
      name.textContent = choices.find((c) => c.value === valueOf(app, g))!.label;
      // "01" can stay while somebody types
      if (!input.value || Number(input.value) !== Number(number())) input.value = number();
      head.sync();
    };
    return { element, sync };
  });
  return {
    element: h("div", {}, h("ul", { class: "pictures" }, ...tiles.map((t) => t.tile)), ...rows.map((r) => r.element)),
    sync() {
      rows.forEach((r) => r.sync());
      for (const { value, tile } of tiles) tile.classList.toggle("on", groups.some((g) => valueOf(app, g) === value));
    },
  };
}
