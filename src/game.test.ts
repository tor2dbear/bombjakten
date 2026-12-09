import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const html = readFileSync(resolve(__dirname, "../index.html"), "utf8");
const markup = html.slice(html.indexOf("<body>") + 6, html.indexOf("</body>"));

// jsdom has no canvas, ResizeObserver or matchMedia. The stubs are just enough for the game to
// boot; animation frames are captured instead of run, so a test can step the game loop itself.
let nextFrame: FrameRequestCallback | null = null;
function stubBrowser(): void {
  const noop = (): unknown => ctx;
  const ctx: unknown = new Proxy(noop, { get: () => noop, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
  globalThis.ResizeObserver = class { observe(): void {} unobserve(): void {} disconnect(): void {} } as never;
  window.matchMedia = (() => ({ matches: false })) as never;
  window.requestAnimationFrame = ((cb: FrameRequestCallback) => { nextFrame = cb; return 0; }) as never;
}

/** Steps the game loop: `seconds` of play at 50 ms a frame, the longest step the game takes. */
let now = 0;
function play(seconds: number): void {
  // One clock for the whole test: frame timestamps only move forward, as in a browser.
  for (let i = 0; i < seconds * 20; i++) {
    const cb = nextFrame;
    if (!cb) throw new Error("the game stopped asking for frames");
    nextFrame = null;
    cb((now += 50));
  }
}

const $ = <T extends Element>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

function startAs(name: string): void {
  const input = $<HTMLInputElement>("#name");
  input.value = name;
  input.dispatchEvent(new Event("input"));
  $<HTMLFormElement>("#menu").requestSubmit();
}

// A fresh game for every test: a clean page, no saved names, the module evaluated again.
beforeEach(async () => {
  localStorage.clear();
  document.body.innerHTML = markup;
  stubBrowser();
  (window as unknown as { __bombjaktenTest?: unknown }).__bombjaktenTest = true;
  now = 0;
  vi.resetModules();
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
    startAs("  ");
    expect($<HTMLFormElement>("#menu").hidden).toBe(false);
    expect($("#hint").textContent).toBe("Skriv ditt namn först.");
  });

  it("switches guy and remembers the choice", () => {
    $<HTMLButtonElement>('.guy[data-kind="brown"]').click();
    expect($("#who").textContent).toMatch(/^Brun är snällast/);
    expect(JSON.parse(localStorage.getItem("bombjakten-2") ?? "{}").kind).toBe("brown");
  });

  it("starts the game with a name and saves it", () => {
    startAs("ada");
    expect($<HTMLFormElement>("#menu").hidden).toBe(true);
    expect($("#hint").textContent).toBe("");
    expect(JSON.parse(localStorage.getItem("bombjakten-2") ?? "{}").names[0]).toBe("ADA");
  });

  it("plays a whole round to the end screen", () => {
    startAs("ada");
    play(5);
    expect($<HTMLElement>("#end").hidden).toBe(true);
    // A round is 60 seconds; standing still never wins it, so the clock runs out.
    play(56);
    expect($<HTMLElement>("#end").hidden).toBe(false);
    expect($("#endTitle").textContent).toBe("PANG! Tiden tog slut.");
    expect($("#endText").textContent).toMatch(/^ADA samlade \d+ av 20 bomber/);
  });

  describe("a barrel and a bomb caught in the same frame", () => {
    type Item = { type: string; x: number; y: number; vx: number; vy: number; flying: boolean; fuse: number; fuseMax: number; id: number };
    type Hook = { G: { score: number; barrels: number; items: Item[]; p: { x: number; y: number } }; update: (dt: number) => void };
    const hook = (): Hook => (window as unknown as { __bombjaktenTest: Hook }).__bombjaktenTest;
    const at = (type: string, x: number, y: number, id: number): Item =>
      ({ type, x, y, vx: 0, vy: 0, flying: false, fuse: 5, fuseMax: 7, id });

    // The green guy is the default; its barrel blows the nearby bombs loose and scores them.
    for (const order of [["bomb", "crate"], ["crate", "bomb"]]) {
      it(`counts the bomb once (${order.join(" first, then ")})`, () => {
        startAs("ada");
        const { G, update } = hook();
        const x = G.p.x, y = G.p.y - 64;
        G.items = order.map((type, i) => at(type, x, y, i));
        update(0);
        expect(G.barrels).toBe(1);
        expect(G.score).toBe(1);
        expect(G.items).toEqual([]);
      });
    }
  });
});
