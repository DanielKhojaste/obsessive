/*
 * Before the first paint. A page that was changed has what it needs for that in one place in localStorage (page.ts writes it), so this
 * script doesn't know the config and is the same on every page. Without it everything still works, but a changed page can jump when it
 * loads. An untouched page has nothing there.
 */

/** "/shop/", "/shop.html" and "/shop/index.html" are all "/shop" */
const END = /(\/index)?(\.html)?\/?$/;
export const pathOf = (pathname: string) => pathname.replace(END, "") || "/";
export const paintKey = (path: string) => `obsessive:paint:${path}`;

/** What is kept for it */
export interface Paint {
  attributes: Record<string, string>;
  css: string;
}
export const STYLE_ID = "obsessive-css";

/** A script for the <head>, as text. The Vite plugin and the Astro integration put it there */
export const early = `(() => {
  try {
    const paint = JSON.parse(localStorage.getItem("${paintKey("")}" + (location.pathname.replace(${END}, "") || "/")));
    if (!paint) return;
    for (const name in paint.attributes) document.documentElement.setAttribute(name, paint.attributes[name]);
    document.head.append(Object.assign(document.createElement("style"), { id: "${STYLE_ID}", textContent: paint.css }));
  } catch {}
})();`;
