# Changelog

All notable changes to this project will be documented in this file.

This project adheres to semantic versioning.

---

## [Unreleased]

### Added

- The README, with what Obsessive is going to be.
- One config for a page: `options`, `content`, `images`, `colors`, `colorSets` and `tweaks`, with an error in plain words for every mistake in it.
- Changes go on the page as attributes on `<html>` and one stylesheet. An untouched page gets nothing but the attributes.
- Changes can be copied as CSS, as JSON or in the format of the config.
- Styles: everything that was changed, saved under a name. What was not saved is kept when another style is picked, the last five of them.
- Locks: a locked choice stays as it is in every style.
- The panels Styles, Tweaks, Design, Content, Images and Colors, on and off with Shift + D or `?devtools`. They are in a shadow root and are only loaded when they are turned on.
- Panels can be dragged and stay where they were put.
- Every control has a small reset when it was changed.
- `obsessive/vite`: saves the styles in `saved-styles/` of the project, puts them in a build, and keeps a changed page from jumping when it loads.
- `obsessive/astro`: the same for Astro.
- A demo page: `npm run dev`.
