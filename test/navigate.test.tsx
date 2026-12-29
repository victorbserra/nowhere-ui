// @vitest-environment jsdom
import "./setup";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { navigate } from "@/lib/navigate";
import { blocksOf, markdown as MessageText } from "@/ui/message/markdown";

const load = vi.fn(async (path: string) => (path === "/missing" ? undefined : path));
const show = vi.fn();
const link = (html: string) => { document.body.innerHTML = `<main tabindex="-1"></main>${html}`; return document.querySelector("a")!; };
const click = (target: Element, init: MouseEventInit = {}) => {
  // What is left alone must not reach jsdom, which cannot open pages.
  let left = false;
  window.addEventListener("click", (event) => { left = !event.defaultPrevented; event.preventDefault(); }, { once: true });
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  return left;
};
beforeAll(() => { window.scrollTo = vi.fn() as any; navigate({ load, show }); });
beforeEach(() => { load.mockClear(); show.mockClear(); });

test("a link of the site shows the page without a reload, and focus goes with it", async () => {
  expect(click(link('<a href="/shop">Shop</a>'))).toBe(false);
  await vi.waitFor(() => expect(show).toHaveBeenCalledWith("/shop", "/shop"));
  expect(window.location.pathname).toBe("/shop");
  await vi.waitFor(() => expect(document.activeElement?.tagName).toBe("MAIN"));
});
test("only the last click counts", async () => {
  let slow = (_: string) => {};
  load.mockImplementationOnce(() => new Promise((resolve) => { slow = resolve; }));
  click(link('<a href="/slow">Slow</a>'));
  click(link('<a href="/fast">Fast</a>'));
  await vi.waitFor(() => expect(show).toHaveBeenCalledWith("/fast", "/fast"));
  slow("/slow");
  await Promise.resolve();
  expect(show).toHaveBeenCalledTimes(1);
  expect(window.location.pathname).toBe("/fast");
});
test("the rest stays with the browser", () => {
  expect(click(link('<a href="https://example.com/x">Other site</a>'))).toBe(true);
  expect(click(link('<a href="/file" download>File</a>'))).toBe(true);
  expect(click(link('<a href="/new" target="_blank">New tab</a>'))).toBe(true);
  expect(click(link('<a href="/new">New tab</a>'), { ctrlKey: true })).toBe(true);
  expect(click(link('<a href="#here">Same page</a>'))).toBe(true);
  expect(show).not.toHaveBeenCalled();
});

test("markdown in parts is the same as markdown at once", () => {
  const text = "# Title\n\nOne **two**.\n\n- a\n\n- b\n\n  more of b\n\nAfter\n\n```js\nlet a;\n\nlet b;\n```\n\n1. x\n\n2. y\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n> quote\n\nEnd";
  expect(blocksOf(text).length).toBeGreaterThan(5);
  expect(blocksOf(text).join("\n")).toBe(text);
  const html = (value: string) => renderToStaticMarkup(<MessageText text={value} />).replace(/^<div[^>]*>|<\/div>$/g, "").replace(/\n/g, "");
  expect(html(text)).toBe(blocksOf(text).map(html).join(""));
  expect(blocksOf("See [a].\n\n[a]: https://example.com")).toHaveLength(1);
  // At any moment of an answer still arriving.
  for (let end = 0; end <= text.length; end += 7) expect(blocksOf(text.slice(0, end)).join("\n")).toBe(text.slice(0, end));
  render(<MessageText text={text} />);
});
