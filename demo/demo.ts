import { move, obsessive, type Config, type Group } from "../src/index.ts";

const tone = (label: string): Group => ({ label, under: "Light or dark", choices: { light: "Light", dark: "Dark" } });

const config: Config = {
  options: {
    hero: {
      label: "The start of the page",
      choices: {
        right: "Picture on the right",
        left: "Picture on the left",
        center: { label: "Everything in the middle", note: "The picture is smaller, so all of it fits on one screen." },
      },
    },
    "tone-story": tone("Story"),
    "tone-sizes": tone("Sizes"),
    "tone-family": tone("Sister"),
    sizes: { label: "The sizes", choices: { list: "A list", large: "Large numbers" } },
  },
  content: {
    words: {
      label: "The first line",
      choices: { plain: { label: "Plain", note: "A chair with one curve, where your back is." }, proud: { label: "Proud", note: "Everything we know about sitting, in five pieces of oak." } },
    },
    order: { label: "Order of the sections", order: "main", choices: { story: "Story", sizes: "Sizes", family: "Sister" } },
  },
  images: {
    choices: {
      none: "None",
      chair: { label: "Chair", image: "/chairs/chair.svg" },
      stool: { label: "Stool", image: "/chairs/stool.svg" },
      lounge: { label: "Lounge", image: "/chairs/lounge.svg" },
      bench: { label: "Bench", image: "/chairs/bench.svg" },
    },
    places: { "hero-picture": { label: "Start", value: "chair" }, "family-picture": { label: "Sister", value: "stool" } },
  },
  colors: {
    band: { label: "Start", property: "--band", swatches: ["#e4d9c8", "#d8a48f", "#8fa9a4", "#2f4a4a", "#e8c547"] },
    page: { property: "--page", swatches: ["#ffffff", "#e9eeec", "#1f2a30"] },
    text: { property: "--text", swatches: ["#15161c", "#2f4a4a", "#5b2a1c"] },
  },
  colorSets: {
    mist: { colors: { band: "#c9d6d3", page: "#f3f5f4", text: "#1f2a30" } },
    clay: { note: "Warmer", colors: { band: "#d8a48f", page: "#fbf7f5", text: "#45251a" } },
    paper: { note: "Black and white", colors: { band: "#ffffff", page: "#ffffff", text: "#15161c" } },
    night: { note: "Dark", colors: { band: "#8fa9a4", page: "#16201f", text: "#e6efed" } },
  },
  tweaks: [
    { target: ".hero", group: "Name", property: "--name", label: "Size", value: 1, min: 0.4, max: 1.4 },
    { target: "h1", group: "Name", property: "letter-spacing", label: "Space between the letters", value: -0.06, min: -0.12, max: 0.1, step: 0.005, unit: "em" },
    { target: "h1", group: "Name", property: "font-weight", label: "Weight", value: "600", choices: ["300", "400", "600", "800"] },
    { target: "h1", group: "Name", property: "color", label: "Color" },
    { target: ".hero", group: "Name", property: "class:no-text", label: "Without the line under it" },
    ...move(".hero img", { group: "Picture" }),
    { target: "main", group: "Sections", property: "--space", label: "Space above and below", value: 14, min: 2, max: 30, step: 0.5, unit: "" },
    { target: "main", group: "Sections", property: "--numbers", label: "Size of the large numbers", value: 1, min: 0.5, max: 2 },
  ],
};

const tools = obsessive(config);

/* The pictures are the only thing here that CSS can't do, so they listen */
const pictures = () => {
  for (const img of document.querySelectorAll<HTMLImageElement>("[data-picture]")) {
    const name = tools.option(img.dataset.picture!);
    img.hidden = name === "none";
    if (name !== "none") img.src = `/chairs/${name}.svg`;
  }
};
pictures();
addEventListener("obsessive:change", pictures);
