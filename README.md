# Obsessive

Live design tools for websites. For people who move things by 2px.

You list what can change on a page: colors, sizes, positions, versions of a section, the order of the sections. Obsessive puts panels for it on top of the real page. You try things there, save what you like under a name, lock what is settled, and find it all in a file in your project.

> **Status:** in development. It works, but nothing is on npm yet, and everything below can still change.

## Why another one

Most tools like this hand values back to JavaScript, next to each component. Obsessive is for deciding how a page looks:

- **CSS first.** It sets custom properties, data attributes and a few styles. A page never has to know that Obsessive is there.
- **One config for a page.** All the choices are in one place, not spread over the components.
- **Versions, not only sliders.** Compare two layouts, three headlines or twelve photos on the real page.
- **Saved in the project.** Styles go into a file, so they are on every device, in Git, and readable for the person or the tool that builds them in.
- **Locks.** A locked choice is settled. It stays as it is when you switch styles.
- **Quiet for visitors.** The panels aren't even loaded until you turn them on, and an untouched page is exactly the page you designed.

## Panels

| Panel | What it changes |
| --- | --- |
| Styles | Everything in the other panels together, saved under a name |
| Tweaks | Sliders, numbers, colors, checkboxes, lists and texts, on any selector |
| Design | Versions of parts of a page |
| Content | Versions of the words, and the order of the sections |
| Images | Which picture goes where |
| Colors | Ready-made sets, single colors and a color picker |

Shift + D shows and hides them. `?devtools` in the address does too (`?devtools=0`), and so does any element with `data-devtools-toggle`. A panel stays where you drag it. A double click on its head brings it back.

## Try it

```bash
git clone https://github.com/DanielKhojaste/obsessive
npm install
npm run dev
```

Open the page and press Shift + D.

## Install

Not yet. It will be:

```bash
npm install -D obsessive
```

## Use

```js
import { obsessive } from "obsessive";

obsessive({
  options: {
    hero: { label: "Hero", choices: { left: "Photo left", right: "Photo right" } },
  },
  colors: { page: "#ffffff", text: "#1d1d20" },
  tweaks: [{ target: ".hero", property: "--gap", label: "Space", value: 80, min: 0, max: 200, unit: "px" }],
});
```

```css
.hero {
  gap: var(--gap, 80px);
  background: var(--c-page, #ffffff);
}
:root[data-hero="right"] .hero {
  flex-direction: row-reverse;
}
```

Design the page as if Obsessive weren't there, and write the other versions behind their attribute.

### Options and content

Every group is `data-KEY="value"` on `<html>`. The first choice is the design's own, or the one in `value`.

| | |
| --- | --- |
| `choices` | `value: "Label"`, or `value: { label, note }` |
| `value` | The one the design has |
| `order` | A list to put in order. With a selector, like `"main"`, the children with the values as their `id` are moved |
| `when` | Only in the panel while another choice is made: `{ hero: "right" }` |
| `under` | One short line under a heading that it shares with others. With two choices each, one button switches all of them |
| `reload` | Load the page again after a change, for scripts that only read the choice once |

### Images

One list of pictures, and the places they can go. The panel gives every picture a number.

```js
images: {
  choices: { none: "None", bench: { label: "Bench", image: "/bench.webp" } },
  places: { "story-photo": { label: "Story", value: "bench" } },
}
```

### Colors

A color sets `--c-KEY`, or its `property`, and `--on-KEY`, white or dark, for text on it. Both are only there when the color isn't the design's own.

```js
colors: {
  page: { value: "#ffffff", swatches: ["#f6f8fb", "#141225"] },
  court: { property: "--court" },
  line: { tintOf: "court" },
  name: { textOn: "court" },
},
colorSets: {
  hard: { colors: { court: "#3891f2" } },
  clay: { note: "Orange", colors: { court: "#c8643a", page: "#fffaf6" } },
},
```

The first set is the design. The name of the chosen one is in `data-colors`, or `own` when a color was changed by hand.

### Tweaks

What kind of field it gets follows from the rest. `type` is there for when that is wrong.

| Field | What makes it one |
| --- | --- |
| Slider | A number with `min` and `max` |
| Number | A number without them |
| Color | A hex color, or a color property without a value |
| Checkbox | `property: "class:NAME"` |
| List | `choices` |
| Text | Any other text |

`property` is a custom property, any CSS property, or `"x"` and `"y"` to move something. `move(".photo")` makes the four that are needed most: left and right, up and down, size, opacity.

`hidden: true` leaves a tweak, a group or a color out of the panels.

### In a script

```js
const tools = obsessive(config);
tools.option("hero"); // "right"

addEventListener("obsessive:change", ({ detail }) => {
  detail.options; // { hero: "right" }, only what is different now
});
```

## Vite

Saves the styles in `saved-styles/` while the dev server runs, puts them in a build, and keeps a changed page from jumping when it loads.

```js
// vite.config.js
import obsessive from "obsessive/vite";

export default { plugins: [obsessive()] };
```

`folder` is another folder for them. `build: false` leaves them out of a build.

## Astro

```js
// astro.config.mjs
import obsessive from "obsessive/astro";

export default { integrations: [obsessive()] };
```

With `attributes`, the design's own choices are in the HTML from the start:

```astro
---
import { attributes } from "obsessive";
import config from "../obsessive.config";
---

<html lang="en" {...attributes(config)}>
```

## Plan

1. ~~The core in plain TypeScript, without a framework~~
2. ~~A Vite plugin that saves styles in the project~~
3. ~~An Astro integration~~
4. A real site that uses it
5. The first release on npm

## License

Not decided yet.
