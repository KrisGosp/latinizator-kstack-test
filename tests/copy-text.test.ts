import { afterEach, describe, expect, test, vi } from "vitest";
import { copyText } from "../src/platform/copy-text";

const text = "Zhelyo Tsvetkov\nul. Yuriy Venelin 5";

type Box = {
  value: string;
  readOnly: boolean;
  style: Record<string, string>;
  start: number;
  end: number;
  focus(): void;
  select(): void;
  setSelectionRange(start: number, end: number): void;
  remove(): void;
};

// Enough of a page for the selection fallback: execCommand("copy") copies the focused box's selection.
function fakePage(copyWorks: boolean | "throws") {
  const button = { focus: () => (page.document.activeElement = button) };
  const attached = new Set<Box>();
  const page = {
    clipboard: undefined as string | undefined,
    attached,
    button,
    document: {
      activeElement: button as unknown,
      body: { appendChild: (box: Box) => attached.add(box) },
      createElement(): Box {
        const box: Box = {
          value: "",
          readOnly: false,
          style: {},
          start: 0,
          end: 0,
          focus: () => (page.document.activeElement = box),
          select: () => box.setSelectionRange(0, box.value.length),
          setSelectionRange(start, end) {
            box.start = start;
            box.end = end;
          },
          remove: () => attached.delete(box),
        };
        return box;
      },
      execCommand(command: string) {
        if (copyWorks === "throws") throw new Error("copy blocked");
        const box = page.document.activeElement as Box;
        if (command !== "copy" || !copyWorks || !attached.has(box)) return false;
        page.clipboard = box.value.slice(box.start, box.end);
        return true;
      },
    },
  };
  vi.stubGlobal("document", page.document);
  return page;
}

function stubNavigator(writeText?: (text: string) => Promise<void>) {
  vi.stubGlobal("navigator", writeText ? { clipboard: { writeText } } : {});
}

afterEach(() => vi.unstubAllGlobals());

describe("copyText", () => {
  test("puts the text on the clipboard through writeText", async () => {
    const page = fakePage(true);
    stubNavigator(async (copied) => void (page.clipboard = copied));
    expect(await copyText(text)).toBe(true);
    expect(page.clipboard).toBe(text);
  });

  test("falls back to selecting the text when writeText is missing", async () => {
    const page = fakePage(true);
    stubNavigator();
    expect(await copyText(text)).toBe(true);
    expect(page.clipboard).toBe(text);
    expect(page.attached.size).toBe(0);
    expect(page.document.activeElement).toBe(page.button);
  });

  test("falls back to selecting the text when writeText rejects", async () => {
    const page = fakePage(true);
    stubNavigator(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    expect(await copyText(text)).toBe(true);
    expect(page.clipboard).toBe(text);
    expect(page.attached.size).toBe(0);
    expect(page.document.activeElement).toBe(page.button);
  });

  test.each([
    ["returns false", false],
    ["throws", "throws"],
  ] as const)("returns false when writeText rejects and execCommand %s", async (_, copyWorks) => {
    const page = fakePage(copyWorks);
    stubNavigator(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    expect(await copyText(text)).toBe(false);
    expect(page.clipboard).toBeUndefined();
    expect(page.attached.size).toBe(0);
    expect(page.document.activeElement).toBe(page.button);
  });
});
