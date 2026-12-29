/** Everything the panels look like. The site can style the host from outside, so what must not change there is important */
export const css = `
:host {
  all: initial !important;
  position: fixed !important;
  left: 14px !important;
  bottom: 14px !important;
  z-index: 2147483000 !important;
  color-scheme: dark !important;
  --bg: #17171b;
  --raised: #212127;
  --field: #29292f;
  --hover: #34343b;
  --text: #ededf0;
  --quiet: #a3a3ab;
  --accent: #ffcd00;
  --locked: #8fe0aa;
}
:host([data-off]) { display: none !important; }
*, ::before { box-sizing: border-box; margin: 0; padding: 0; }
[hidden] { display: none !important; }
button, input, select { border: 0; border-radius: 7px; background: var(--field); color: var(--text); font: inherit; }
button { cursor: pointer; }
button:hover { background: var(--hover); }
button:disabled { opacity: 0.3; cursor: default; }
:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
svg { display: block; width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
ul, ol { list-style: none; }
fieldset { min-width: 0; border: 0; }
small { color: var(--quiet); font-size: 12px; font-weight: 400; }

nav {
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: calc(100vw - 28px);
  padding: 4px;
  border-radius: 11px;
  background: var(--bg);
  box-shadow: 0 4px 18px rgb(0 0 0 / 0.28);
  font: 600 12px/28px system-ui, sans-serif;
}
nav button { flex: none; padding: 0 11px; background: none; }
nav button:hover, nav button.on { background: var(--hover); }

.panel {
  position: fixed;
  inset: auto auto 60px 14px;
  width: min(360px, calc(100vw - 28px));
  max-height: min(78vh, 680px);
  overflow: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: 13px;
  background: var(--bg);
  box-shadow: 0 16px 50px rgb(0 0 0 / 0.38);
  color: var(--text);
  font: 13px/1.45 system-ui, sans-serif;
  scrollbar-width: thin;
}
.panel.images { inset: auto 14px 60px auto; }
header {
  position: sticky;
  z-index: 1;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 10px 8px 18px;
  background: var(--bg);
  cursor: grab;
  touch-action: none;
  user-select: none;
}
header:active { cursor: grabbing; }
h2 { font-size: 15px; font-weight: 700; }
h3 { font-size: 12px; font-weight: 600; color: var(--quiet); }
.body { padding: 4px 18px 18px; }
.icon { display: grid; flex: none; place-items: center; width: 26px; height: 26px; background: none; color: var(--quiet); }
.icon:hover { color: var(--text); }
.heading { display: flex; align-items: center; min-height: 26px; }
.heading h3 { flex: 1; min-width: 0; }
.wide { width: 100%; min-height: 32px; margin-top: 10px; padding: 5px 12px; font-weight: 600; overflow-wrap: anywhere; }
.copy { display: flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px; background: none; font-size: 12px; }
.copy svg { color: var(--quiet); }

/* choices */
fieldset + fieldset { margin-top: 20px; }
input:is([type="radio"], [type="checkbox"], [type="range"]) { accent-color: var(--accent); }
.version { display: grid; grid-template-columns: 16px 1fr auto; gap: 0 10px; margin: 2px -10px 0; padding: 7px 10px; border-radius: 8px; cursor: pointer; }
.version:hover { background: var(--raised); }
.version:has(:checked) { background: var(--field); }
.version input { margin-top: 2.5px; }
.version b, .line b { font-weight: 600; }
.version i { color: var(--quiet); font-size: 12px; font-style: normal; }
.version small { grid-column: 2 / -1; }
.line { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; }
.line div { display: flex; padding: 2px; border-radius: 8px; background: var(--field); }
.line label { position: relative; padding: 0 11px; border-radius: 6px; color: var(--quiet); font-weight: 600; line-height: 24px; cursor: pointer; }
.line label:has(:checked) { background: var(--accent); color: #17171b; }
.line label:has(:focus-visible) { outline: 2px solid #fff; }
.line input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
ol li { display: flex; align-items: center; height: 36px; margin-top: 4px; padding: 0 5px 0 8px; border-radius: 8px; background: var(--raised); font-weight: 600; cursor: grab; touch-action: none; user-select: none; }
ol li > svg { margin-right: 8px; color: var(--quiet); stroke-width: 2.6; }
ol span { flex: 1; }
ol li.held { background: var(--hover); cursor: grabbing; }

/* a locked one only shows what it is settled on */
.lock[aria-pressed="true"] { color: var(--locked); }
.locked .version:not(:has(:checked)), .locked .line label:not(:has(:checked)), .locked .wide, .locked li button { display: none; }
.locked :is(.version, label, li, input) { cursor: default; }
.locked .version, .locked .line div { background: none; }
.locked .version input { display: none; }
.locked .version b { grid-column: 1 / 3; }
.locked .version small { grid-column: 1 / -1; }
.locked .line label:has(:checked) { background: none; color: var(--locked); }

/* pictures */
.pictures { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 14px; }
.pictures li { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 5px; height: 92px; padding: 4px 4px 6px; border-radius: 8px; background: var(--raised); color: var(--quiet); font-size: 11px; line-height: 1.2; text-align: center; }
.pictures li.on { background: var(--hover); color: var(--text); }
.pictures b { position: absolute; top: 4px; left: 4px; min-width: 18px; padding: 0 5px; border-radius: 6px 0; background: var(--bg); line-height: 17px; }
.pictures .on b { background: var(--accent); color: #17171b; }
/* a grey that dark and white cut-outs both stand out from */
.pictures img { flex: 1; width: 100%; min-height: 0; padding: 3px; border-radius: 6px; background: #a9a9b1; object-fit: contain; }
.place { display: grid; grid-template-columns: 1fr auto 52px 52px; align-items: center; gap: 8px; min-height: 38px; }
.place .heading { display: contents; }
.place h3 { order: -1; color: var(--text); font-size: 13px; }
.place span { color: var(--quiet); font-size: 12px; }
.place input { order: 1; width: 52px; height: 30px; padding-left: 9px; font-weight: 600; }
.place .icon { order: 2; grid-row: 1; grid-column: 4; }
.place .lock { justify-self: end; }

/* colors */
.sets { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.set { padding: 7px 8px 8px; background: var(--raised); text-align: left; }
.set span { display: flex; height: 32px; margin-bottom: 6px; overflow: hidden; border-radius: 5px; }
.set i { flex: 1; }
.set b, .set small { display: block; line-height: 1.35; }
.set b { font-weight: 600; }
.set small { font-size: 11px; }
.set[aria-pressed="true"] { background: var(--hover); box-shadow: 0 0 0 2px var(--accent); }
.color { margin-top: 14px; }
.color .copy { margin-right: -9px; font-family: ui-monospace, monospace; }
.swatches .icon { width: 24px; height: 24px; }
.swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 5px; }
.swatch { width: 24px; height: 24px; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.18); }
.swatch[aria-pressed="true"] { outline: 2px solid var(--accent); outline-offset: 2px; }
.more { display: flex; gap: 6px; margin-top: 9px; }
input[type="color"] { width: 40px; height: 28px; padding: 3px; cursor: pointer; }
::-webkit-color-swatch-wrapper { padding: 0; }
::-webkit-color-swatch { border: 0; border-radius: 4px; }
.hex { width: 84px; height: 28px; padding: 0 8px; font: 12px ui-monospace, monospace; }
.hex.wrong { box-shadow: inset 0 0 0 1px #ff6b6b; }

/* tweaks */
.tweak + .tweak { margin-top: 8px; }
.tweak + .tweak:has(h3) { margin-top: 20px; }
.tweak h3 { margin-bottom: 4px; }
.row { display: flex; align-items: center; gap: 6px; min-height: 28px; }
.row label { flex: 1; min-width: 0; }
.row input[type="number"] { width: 68px; height: 26px; padding: 0 4px 0 8px; }
.row input[type="checkbox"] { width: 17px; height: 17px; }
.row select { max-width: 150px; height: 28px; padding: 0 6px; }
.tweak > input { display: block; width: 100%; }
.tweak > input[type="range"] { height: 18px; background: none; cursor: pointer; }
.tweak > input[type="text"] { height: 30px; padding: 0 9px; }

/* styles */
.styles li { position: relative; margin-top: 4px; }
.pick { display: block; width: 100%; min-height: 38px; padding: 7px 40px 8px 12px; background: var(--raised); text-align: left; overflow-wrap: anywhere; }
.pick b { display: block; font-weight: 600; }
.pick[aria-pressed="true"] { background: var(--hover); box-shadow: 0 0 0 2px var(--accent); }
.styles .icon { position: absolute; top: calc(50% - 13px); right: 7px; }
.styles .sure { width: auto; padding: 0 9px; background: #8c2f2f; color: #fff; font-size: 12px; font-weight: 600; }
form { display: flex; gap: 6px; margin-top: 14px; }
form input { flex: 1; min-width: 0; height: 32px; padding: 0 10px; }
form button { padding: 0 12px; font-size: 12px; font-weight: 600; }
p { min-height: 18px; margin-top: 8px; color: var(--quiet); font-size: 12px; }
.copies { display: flex; align-items: center; margin: 10px -9px 0 0; }
.copies span { flex: 1; color: var(--quiet); font-size: 12px; }
.copies .copy span { flex: none; color: var(--text); }

@media (max-width: 760px) {
  /* a phone needs to see the page too */
  .panel, .panel.images { inset: auto auto 60px 14px; width: calc(100vw - 28px); max-height: 46vh; }
  nav { justify-content: space-between; width: calc(100vw - 28px); }
  nav button { padding: 0 7px; }
  :is(input, select) { font-size: 16px !important; }
}
`;
