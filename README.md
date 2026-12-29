# Obsessive

Live design tools for websites. For people who move things by 2px.

You list what can change on a page: colors, sizes, positions, versions of a section, the order of the sections. Obsessive puts panels for it on top of the real page. You try things there, save what you like under a name, lock what is settled, and find it all in a file in your project.

> **Status:** in development. Nothing is on npm yet, and everything below can still change.

## Why another one

Most tools like this hand values back to JavaScript, next to each component. Obsessive is for deciding how a page looks:

- **CSS first.** It sets custom properties, data attributes and a few styles. A page never has to know that Obsessive is there.
- **One config for a page.** All the choices are in one place, not spread over the components.
- **Versions, not only sliders.** Compare two layouts, three headlines or twelve photos on the real page.
- **Saved in the project.** Styles go into a file, so they are on every device, in Git, and readable for the person or the tool that builds them in.
- **Locks.** A locked choice is settled. It stays as it is when you switch styles.
- **Nothing for visitors.** The tools are off until you turn them on, and an untouched page is exactly the page you designed.

## Panels

| Panel | What it changes |
| --- | --- |
| Tweaks | Sliders, checkboxes and colors on any selector |
| Design | Versions of parts of a page |
| Content | Versions of the words, and the order of the sections |
| Images | Which picture goes where |
| Colors | Ready-made sets, single colors and a color picker |
| Styles | Everything above together, saved under a name |

## Install

Not yet. It will be:

```bash
npm install -D obsessive
```

## How it will look

A sketch, not the final API:

```js
import { obsessive } from "obsessive";

obsessive({
  colors: { page: "#ffffff", text: "#1d1d20" },
  options: {
    hero: { label: "Hero", choices: { left: "Photo left", right: "Photo right" } },
  },
  tweaks: [{ target: ".hero", property: "--gap", label: "Space", min: 0, max: 200, value: 80, unit: "px" }],
});
```

```css
:root[data-hero="right"] .hero {
  flex-direction: row-reverse;
}
```

## Plan

1. The core in plain TypeScript, without a framework
2. A Vite plugin that saves styles in the project
3. An Astro integration
4. The first release on npm

## License

Not decided yet.
