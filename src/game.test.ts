import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

// jsdom has no canvas, ResizeObserver, matchMedia or animation frames. The stubs below are
// just enough for the game to boot, so the tests can drive the menu the way a player does.
function stubBrowser(): void {
  const noop = (): unknown => ctx;
  const ctx: unknown = new Proxy(noop, { get: () => noop, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
  globalThis.ResizeObserver = class { observe(): void {} unobserve(): void {} disconnect(): void {} } as never;
  window.matchMedia = (() => ({ matches: false })) as never;
  window.requestAnimationFrame = (() => 0) as never;
}

const $ = <T extends Element>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

beforeAll(async () => {
  const html = readFileSync(resolve(__dirname, "../index.html"), "utf8");
  document.body.innerHTML = html.slice(html.indexOf("<body>") + 6, html.indexOf("</body>"));
  stubBrowser();
  // @ts-expect-error -- plain JavaScript without types, imported for its side effect.
  await import("./game.js");
});

describe("Bombjakten", () => {
  it("opens on the menu with the four players' names", () => {
    expect($<HTMLFormElement>("#menu").hidden).toBe(false);
    expect($<HTMLElement>("#end").hidden).toBe(true);
    expect($<HTMLInputElement>("#name").value).toBe("PIA");
    const labels = [...document.querySelectorAll(".cell")].map((b) => b.getAttribute("aria-label"));
    expect(labels).toEqual(["Spelare 1: PIA", "Spelare 2: TEBE", "Spelare 3: MAM", "Spelare 4: LM"]);
  });

  it("asks for a name before it starts", () => {
    const name = $<HTMLInputElement>("#name");
    name.value = "  ";
    name.dispatchEvent(new Event("input"));
    $<HTMLFormElement>("#menu").requestSubmit();
    expect($<HTMLFormElement>("#menu").hidden).toBe(false);
    expect($("#hint").textContent).toBe("Skriv ditt namn först.");
  });

  it("switches guy and remembers the choice", () => {
    $<HTMLButtonElement>('.guy[data-kind="brown"]').click();
    expect($("#who").textContent).toMatch(/^Brun är snällast/);
    expect(JSON.parse(localStorage.getItem("bombjakten-2") ?? "{}").kind).toBe("brown");
  });

  it("starts the game with a name and saves it", () => {
    const name = $<HTMLInputElement>("#name");
    name.value = "ada";
    name.dispatchEvent(new Event("input"));
    $<HTMLFormElement>("#menu").requestSubmit();
    expect($<HTMLFormElement>("#menu").hidden).toBe(true);
    expect($("#hint").textContent).toBe("");
    expect(JSON.parse(localStorage.getItem("bombjakten-2") ?? "{}").names[0]).toBe("ADA");
  });
});
