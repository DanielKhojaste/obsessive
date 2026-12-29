type Child = Node | string | undefined | false;
type Props = Record<string, unknown>;

/** An element: h("button", { class: "x", onclick }, "Save"). Anything that isn't a property of it becomes an attribute */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (name === "class") el.className = value as string;
    else if (name in el) Object.assign(el, { [name]: value });
    else el.setAttribute(name, String(value));
  }
  el.append(...children.filter((c) => c !== undefined && c !== false));
  return el;
}

const PATHS = {
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
  reset: `<path d="M4 5v5h5M4.6 10a8 8 0 1 1-.4 4"/>`,
  copy: `<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V6a2 2 0 0 1 2-2h9v1"/>`,
  done: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  open: `<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/>`,
  closed: `<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
  up: `<path d="M6 14l6-6 6 6"/>`,
  down: `<path d="M6 10l6 6 6-6"/>`,
  grip: `<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
};
export function icon(name: keyof typeof PATHS): Element {
  const box = document.createElement("template");
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
  return box.content.firstElementChild!;
}

/** A button with only an icon in it */
export const iconButton = (name: keyof typeof PATHS, label: string, onclick?: () => void, props: Props = {}) =>
  h("button", { type: "button", class: "icon", title: label, "aria-label": label, onclick, ...props }, icon(name) as SVGElement);

/** The clipboard only works on https and localhost. Anywhere else, such as a phone on the same network, it goes the old way */
async function toClipboard(text: string, beside: Element) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const field = h("textarea", { value: text });
  beside.after(field);
  field.select();
  const done = document.execCommand("copy");
  field.remove();
  if (!done) throw new Error("not copied");
}

/** A button that copies a text and says so for a moment */
export function copyButton(label: () => string, text: () => string, props: Props = {}) {
  const words = h("span");
  const button = h("button", { type: "button", class: "copy", ...props });
  let back: ReturnType<typeof setTimeout>;
  const show = (name: "copy" | "done", says: string) => {
    words.textContent = says;
    button.replaceChildren(icon(name), words);
  };
  const sync = () => {
    clearTimeout(back);
    show("copy", label());
  };
  button.addEventListener("click", async () => {
    const done = await toClipboard(text(), button).then(
      () => true,
      () => false,
    );
    clearTimeout(back);
    show(done ? "done" : "copy", done ? "Copied" : "Not copied");
    back = setTimeout(sync, 1400);
  });
  sync();
  return { button, sync };
}
