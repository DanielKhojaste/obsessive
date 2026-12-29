import { resolve, type Config, type Resolved, type ResolvedGroup } from "./config.ts";
import { pathOf } from "./early.ts";
import { paint } from "./page.ts";
import { change, colorOf, fit, optionOf, tweakOf, type Change, type State } from "./state.ts";
import { read, write } from "./storage.ts";
import { createStyles, type Styles } from "./styles.ts";
import { watchSwitch } from "./switch.ts";

export { attributes, move } from "./config.ts";
export { early } from "./early.ts";
export type { Choice, Color, ColorSet, Config, Group, Images, Tweak } from "./config.ts";

/** The event "obsessive:change" on window, for scripts of a page that have to know */
export interface ChangeDetail {
  /** the choices that are different now, with their new values */
  options: Record<string, string>;
  colors: boolean;
  tweaks: boolean;
}
declare global {
  interface WindowEventMap {
    "obsessive:change": CustomEvent<ChangeDetail>;
    "obsessive:toggle": CustomEvent<{ on: boolean }>;
  }
}

/** What the panels work with */
export interface App {
  config: Resolved;
  styles: Styles;
  /** ends when this page is done with */
  signal: AbortSignal;
  state(): State;
  change(next: Change): void;
  /** runs after every change of the page, the styles or the locks */
  onChange(then: () => void): void;
  /** Loads the page again, for choices that a script of the page only reads once. The panels put their own version here */
  reload(changed: ResolvedGroup[]): void;
}

export interface Obsessive {
  /** the value of a choice now */
  option(key: string): string;
  color(key: string): string;
  /** by its property, and by its target when there are more of them */
  tweak(property: string, target?: string): number | string;
  /** Takes the tools off the page. What was changed stays */
  destroy(): void;
}

let running: Obsessive | undefined;

/** Starts the tools for this page. Called again, for example on the next page of an app, it takes the place of the one before */
export function obsessive(input: Config): Obsessive {
  running?.destroy();
  const config = resolve(input);
  const page = input.page ?? pathOf(location.pathname);
  const KEY = `obsessive:${page}`;
  const end = new AbortController();
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((then) => then());
  let state = fit(config, read<State | null>(KEY, null));

  const apply = (next: Change) => {
    const before = state;
    state = change(config, before, next);
    const options = Object.fromEntries(
      config.groups.map(({ key }) => [key, optionOf(config, state, key)] as const).filter(([key, value]) => value !== optionOf(config, before, key)),
    );
    const differs = (a: object, b: object) => JSON.stringify(a) !== JSON.stringify(b);
    const detail: ChangeDetail = { options, colors: differs(before.colors, state.colors), tweaks: differs(before.tweaks, state.tweaks) };
    if (!Object.keys(options).length && !detail.colors && !detail.tweaks) return;
    write(KEY, state);
    paint(config, state);
    window.dispatchEvent(new CustomEvent("obsessive:change", { detail }));
    changed();
    const once = config.groups.filter((g) => g.reload && g.key in options);
    if (once.length) app.reload(once);
  };

  const app: App = {
    config,
    styles: createStyles({ name: page, config, state: () => state, change: apply, changed }, input.saved ?? "/__obsessive/"),
    signal: end.signal,
    state: () => state,
    change: apply,
    onChange: (then) => void listeners.add(then),
    reload: () => location.reload(),
  };

  paint(config, state);
  let panels: Promise<{ show(on: boolean): void }> | undefined;
  watchSwitch(end.signal, async (on) => {
    // nobody loads the panels who doesn't open them
    if (on) panels ??= import("./ui/index.ts").then((ui) => ui.mount(app));
    (await panels)?.show(document.documentElement.classList.contains("devtools"));
  });

  return (running = {
    option: (key) => optionOf(config, state, key),
    color: (key) => colorOf(config, state, key),
    tweak: (property, target) => tweakOf(config, state, config.tweaks.find((t) => t.property === property && (!target || t.target === target))!.id),
    destroy: () => end.abort(),
  });
}
