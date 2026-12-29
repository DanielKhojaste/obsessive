import { read, write } from "../storage.ts";
import { h, iconButton } from "./dom.ts";

/*
 * A panel and its button in the bar. It has no veil, so the page changes in plain sight. A click outside it, Escape or another panel
 * closes it (popover). Its head drags it, and it stays where it was put. A double click on the head brings it back.
 */
const PLACES = "obsessive:places";
/** how much of a panel is always left on the screen */
const EDGE = 8;
const LEAST = 160;
/** of a panel, for the moment before it opens (css.ts) */
const WIDTH = 360;

type Place = { x: number; y: number };

export interface Panel {
  name: string;
  button: HTMLButtonElement;
  element: HTMLElement;
  isOpen(): boolean;
}

export function createPanel(name: string, label: string, content: Node[], { onOpen, signal }: { onOpen(): void; signal: AbortSignal }): Panel {
  const close = iconButton("close", "Close", () => element.hidePopover());
  const head = h("header", {}, h("h2", {}, label), close);
  const element = h("section", { class: `panel ${name}`, popover: "auto", role: "dialog", "aria-label": label }, head, h("div", { class: "body" }, ...content));
  const button = h("button", { type: "button", popoverTargetElement: element }, label);

  const places = () => read<Record<string, Place>>(PLACES, {});
  /** where it was put, or as near to it as this screen allows */
  const put = (place: Place | undefined = places()[name]) => {
    const { style } = element;
    if (!place) return void style.removeProperty("inset"), void style.removeProperty("max-height");
    const x = Math.max(EDGE, Math.min(place.x, innerWidth - (element.offsetWidth || WIDTH) - EDGE));
    const y = Math.max(EDGE, Math.min(place.y, innerHeight - LEAST));
    style.inset = `${y}px auto auto ${x}px`;
    style.maxHeight = `${innerHeight - y - EDGE}px`;
  };

  element.addEventListener("beforetoggle", (e) => {
    const open = e.newState === "open";
    button.classList.toggle("on", open);
    if (!open) return;
    onOpen();
    put();
  });
  addEventListener("resize", () => element.matches(":popover-open") && put(), { signal });

  head.addEventListener("pointerdown", (e) => {
    if (e.button || close.contains(e.target as Node)) return;
    const box = element.getBoundingClientRect();
    const from = { x: e.clientX - box.x, y: e.clientY - box.y };
    let place: Place | undefined;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = (m) => {
      // a click isn't a drag
      if (!place && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return;
      put((place = { x: m.clientX - from.x, y: m.clientY - from.y }));
    };
    head.onpointerup = head.onpointercancel = () => {
      head.onpointermove = null;
      if (place) write(PLACES, { ...places(), [name]: place });
    };
  });
  head.addEventListener("dblclick", () => {
    const { [name]: _, ...rest } = places();
    write(PLACES, rest);
    put();
  });

  return { name, button, element, isOpen: () => element.matches(":popover-open") };
}
