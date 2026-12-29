import { read, write } from "./storage.ts";

/*
 * On or off, for every page in this browser: Shift + D, ?devtools (?devtools=0) in the address, or any element with
 * data-devtools-toggle. <html> has the class "devtools" while it is on.
 */
const KEY = "obsessive:on";
const TOGGLE = "[data-devtools-toggle]";

export function watchSwitch(signal: AbortSignal, then: (on: boolean) => void) {
  const root = document.documentElement;
  const asked = new URLSearchParams(location.search).get("devtools");
  let on = asked === null ? read(KEY, false) : asked !== "0";
  const show = () => {
    root.classList.toggle("devtools", on);
    document.querySelectorAll(TOGGLE).forEach((el) => el.setAttribute("aria-pressed", String(on)));
    then(on);
  };
  const flip = () => {
    on = !on;
    write(KEY, on);
    show();
    window.dispatchEvent(new CustomEvent("obsessive:toggle", { detail: { on } }));
  };
  if (asked !== null) write(KEY, on);
  show();

  document.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element) || !e.target.closest(TOGGLE)) return;
      e.preventDefault();
      // a menu that closes on any click stays open
      e.stopPropagation();
      flip();
    },
    { capture: true, signal },
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (!e.shiftKey || e.key.toLowerCase() !== "d" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      // the first of the path is the field itself, also in the panels
      const field = e.composedPath()[0];
      if (field instanceof HTMLElement && (field.isContentEditable || field.matches("input:not([type=radio], [type=checkbox], [type=range]), textarea, select"))) return;
      flip();
    },
    { signal },
  );
}
