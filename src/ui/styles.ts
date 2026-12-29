import { toConfig, toCSS, toJSON } from "../copy.ts";
import type { App } from "../index.ts";
import { fit } from "../state.ts";
import type { Style } from "../styles.ts";
import { copyButton, h, iconButton } from "./dom.ts";

/** Styles: everything in the other panels together, saved under a name */
export function styleControls(app: App) {
  const { styles, config } = app;
  const list = h("ul", { class: "styles" });

  /** what a style changes, in a few words */
  const summary = (style: Style) => {
    const { options, tweaks, colors } = fit(config, style);
    const count = (of: object, one: string) => {
      const n = Object.keys(of).length;
      return n > 0 && `${n} ${one}${n > 1 ? "s" : ""}`;
    };
    const time = style.unsaved && new Date(style.saved!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return [time, count(options, "choice"), count(tweaks, "tweak"), Object.keys(colors).length > 0 && "colors"].filter(Boolean).join(", ") || "As designed";
  };
  const item = (style: Style | undefined, on: boolean) => {
    const pick = h("button", { type: "button", class: "pick", ariaPressed: String(on), onclick: () => styles.pick(style) }, h("b", {}, style?.name ?? "As designed"), !!style && h("small", {}, summary(style)));
    if (!style) return h("li", {}, pick);
    // the first click asks, the second one deletes
    const remove = iconButton("close", `Delete ${style.name}`, () => {
      if (remove.classList.contains("sure")) return styles.remove(style);
      const before = [...remove.childNodes];
      remove.classList.add("sure");
      remove.replaceChildren("Delete?");
      setTimeout(() => {
        remove.classList.remove("sure");
        remove.replaceChildren(...before);
      }, 2500);
    });
    return h("li", {}, pick, remove);
  };

  const update = h("button", { type: "button", class: "wide", onclick: () => styles.save(styles.last()!.name) });
  const name = h("input", { type: "text", placeholder: "Name", maxLength: 40, "aria-label": "Name of the style" });
  const form = h(
    "form",
    {
      onsubmit: (e: SubmitEvent) => {
        e.preventDefault();
        let n = 1;
        while (styles.all().some((s) => s.name === `Style ${n}`)) n++;
        failed = !styles.save(name.value.trim() || `Style ${n}`);
        name.value = "";
        sync();
      },
    },
    name,
    h("button", { type: "submit" }, "Save as a style"),
  );
  let failed = false;
  const where = h("p", { role: "status" });
  const copies = h(
    "div",
    { class: "copies" },
    h("span", {}, "Copy as"),
    copyButton(() => "CSS", () => toCSS(config, app.state())).button,
    copyButton(() => "JSON", () => toJSON(app.state())).button,
    copyButton(() => "Config", () => toConfig(config, app.state())).button,
  );

  const sync = () => {
    const designed = styles.designed();
    const current = styles.current();
    list.replaceChildren(item(undefined, designed), ...styles.all().map((s) => item(s, !designed && s.name === current?.name && s.saved === current?.saved)));
    const last = styles.last();
    update.hidden = !last || designed || !!current;
    update.textContent = `Save the changes in "${last?.name}"`;
    const writable = styles.writable();
    where.textContent = failed
      ? "Not saved. The storage of this browser is full or blocked."
      : writable
        ? "Styles are saved in this browser and in the project."
        : writable === false
          ? "Styles are only saved in this browser. The dev server saves them in the project too."
          : "";
  };
  return [{ element: h("div", {}, list, update, form, where, copies), sync }];
}
