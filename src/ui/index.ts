import type { App } from "../index.ts";
import { read, write } from "../storage.ts";
import { colorControls } from "./colors.ts";
import { css } from "./css.ts";
import { h } from "./dom.ts";
import { groupControls } from "./groups.ts";
import { createPanel } from "./panel.ts";
import { styleControls } from "./styles.ts";
import { tweakControls } from "./tweaks.ts";

const OPEN = "obsessive:open";

/** The bar and the panels, in a shadow root, so the CSS of the site can't reach them. Panels with nothing in them aren't there */
export function mount(app: App) {
  const host = h("div", { "data-obsessive": "" });
  const root = host.attachShadow({ mode: "open" });
  const bar = h("nav", { "aria-label": "Obsessive" });
  root.append(h("style", {}, css), bar);

  const all = {
    styles: ["Styles", styleControls(app)],
    tweaks: ["Tweaks", tweakControls(app)],
    design: ["Design", groupControls(app, "design")],
    content: ["Content", groupControls(app, "content")],
    images: ["Images", groupControls(app, "images")],
    colors: ["Colors", colorControls(app)],
  } as const;
  const panels = Object.entries(all)
    .filter(([, [, controls]]) => controls.length)
    .map(([name, [label, controls]]) => {
      const sync = () => controls.forEach((c) => c.sync());
      const panel = createPanel(name, label, controls.map((c) => c.element), { onOpen: sync, signal: app.signal });
      app.onChange(() => panel.isOpen() && sync());
      bar.append(panel.button);
      root.append(panel.element);
      return panel;
    });

  // The page loads again with the same panel open. While a list is put in order that waits until the panel closes
  app.reload = (changed) => {
    const open = panels.find((p) => p.isOpen());
    if (open && open.name !== "styles" && changed.every((g) => g.order)) {
      open.element.addEventListener("beforetoggle", () => location.reload(), { once: true });
      return;
    }
    write(OPEN, open?.name);
    location.reload();
  };
  // what is typed in a panel isn't a shortcut of the site
  host.addEventListener("keydown", (e) => (e.composedPath()[0] as Element).matches("input, select") && e.key !== "Escape" && e.stopPropagation());
  app.signal.addEventListener("abort", () => host.remove());

  document.body.append(host);
  const again = panels.find((p) => p.name === read(OPEN, ""));
  write(OPEN, undefined);
  let shown = false;
  return {
    show(on: boolean) {
      if (app.signal.aborted) return;
      host.toggleAttribute("data-off", !on);
      if (!on) panels.forEach((p) => p.isOpen() && p.element.hidePopover());
      else if (!shown) {
        shown = true;
        void app.styles.start();
        again?.element.showPopover();
      }
    },
  };
}
