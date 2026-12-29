/** "#rrggbb" in lower case, from "#rgb", "rrggbb" and so on. Undefined when it isn't a hex color */
export function hex(input: unknown): string | undefined {
  if (typeof input !== "string") return;
  let digits = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(digits)) digits = digits.replace(/./g, "$&$&");
  return /^[0-9a-f]{6}$/.test(digits) ? `#${digits}` : undefined;
}

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

/** the color of text on a color: white, or a dark one when it is light */
export function textOn(color: string): string {
  const [r, g, b] = channels(color).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#15161c" : "#ffffff";
}

/** 60% white, 40% of the color: the same as color-mix(in srgb, white 60%, COLOR) */
export function tintOf(color: string): string {
  return `#${channels(color)
    .map((c) => Math.round(153 + c * 0.4).toString(16).padStart(2, "0"))
    .join("")}`;
}
