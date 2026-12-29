import type { Resolved } from "./config.ts";
import { empty, fit, optionOf, same, type Change, type State } from "./state.ts";
import { read, write } from "./storage.ts";

/*
 * Saved styles: everything that was changed, under a name. They are in this browser and, while a dev server with the Vite plugin runs, in
 * a file of the project too. A build has the file in it, so the styles are on every device.
 */

export interface Style extends State {
  name: string;
  /** when it was saved, in ms */
  saved?: number;
  /** what was on the page when another style was picked */
  unsaved?: boolean;
}
/** The file in the project */
export interface Project {
  /** the page when the file was written, saved as a style or not */
  now: State;
  locked: string[];
  styles: Style[];
}

/** "/design-2-3" is design-2-3.json, "/" is index.json */
export const fileName = (page: string) =>
  page
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "index";

/** how many setups that were never saved are kept */
const UNSAVED = 5;

interface Page {
  name: string;
  config: Resolved;
  state(): State;
  change(next: Change): void;
  /** something changed that isn't on the page */
  changed(): void;
}

export function createStyles({ name, config, state, change, changed }: Page, folder: string) {
  const KEY = `obsessive:styles:${name}`;
  const LAST = `${KEY}:last`;
  const LOCKS = `obsessive:locks:${name}`;
  const FILE = `${folder}${fileName(name)}.json`;
  /** undefined until the project has answered. False when there is no dev server to write the file */
  let writable: boolean | undefined;

  const all = () => read<Style[]>(KEY, []);
  const locked = () => read<string[]>(LOCKS, []);
  /** the choices that a style can change */
  const free = ({ options, colors, tweaks }: State): State => {
    const locks = locked();
    return { options: Object.fromEntries(Object.entries(options).filter(([key]) => !locks.includes(key))), colors, tweaks };
  };
  const isOn = (style: State) => same(free(fit(config, style)), free(state()));
  const current = () => (isOn(empty()) ? undefined : all().find(isOn));

  /** the page as it is, with the design's own choices too, so a style stays the same when the design changes */
  const now = (): State => ({ ...state(), options: Object.fromEntries(config.groups.map((g) => [g.key, optionOf(config, state(), g.key)])) });

  async function load(): Promise<Project | null> {
    try {
      const answer = await fetch(FILE, { cache: "no-store" });
      writable = answer.headers.get("x-obsessive") === "save";
      return answer.ok ? await answer.json() : null;
    } catch {
      writable = false;
      return null;
    }
  }
  /** the styles of the project that are newer than the ones here, or not here at all */
  function take(project: Project | null, but?: string) {
    if (!Array.isArray(project?.styles)) return;
    const mine = all();
    const newer = project.styles.filter((s) => s.name !== but && (s.saved ?? 0) > (mine.find((m) => m.name === s.name && !m.unsaved)?.saved ?? -1));
    if (newer.length) {
      const replaced = mine.map((s) => (s.unsaved ? s : (newer.find((n) => n.name === s.name) ?? s)));
      write(KEY, [...replaced, ...newer.filter((n) => !replaced.includes(n))]);
    }
    // a browser that has never locked anything has the locks of the project
    if (read(LOCKS, null) === null && project.locked?.length) write(LOCKS, project.locked);
  }
  let queue = Promise.resolve();
  /** Into the project, one after another */
  const store = (removed?: string) => (queue = queue.then(() => put(removed)));
  /** What another device has put there in the meantime is taken first, so it isn't lost */
  async function put(removed?: string) {
    const project = await load();
    take(project, removed);
    if (writable) {
      const body: Project = { now: now(), locked: locked(), styles: all().filter((s) => !s.unsaved) };
      writable = await fetch(FILE, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(
        (r) => r.ok,
        () => false,
      );
    }
    changed();
  }

  return {
    all,
    locked,
    current,
    isOn,
    /** what the page is when nothing was changed. Locked choices don't count */
    designed: () => isOn(empty()),
    writable: () => writable,
    /** the last one that was picked or saved */
    last: () => all().find((s) => !s.unsaved && s.name === read(LAST, "")),

    async start() {
      take(await load());
      changed();
    },
    /** Undefined is the design as it is. What was on the page and isn't saved is kept */
    pick(style?: Style) {
      const next = fit(config, style);
      if (isOn(next)) return;
      if (!current() && !isOn(empty())) {
        const styles = all();
        const kept = styles.filter((s) => s.unsaved).slice(1 - UNSAVED);
        write(KEY, [...styles.filter((s) => !s.unsaved), ...kept, { name: "Unsaved changes", ...now(), saved: Date.now(), unsaved: true }]);
      }
      write(LAST, style?.unsaved ? undefined : style?.name);
      const { options, colors, tweaks } = free(next);
      const was = free(state());
      const gone = (values: object) => Object.fromEntries(Object.keys(values).map((key) => [key, undefined]));
      change({ options: { ...gone(was.options), ...options }, colors: { ...gone(was.colors), ...colors }, tweaks: { ...gone(was.tweaks), ...tweaks } });
    },
    /** The same name again takes the place of the old one */
    save(name: string) {
      const style: Style = { name, ...now(), saved: Date.now() };
      // what is saved now isn't unsaved any more
      const rest = all().filter((s) => !(s.unsaved && isOn(s)));
      const old = rest.findIndex((s) => !s.unsaved && s.name === name);
      const kept = write(KEY, old < 0 ? [...rest, style] : rest.with(old, style));
      write(LAST, name);
      changed();
      void store();
      return kept;
    },
    remove(style: Style) {
      write(
        KEY,
        all().filter((s) => !(s.name === style.name && s.saved === style.saved)),
      );
      changed();
      if (!style.unsaved) void store(style.name);
    },
    /** A lock says that something is settled, so it goes into the project right away */
    lock(keys: string[], on: boolean) {
      const rest = locked().filter((key) => !keys.includes(key));
      write(LOCKS, on ? [...rest, ...keys] : rest);
      changed();
      void store();
    },
  };
}
export type Styles = ReturnType<typeof createStyles>;
